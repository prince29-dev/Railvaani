import io
import os
import re
import sqlite3
import time
import urllib.request
import zipfile
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from sarvamai import SarvamAI

from services.railradar_client import get_live_train_status
from services.train_tools import DB_PATH

ENV_PATH = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=ENV_PATH, override=True)

SARVAM_API_KEY = os.getenv("SARVAM_API_KEY", "").strip()
client = SarvamAI(api_subscription_key=SARVAM_API_KEY)

TERMINAL_STATUSES = {"completed", "partially_completed", "failed", "rejected"}
CLASS_RE = re.compile(r"\b(1A|2A|3A|3E|SL|CC|EC|2S|FC)\b")
DATE_RE = re.compile(
    r"\b(\d{1,2}[-/ ](?:\d{1,2}|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[-/ ]\d{2,4})\b",
    re.IGNORECASE,
)
PNR_RE = re.compile(r"PNR\s*(?:No\.?|Number|:|-)?\s*(\d{10})", re.IGNORECASE)
FIVE_DIGIT_RE = re.compile(r"\b(\d{5})\b")
CODE_TOKEN_RE = re.compile(r"\b([A-Z]{2,5})\b")


def _extract_markdown_from_job(job_id: str, timeout_s: int = 45) -> str:
    """Poll Document AI Parse job and return parsed Markdown text."""
    deadline = time.monotonic() + timeout_s
    status_obj = None

    while time.monotonic() < deadline:
        status_obj = client.doc_ai.get_status(job_id=job_id)
        if getattr(status_obj, "status", None) in TERMINAL_STATUSES:
            break
        time.sleep(1.2)

    final_status = getattr(status_obj, "status", "timeout")
    if final_status not in ("completed", "partially_completed"):
        raise RuntimeError(f"Document AI job finished with status: {final_status}")

    # Primary: download ZIP and read Markdown
    dl = client.doc_ai.get_download_url(job_id=job_id)
    dl_url = getattr(dl, "download_url", None) or (dl.get("download_url") if isinstance(dl, dict) else None)
    if dl_url:
        with urllib.request.urlopen(dl_url, timeout=20) as resp:
            zip_bytes = resp.read()
        with zipfile.ZipFile(io.BytesIO(zip_bytes)) as zf:
            md_files = [n for n in zf.namelist() if n.endswith(".md")]
            if md_files:
                return zf.read(md_files[0]).decode("utf-8", errors="ignore")

    # Fallback: read text blocks directly via get_results()
    res = client.doc_ai.get_results(job_id=job_id)
    raw = str(res)
    return raw


def _verify_fields_against_db(text: str) -> dict[str, Any]:
    """Deterministically extract & verify ticket fields against railvaani.db."""
    pnr_match = PNR_RE.search(text)
    pnr = pnr_match.group(1) if pnr_match else None

    date_match = DATE_RE.search(text)
    journey_date = date_match.group(1) if date_match else None

    class_match = CLASS_RE.search(text)
    travel_class = class_match.group(1) if class_match else None

    # Verify every 5-digit number against real trains table
    candidates = list(dict.fromkeys(FIVE_DIGIT_RE.findall(text)))
    verified_train = None
    verified_stations: list[dict[str, Any]] = []

    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        for num in candidates:
            row = conn.execute(
                "SELECT train_number, train_name, type, source_code, dest_code, running_days "
                "FROM trains WHERE train_number = ?",
                (num,),
            ).fetchone()
            if row:
                verified_train = dict(row)
                break

        # Verify uppercase tokens that look like station codes against real stations table
        # Exclude common IRCTC boilerplate abbreviations
        ignore = {
            "IRCTC", "PNR", "CNF", "RAC", "WL", "RLWL", "PQWL", "GNWL", "TQWL",
            "GST", "INR", "DATE", "TIME", "FROM", "NAME", "AGE", "SEX", "MALE",
            "CLASS", "TRAIN", "FARE", "TOTAL", "PAID", "BOARD", "VALID", "TICKET",
            "INDIA", "RAIL", "HTTPS", "HTTP", "HTML", "TABLE", "TBODY", "THEAD",
        }
        seen_codes: set[str] = set()
        for token in CODE_TOKEN_RE.findall(text):
            if token in ignore or token in seen_codes:
                continue
            st_row = conn.execute(
                "SELECT code, name, state FROM stations WHERE code = ?",
                (token,),
            ).fetchone()
            if st_row:
                seen_codes.add(token)
                verified_stations.append(dict(st_row))
            if len(verified_stations) >= 6:
                break

    return {
        "pnr": pnr,
        "journey_date": journey_date,
        "travel_class": travel_class,
        "train": verified_train,
        "matched_stations": verified_stations[:4],
    }


def parse_ticket_document(
    file_bytes: bytes,
    filename: str,
    content_type: str = "application/pdf",
    language: str = "en-IN",
) -> dict[str, Any]:
    """Parse an IRCTC ticket PDF/image via Sarvam Document AI & verify against railvaani.db."""
    t0 = time.perf_counter()

    # Submit Document AI Parse job
    job = client.doc_ai.parse(
        file=[(filename, io.BytesIO(file_bytes), content_type)],
        language=language or "en-IN",
        output_format="md",
    )
    job_id = job.job_id

    parsed_md = _extract_markdown_from_job(job_id)
    verified = _verify_fields_against_db(parsed_md)

    live_status = None
    if verified["train"]:
        try:
            live_status = get_live_train_status(
                train_number=verified["train"]["train_number"],
                lang="en",
            )
        except Exception:
            live_status = None

    doc_ai_ms = round((time.perf_counter() - t0) * 1000, 1)

    return {
        "job_id": job_id,
        "filename": filename,
        "verified": verified,
        "live_status": live_status,
        "preview_text": parsed_md[:600],
        "timings": {"doc_ai_ms": doc_ai_ms, "total_ms": doc_ai_ms},
        "tool_calls": [
            {"tool": "sarvam_doc_ai.parse", "args": {"filename": filename, "language": language}},
            {"tool": "sqlite_verify_ticket", "args": {"train_found": bool(verified["train"])}},
        ],
    }