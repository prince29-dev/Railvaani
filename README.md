# RailVaani

**A zero-UI, multilingual Indian-language voice agent for Indian Railways — combining real-time RailRadar GPS tracking, an indexed 416,637-stop schedule database, and a dark-mode RailRadar route workspace.**

Speak naturally in Hindi, Hinglish, Tamil, English, or any supported Indian language (*"12964 मेवाड़ एक्सप्रेस अभी कहाँ है और कितनी लेट है?"* or *"Hello मुझे Delhi से Mumbai जाना है।"*). No English-only dropdowns, no cryptic station codes, and zero hallucinated train schedules. RailVaani routes every request through **Sarvam AI** (`Saaras v4` + `Sarvam 105B` + `Bulbul v4`), executes deterministic SQL or live **RailRadar API** tool calls, plots the train's path on a glowing **OpenStreetMap + Leaflet** map, and speaks the answer back in natural Indian prosody.

Built solo by **Prince Singh Rao** (`prince29-dev`) for the **Sarvam AI Year-End Hackathon 2026** *(Track: Stop Procrastinating)*.

---

## Table of Contents

1. [Overview & Motivation](#overview--motivation)
2. [Problem Statement](#problem-statement)
3. [Vision & Goal](#vision--goal)
4. [Three Engineering Rules](#three-engineering-rules)
5. [Core Features](#core-features)
6. [System Architecture](#system-architecture)
7. [Request Lifecycle (End-to-End Flow)](#request-lifecycle-end-to-end-flow)
8. [Sarvam AI Integration](#sarvam-ai-integration)
9. [RailRadar Live API Integration](#railradar-live-api-integration)
10. [Database Schema & Performance](#database-schema--performance)
11. [Tool-Calling Reference](#tool-calling-reference)
12. [Backend REST API Reference](#backend-rest-api-reference)
13. [Verified Real Runs & Measured Latency](#verified-real-runs--measured-latency)
14. [Supported Indian Languages](#supported-indian-languages)
15. [Frontend UI & Map Engineering](#frontend-ui--map-engineering)
16. [Memory Design (Short-Term & Long-Term)](#memory-design-short-term--long-term)
17. [Repository Structure](#repository-structure)
18. [Prerequisites & Local Setup](#prerequisites--local-setup)
19. [Environment Variables Reference](#environment-variables-reference)
20. [Testing & Verification Commands](#testing--verification-commands)
21. [Deployment Guide (Render + Vercel)](#deployment-guide-render--vercel)
22. [Credit, Quota & Rate-Limit Guardrails](#credit-quota--rate-limit-guardrails)
23. [Privacy & Security Notes](#privacy--security-notes)
24. [Honest Limitations](#honest-limitations)
25. [Troubleshooting](#troubleshooting)
26. [Hackathon Sprint Progress](#hackathon-sprint-progress)
27. [Planned Next Iterations](#planned-next-iterations)
28. [Credits & Data Sources](#credits--data-sources)

---

## Overview & Motivation

Indian Railways moves tens of millions of passengers every day across thousands of stations, yet planning a simple train journey online still feels built for English-first power users. Passengers have to navigate dense dropdown menus, know terminal codes (`NDLS` vs `NZM` vs `DEE` vs `ANVT`), compare overnight arrival days, and jump between multiple apps to check live delays or fares.

At the same time, general-purpose AI chatbots cannot be trusted with railway planning. Without grounded tools, language models routinely invent train numbers, mix up departure times, confuse weekdays across years, or fail silently on Hinglish code-mixed speech.

**RailVaani** bridges that gap by pairing a **voice-first Indian-language AI agent** with a **deterministic SQL schedule engine**, **live RailRadar GPS tracking**, and a **clean dark-mode route visualization workspace**.

---

## Problem Statement

Everyday Indian railway commuters — especially non-English speakers, elders, students, and Tier-2/3 travelers — face four recurring friction points:

1. **Language barrier:** Major booking portals assume fluency in English forms and menus.
2. **Station-code burden:** Searching *"Delhi"* or *"Mumbai"* requires knowing which terminal serves a given train (`UDZ` → `NZM` for Mewar Express, `UDZ` → `DEE` for Chetak Express).
3. **Fragmented information:** Static schedules, route maps, ordered intermediate halts, live delays, and fares usually live across separate views.
4. **LLM hallucinations:** Plain chat wrappers fabricate train numbers, arrival times, and running statuses instead of querying verified sources.

---

## Vision & Goal

- **Vision:** Make everyday railway planning in India as effortless as asking a knowledgeable station helpdesk in your own language — by voice or text — with immediate visual verification on a map.
- **Goal:** Ship a fast, reliable, deployed full-stack voice agent where:
  - Zero train numbers, timings, or live statuses are ever guessed by the LLM.
  - Users never need to pick a language dropdown before speaking.
  - Every turn reports exact per-stage latency (`ASR ms`, `LLM ms`, `TTS ms`, `Total ms`).
  - Both static schedules and live GPS telemetry live inside one unified, low-latency workspace.

---

## Three Engineering Rules

1. **Models never guess schedules or delays.**
   Every train number, departure, arrival, running day, halt, live location, and delay is retrieved deterministically from either the local SQLite database (`railvaani.db`) or the live RailRadar REST API via explicit tool calls — never from LLM memory.
2. **Zero language dropdown required.**
   `Saaras v4` automatically detects the caller's spoken language and transcribes code-mixed speech (e.g., Hinglish) in a single pass with `mode="codemix"`.
3. **Every millisecond is measured.**
   Backend timers wrap each stage using `time.perf_counter()` and return `asr_ms`, `llm_ms`, `tts_ms`, and `total_ms` on every assistant turn so real-world voice performance stays transparent and auditable.

---

## Core Features

### 1. Real-Time Hybrid Rail Engine
- **Fast local schedule DB (`backend/data/railvaani.db`, 31.86 MB):** Built from ~100 MB of open Indian Railways JSON into an indexed SQLite database holding **8,990 stations**, **5,208 trains**, and **416,637 ordered stops**.
- **Live RailRadar GPS enrichment:** Fetches real-time running status, current station, previous/next halt, delay in minutes, average speed, coach composition, and ticket fare data from `https://api.railradar.in`.
- **Smart 60-second in-memory cache:** Protects the free RailRadar quota (500 requests/month, 30 requests/minute) during repeated lookups and live demos.
- **Multi-terminal city alias resolution:** Saying *"Delhi"* searches `NDLS`, `DEE`, `NZM`, `DLI`, and `ANVT`; saying *"Mumbai"* searches `MMCT`, `BCT`, `BDTS`, `CSMT`, `LTT`, and `DDR`.

### 2. Voice-First Conversational Interface
- **Browser microphone capture (`MediaRecorder`):** Captures WebM audio directly in the browser and auto-stops at **25 seconds** to stay safely inside Saaras's 30-second synchronous REST limit.
- **Spoken replies in 24 kHz WAV:** `Bulbul v4` returns base64-encoded audio played directly in-browser via `data:audio/wav;base64,...` — no external blob bucket required.
- **Instant replay button:** Every assistant reply includes a **Play voice** button so users can re-listen to timings without re-calling the API.
- **Dynamic date awareness:** Injects today's exact weekday, day, month, and year into the system prompt on every turn so relative dates (*"28 December"*, *"kal"*) resolve accurately instead of defaulting to outdated training years.
- **Four one-click hero scenarios:**
  - **12964 Live Status** — Real-time location and delay check in Hindi.
  - **Udaipur → Delhi** — Overnight trains from `UDZ`.
  - **Bhopal → Bengaluru** — Multi-day Rajdhani & Superfast options.
  - **Chennai → Bengaluru** — Native Tamil (`ta-IN`) query demo.

### 3. RailRadar Dark Route Workspace
- **Zero-key dark OpenStreetMap + Leaflet map:** Uses free OpenStreetMap tiles styled with a dark-mode CSS filter — no Google Maps billing account, domain whitelisting, or watermark issues.
- **India bounding-box data hygiene:** Drops corrupted `(0.0, 0.0)` "Null Island" coordinates (`6 ≤ lat ≤ 38`, `68 ≤ lon ≤ 98`) before drawing polylines or fitting map bounds.
- **Double-layer neon polyline:** Renders a wide soft emerald glow underneath a crisp inner route line for clear visual contrast against dark tiles.
- **Sparse, clean markers with deep links:** Plots start (emerald), midpoint, destination (amber), and evenly spaced intermediate stations; every marker popup includes a free **Open in Google Maps** deep link (`https://www.google.com/maps?q={lat},{lon}`).
- **Permanent station pill labels:** Displays crisp dark tooltip badges on origin, midpoint, and destination stations.
- **Pulsing `LIVE` radar beacon:** Animates a glowing radar ring directly on the train's live reported station when RailRadar telemetry is active, accompanied by a compact `LIVE · +delay · Next halt` overlay banner.
- **Ordered Stop Timeline:** Deduplicates repeated station codes, sorts stops strictly by `(journey_day, sequence)`, renders `START` / `END` badges, and highlights the train's active live halt.

---

## System Architecture

```text
┌──────────────────────────────────────────────────────────────────────┐
│  Browser Client (Next.js 15 · React · TypeScript · Tailwind · Leaflet)│
│                                                                      │
│  [Left Sidebar]        [Center Voice Chat]       [Right RailRadar]   │
│  • Brand & New Chat    • Bot & User avatars      • Route header pill │
│  • 11 Language chips   • Audio playback          • Dark OSM map      │
│  • Hybrid DB status    • Latency badge (ms)      • Neon polyline     │
│  • Profile card        • Train result cards      • Pulsing LIVE dot  │
│                        • 25s Mic + Text bar      • Stop timeline     │
└────────────────────────────────┬─────────────────────────────────────┘
                                 │ HTTP (JSON / Multipart WebM + history)
                                 ▼
┌──────────────────────────────────────────────────────────────────────┐
│  FastAPI Backend (backend/main.py)                                   │
│                                                                      │
│  Endpoints:                                                          │
│  • GET  /health                                                      │
│  • POST /api/chat-turn                                               │
│  • POST /api/voice-turn                                              │
│  • GET  /api/train/{train_number}/route                              │
└────────────────────────────────┬─────────────────────────────────────┘
                                 │
                                 ▼
┌──────────────────────────────────────────────────────────────────────┐
│  Agent Pipeline (backend/services/agent_pipeline.py)                 │
│                                                                      │
│  [1] Saaras v4 (ASR)       ──► transcript + auto lang_code + asr_ms  │
│  [2] Sarvam 105B (LLM)     ──► MAX_STEPS = 4 tool-calling loop       │
│        ├── search_trains()          ──► SQLite (railvaani.db)        │
│        ├── get_train_stops()        ──► SQLite (railvaani.db)        │
│        ├── get_live_train_status()  ──► RailRadar /live (60s cache)  │
│        └── get_train_fare()         ──► RailRadar /fare (60s cache)  │
│  [3] Bulbul v4 (TTS)       ──► 24 kHz base64 WAV + tts_ms            │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Request Lifecycle (End-to-End Flow)

1. **Input capture:** User either speaks into the browser microphone (recorded as `voice.webm`, auto-stopped at 25 seconds) or types / clicks a sample prompt.
2. **History packaging:** Frontend sends the last 8 conversation turns (`role`, `content`) alongside the message or audio blob.
3. **Speech-to-text (voice turns only):** FastAPI passes raw audio bytes to `saaras:v4` with `mode="codemix"` and no forced `language_code`, letting Saaras detect the language automatically and measure `asr_ms`.
4. **System prompt assembly:** Backend injects today's exact date (`%A, %d %B %Y`) and appends the recent history window.
5. **Tool-calling loop (`MAX_STEPS = 4`):** `sarvam-105b-conversations` inspects the query and emits structured tool calls (`search_trains`, `get_train_stops`, `get_live_train_status`, or `get_train_fare`).
6. **Deterministic execution:** Python runs the requested SQLite query or cached RailRadar HTTP call and feeds compact JSON back to the model with `role="tool"`.
7. **Grounded response generation:** Model writes a short, spoken-friendly reply (2–3 concise sentences) in the user's language using only retrieved facts.
8. **Speech synthesis:** `bulbul:v4-flash` converts the reply into 24 kHz WAV base64 audio and records `tts_ms`.
9. **Client rendering & map sync:** Frontend appends the message, renders clickable train cards (`★ Best Choice` highlighted on the top card), plays the audio, shows the latency badge, and automatically fetches `/api/train/{number}/route` to draw the glowing route and live pulsing marker on the right-hand RailRadar panel.

---

## Sarvam AI Integration

Every AI stage in RailVaani uses Sarvam AI directly through the official `sarvamai` Python SDK (`>=0.1.50`) — no heavy wrapper frameworks hiding the control flow.

| Product | Model ID | File | Purpose |
| :--- | :--- | :--- | :--- |
| **Saaras** | `saaras:v4` | `backend/services/agent_pipeline.py` | Auto language detection & Hinglish/Indic speech-to-text (`mode="codemix"`) |
| **Sarvam 105B** | `sarvam-105b-conversations` | `backend/services/agent_pipeline.py` | Low-latency dialogue, intent extraction, 4-tool routing & grounded replies |
| **Bulbul** | `bulbul:v4-flash` | `backend/services/agent_pipeline.py` | Expressive 24 kHz Indian-language text-to-speech (`speaker="shubh_enhi_ads"`) |

### Why `sarvam-105b-conversations`?
Voice agents feel broken when reasoning latency drags out. `sarvam-105b-conversations` disables heavy chain-of-thought overhead by default and is tuned specifically for real-time tool calling and concise spoken turns, keeping observed LLM latency between **244 ms and 1,349 ms** across tested queries.

### Why `saaras:v4` with `mode="codemix"`?
Indian commuters rarely speak pure textbook Hindi or pure English. Phrases like *"Hello मुझे Delhi से Mumbai जाना है।"* or *"12964 मेवाड़ एक्सप्रेस कितनी late है?"* preserve both scripts cleanly in `codemix` mode, giving both the LLM and TTS natural inputs.

---

## RailRadar Live API Integration

Live tracking and fare lookup are isolated inside `backend/services/railradar_client.py`:

- **Base URL:** `https://api.railradar.in`
- **Authentication:** `Authorization: Bearer <RAILRADAR_API_KEY>` (read strictly from `backend/.env` on the server; never exposed to the browser)
- **Active endpoints:**
  - `GET /v1/trains/{number}/live?haltsOnly=true&includeCoordinates=true&lang={lang}`
  - `GET /v1/trains/{number}/fare`
- **Supported `lang` codes passed to RailRadar:** `en`, `hi`, `mr`, `gu`, `bn`, `ta`, `te`, `kn`, `ml`, `pa`
- **Response summarization:** `_live_status_tool()` extracts only high-signal fields (`trainNumber`, `trainName`, `status`, `isLive`, `trackingMode`, `lastUpdatedAt`, `delayMinutes`, `currentStation`, `currentStationCode`, `currentStatus`, `previousHalt`, `nextHalt`, `nextHaltCode`, `distanceKm`, `avgSpeedKmh`, `coachPosition`) so large stop payloads never inflate LLM latency or token usage.
- **Error mapping:** Cleanly handles HTTP `404` (live data unavailable), `422` (train not running on requested date), `429` (rate limit reached), and network timeouts.

---

## Database Schema & Performance

`backend/scripts/build_db.py` converts raw `stations.json` and `trains.json` into `backend/data/railvaani.db` (**31.86 MB**, built using `executemany` inside a single transaction).

| Table | Row Count | Columns |
| :--- | ---: | :--- |
| `stations` | **8,990** | `code (PK)`, `name`, `state`, `zone`, `lat`, `lon` |
| `trains` | **5,208** | `train_number (PK)`, `train_name`, `type`, `source_code`, `dest_code`, `distance_km`, `running_days` |
| `stops` | **416,637** | `id (PK)`, `train_number`, `sequence`, `station_code`, `station_name`, `arrival_time`, `departure_time`, `journey_day`, `distance` |

### Indexes
```sql
CREATE INDEX idx_stops_station ON stops(station_code);
CREATE INDEX idx_stops_train ON stops(train_number);
CREATE INDEX idx_stations_name ON stations(name);
```

Without these indexes, self-joining `stops` across 416,637 rows triggers full-table scans. With indexing, `search_trains()` joins `stops s1` and `stops s2` on `s1.train_number = s2.train_number AND s1.sequence < s2.sequence` in milliseconds.

---

## Tool-Calling Reference

| Tool Name | Backing Source | Required Params | Optional Params | Returns |
| :--- | :--- | :--- | :--- | :--- |
| `search_trains` | Local SQLite | `origin`, `destination` | `day` (`MON`..`SUN`), `limit` | Matching trains, codes, departure, arrival, days, distance |
| `get_train_stops` | Local SQLite | `train_number` | — | Train metadata + full ordered halt list |
| `get_live_train_status` | RailRadar API (60s cache) | `train_number` | `lang` (`hi`, `en`, etc.) | Live status, delay, current/prev/next halt, speed, coach position |
| `get_train_fare` | RailRadar API (60s cache) | `train_number` | — | Ticket fare payload from RailRadar |

---

## Backend REST API Reference

Interactive Swagger documentation is available locally at **`http://localhost:8000/docs`**.

### `GET /health`
Returns service readiness and active Sarvam models.
```json
{
  "status": "ok",
  "products": ["saaras:v4", "sarvam-105b-conversations", "bulbul:v4-flash"]
}
```

### `POST /api/chat-turn`
Processes a typed query with optional short-term conversation history.
- **Request JSON:**
  ```json
  {
    "message": "Udaipur se Delhi jaane ke liye raat ki kaunsi train hai?",
    "language_code": "hi-IN",
    "history": [
      { "role": "user", "content": "..." },
      { "role": "assistant", "content": "..." }
    ]
  }
  ```
- **Response JSON:**
  ```json
  {
    "user_transcript": "...",
    "detected_language": "hi-IN",
    "reply_text": "...",
    "trains": [],
    "live_status": null,
    "audio_base64": "...",
    "latency": { "llm_ms": 1159.7, "tts_ms": 1891.0, "total_ms": 3050.7 }
  }
  ```

### `POST /api/voice-turn`
Processes a recorded browser audio clip (`multipart/form-data`).
- **Form fields:**
  - `file`: audio blob (`.webm`, `.wav`, `.mp3`, etc. — ≤30s)
  - `history`: JSON-encoded array of previous turns (default `"[]"`)
- **Response JSON:** Same schema as `/api/chat-turn`, with `asr_ms` added inside `latency`.

### `GET /api/train/{train_number}/route`
Returns train metadata and deduplicated ordered stops joined with station coordinates (`lat`, `lon`, `state`) for Leaflet map rendering.
- **Ordering:** `ORDER BY s.journey_day ASC, CAST(s.sequence AS INTEGER) ASC`
- **404 behavior:** Returns `{"detail": "Train not found"}` when a train number is missing.

---

## Verified Real Runs & Measured Latency

All figures below come directly from verified local runs of RailVaani:

| Run Type | Input | Verified Output | Latency Breakdown |
| :--- | :--- | :--- | :--- |
| **RailRadar Live GPS** | `GET /v1/trains/12964/live?lang=hi` | `12964 मेवाड़ एक्सप्रेस` · departed `BSJ` (भोपालसागर), next `KIN` (कपासन), **+8 min delay**, avg speed `60.1 km/h`, max speed `103.2 km/h`, 23-coach layout | Real-time feed (`2026-12-25T19:42:34+05:30`, 60s cache) |
| **Voice (Hinglish)** | *"Hello मुझे Delhi से Mumbai जाना है।"* (`hi-IN` auto-detected) | `12952` Mumbai Rajdhani, `12172`, `12138` Punjab Mail, `12904` Golden Temple Mail, `12215`, `19024`, `12910` | **ASR:** 1016.4 ms · **LLM:** 1348.7 ms · **TTS:** 1783.8 ms · **Total:** **4148.9 ms** |
| **Voice (Multi-turn Follow-up)** | *"मुझे 28 December को दिल्ली जाना है।"* | `12964` Mewar Express (`18:15 → 06:30`) & `12982` Chetak Express (`17:20 → 05:10`) | **ASR:** 818.4 ms · **LLM:** 337.0 ms · **TTS:** 2205.1 ms · **Total:** **3360.5 ms** |
| **Voice (Out-of-scope Guardrail)** | *"28 December को मौसम कैसा है?"* | Polite railway-only scope refusal (does not hallucinate weather) | **ASR:** 709.7 ms · **LLM:** 244.5 ms · **TTS:** 1063.6 ms · **Total:** **2017.8 ms** |
| **Text (Hinglish)** | *"Udaipur se Delhi jaane ke liye raat ki kaunsi train hai?"* | `12982` Chetak Express & `12964` Mewar Express | **LLM:** 1159.7 ms · **TTS:** 1891.0 ms · **Total:** **3050.7 ms** |

---

## Supported Indian Languages

RailVaani surfaces quick-selection pills for **11 languages** in the left sidebar and auto-detects spoken input via `Saaras v4`:

| Language | BCP-47 Code | Native Label | Voice Input (`Saaras v4`) | Voice Output (`Bulbul v4`) |
| :--- | :--- | :--- | :---: | :---: |
| Hindi | `hi-IN` | हिन्दी | Yes | Yes |
| English (India) | `en-IN` | English | Yes | Yes |
| Bengali | `bn-IN` | বাংলা | Yes | Yes |
| Tamil | `ta-IN` | தமிழ் | Yes | Yes |
| Telugu | `te-IN` | తెలుగు | Yes | Yes |
| Marathi | `mr-IN` | मराठी | Yes | Yes |
| Gujarati | `gu-IN` | ગુજરાતી | Yes | Yes |
| Kannada | `kn-IN` | ಕನ್ನಡ | Yes | Yes |
| Malayalam | `ml-IN` | മലയാളം | Yes | Yes |
| Punjabi | `pa-IN` | ਪੰਜਾਬੀ | Yes | Yes |
| Odia | `od-IN` | ଓଡ଼ିଆ | Yes | Yes |

---

## Frontend UI & Map Engineering

- **Framework:** Next.js 15 (App Router), TypeScript, Tailwind CSS v4, `lucide-react`.
- **Theme:** Deep dark emerald command-center aesthetic (`#060a0d` base, `#10b981` / `#34d399` active accents, `#f59e0b` destination markers, monospace timings).
- **Dynamic SSR bypass:** `RouteMap` loads via `next/dynamic(..., { ssr: false })` because Leaflet depends on the browser `window` object.
- **Coordinate validation:** Every stop passes `6 ≤ lat ≤ 38` and `68 ≤ lon ≤ 98` before plotting, preventing invalid `(0.0, 0.0)` Null Island lines stretching outside India.
- **Visual decluttering:** Trains with 100–275+ stops only place circle markers at start, midpoint, end, and evenly spaced intervals (`step = Math.ceil(valid.length / 10)` when `valid.length > 20`) so markers never bury the glowing route line.
- **Live radar beacon:** Uses a custom CSS `@keyframes railPulse` `L.divIcon` anchored to the active station returned by RailRadar.
- **Color-coded train type badges:** Visually distinguishes `Raj`, `Drnt`, `GR`, `SF`, and `Exp` trains with a `★ Best Choice` highlight on the top recommendation.

---

## Memory Design (Short-Term & Long-Term)

1. **Short-term conversational memory:**
   - The client maintains the active chat thread in React state and sends `messages.slice(-8)` (`role`, `content`) on every `/api/chat-turn` and `/api/voice-turn` request.
   - Keeping the window capped at 8 turns avoids unbounded token growth and preserves low LLM latency.
2. **Long-term browser persistence (`localStorage`):**
   - Key: `railvaani_chat_v1`
   - Persists `messages`, `language`, and `selectedTrain` across page refreshes.
   - Automatically strips heavy `audioBase64` payloads before serialization so the app never exhausts the browser's ~5 MB `localStorage` quota.
   - Automatically re-fetches `/api/train/{selectedTrain}/route` on reload so the RailRadar map restores immediately.

---

## Repository Structure

```text
Railvaani/
├── .gitignore                       # Excludes .venv/, .env, backend/data/raw/, test_reply.wav, node_modules/
├── README.md                        # Complete project documentation
├── backend/
│   ├── .env                         # Local API secrets (NOT committed)
│   ├── main.py                      # FastAPI server & REST endpoints
│   ├── requirements.txt             # Python dependencies
│   ├── data/
│   │   ├── raw/                     # Raw stations.json & trains.json (NOT committed)
│   │   └── railvaani.db             # 31.86 MB indexed SQLite DB (8,990 stations, 5,208 trains, 416,637 stops)
│   ├── scripts/
│   │   └── build_db.py              # ETL script: raw JSON -> indexed SQLite
│   └── services/
│       ├── agent_pipeline.py        # Saaras v4 + Sarvam 105B (4 tools) + Bulbul v4 + latency timers
│       ├── railradar_client.py      # Cached RailRadar live status & fare API client
│       └── train_tools.py           # Deterministic SQL route search, city aliases & stop lookup
└── frontend/
    ├── .env.local                   # Local NEXT_PUBLIC_API_URL (NOT committed)
    ├── package.json
    └── src/
        ├── app/
        │   ├── globals.css          # Dark OSM tile filter, radar pulse animation & tooltip styles
        │   └── page.tsx             # Split Voice Chat + RailRadar workspace
        └── components/
            ├── RouteMap.tsx         # Leaflet neon map, India bbox filter & pulsing LIVE beacon
            └── StopTimeline.tsx     # Ordered vertical stop strip with live halt highlight
```

---

## Prerequisites & Local Setup

### Requirements
- **Python** 3.10+
- **Node.js** 18+
- **Sarvam AI API key** from [indus.sarvam.ai](https://indus.sarvam.ai/)
- **RailRadar API key** from [railradar.in/docs](https://railradar.in/docs) *(free tier: 500 req/month; static SQLite features work without it)*

### Step 1: Clone & Set Up Python Environment
```powershell
git clone https://github.com/prince29-dev/Railvaani.git
cd Railvaani

python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\activate
# Mac / Linux:
source .venv/bin/activate

pip install -r backend/requirements.txt
```

### Step 2: Configure Backend Secrets
Create `backend/.env` (UTF-8, no spaces around `=`, no quotes):
```env
SARVAM_API_KEY=your_sarvam_api_key_here
RAILRADAR_API_KEY=your_railradar_api_key_here
FRONTEND_ORIGIN=http://localhost:3000
```

### Step 3: Build SQLite Database *(skip if `railvaani.db` already exists)*
Download `stations.json` and `trains.json` from [prasenjit-27/Indian-Railway-Data](https://github.com/prasenjit-27/Indian-Railway-Data) into `backend/data/raw/`, then run:
```powershell
python backend\scripts\build_db.py
```

Expected output:
```text
Stations: 8990
Trains:   5208
Stops:    416637
DB size:  31.86 MB
```

### Step 4: Start Backend Server (Terminal 1)
```powershell
cd backend
uvicorn main:app --reload
```
Verify Swagger UI at **`http://localhost:8000/docs`**.

### Step 5: Start Frontend Server (Terminal 2)
```powershell
cd frontend
npm install
# Create frontend/.env.local with:
# NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev
```
Open **`http://localhost:3000`**.

---

## Environment Variables Reference

| File | Variable | Required | Default | Purpose |
| :--- | :--- | :---: | :--- | :--- |
| `backend/.env` | `SARVAM_API_KEY` | Yes | — | Authenticates `Saaras v4`, `Sarvam 105B`, and `Bulbul v4` |
| `backend/.env` | `RAILRADAR_API_KEY` | Optional | `""` | Authenticates live tracking & fare calls to `api.railradar.in` |
| `backend/.env` | `FRONTEND_ORIGIN` | Optional | `http://localhost:3000` | Allowed CORS origin for FastAPI |
| `frontend/.env.local` | `NEXT_PUBLIC_API_URL` | Optional | `http://localhost:8000` | Base URL of the deployed or local FastAPI backend |

---

## Testing & Verification Commands

### Test Local SQL Route Lookup
```powershell
python backend\services\train_tools.py
```

### Test Live RailRadar Client (uses 1 cached request)
```powershell
cd backend
python services\railradar_client.py
```

### Test Full Sarvam Tool-Calling + TTS Pipeline
```powershell
cd C:\Users\hp\Railvaani
$env:PYTHONPATH="backend"; python backend\services\agent_pipeline.py
```

### Check `dotenv` Key Loading Without Printing Secrets
```powershell
python -c "from dotenv import load_dotenv; import os; load_dotenv('backend/.env'); k=os.getenv('SARVAM_API_KEY',''); print('Loaded length:', len(k), 'starts with:', k[:3])"
```

### Verify Station Coordinate Coverage for Any Train
```powershell
python -c "import sqlite3; c=sqlite3.connect('backend/data/railvaani.db'); print(c.execute('SELECT COUNT(*), COUNT(st.lat) FROM stops s LEFT JOIN stations st ON s.station_code=st.code WHERE s.train_number=\"12982\"').fetchone())"
```

---

## Deployment Guide (Render + Vercel)

### Backend on Render (or Railway)
1. Create a new Web Service pointing to your GitHub repo.
2. Set **Root Directory** to `backend`.
3. **Build Command:** `pip install -r requirements.txt`
4. **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Add environment variables:
   - `SARVAM_API_KEY`
   - `RAILRADAR_API_KEY`
   - `FRONTEND_ORIGIN=https://<your-vercel-app>.vercel.app`

### Frontend on Vercel
1. Import `https://github.com/prince29-dev/Railvaani` at Vercel.
2. Set **Root Directory** to `frontend`.
3. Add environment variable:
   - `NEXT_PUBLIC_API_URL=https://<your-render-backend-url>`
4. Deploy and test a voice turn, a sample route card, and `12964 Live Status` on the public URL.

---

## Credit, Quota & Rate-Limit Guardrails

- **RailRadar 60-second in-memory cache:** Prevents repeated demo clicks on the same train from draining the 500 req/month free quota.
- **SQLite handles all static searches:** Multi-city train searches and ordered stop lists cost **zero** external API calls.
- **25-second mic auto-stop:** Prevents oversized uploads that fail Saaras's 30-second synchronous endpoint limit.
- **Compact LLM tool payloads:** `_live_status_tool()` trims massive live stop arrays down to 16 key fields before passing them to `Sarvam 105B`.
- **8-turn history cap:** Prevents unbounded prompt growth across long sessions.

---

## Privacy & Security Notes

- **Secrets stay server-side:** Both `SARVAM_API_KEY` and `RAILRADAR_API_KEY` live strictly in `backend/.env` (git-ignored) and are never shipped to client-side JavaScript.
- **No persistent audio storage:** Recorded voice clips are processed in memory and forwarded to Sarvam for transcription — never saved to server disk.
- **Client-side chat history:** Conversation logs stay solely inside the user's browser `localStorage`.
- **Not affiliated with Indian Railways:** RailVaani is an independent hackathon project and is not affiliated with Indian Railways, IRCTC, or CRIS.

---

## Honest Limitations

- **No ticket booking:** RailVaani is an intelligent journey discovery, live status, and fare assistant — it does not process IRCTC bookings or payments.
- **Static base schedule dataset:** Route timetables and distances reflect the MIT-licensed open dataset; always confirm final schedules on official IRCTC/NTES channels before traveling.
- **Distance field edge case:** Certain raw stop rows in the open dataset omit per-stop cumulative distance, which can yield `0.0` on raw stop subtraction.
- **Straight station-to-station segments:** Map polylines connect station GPS points rather than full curved track GeoJSON geometry.
- **Free-tier cold starts:** Hosted free-tier backend instances (e.g., Render) may sleep after inactivity and take a few seconds on the first request.
- **Uncommon station nicknames:** Major Indian metros use curated alias maps (`CITY_ALIASES`); obscure colloquial spellings fall back to SQL `LIKE` matching.

---

## Troubleshooting

| Symptom | Cause | Fix |
| :--- | :--- | :--- |
| `403 invalid_api_key_error` | Missing or malformed `SARVAM_API_KEY=` in `backend/.env` | Ensure UTF-8 file contains `SARVAM_API_KEY=sk_...` with no spaces or quotes |
| `python-dotenv could not parse statement` | Line 1 missing `KEY=` prefix or wrong encoding | Rewrite `backend/.env` cleanly in VS Code and save |
| `API KEY REQUIRED` tiles on map | Cached/older CARTO tile URL | Use `https://tile.openstreetmap.org/{z}/{x}/{y}.png` with dark CSS filter |
| Train line shoots into the ocean | Invalid `(0.0, 0.0)` coordinates in raw JSON | Ensure India bounding-box filter (`6 ≤ lat ≤ 38`, `68 ≤ lon ≤ 98`) is active in `RouteMap.tsx` |
| `GET /` returns `{"detail":"Not Found"}` | Root route isn't defined by default | Open `/health` or `/docs` instead |
| Wrong year in date replies (e.g., 2024) | Missing runtime date in system prompt | Ensure `datetime.now().strftime("%A, %d %B %Y")` is injected in `agent_pipeline.py` |
| `git push` rejected (`fetch first`) | Remote has web commits (e.g., edited `README.md`) | Run `git pull --rebase origin main` then `git push origin main` |

---

## Hackathon Sprint Progress

- [x] **Data & ETL:** Built 31.86 MB indexed SQLite database (`8,990` stations, `5,208` trains, `416,637` stops).
- [x] **Core Voice Pipeline:** Wired `Saaras v4`, `Sarvam 105B` tool calling, and `Bulbul v4` 24 kHz TTS with latency telemetry.
- [x] **Live Telemetry:** Integrated `RailRadar API` (`live` GPS status + `fare`) with 60-second caching and compact summarization.
- [x] **Dashboard UI:** Built Next.js 15 dark emerald split workspace with `RouteMap`, `StopTimeline`, 11 Indian languages, `localStorage` persistence, and 1-click sample cards.
- [ ] **Production Deployment:** Deploy backend to Render and frontend to Vercel for the live demo link.
- [ ] **Final Polish:** Add `.ics` calendar trip reminder export, record 90-second demo video, submit product feedback, and publish final build-in-public updates.

---

## Planned Next Iterations

- **Actual curved track GeoJSON:** Wire RailRadar's `/v1/trains/{number}/route?geometry=true` endpoint so polylines hug real railway tracks instead of straight station-to-station segments.
- **Sarvam Prism intent telemetry:** Display fast calibrated intent classification scores alongside `ASR · LLM · TTS` latency badges.
- **Document AI (Sarvam Vision):** Allow uploading an IRCTC e-ticket PDF/screenshot to extract train details and plot the journey directly on RailRadar.
- **One-click `.ics` calendar export:** Turn any confirmed train option into a downloadable departure reminder.

---

## Credits & Data Sources

- **AI Stack:** [Sarvam AI](https://www.google.com/search?q=https%3A%2F%2Fwww.sarvam.ai%2F) — `Saaras v4`, `Sarvam 105B`, `Bulbul v4`
- **Live Train Telemetry:** [RailRadar API](https://railradar.in/docs)
- **Open Railway Schedule Dataset:** [prasenjit-27/Indian-Railway-Data](https://github.com/prasenjit-27/Indian-Railway-Data) (MIT License)
- **Mapping Libraries:** [Leaflet](https://www.google.com/search?q=https%3A%2F%2Fleafletjs.com%2F) & [OpenStreetMap](https://www.google.com/search?q=https%3A%2F%2Fwww.openstreetmap.org%2F) contributors

---

*Built solo by **Prince Singh Rao** (`prince29-dev`) for the **Sarvam AI Year-End Hackathon 2026**.*
