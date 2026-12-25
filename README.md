# RailVaani

**A zero-UI, multilingual Indian-language voice agent for Indian Railways — paired with a RailRadar-style live route map and ordered stop timeline.**

Speak naturally in Hindi, Hinglish, Tamil, English, or any supported Indian language (*"Hello मुझे Delhi से Mumbai जाना है।"*). No dropdowns, no station codes, no hallucinated train numbers. RailVaani resolves real schedules from an indexed **416,637-stop SQLite database** via **Sarvam 105B** tool calling, plots the route immediately on a dark **OpenStreetMap + Leaflet** map, and speaks the answer back with **Bulbul v4**.

Built solo by **Prince Singh Rao** (`prince29-dev`) for the **Sarvam AI Year-End Hackathon 2026** *(Track: Stop Procrastinating)*.

---

## Three Rules RailVaani Follows

1. **Models never guess schedules.** Every train number, departure, arrival, running day, and halt comes deterministically from SQLite via tool calls (`search_trains`, `get_train_stops`) — never from LLM memory.
2. **Zero language dropdown required.** `Saaras v4` auto-detects the caller's language and handles code-mixed speech (e.g., Hinglish) in a single turn.
3. **Every millisecond is measured.** Every assistant reply surfaces live stage-by-stage telemetry (`ASR ms · LLM ms · TTS ms · Total ms`) so latency is visible and auditable.

---

## What It Does Today

### Voice-First Journey Concierge
- Speak directly in the browser (`MediaRecorder`, auto-capped at 25s to respect Saaras sync REST limits) or type in any language.
- Supports **multi-turn conversation memory** (last 8 messages passed to `Sarvam 105B` on both text and voice turns) for natural follow-ups like *"Pehli wali train ke stops batao"*.
- Persists chats, selected language, and last viewed train route locally in the browser (`localStorage`), skipping heavy audio blobs to stay within storage limits.
- Includes **4 one-click "Try this one" sample cards** so anyone can test RailVaani in one click without a microphone.

### RailRadar Route Workspace
- Auto-plots the selected train's full route polyline across India using real station coordinates (`lat`, `lon`) on dark-filtered **OpenStreetMap + Leaflet** tiles (zero Google Maps API key or billing lock-in).
- Interactive **Ordered Stop Timeline** showing arrival, departure, journey day, and state for every halt, deduplicated and ordered by `(journey_day, sequence)`.
- Every station marker popup includes a one-click **Open in Google Maps** deep link (no API key required).
- Clicking any returned train card instantly swaps the route map and stop timeline.

### Smart City Resolution
- Saying *"Delhi"* automatically resolves across major terminals (`NDLS`, `DEE`, `NZM`, `DLI`, `ANVT`). Saying *"Mumbai"* checks `MMCT`, `BCT`, `BDTS`, `CSMT`, `LTT`, and `DDR`.

---

## Architecture

```text
Browser (Next.js 15 · TypeScript · Tailwind · Leaflet)
  │  Mic (WebM ≤25s) or Text + last 8 turns history
  ▼
FastAPI Backend (`backend/main.py`)
  ├── [1] Saaras v4 (`saaras:v4`, mode="codemix")
  │       Auto language detection + Hinglish/Indic ASR ──────────► asr_ms
  │
  ├── [2] Sarvam 105B (`sarvam-105b-conversations`)
  │       Tool-calling loop (MAX_STEPS = 4)
  │         ├── search_trains(origin, destination, day)
  │         └── get_train_stops(train_number)
  │                   │
  │                   ▼
  │       Indexed SQLite DB (`railvaani.db` · 31.86 MB)
  │       8,990 stations · 5,208 trains · 416,637 ordered stops
  │       Indexes: idx_stops_station, idx_stops_train, idx_stations_name ──► llm_ms
  │
  └── [3] Bulbul v4 (`bulbul:v4-flash`, 24 kHz WAV)
          Natural Indian prosody speech synthesis ───────────────► tts_ms
  │
  ▼
JSON Response → Audio playback + Train cards + Latency badge + RailRadar route auto-plot
Verified Real Runs & Measured LatencyQuery ModeInputGrounded Trains ReturnedMeasured LatencyVoice (Hinglish)"Hello मुझे Delhi से Mumbai जाना है।" (hi-IN auto-detected)12952 Mumbai Rajdhani, 12172, 12138 Punjab Mail, 12904 Golden Temple Mail, 12215, 19024, 12910ASR: 1016.4 ms · LLM: 1348.7 ms · TTS: 1783.8 ms · Total: 4148.9 msText (Hinglish)"Udaipur se Delhi jaane ke liye raat ki kaunsi train hai?"12982 Chetak Express (17:20 → 05:10), 12964 Mewar Express (18:15 → 06:30)LLM: 1159.7 ms · TTS: 1891.0 ms · Total: 3050.7 ms


Product	Model	Where It Runs	Role																						
Saaras	saaras:v4	backend/services/agent_pipeline.py	Auto language detection & code-mixed speech-to-text																						
Sarvam 105B	sarvam-105b-conversations	backend/services/agent_pipeline.py	Intent extraction, tool calling & grounded conversational replies																						
Bulbul	bulbul:v4-flash	backend/services/agent_pipeline.py	Natural 24 kHz Indian-language spoken responses																						
Planned Additions (Next Sprint Days)
Sarvam Prism: ~44 ms calibrated intent router displayed inside the telemetry bar

Document AI (Sarvam Vision): Upload IRCTC e-ticket PDF/screenshot to extract train details and plot the journey directly on RailRadar

Mayura / Sarvam Translate: Full UI label localization across all 10+ Indian languages

Indian Languages Supported (11)
hi-IN हिन्दी · en-IN English · bn-IN বাংলা · ta-IN தமிழ் · te-IN తెలుగు · mr-IN मराठी · gu-IN ગુજરાતી · kn-IN ಕನ್ನಡ · ml-IN മലയാളം · pa-IN ਪੰਜਾਬੀ · od-IN ଓଡ଼ିଆ

Local Setup
Prerequisites
Python 3.10+

Node.js 18+

A Sarvam AI API key from indus.sarvam.ai


Clone & Install Backend
git clone [https://github.com/prince29-dev/Railvaani.git](https://github.com/prince29-dev/Railvaani.git)
cd Railvaani

python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\activate
# Mac / Linux:
source .venv/bin/activate

pip install -r backend/requirements.txt
