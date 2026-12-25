import base64
import json
import os
import time
from pathlib import Path
from dotenv import load_dotenv
from sarvamai import SarvamAI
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
]

TOOL_MAP = {
    "search_trains": search_trains,
    "get_train_stops": get_train_stops,
}

SYSTEM_PROMPT = """You are RailVaani, a helpful Indian Railways voice assistant.
- ALWAYS call search_trains or get_train_stops before mentioning any train number or timing. Never guess.
- Reply in the SAME language the user spoke (Hindi/Hinglish/English).
- Keep your spoken reply short (2-3 crisp sentences, under 400 characters) so it sounds natural when read aloud.
- Write Hindi words in Devanagari and English terms/train numbers cleanly for natural speech.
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
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    if history:
        # Keep last 8 turns only to stay fast and cheap
        for h in history[-8:]:
            if h.get("role") in ("user", "assistant") and h.get("content"):
                messages.append({"role": h["role"], "content": str(h["content"])})
    messages.append({"role": "user", "content": user_text})
    matched_trains = []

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
            result = TOOL_MAP[fn_name](**args) if fn_name in TOOL_MAP else {"error": "Unknown tool"}
            if fn_name == "search_trains":
                matched_trains = result.get("trains", [])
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
        "audio_base64": tts["audio_base64"],
        "latency": {"llm_ms": llm_ms, "tts_ms": tts["tts_ms"], "total_ms": round(llm_ms + tts["tts_ms"], 1)},
    }


if __name__ == "__main__":
    out = run_agent_turn("Udaipur se Delhi jaane ke liye raat ki kaunsi train hai?")
    print("Reply:", out["reply_text"])
    print("Trains found:", len(out["trains"]))
    print("Latency:", out["latency"])
    Path("test_reply.wav").write_bytes(base64.b64decode(out["audio_base64"]))
    print("Saved test_reply.wav")