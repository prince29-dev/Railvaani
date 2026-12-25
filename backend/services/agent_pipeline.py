import base64
import json
import os
import time
from datetime import datetime
from pathlib import Path
from dotenv import load_dotenv
from sarvamai import SarvamAI
from services.railradar_client import get_live_train_status, get_train_fare
from services.train_tools import get_train_stops, search_trains

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

API_KEY = os.getenv("SARVAM_API_KEY", "")
client = SarvamAI(api_subscription_key=API_KEY, timeout=45)

TOOLS_SCHEMA = [
    {
        "type": "function",
        "function": {
            "name": "search_trains",
            "description": "Search real Indian Railways trains between two cities or station codes.",
            "parameters": {
                "type": "object",
                "properties": {
                    "origin": {"type": "string", "description": "Origin city or station code, e.g. Udaipur or UDZ"},
                    "destination": {"type": "string", "description": "Destination city or station code, e.g. Delhi or NDLS"},
                    "day": {"type": "string", "description": "Optional 3-letter weekday: MON, TUE, WED, THU, FRI, SAT, SUN"},
                },
                "required": ["origin", "destination"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_train_stops",
            "description": "Get ordered stops and timings for a specific 5-digit Indian Railways train number.",
            "parameters": {
                "type": "object",
                "properties": {
                    "train_number": {"type": "string", "description": "5-digit train number, e.g. 12964"},
                },
                "required": ["train_number"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_live_train_status",
            "description": "Get real-time LIVE running status, current station, delay in minutes, next halt, speed, and coach position for an Indian Railways train.",
            "parameters": {
                "type": "object",
                "properties": {
                    "train_number": {"type": "string", "description": "5-digit train number, e.g. 12964"},
                    "lang": {"type": "string", "description": "Short language code: hi, en, mr, gu, bn, ta, te, kn, ml, pa"},
                },
                "required": ["train_number"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_train_fare",
            "description": "Get ticket fare options for a specific Indian Railways train number.",
            "parameters": {
                "type": "object",
                "properties": {
                    "train_number": {"type": "string", "description": "5-digit train number, e.g. 12964"},
                },
                "required": ["train_number"],
            },
        },
    },
]


def _live_status_tool(train_number: str, lang: str = "hi") -> dict:
    raw = get_live_train_status(train_number, lang=lang)
    if "error" in raw:
        return raw
    d = raw.get("data") or {}
    loc = d.get("currentLocation") or {}
    nxt = d.get("nextHalt") or {}
    prv = d.get("previousHalt") or {}
    tr = d.get("train") or {}
    return {
        "trainNumber": d.get("trainNumber"),
        "trainName": d.get("trainName"),
        "status": d.get("status"),
        "isLive": d.get("isLive"),
        "trackingMode": d.get("trackingMode"),
        "lastUpdatedAt": d.get("lastUpdatedAt"),
        "delayMinutes": d.get("delayMinutes"),
        "currentStation": loc.get("stationName"),
        "currentStationCode": loc.get("stationCode"),
        "currentStatus": loc.get("status"),
        "previousHalt": prv.get("stationName"),
        "nextHalt": nxt.get("stationName"),
        "nextHaltCode": nxt.get("stationCode"),
        "distanceKm": tr.get("distance"),
        "avgSpeedKmh": tr.get("avgSpeed"),
        "coachPosition": tr.get("coachPosition"),
    }


TOOL_MAP = {
    "search_trains": search_trains,
    "get_train_stops": get_train_stops,
    "get_live_train_status": _live_status_tool,
    "get_train_fare": get_train_fare,
}

BASE_SYSTEM_PROMPT = """You are RailVaani, a helpful real-time Indian Railways voice assistant.
- ALWAYS call the right tool before mentioning any train number, timing, live status, delay, or fare. Never guess.
- For route/schedule queries, call search_trains.
- For stop list queries, call get_train_stops.
- For live location, delay, speed, or coach position queries, call get_live_train_status.
- For ticket fare/price/kiraya queries, call get_train_fare.
- Reply in the SAME language the user spoke (Hindi/Hinglish/Tamil/English/etc.).
- Keep your spoken reply short (2-3 crisp sentences, under 400 characters) so it sounds natural when read aloud.
- Write Indic words in native script and train numbers/station codes clearly.
"""


def transcribe_audio(file_bytes: bytes, filename: str = "audio.wav") -> dict:
    """Speech-to-Text with Saaras v4 (auto language detection + Hinglish codemix)."""
    t0 = time.perf_counter()
    res = client.speech_to_text.transcribe(
        file=(filename, file_bytes, "audio/wav"),
        model="saaras:v4",
        mode="codemix",
    )
    return {
        "transcript": getattr(res, "transcript", "") or "",
        "language_code": getattr(res, "language_code", None) or "hi-IN",
        "asr_ms": round((time.perf_counter() - t0) * 1000, 1),
    }


def synthesize_reply(text: str, language_code: str = "hi-IN") -> dict:
    """Text-to-Speech with Bulbul v4."""
    t0 = time.perf_counter()
    res = client.text_to_speech.convert(
        text=text,
        language_code=language_code,
        model="bulbul:v4-flash",
        speaker="shubh_enhi_ads",
        speech_sample_rate=24000,
    )
    return {
        "audio_base64": res.audios[0],
        "tts_ms": round((time.perf_counter() - t0) * 1000, 1),
    }


def run_agent_turn(
    user_text: str,
    language_code: str = "hi-IN",
    history: list[dict] | None = None,
    max_steps: int = 4,
) -> dict:
    """Sarvam 105B tool-calling loop + Bulbul v4 spoken reply."""
    today_str = datetime.now().strftime("%A, %d %B %Y")
    messages = [
        {
            "role": "system",
            "content": f"{BASE_SYSTEM_PROMPT}\nToday's date is {today_str}. Always use this year when resolving dates like '28 December' or 'kal'.",
        }
    ]
    if history:
        for h in history[-8:]:
            if h.get("role") in ("user", "assistant") and h.get("content"):
                messages.append({"role": h["role"], "content": str(h["content"])})
    messages.append({"role": "user", "content": user_text})

    matched_trains = []
    live_status = None

    t_llm = time.perf_counter()
    final_text = "Maaf kijiye, abhi train information nahi mil payi."

    for _ in range(max_steps):
        resp = client.chat.completions(
            model="sarvam-105b-conversations",
            messages=messages,
            tools=TOOLS_SCHEMA,
            temperature=0.3,
        )
        msg = resp.choices[0].message
        tool_calls = getattr(msg, "tool_calls", None)

        if not tool_calls:
            final_text = msg.content or final_text
            break

        messages.append(msg)
        for tc in tool_calls:
            fn_name = tc.function.name
            args = json.loads(tc.function.arguments or "{}")
            if fn_name == "get_live_train_status" and "lang" not in args:
                args["lang"] = (language_code or "hi-IN").split("-")[0]
            result = TOOL_MAP[fn_name](**args) if fn_name in TOOL_MAP else {"error": "Unknown tool"}
            if fn_name == "search_trains":
                matched_trains = result.get("trains", [])
            elif fn_name == "get_live_train_status" and "error" not in result:
                live_status = result
            messages.append({
                "role": "tool",
                "tool_call_id": tc.id,
                "content": json.dumps(result, ensure_ascii=False),
            })

    llm_ms = round((time.perf_counter() - t_llm) * 1000, 1)
    tts = synthesize_reply(final_text, language_code=language_code)

    return {
        "reply_text": final_text,
        "trains": matched_trains,
        "live_status": live_status,
        "audio_base64": tts["audio_base64"],
        "latency": {
            "llm_ms": llm_ms,
            "tts_ms": tts["tts_ms"],
            "total_ms": round(llm_ms + tts["tts_ms"], 1),
        },
    }


if __name__ == "__main__":
    out = run_agent_turn("12964 Mewar Express abhi kahan hai aur kitni late hai?")
    print("Reply:", out["reply_text"])
    print("Live status:", out["live_status"])
    print("Latency:", out["latency"])
    Path("test_reply.wav").write_bytes(base64.b64decode(out["audio_base64"]))
    print("Saved test_reply.wav")