import os
import time
from pathlib import Path
import httpx
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

BASE_URL = "https://api.railradar.in"
_CACHE: dict[str, tuple[float, dict]] = {}
CACHE_TTL_SECONDS = 60  # protects your 500 req/month free quota


def _get(path: str, params: dict | None = None) -> dict:
    api_key = os.getenv("RAILRADAR_API_KEY", "").strip()
    if not api_key:
        return {"error": "RAILRADAR_API_KEY not configured in backend/.env"}

    cache_key = f"{path}|{sorted((params or {}).items())}"
    now = time.time()
    if cache_key in _CACHE:
        ts, data = _CACHE[cache_key]
        if now - ts < CACHE_TTL_SECONDS:
            return {**data, "_cached": True}

    headers = {"Authorization": f"Bearer {api_key}"}
    try:
        with httpx.Client(timeout=10.0) as client:
            resp = client.get(f"{BASE_URL}{path}", headers=headers, params=params)
        if resp.status_code == 429:
            return {"error": "RailRadar rate limit reached. Try again shortly."}
        if resp.status_code == 404:
            return {"error": "Live data not found for this train right now."}
        if resp.status_code == 422:
            return {"error": "This train is not running on the requested date."}
        resp.raise_for_status()
        payload = resp.json()
        _CACHE[cache_key] = (now, payload)
        return payload
    except Exception as exc:
        return {"error": f"RailRadar unavailable: {exc}"}


def get_live_train_status(train_number: str, lang: str = "en") -> dict:
    """Fetch live train running status, delay, next halt & coordinates."""
    num = str(train_number).strip()
    short_lang = (lang or "en").split("-")[0].lower()
    if short_lang not in {"en", "hi", "mr", "gu", "bn", "ta", "te", "kn", "ml", "pa"}:
        short_lang = "en"
    return _get(
        f"/v1/trains/{num}/live",
        params={"haltsOnly": "true", "includeCoordinates": "true", "lang": short_lang},
    )


def get_train_fare(train_number: str) -> dict:
    """Fetch ticket fare data for a train."""
    return _get(f"/v1/trains/{str(train_number).strip()}/fare")


if __name__ == "__main__":
    import json
    print(json.dumps(get_live_train_status("12964", lang="hi"), indent=2, ensure_ascii=False)[:1500])