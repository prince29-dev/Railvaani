import json
import os
import sqlite3
import tempfile
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from services.agent_pipeline import run_chat_turn, run_voice_turn
from services.dictate_service import dictate_railway_query
from services.ticket_parser import parse_ticket_document
from services.train_tools import (
    DB_PATH,
    explore_india_destinations,
    find_connecting_trains,
    get_reachable_places,
)
from services.translator import translate_text
from services.voice_clone import clone_and_speak

ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=ENV_PATH, override=True)

APP_VERSION = "1.4.0"
app = FastAPI(title="RailVaani API", version=APP_VERSION)

# Allow localhost during dev + your Vercel URL in production via FRONTEND_ORIGIN
raw_origins = os.getenv("FRONTEND_ORIGIN", "http://localhost:3000")
allowed_origins = [o.strip().rstrip("/") for o in raw_origins.split(",") if o.strip()]
if "http://localhost:3000" not in allowed_origins:
    allowed_origins.append("http://localhost:3000")
if "http://127.0.0.1:3000" not in allowed_origins:
    allowed_origins.append("http://127.0.0.1:3000")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatTurnRequest(BaseModel):
    text: Optional[str] = None
    message: Optional[str] = None
    language_code: Optional[str] = None
    language: Optional[str] = None
    history: Optional[list[dict]] = None
    with_audio: bool = True


class TranslateRequest(BaseModel):
    text: str
    target_language_code: str
    source_language_code: str = "en-IN"
    colloquial: bool = True


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "RailVaani API",
        "version": APP_VERSION,
        "db_exists": Path(DB_PATH).exists(),
    }


@app.post("/api/chat-turn")
def chat_turn(req: ChatTurnRequest):
    user_text = (req.text or req.message or "").strip()
    if not user_text:
        raise HTTPException(status_code=400, detail="Message text cannot be empty.")

    lang_code = (req.language_code or req.language or "hi-IN").strip()

    try:
        return run_chat_turn(
            text=user_text,
            language_code=lang_code,
            history=req.history or [],
            with_audio=req.with_audio,
        )
    except Exception as exc:
        print(f"[chat-turn error] {exc}")
        raise HTTPException(
            status_code=500,
            detail="Could not process your request right now. Please try again in a moment.",
        )


@app.post("/api/voice-turn")
async def voice_turn(
    audio: Optional[UploadFile] = File(None),
    file: Optional[UploadFile] = File(None),
    language_code: Optional[str] = Form(None),
    language: Optional[str] = Form(None),
    history: str = Form("[]"),
):
    try:
        upload = audio or file
        if upload is None:
            raise HTTPException(status_code=400, detail="No audio file uploaded.")

        audio_bytes = await upload.read()
        if not audio_bytes:
            raise HTTPException(status_code=400, detail="Uploaded audio file is empty.")

        try:
            parsed_history = json.loads(history) if history else []
            if not isinstance(parsed_history, list):
                parsed_history = []
        except json.JSONDecodeError:
            parsed_history = []

        lang_code = (language_code or language or "unknown").strip()

        return run_voice_turn(
            audio_bytes=audio_bytes,
            filename=upload.filename or "recording.wav",
            language_code=lang_code,
            history=parsed_history,
        )
    except HTTPException:
        raise
    except Exception as exc:
        err_msg = str(exc)
        print(f"[voice-turn error] {err_msg}")
        if "30 seconds" in err_msg or "Audio duration exceeds" in err_msg:
            raise HTTPException(
                status_code=400,
                detail="Voice clip is longer than 30 seconds. Please record a shorter query (under 25 seconds).",
            )
        if "rate limit" in err_msg.lower() or "429" in err_msg:
            raise HTTPException(
                status_code=429,
                detail="Voice service is busy right now. Please wait a few seconds and try again.",
            )
        raise HTTPException(
            status_code=500,
            detail="Could not process voice right now. Please try a shorter clip or type your query.",
        )


@app.get("/api/connecting")
def connecting_endpoint(
    origin: str = Query(..., min_length=2),
    destination: str = Query(..., min_length=2),
    min_buffer_mins: int = Query(35, ge=15, le=180),
    limit: int = Query(5, ge=1, le=10),
):
    """Direct, zero-credit endpoint for Haversine-filtered connecting train tickets."""
    return find_connecting_trains(
        origin=origin,
        destination=destination,
        min_buffer_mins=min_buffer_mins,
        limit=limit,
    )


@app.get("/api/explore")
def explore_endpoint(
    month: Optional[int] = Query(None, ge=1, le=12),
    tier: Optional[str] = Query(None),
    tag: Optional[str] = Query(None),
    origin: Optional[str] = Query(None),
    limit: int = Query(10, ge=1, le=12),
):
    """Direct, zero-credit endpoint for Explore India cards."""
    if origin and not any([month, tier, tag]):
        return get_reachable_places(origin=origin, limit=limit)
    return explore_india_destinations(
        month=month,
        tier=tier,
        tag=tag,
        origin=origin,
        limit=limit,
    )


@app.get("/api/train/{train_number}/route")
def get_train_route(train_number: str):
    train_no = train_number.strip()
    if not train_no:
        raise HTTPException(status_code=400, detail="Invalid train number.")

    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        train_row = conn.execute(
            """
            SELECT train_number, train_name, type, source_code, dest_code, distance_km, running_days
            FROM trains
            WHERE train_number = ?
            """,
            (train_no,),
        ).fetchone()

        if not train_row:
            raise HTTPException(status_code=404, detail=f"Train {train_no} not found.")

        stop_rows = conn.execute(
            """
            SELECT
                s.station_code,
                COALESCE(st.name, s.station_name, s.station_code) AS station_name,
                st.state,
                st.lat,
                st.lon,
                s.arrival_time,
                s.departure_time,
                s.journey_day,
                s.sequence,
                s.distance
            FROM stops s
            LEFT JOIN stations st ON st.code = s.station_code
            WHERE s.train_number = ?
            ORDER BY CAST(s.journey_day AS INTEGER) ASC, CAST(s.sequence AS INTEGER) ASC
            """,
            (train_no,),
        ).fetchall()

        seen = set()
        stops = []
        for r in stop_rows:
            key = (r["station_code"], r["journey_day"], r["arrival_time"], r["departure_time"])
            if key in seen:
                continue
            seen.add(key)
            stops.append(
                {
                    "station_code": r["station_code"],
                    "station_name": r["station_name"],
                    "state": r["state"],
                    "lat": r["lat"],
                    "lon": r["lon"],
                    "arrival": r["arrival_time"],
                    "departure": r["departure_time"],
                    "arrival_time": r["arrival_time"],
                    "departure_time": r["departure_time"],
                    "journey_day": r["journey_day"],
                    "sequence": r["sequence"],
                    "distance": r["distance"],
                }
            )

        return {
            "train": dict(train_row),
            "total_stops": len(stops),
            "stops": stops,
        }
    finally:
        conn.close()


@app.post("/api/analyze-ticket")
async def analyze_ticket_endpoint(
    file: UploadFile = File(...),
    language: str = Form("en-IN"),
):
    allowed_types = {
        "application/pdf",
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/tiff",
    }
    content_type = (file.content_type or "application/pdf").lower()
    if content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF, PNG, or JPG ticket file.",
        )

    file_bytes = await file.read()
    if not file_bytes:
        raise HTTPException(status_code=400, detail="Uploaded ticket file is empty.")
    if len(file_bytes) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Ticket file must be under 10 MB.")

    try:
        return parse_ticket_document(
            file_bytes=file_bytes,
            filename=file.filename or "ticket.pdf",
            content_type=content_type,
            language=language,
        )
    except Exception as exc:
        print(f"[analyze-ticket error] {exc}")
        raise HTTPException(
            status_code=500,
            detail="Could not parse this ticket right now. Please try a clearer PDF or screenshot.",
        )


@app.post("/api/translate")
def translate_endpoint(req: TranslateRequest):
    try:
        return translate_text(
            text=req.text,
            target_language_code=req.target_language_code,
            source_language_code=req.source_language_code,
            colloquial=req.colloquial,
        )
    except Exception as exc:
        print(f"[translate error] {exc}")
        raise HTTPException(status_code=500, detail=f"Translation failed: {type(exc).__name__}")


@app.post("/api/dictate")
async def dictate_endpoint(
    file: UploadFile = File(...),
    language_code: str = Form("hi-IN"),
):
    suffix = os.path.splitext(file.filename or "audio.webm")[1] or ".webm"
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(await file.read())
            tmp_path = tmp.name
        return dictate_railway_query(tmp_path, language_code=language_code)
    except Exception as exc:
        print(f"[dictate error] {exc}")
        raise HTTPException(status_code=500, detail=f"Dictate failed: {type(exc).__name__}")
    finally:
        if tmp_path and os.path.exists(tmp_path):
            os.remove(tmp_path)


@app.post("/api/voice-clone")
async def voice_clone_endpoint(
    file: UploadFile = File(...),
    text: str = Form(...),
    language_code: str = Form("hi-IN"),
    consent: str = Form("false"),
):
    if consent.lower() not in {"true", "1", "yes"}:
        raise HTTPException(status_code=400, detail="Explicit voice consent is required.")
    suffix = os.path.splitext(file.filename or "sample.wav")[1] or ".wav"
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(await file.read())
            tmp_path = tmp.name
        result = clone_and_speak(tmp_path, text=text, language_code=language_code)
        if not result.get("ok"):
            raise HTTPException(status_code=503, detail=result.get("error"))
        return result
    finally:
        if tmp_path and os.path.exists(tmp_path):
            os.remove(tmp_path)