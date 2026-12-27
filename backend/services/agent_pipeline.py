import json
import os
import time
from datetime import datetime
from pathlib import Path

from dotenv import load_dotenv
from sarvamai import SarvamAI

from services.railradar_client import get_live_train_status, get_train_fare
from services.train_tools import (
    explore_india_destinations,
    find_connecting_trains,
    get_reachable_places,
    get_train_stops,
    search_trains,
)

# Load backend/.env reliably regardless of working directory
ENV_PATH = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=ENV_PATH, override=True)

SARVAM_API_KEY = os.getenv("SARVAM_API_KEY", "").strip()
client = SarvamAI(api_subscription_key=SARVAM_API_KEY)

LLM_MODEL = "sarvam-105b-conversations"
ASR_MODEL = "saaras:v4"
TTS_MODEL = "bulbul:v4-flash"
DEFAULT_SPEAKER = "shubh_enhi_ads"

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "search_trains",
            "description": (
                "Search direct trains between two Indian cities or station codes "
                "using the local Indian Railways SQLite schedule database."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "origin": {
                        "type": "string",
                        "description": "Origin city or station code (e.g. Udaipur, UDZ, Delhi, NDLS).",
                    },
                    "destination": {
                        "type": "string",
                        "description": "Destination city or station code (e.g. Mumbai, BCT, Bengaluru).",
                    },
                },
                "required": ["origin", "destination"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "find_connecting_trains",
            "description": (
                "Find 2-leg connecting train journeys (origin -> hub -> destination) "
                "filtered along the real geographic corridor with buffer-aware transfer "
                "safety badges (SAFE / TIGHT / RISKY). Use whenever no direct train exists, "
                "direct trains are waitlisted/limited, or the user asks for connecting/split/break journeys."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "origin": {
                        "type": "string",
                        "description": "Origin city or station code (e.g. Udaipur, UDZ).",
                    },
                    "destination": {
                        "type": "string",
                        "description": "Destination city or station code (e.g. Bhopal, BPL).",
                    },
                    "min_buffer_mins": {
                        "type": "integer",
                        "description": "Minimum transfer wait time in minutes at the hub station (default 35).",
                    },
                },
                "required": ["origin", "destination"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_train_stops",
            "description": (
                "Get ordered intermediate halts, arrival/departure times, and journey days "
                "for a specific Indian Railways train number."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "train_number": {
                        "type": "string",
                        "description": "5-digit Indian Railways train number (e.g. 12964).",
                    },
                },
                "required": ["train_number"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_live_train_status",
            "description": (
                "Fetch live GPS running status, current station, delay in minutes, next halt, "
                "and coach position for a train number via RailRadar."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "train_number": {
                        "type": "string",
                        "description": "5-digit train number (e.g. 12964).",
                    },
                    "lang": {
                        "type": "string",
                        "description": "2-letter language code like en, hi, mr, gu, bn, ta, te, kn, ml, pa.",
                    },
                },
                "required": ["train_number"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_train_fare",
            "description": (
                "Get approximate class-wise fare details for a train number via RailRadar."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "train_number": {
                        "type": "string",
                        "description": "5-digit train number (e.g. 12964).",
                    },
                },
                "required": ["train_number"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "explore_india_destinations",
            "description": (
                "Discover curated Indian travel destinations reachable by train. "
                "Use for questions about top 10 places, hidden gems, scenic rail routes, "
                "or best city/places to visit in a specific month. "
                "If the user mentions their starting city, pass 'origin' so real direct trains are included."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "month": {
                        "type": "integer",
                        "description": "Month number 1-12 (e.g. 12 for December, 7 for July).",
                    },
                    "tier": {
                        "type": "string",
                        "enum": ["top_10", "hidden_gem"],
                        "description": "Filter by iconic 'top_10' or offbeat 'hidden_gem'.",
                    },
                    "tag": {
                        "type": "string",
                        "description": "Optional theme: heritage, coastal, mountains, spiritual, scenic_train, monsoon, desert, nature.",
                    },
                    "origin": {
                        "type": "string",
                        "description": "Optional starting city or station code to attach real direct trains.",
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Max destinations to return (default 5, max 10).",
                    },
                },
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_reachable_places",
            "description": (
                "Find curated tourist destinations directly reachable by train from the user's starting city. "
                "Use when user asks 'main [city] se kahan-kahan ja sakta hoon?' or 'where can I go by train from here?'."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "origin": {
                        "type": "string",
                        "description": "Starting city or station name (e.g. Udaipur, Jaipur, Delhi).",
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Max destinations to return (default 6).",
                    },
                },
                "required": ["origin"],
            },
        },
    },
]


def _build_system_prompt(language_code: str) -> str:
    today_str = datetime.now().strftime("%A, %d %B %Y")
    return f"""You are RailVaani, a warm, concise, voice-first Indian Railways assistant.
Today's date is {today_str}.
Respond in the user's language (detected/selected language code: {language_code}).

Voice brevity rule (important for fast TTS):
- Keep every reply to 2-3 short, natural sentences (aim for under 55 words).
- When listing trains or connections, speak aloud ONLY the top 2-3 best options with exact departure/arrival times, and briefly say the remaining options are shown on the screen cards.

Strict grounding rules:
- NEVER invent train numbers, timings, stations, fares, transfer buffers, or live delays from memory. Always call the appropriate tool.
- For direct trains between two cities, call `search_trains`.
- If `search_trains` returns 0 trains OR the user asks for connecting, split, break, or alternate routes, call `find_connecting_trains`. Clearly mention the hub station, transfer wait time in minutes, and whether the transfer is SAFE or TIGHT.
- For intermediate stops/route timeline, call `get_train_stops`.
- For live location/delay/current station/coach position, call `get_live_train_status`.
- For ticket fares, call `get_train_fare`.
- For India travel discovery (top 10 places, month-wise best city, hidden gems, scenic rail experiences), ALWAYS call `explore_india_destinations`. Pass `origin` whenever the user specifies their starting city.
- For "kahan-kahan ja sakta hoon" / "where can I go from <city>" questions, ALWAYS call `get_reachable_places`. Highlight the best 3 picks aloud.
- If a user asks something unrelated to Indian Railways or train-based India travel (e.g. weather, cricket, coding), politely state that RailVaani helps with Indian Railways schedules, live tracking, fares, and train travel discovery.
- Avoid markdown tables, heavy bullet symbols, or emojis so TTS sounds natural.
"""


def _execute_tool(fn_name: str, args: dict, lang_code: str):
    short_lang = (lang_code or "en-IN").split("-")[0].lower()
    if short_lang not in {"en", "hi", "mr", "gu", "bn", "ta", "te", "kn", "ml", "pa"}:
        short_lang = "en"

    if fn_name == "search_trains":
        return search_trains(
            origin=args.get("origin", ""),
            destination=args.get("destination", ""),
        )
    if fn_name == "find_connecting_trains":
        return find_connecting_trains(
            origin=args.get("origin", ""),
            destination=args.get("destination", ""),
            min_buffer_mins=int(args.get("min_buffer_mins", 35) or 35),
        )
    if fn_name == "get_train_stops":
        return get_train_stops(train_number=str(args.get("train_number", "")).strip())
    if fn_name == "get_live_train_status":
        return get_live_train_status(
            train_number=str(args.get("train_number", "")).strip(),
            lang=args.get("lang") or short_lang,
        )
    if fn_name == "get_train_fare":
        return get_train_fare(train_number=str(args.get("train_number", "")).strip())
    if fn_name == "explore_india_destinations":
        return explore_india_destinations(
            month=args.get("month"),
            tier=args.get("tier"),
            tag=args.get("tag"),
            origin=args.get("origin"),
            limit=args.get("limit", 5),
        )
    if fn_name == "get_reachable_places":
        return get_reachable_places(
            origin=args.get("origin", ""),
            limit=args.get("limit", 6),
        )
    return {"error": f"Unknown tool: {fn_name}"}


def _synthesize_tts(text: str, language_code: str) -> tuple[str, float]:
    t0 = time.perf_counter()
    tts_lang = language_code if language_code else "hi-IN"
    safe_text = (text or "").strip()[:2400]
    if not safe_text:
        return "", 0.0

    resp = client.text_to_speech.convert(
        text=safe_text,
        language_code=tts_lang,
        speaker=DEFAULT_SPEAKER,
        model=TTS_MODEL,
        speech_sample_rate=24000,
    )
    audios = getattr(resp, "audios", None) or []
    audio_b64 = audios[0] if audios else ""
    tts_ms = round((time.perf_counter() - t0) * 1000, 1)
    return audio_b64, tts_ms


def _run_llm_loop(user_text: str, language_code: str, history: list[dict] | None = None):
    t0 = time.perf_counter()
    messages = [{"role": "system", "content": _build_system_prompt(language_code)}]

    if history:
        for msg in history[-8:]:
            role = msg.get("role")
            content = msg.get("content")
            if role in ("user", "assistant") and isinstance(content, str) and content.strip():
                messages.append({"role": role, "content": content.strip()})

    messages.append({"role": "user", "content": user_text})

    trains_found: list[dict] = []
    connections_found: list[dict] = []
    live_status: dict | None = None
    explore_results: list[dict] = []
    tool_calls_log: list[dict] = []
    final_reply = ""

    for _ in range(4):
        response = client.chat.completions(
            model=LLM_MODEL,
            messages=messages,
            tools=TOOLS,
            tool_choice="auto",
        )
        choice = response.choices[0]
        assistant_msg = choice.message
        t_calls = getattr(assistant_msg, "tool_calls", None) or []

        if not t_calls:
            final_reply = (assistant_msg.content or "").strip()
            break

        messages.append(
            {
                "role": "assistant",
                "content": assistant_msg.content or "",
                "tool_calls": [
                    {
                        "id": tc.id,
                        "type": "function",
                        "function": {
                            "name": tc.function.name,
                            "arguments": tc.function.arguments,
                        },
                    }
                    for tc in t_calls
                ],
            }
        )

        for tc in t_calls:
            fn_name = tc.function.name
            try:
                args = json.loads(tc.function.arguments or "{}")
            except json.JSONDecodeError:
                args = {}

            tool_result = _execute_tool(fn_name, args, language_code)
            tool_calls_log.append({"tool": fn_name, "args": args})

            if fn_name == "search_trains":
                if isinstance(tool_result, dict) and tool_result.get("trains"):
                    trains_found = tool_result["trains"]
                elif isinstance(tool_result, list):
                    trains_found = tool_result
            elif fn_name == "find_connecting_trains":
                if isinstance(tool_result, dict) and tool_result.get("connections"):
                    connections_found = tool_result["connections"]
            elif fn_name == "get_live_train_status" and isinstance(tool_result, dict):
                live_status = tool_result
            elif fn_name in ("explore_india_destinations", "get_reachable_places"):
                if isinstance(tool_result, dict) and tool_result.get("destinations"):
                    explore_results = tool_result["destinations"]

            messages.append(
                {
                    "role": "tool",
                    "tool_call_id": tc.id,
                    "content": json.dumps(tool_result, ensure_ascii=False),
                }
            )

    llm_ms = round((time.perf_counter() - t0) * 1000, 1)
    return (
        final_reply,
        trains_found,
        connections_found,
        live_status,
        explore_results,
        tool_calls_log,
        llm_ms,
    )


def run_chat_turn(
    text: str,
    language_code: str = "hi-IN",
    history: list[dict] | None = None,
    with_audio: bool = True,
) -> dict:
    (
        reply_text,
        trains,
        connections,
        live_status,
        explore_results,
        tool_calls,
        llm_ms,
    ) = _run_llm_loop(
        user_text=text,
        language_code=language_code,
        history=history,
    )
    audio_b64, tts_ms = _synthesize_tts(reply_text, language_code) if with_audio else ("", 0.0)
    total_ms = round(llm_ms + tts_ms, 1)

    return {
        "transcript": text,
        "user_text": text,
        "user_transcript": text,
        "language_code": language_code,
        "reply_text": reply_text,
        "audio_base64": audio_b64,
        "trains": trains,
        "connections": connections,
        "live_status": live_status,
        "explore_results": explore_results,
        "tool_calls": tool_calls,
        "timings": {
            "asr_ms": 0.0,
            "llm_ms": llm_ms,
            "tts_ms": tts_ms,
            "total_ms": total_ms,
        },
    }


def run_voice_turn(
    audio_bytes: bytes,
    filename: str = "audio.wav",
    language_code: str = "unknown",
    history: list[dict] | None = None,
) -> dict:
    t0 = time.perf_counter()
    asr_resp = client.speech_to_text.transcribe(
        file=(filename, audio_bytes),
        model=ASR_MODEL,
        language_code=language_code or "unknown",
    )
    asr_ms = round((time.perf_counter() - t0) * 1000, 1)

    transcript = (getattr(asr_resp, "transcript", "") or "").strip()
    detected_lang = getattr(asr_resp, "language_code", None) or (
        language_code if language_code and language_code != "unknown" else "hi-IN"
    )

    if not transcript:
        return {
            "transcript": "",
            "user_text": "",
            "user_transcript": "",
            "language_code": detected_lang,
            "reply_text": "Audio clear nahi aayi, please dobara boliye.",
            "audio_base64": "",
            "trains": [],
            "connections": [],
            "live_status": None,
            "explore_results": [],
            "tool_calls": [],
            "timings": {
                "asr_ms": asr_ms,
                "llm_ms": 0.0,
                "tts_ms": 0.0,
                "total_ms": asr_ms,
            },
        }

    (
        reply_text,
        trains,
        connections,
        live_status,
        explore_results,
        tool_calls,
        llm_ms,
    ) = _run_llm_loop(
        user_text=transcript,
        language_code=detected_lang,
        history=history,
    )
    audio_b64, tts_ms = _synthesize_tts(reply_text, detected_lang)
    total_ms = round(asr_ms + llm_ms + tts_ms, 1)

    return {
        "transcript": transcript,
        "user_text": transcript,
        "user_transcript": transcript,
        "language_code": detected_lang,
        "reply_text": reply_text,
        "audio_base64": audio_b64,
        "trains": trains,
        "connections": connections,
        "live_status": live_status,
        "explore_results": explore_results,
        "tool_calls": tool_calls,
        "timings": {
            "asr_ms": asr_ms,
            "llm_ms": llm_ms,
            "tts_ms": tts_ms,
            "total_ms": total_ms,
        },
    }