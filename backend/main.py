import json
import os
import sqlite3
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from services.agent_pipeline import run_agent_turn, transcribe_audio
from services.train_tools import DB_PATH

app = FastAPI(title="RailVaani API", version="0.2.0")

FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:3000")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    message: str
    language_code: str = "hi-IN"
    history: list[dict] = []


@app.get("/health")
def health():
    return {
        "status": "ok",
        "products": ["saaras:v4", "sarvam-105b-conversations", "bulbul:v4-flash"],
    }


@app.post("/api/chat-turn")
def chat_turn(req: ChatRequest):
    try:
        out = run_agent_turn(
            req.message,
            language_code=req.language_code,
            history=req.history,
        )
        return {
            "user_transcript": req.message,
            "detected_language": req.language_code,
            **out,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/voice-turn")
async def voice_turn(file: UploadFile = File(...), history: str = Form("[]")):
    try:
        audio_bytes = await file.read()
        stt = transcribe_audio(audio_bytes, filename=file.filename or "voice.webm")
        if not stt["transcript"].strip():
            raise HTTPException(status_code=400, detail="Could not hear speech clearly.")

        try:
            parsed_history = json.loads(history) if history else []
            if not isinstance(parsed_history, list):
                parsed_history = []
        except json.JSONDecodeError:
            parsed_history = []

        out = run_agent_turn(
            stt["transcript"],
            language_code=stt["language_code"],
            history=parsed_history,
        )
        out["latency"]["asr_ms"] = stt["asr_ms"]
        out["latency"]["total_ms"] = round(stt["asr_ms"] + out["latency"]["total_ms"], 1)

        return {
            "user_transcript": stt["transcript"],
            "detected_language": stt["language_code"],
            **out,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/train/{train_number}/route")
def get_train_route(train_number: str):
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        train = conn.execute(
            "SELECT train_number, train_name, type, running_days, distance_km FROM trains WHERE train_number = ?",
            (train_number.strip(),),
        ).fetchone()
        if not train:
            raise HTTPException(status_code=404, detail="Train not found")

        rows = conn.execute(
            """SELECT s.sequence, s.station_code, s.station_name,
                      s.arrival_time, s.departure_time, s.journey_day,
                      st.lat, st.lon, st.state
               FROM stops s
               LEFT JOIN stations st ON s.station_code = st.code
               WHERE s.train_number = ?
               ORDER BY s.journey_day ASC, CAST(s.sequence AS INTEGER) ASC""",
            (train_number.strip(),),
        ).fetchall()

    # Deduplicate station rows if raw schedule data repeats a station
    stops = []
    seen_codes = set()
    for r in rows:
        code = r["station_code"]
        if code in seen_codes:
            continue
        seen_codes.add(code)
        stops.append(dict(r))

    return {
        "train": dict(train),
        "stops": stops,
    }