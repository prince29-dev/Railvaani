# RailVaani — Voice-First Indian Railways Assistant & Explore Bharat Companion

> **"Arey meri train kahan pahunchi?"** — Ask in any of 11 Indian languages. Get grounded schedules, live GPS delays, ticket fares, interactive dark-mode route maps, and curated rail-travel discovery spoken straight back to you.

[Live App](https://www.google.com/search?q=https%3A%2F%2Frailvaani.vercel.app)
[Backend API](https://www.google.com/search?q=https%3A%2F%2Frailvaani.onrender.com%2Fhealth)
[GitHub Repo](https://www.google.com/search?q=https%3A%2F%2Fgithub.com%2Fprince29-dev%2FRailvaani)
[](https://www.sarvam.ai/year-end-hackathon)
[](https://www.sarvam.ai/year-end-hackathon)
[](#multilingual-support-11-indian-languages)

---

## Quick Links

- **Live Web App:** https://railvaani.vercel.app
- **Live API Health Check:** https://railvaani.onrender.com/health
- **Zero-Credit Explore Endpoint:** https://railvaani.onrender.com/api/explore?origin=Udaipur
- **Public GitHub Repository:** https://github.com/prince29-dev/Railvaani
- **Demo Video (YouTube):** *Paste your full YouTube demo URL here (uploaded on Dec 26, 2026)*
- **Builder:** Prince Singh Rao (`prince29-dev`) · Solo Team: `prince` · Discord: `princex2923`

---

## Table of Contents

1. [Why RailVaani Exists](#why-railvaani-exists)
2. [Key Features](#key-features)
3. [Sarvam AI Ecosystem Integration (6 Products)](#sarvam-ai-ecosystem-integration-6-products)
4. [System Architecture](#system-architecture)
5. [Real Verified Performance & Outputs](#real-verified-performance--outputs)
6. [Explore India Rail Discovery Mode](#explore-india-rail-discovery-mode)
7. [Multilingual Support (11 Indian Languages)](#multilingual-support-11-indian-languages)
8. [Database Schema & Grounding Guarantee](#database-schema--grounding-guarantee)
9. [Backend API Reference](#backend-api-reference)
10. [The 6 Deterministic Agent Tools](#the-6-deterministic-agent-tools)
11. [Frontend UI & Dark Emerald Map Engineering](#frontend-ui--dark-emerald-map-engineering)
12. [Project Directory Structure](#project-directory-structure)
13. [Local Setup Guide (Windows PowerShell + macOS/Linux)](#local-setup-guide)
14. [Environment Variables Reference](#environment-variables-reference)
15. [Production Deployment (Render + Vercel)](#production-deployment-render--vercel)
16. [Engineering Challenges, Fixes & Lessons Learned](#engineering-challenges-fixes--lessons-learned)
17. [Honest Limitations & Credit Guardrails](#honest-limitations--credit-guardrails)
18. [Future Roadmap](#future-roadmap)
19. [Data Sources, Attribution & License](#data-sources-attribution--license)

---

## Why RailVaani Exists

Millions of Indians check train schedules, routes, fares, and live delays every single day. Yet most railway apps and portals are built around dense English-only forms, tiny station-code dropdowns, Captchas, and cluttered ads.

For parents, elders, daily commuters, and travelers in tier-3 towns and villages, simply finding out *"meri train kahan pahunchi?"* or *"kal raat ko Delhi ke liye kaunsi train hai?"* turns into unnecessary friction.

**RailVaani** turns that multi-screen lookup into a natural conversation in your own language—while keeping **100% deterministic grounding**:

> **Core Design Rule:** *Models understand language and decide which tool to call. Models NEVER guess train numbers, timings, stops, fares, or live GPS delays.*

Every single fact RailVaani speaks aloud comes from either:
- The indexed local **SQLite schedule database** (`railvaani.db` — 8,990 stations, 5,208 trains, 416,637 stops),
- The live **RailRadar API** (real-time GPS running status & class-wise fares, cached for 60 seconds), or
- The verified **Explore India** curated dataset (`explore_india.json` — 22 train-connected destinations, every single station code verified directly against `railvaani.db`).

---

## Key Features

- **Voice-First Multilingual Queries (`POST /api/voice-turn`):** Hold/click mic, speak naturally in Hinglish or any of 11 Indian languages, get an instant grounded reply **spoken back in 24 kHz WAV audio**.
- **Text & Multi-Turn Chat (`POST /api/chat-turn`):** Ask follow-ups naturally (*"is train ka kiraya kitna hoga?"*, *"beech ke stops dikhao"*) with conversation history (`history[-8:]`) and dynamic current-date injection.
- **Live GPS Train Running Status:** Fetches real-time station position, delay in minutes, previous/next halt, speed stats, and coach composition via **RailRadar API** with 60-second in-memory caching.
- **Interactive Dark Emerald Leaflet Route Map:** Free OpenStreetMap tiles styled with a custom dark CSS filter, double-layer neon emerald route polyline, sparse permanent station labels, India bounding-box filtering (`6 ≤ lat ≤ 38`, `68 ≤ lon ≤ 98`), and pulsing live radar beacon.
- **Ordered Stop Timeline:** Deduplicated, properly ordered station-by-station itinerary sorted by `CAST(journey_day AS INTEGER) ASC, CAST(sequence AS INTEGER) ASC`.
- **Explore India Rail Discovery:** Ask for **top 10 iconic destinations**, **hidden gems**, **month-wise best cities**, or **"main Udaipur se kahan-kahan ja sakta hoon?"** — directly cross-checked against real trains in `railvaani.db`.
- **Zero-Credit REST Discovery Endpoint (`GET /api/explore`):** Direct SQLite/JSON exploration without consuming Sarvam LLM credits.
- **1-Click Starter Prompts:** Instant onboarding cards on the landing screen so judges and first-time visitors can test immediately without typing.
- **Persistent Chat & Voice Replay:** Client-side `localStorage` session persistence and one-click `Play voice` replay buttons on assistant replies.
- **Strict Out-of-Scope Guardrails:** Politely declines non-rail queries (weather, coding, cricket) instead of hallucinating or wasting tokens.

---

## Sarvam AI Ecosystem Integration (6 Products)

RailVaani is built around Sarvam AI's Indian-language stack from end to end—not as a single tacked-on API call:

| Sarvam Product | Role in RailVaani | Exact Implementation / Usage |
| :--- | :--- | :--- |
| **Saaras v4** (`saaras:v4`) | Speech-to-Text & Language Detection | Transcribes user audio uploaded to `POST /api/voice-turn` with `language_code="unknown"` auto-detection across Hinglish and Indic languages. |
| **Sarvam 105B** (`sarvam-105b-conversations`) | Reasoning & 6-Tool Orchestration | Multi-turn dialogue loop with `tools=TOOLS`, `tool_choice="auto"`, dynamic date context, up to 4 tool-calling iterations, and strict anti-hallucination prompting. |
| **Bulbul v4 Flash** (`bulbul:v4-flash`) | Natural Multilingual Voice Output | Synthesizes spoken replies into base64-encoded 24 kHz WAV audio (`speaker="shubh_enhi_ads"`), returned directly to the frontend audio player. |
| **Voice Agents** | End-to-End Conversational Loop | Orchestrates the complete `Audio In → Saaras v4 ASR → Sarvam 105B Tool Loop → Bulbul v4 TTS → Audio Out` pipeline with per-stage latency telemetry (`asr_ms`, `llm_ms`, `tts_ms`, `total_ms`). |
| **Content Studio** | Demo Video Voice-Over Production | Used to generate clean intro and outro voice-overs for the RailVaani YouTube hackathon demo video alongside the live Bulbul v4 response recording. |
| **Cowork** | Hackathon Planning & Workflow | Used to organize daily Day 1–Day 5 sprint checklists, deployment notes, documentation drafts, and hackathon submission tracking. |

### Why `sarvam-105b-conversations`?
- Tuned specifically for low-latency, real-time voice dialogue (32K context window, reasoning overhead off by default).
- Keeps spoken responses natural and concise (2–5 short sentences without markdown tables or cluttered symbols so Bulbul reads them smoothly).
- Reliably selects among 6 structured JSON function schemas while respecting grounding constraints.

---

## System Architecture

```mermaid
flowchart LR
    U["User (Voice / Text in 11 Languages)"] --> FE["Next.js 15 Frontend (Vercel)"]
    FE -->|POST /api/voice-turn or /api/chat-turn| BE["FastAPI Backend (Render)"]
    FE -->|GET /api/train/:no/route| BE
    FE -->|GET /api/explore| BE

    subgraph SARVAM["Sarvam AI Voice Agent Pipeline"]
        ASR["Saaras v4 ASR (Auto Lang Detect)"]
        LLM["Sarvam 105B (6-Tool Calling Loop)"]
        TTS["Bulbul v4 Flash TTS (24 kHz WAV)"]
    end

    BE --> ASR --> LLM --> TTS --> BE

    subgraph GROUND["Deterministic Grounding Layer"]
        DB["SQLite: railvaani.db (8,990 stations, 5,208 trains, 416,637 stops)"]
        EXP["explore_india.json (22 verified destinations)"]
        RR["RailRadar API (Live GPS + Fares, 60s Cache)"]
    end

    LLM --> DB
    LLM --> EXP
    LLM --> RR

    BE -->|Reply + Audio + Trains + Live GPS + Explore| FE
    FE --> MAP["Leaflet + OpenStreetMap Dark Map + StopTimeline"]
```

### Request Lifecycle (Voice Turn)
1. Browser records audio clip via Web Audio / `MediaRecorder` and sends multipart form data (`audio`, `language_code`, `history`) to `POST /api/voice-turn`.
2. FastAPI forwards audio bytes to **Saaras v4**, capturing `transcript`, `language_code`, and `asr_ms`.
3. **Sarvam 105B** receives the system prompt (with live IST date), last 8 history turns (`history[-8:]`), and the 6 tool definitions.
4. Up to 4 tool-calling turns execute deterministically against SQLite, `explore_india.json`, or RailRadar API.
5. **Bulbul v4 Flash** converts the grounded natural-language reply into 24 kHz base64 WAV audio.
6. Backend returns a unified JSON payload containing `transcript`, `user_text`, `user_transcript`, `language_code`, `reply_text`, `audio_base64`, `trains`, `live_status`, `explore_results`, `tool_calls`, and `timings`.
7. Frontend renders the chat bubble, plays the voice reply, displays color-coded train cards (`★ Best Choice`), and updates the **Leaflet RouteMap** + **StopTimeline** on card click.

---

## Real Verified Performance & Outputs

Every figure below is taken from **actual verified runs** on RailVaani (no synthetic benchmarks):

### End-to-End Voice & Text Latency Runs
| Scenario | Detected Lang | ASR | LLM | TTS | Total | Grounded Tool Result |
| :--- | :--- | ---: | ---: | ---: | ---: | :--- |
| Text Hinglish: *"Udaipur se Delhi jaane ke liye raat ki kaunsi train hai?"* | `hi-IN` | — | 1159.7 ms | 1891.0 ms | 3050.7 ms | `12982` Chetak Exp (`17:20→05:10`), `12964` Mewar Exp (`18:15→06:30`) |
| Voice Hinglish: *"Hello मुझे Delhi से Mumbai जाना है।"* | `hi-IN` (auto) | 1016.4 ms | 1348.7 ms | 1783.8 ms | 4148.9 ms | `12952` Rajdhani, `12172`, `12138`, `12904`, `12215`, `19024`, `12910` |
| Voice Follow-up: *"मुझे 28 December को दिल्ली जाना है।"* | `hi-IN` | 818.4 ms | 337.0 ms | 2205.1 ms | 3360.5 ms | Multi-turn context preserved |
| Voice Guardrail: *"28 December को मौसम कैसा है?"* | `hi-IN` | 709.7 ms | 244.5 ms | 1063.6 ms | 2017.8 ms | Correctly declined out-of-scope weather query |
| Voice Live Check (`12964`, Bhopal→Delhi live production video) | `hi-IN` | Live | Live | Live | Live | `12192`, `12711`, `12269`, `12285`, `12437`, `12433`, `12441`, `12611` + map |

### Verified Live RailRadar API Output (`12964` Mewar Express)
- **Timestamp:** `2026-12-25T19:42:34+05:30` (`lang=hi`)
- **Tracking Mode:** `real-time` (`isLive: true`, `status: "running"`)
- **Location:** Departed `BSJ` (भोपालसागर) · Previous Halt: `MVJ` (मावली जंक्शन) · Next Halt: `KIN` (कपासन)
- **Delay:** `8` minutes · **Distance:** `741.4 km` · **Duration:** `740 min` · **Avg/Max Speed:** `60.1 / 103.2 km/h`
- **Coach Position:** `ENG-SLRD-GEN-GEN-S1-S2-S3-S4-S5-S6-M2-M1-B5-B4-B3-B2-B1-A2-A1-H1-GEN-GEN-LPR`

### Verified Day 2 Explore India Output (`GET /api/explore?origin=Udaipur`)
| Destination | Station Code | Tier | Direct Trains | Sample Train |
| :--- | :--- | :--- | ---: | :--- |
| **Chittorgarh** | `COR` | `hidden_gem` | 9 | `12316 - Ananya Express` |
| **Jaipur** | `JP` | `top_10` | 2 | `12316 - Ananya Express` |
| **Bundi** | `BUDI` | `hidden_gem` | 1 | `12964 - Mewar Express` |
| **Agra** | `AGC` | `top_10` | 1 | `12966 - Udaipur Gwalior Express` |

### Verified SQLite Database Scale
- **Stations:** `8,990`
- **Trains:** `5,208`
- **Stops:** `416,637`
- **Database File Size:** `31.86 MB` (`backend/data/railvaani.db`, tracked in Git and deployed on Render)

---

## Explore India Rail Discovery Mode

Added on **Day 2**, RailVaani goes beyond point-to-point schedule lookups to become an **Explore Bharat by Rail** companion:

- **Curated Dataset:** `backend/data/explore_india.json` contains **22 hand-verified destinations** (`10` iconic `top_10` + `12` offbeat `hidden_gem`), every single `nearest_station_code` validated directly against `railvaani.db` (`Total: 22, Missing: []`).
- **Month-Wise Planning:** Filter by month (`1`–`12`) for weather-matched trips (e.g., `month=12` returns winter-prime destinations like Udaipur, Jaipur, Jaisalmer, Hampi, Badami, Rameswaram, Gokarna, and Goa).
- **Direct Reachability Self-Join:** `get_reachable_places(origin)` performs a SQLite self-join on `stops` ensuring destination `b` occurs **strictly after** origin `a` on the same train number (never suggesting backward trains!).

| Tier | Destinations Included (Station Codes Verified in `railvaani.db`) |
| :--- | :--- |
| **Top 10 Iconic** | Udaipur (`UDZ`), Jaipur (`JP`), Agra (`AGC`), Varanasi (`BSB`), Goa / Madgaon (`MAO`), Kochi (`ERS`), Darjeeling / NJP (`NJP`), Shimla / Kalka (`KLK`), Haridwar & Rishikesh (`HW`), Amritsar (`ASR`) |
| **Hidden Gems & Scenic** | Hampi (`HPT`), Jaisalmer (`JSM`), Gokarna (`GOK`), Araku Valley / Visakhapatnam (`VSKP`), Pachmarhi / Pipariya (`PPI`), Khajuraho (`KURJ`), Orchha / Jhansi (`JHS`), Bundi (`BUDI`), Badami (`BDM`), Rameswaram (`RMM`), Munnar / Aluva (`AWY`), Chittorgarh (`COR`) |

---

## Multilingual Support (11 Indian Languages)

All 11 BCP-47 languages supported by Sarvam's speech and TTS stack are available directly in the RailVaani sidebar:

| Language | Native Label | Code | RailRadar `lang` |
| :--- | :--- | :--- | :--- |
| Hindi | हिन्दी | `hi-IN` | `hi` |
| English | English | `en-IN` | `en` |
| Bengali | বাংলা | `bn-IN` | `bn` |
| Tamil | தமிழ் | `ta-IN` | `ta` |
| Telugu | తెలుగు | `te-IN` | `te` |
| Marathi | मराठी | `mr-IN` | `mr` |
| Gujarati | ગુજરાતી | `gu-IN` | `gu` |
| Kannada | ಕನ್ನಡ | `kn-IN` | `kn` |
| Malayalam | മലയാളം | `ml-IN` | `ml` |
| Punjabi | ਪੰਜਾਬੀ | `pa-IN` | `pa` |
| Odia | ଓଡ଼ିଆ | `od-IN` | `en` *(fallback)* |

---

## Database Schema & Grounding Guarantee

Verified live via `PRAGMA table_info(...)` on `backend/data/railvaani.db`:

```sql
-- 8,990 stations
stations (
    code, name, state, zone, lat, lon
)

-- 5,208 trains
trains (
    train_number, train_name, type, source_code, dest_code, distance_km, running_days
)

-- 416,637 ordered halts
stops (
    id, train_number, sequence, station_code, station_name,
    arrival_time, departure_time, ..., journey_day, distance
)
```

Indexes built during `backend/scripts/build_db.py`:
- `stops(station_code)` — fast origin/destination lookups & self-joins
- `stops(train_number)` — fast route timeline reconstruction
- `stations(name)` — fast fuzzy city/station resolution alongside `CITY_ALIASES`

---

## Backend API Reference

| Method | Endpoint | Purpose | Uses Sarvam Credits? |
| :--- | :--- | :--- | :---: |
| `GET` | `/health` | Returns `{"status": "ok", "service": "RailVaani API", "db_exists": true}` | No |
| `POST` | `/api/chat-turn` | Text query → Sarvam 105B tool loop → Bulbul TTS audio | Yes |
| `POST` | `/api/voice-turn` | Multipart audio → Saaras v4 ASR → 105B loop → Bulbul TTS | Yes |
| `GET` | `/api/explore` | Filter destinations by `month`, `tier`, `tag`, `origin`, `limit` | No |
| `GET` | `/api/train/{train_number}/route` | Ordered, deduplicated stops + coordinates for Leaflet map | No |

### Flexible Request Schema (Zero-422 Frontend Compatibility)
- `POST /api/chat-turn` accepts either `text` or `message`, and either `language_code` or `language`.
- `POST /api/voice-turn` accepts multipart file as either `audio` or `file`, and language as `language_code` or `language`.
- Responses return `transcript`, `user_text`, and `user_transcript` consistently so any UI bubble binding renders cleanly.

### Example Requests

```bash
# Health Check
curl https://railvaani.onrender.com/health

# December Hidden Gems (zero LLM credits)
curl "https://railvaani.onrender.com/api/explore?month=12&tier=hidden_gem"

# Tourist Destinations Reachable from Udaipur (zero LLM credits)
curl "https://railvaani.onrender.com/api/explore?origin=Udaipur"

# Ordered Route Coordinates for Mewar Express (12964)
curl "https://railvaani.onrender.com/api/train/12964/route"
```

---

## The 6 Deterministic Agent Tools

Registered in `backend/services/agent_pipeline.py` under `TOOLS`:

| # | Tool Name | Backing Source | Description |
| :---: | :--- | :--- | :--- |
| 1 | `search_trains(origin, destination)` | `railvaani.db` | Resolves station codes via `CITY_ALIASES` + SQLite and finds direct trains. |
| 2 | `get_train_stops(train_number)` | `railvaani.db` | Returns ordered intermediate halts, arrival/departure times, and journey days. |
| 3 | `get_live_train_status(train_number, lang)` | RailRadar API (60s cache) | Real-time GPS position, delay minutes, previous/next halt, and coach layout. |
| 4 | `get_train_fare(train_number)` | RailRadar API (60s cache) | Approximate class-wise Indian Railways ticket fare details. |
| 5 | `explore_india_destinations(month, tier, tag, origin, limit)` | `explore_india.json` + `railvaani.db` | Filters curated destinations and optionally attaches real direct trains from `origin`. |
| 6 | `get_reachable_places(origin, limit)` | `railvaani.db` + `explore_india.json` | SQLite self-join returning downstream tourist destinations directly reachable from `origin`. |

---

## Frontend UI & Dark Emerald Map Engineering

Built with **Next.js 15**, **TypeScript**, **Tailwind CSS v4**, **Lucide Icons**, and **Leaflet**:

- **3-Panel Split Workspace:** Left sidebar (brand + `New Journey Chat` + 11 Indian language chips + live hybrid DB badge + user footer), center conversational stream (voice/text input, audio replay, color-coded train cards with `★ Best Choice`), right panel (live Leaflet map + ordered StopTimeline).
- **Dark Map Without Paid Watermarks:** Switched from CARTO (which required an API key watermark) to free **OpenStreetMap** tiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`) styled via CSS dark invert/hue filters in `globals.css`.
- **Null Island Bug Eliminated:** Raw railway datasets contain occasional `(0.0, 0.0)` coordinates that draw a line straight into the Atlantic Ocean. Filtered strictly to India's bounding box (`6 ≤ lat ≤ 38`, `68 ≤ lon ≤ 98`).
- **Clean Route Readability:** Replaced 275 overlapping black dot markers with a double-layer neon emerald polyline, sparse permanent `rail-map-label` tooltips, bottom-right zoom controls, and a pulsing `LIVE` radar beacon.

---

## Project Directory Structure

```text
Railvaani/
├── backend/
│   ├── data/
│   │   ├── explore_india.json        # 22 curated destinations (verified codes)
│   │   ├── railvaani.db              # 31.86 MB indexed SQLite DB (tracked in Git)
│   │   └── raw/                      # Excluded via .gitignore (source JSONs)
│   ├── scripts/
│   │   └── build_db.py               # Builds & indexes railvaani.db from raw JSON
│   ├── services/
│   │   ├── agent_pipeline.py         # Saaras v4 + Sarvam 105B (6 tools) + Bulbul v4
│   │   ├── railradar_client.py       # Live GPS & fare client (60s in-memory cache)
│   │   └── train_tools.py            # SQLite search, stops, explore & reachability
│   ├── .env                          # Excluded via .gitignore (API keys)
│   ├── main.py                       # FastAPI server, CORS, REST endpoints
│   └── requirements.txt              # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── globals.css           # Tailwind v4 + Leaflet dark tile CSS filter
│   │   │   ├── layout.tsx            # Root metadata & fonts
│   │   │   └── page.tsx              # Main RailVaani 3-panel voice UI
│   │   └── components/
│   │       ├── RouteMap.tsx          # Neon emerald Leaflet route map + LIVE beacon
│   │       └── StopTimeline.tsx      # Ordered multi-day stop itinerary
│   ├── .env.local                    # Excluded via .gitignore (local API URL)
│   └── package.json                  # Next.js 15 + Leaflet + Lucide deps
├── .gitignore
└── README.md
```

---

## Local Setup Guide

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** & `npm`
- **Sarvam AI API Key** (`sk_...` from [Indus Dashboard](https://docs.sarvam.ai/api/getting-started/quickstart))
- **RailRadar API Key** (free tier: 500 req/month, 30 req/min from [railradar.in](https://railradar.in/docs))

### 1. Clone the Repository
```powershell
git clone https://github.com/prince29-dev/Railvaani.git
cd Railvaani
```

### 2. Backend Setup (Windows PowerShell)
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
```

Create `backend\.env` *(no quotes, no spaces around `=`)*:
```env
SARVAM_API_KEY=sk_your_actual_sarvam_key
RAILRADAR_API_KEY=your_actual_railradar_key
FRONTEND_ORIGIN=http://localhost:3000
```

Verify `backend/data/railvaani.db` exists (already included in the repository!). If you ever want to rebuild it from scratch using `prasenjit-27/Indian-Railway-Data`, place `stations.json` and `trains.json` in `backend/data/raw/` and run `python backend/scripts/build_db.py`.

Start the FastAPI backend:
```powershell
cd backend
uvicorn main:app --reload
```

Verify in a second PowerShell tab (use `curl.exe` on PowerShell!):
```powershell
curl.exe http://127.0.0.1:8000/health
curl.exe "http://127.0.0.1:8000/api/explore?origin=Udaipur"
```

### 3. Frontend Setup (New Terminal)
```powershell
cd frontend
npm install
```

Create `frontend\.env.local`:
```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Start Next.js:
```powershell
npm run dev
```

Open **http://localhost:3000** in your browser and allow microphone access for voice queries!

---

## Environment Variables Reference

### Backend (`backend/.env` and Render Environment)
| Variable | Required | Example | Purpose |
| :--- | :---: | :--- | :--- |
| `SARVAM_API_KEY` | Yes | `sk_...` | Authenticates Saaras v4, Sarvam 105B, and Bulbul v4 Flash via `api_subscription_key`. |
| `RAILRADAR_API_KEY` | Yes | `rr_...` | Authenticates live GPS status & fare lookups on `api.railradar.in`. |
| `FRONTEND_ORIGIN` | Yes (Prod) | `https://railvaani.vercel.app` | Comma-separated allowed CORS origins (no trailing slash). |

### Frontend (`frontend/.env.local` and Vercel Environment)
| Variable | Required | Example | Purpose |
| :--- | :---: | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Yes | `https://railvaani.onrender.com` | Base URL of the FastAPI backend (baked at Next.js build time, no trailing slash). |

---

## Production Deployment (Render + Vercel)

### Backend on Render (Singapore Region · Free Tier)
- **Root Directory:** `backend/`
- **Runtime:** `Python 3`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Environment Variables:** `SARVAM_API_KEY`, `RAILRADAR_API_KEY`, `FRONTEND_ORIGIN=https://railvaani.vercel.app`
- **Live URL:** `https://railvaani.onrender.com`
- **Keep-Alive Tip:** Set a free 10-minute ping on [cron-job.org](https://www.google.com/search?q=https%3A%2F%2Fcron-job.org) or [UptimeRobot](https://www.google.com/search?q=https%3A%2F%2Fuptimerobot.com) pointing to `https://railvaani.onrender.com/health` so the free tier instance never sleeps during judging.

### Frontend on Vercel
- **Root Directory:** `frontend` *(do not deploy as `Services`, since backend runs on Render)*
- **Framework Preset:** `Next.js`
- **Environment Variable:** `NEXT_PUBLIC_API_URL=https://railvaani.onrender.com`
- **Live URL:** `https://railvaani.vercel.app`

---

## Engineering Challenges, Fixes & Lessons Learned

Real bugs we hit and solved while shipping RailVaani across Day 1 and Day 2:

| Problem Encountered | Root Cause | Exact Fix |
| :--- | :--- | :--- |
| `TypeError: SarvamAI.__init__() got an unexpected keyword argument 'api_key'` | `sarvamai` SDK v0.1.52 expects `api_subscription_key`, not `api_key`. | Changed initialization to `SarvamAI(api_subscription_key=SARVAM_API_KEY)`. |
| `TypeError: TextToSpeechClient.convert() got an unexpected keyword argument 'target_language_code'` | Older cookbook snippets show `target_language_code`, while current SDK requires `language_code`. | Updated TTS call to `language_code=tts_lang`. |
| `sqlite3.OperationalError: no such column: t.name` / `s.arrival` | Actual schema uses `trains.train_name` and `stops.arrival_time` / `departure_time`. | Verified via `PRAGMA table_info(...)` and aligned all SQL queries + response aliases. |
| `[object Object]` 422 error on frontend submit | Payload key mismatch (`text` vs `message`, `language_code` vs `language`). | Made FastAPI Pydantic schemas accept both aliases cleanly. |
| Blank green user chat bubble | Frontend expected `user_text` / `user_transcript` while response only returned `transcript`. | Returned `transcript`, `user_text`, and `user_transcript` together. |
| Atlantic Ocean "Null Island" line on map | Invalid `(0.0, 0.0)` station coordinates in raw data. | Filtered strictly to India bounding box (`6 ≤ lat ≤ 38`, `68 ≤ lon ≤ 98`). |
| CARTO `API KEY REQUIRED` watermark | Tile provider changed key policy. | Switched to free OpenStreetMap tiles + custom CSS dark emerald filter. |
| LLM answered dates in `2024` | No runtime calendar anchor in system prompt. | Injected `Today's date is {datetime.now().strftime("%A, %d %B %Y")}` dynamically. |
| `502 Bad Gateway` on Render after inactivity | Render free tier spins down after idle period (50s cold start). | Verified logs, restarted service, and recommended 10-min `/health` keep-alive ping. |
| PowerShell UTF-8 BOM JSON issue | `Set-Content -Encoding UTF8` writes a BOM header. | Used `encoding="utf-8-sig"` in `_load_explore_data()`. |
| `python-dotenv` parse error on line 1 | Extra quotes/spaces in `.env`. | Stored clean `KEY=value` pairs with no quotes or spaces. |

### Honest Product Feedback Shared with Sarvam AI
- **Bulbul v4 Flash REST Latency:** TTS was consistently the slowest leg of the voice pipeline (~1.6–2.2s vs ~0.3–1.3s LLM and ~0.5–1.0s ASR). Turnkey streaming FastAPI + Next.js examples would dramatically improve conversational feel.
- **Default Persona Tone:** `shubh_enhi_ads` sounds slightly promotional; a calmer neutral assistant default would fit utility apps better.
- **Transport Entity Pronunciation:** Improved built-in normalization for 5-digit train numbers (`12964`), station codes (`UDZ`, `AGC`), and 24-hour times would reduce prompt engineering overhead.

---

## Honest Limitations & Credit Guardrails

- **Schedule vs. Live Data:** Static schedules come from an open-source MIT snapshot (`prasenjit-27/Indian-Railway-Data`); special/temporary festival trains may not appear in SQLite.
- **RailRadar Free-Tier Quota:** Limited to 500 requests/month and 30 req/min, mitigated with a 60-second in-memory cache.
- **Render Free-Tier Cold Start:** First request after idle spin-down can take 30–50 seconds unless kept warm via `/health` ping.
- **Curated Explore Coverage:** `explore_india.json` currently covers 22 verified destinations across India (expandable without changing any code!).
- **TTS Mode:** Currently uses REST synthesis (24 kHz WAV); streaming WebSocket audio is on the roadmap for even faster first-byte playback.
- **No Unverified Booking Claims:** RailVaani provides discovery, schedules, live status, and approximate fares — it does not process IRCTC payments or book PNR tickets directly.

---

## Future Roadmap

### Short-Term Hackathon Upgrades
- **Sarvam Prism Intent Router:** Fast pre-LLM classifier (`search_train` | `live_status` | `fare` | `explore_india` | `out_of_scope`) to lower latency and conserve 105B credits.
- **Document AI IRCTC Ticket Scanner:** Upload an IRCTC ticket PDF or screenshot → auto-extract train number, date, and boarding station → plot route & check live delay instantly.
- **Mayura / Sarvam Translate:** Dynamically translate route card metadata and Explore India descriptions into the user's selected regional language.
- **WebSocket Streaming TTS:** Lower time-to-first-audio below ~500 ms for more natural live conversation.
- **Curved Track Geometry & `.ics` Export:** Render real rail-track GeoJSON paths on Leaflet and export planned trips as calendar reminders.

### Beyond Hackathon: Broader Vision
- **Waitlist & Punctuality Forecasting:** Historical ML models to estimate waitlist confirmation odds and cascading delays across congested corridors.
- **Scale & Real-World Resilience:** Extend passenger voice queries toward low-latency, network-wide decision support—handling mixed-speed corridors, noisy edge environments, legacy rolling stock data gaps, and multilingual passenger communication without adding control-room alert fatigue.

---

## Data Sources, Attribution & License

- **Indian Railways Schedule Data:** [`prasenjit-27/Indian-Railway-Data`](https://github.com/prasenjit-27/Indian-Railway-Data) (MIT License) — `stations.json` (8,990 stations) & `trains.json` (5,208 trains).
- **Live Running Status & Fares:** [RailRadar API](https://railradar.in/docs).
- **AI Voice & Language Stack:** [Sarvam AI](https://docs.sarvam.ai/api/getting-started/quickstart) (Saaras v4, Sarvam 105B, Bulbul v4 Flash, Voice Agents, Content Studio, Cowork).
- **Map Tiles:** © [OpenStreetMap](https://www.google.com/search?q=https%3A%2F%2Fwww.openstreetmap.org%2Fcopyright) contributors, rendered with [Leaflet](https://www.google.com/search?q=https%3A%2F%2Fleafletjs.com%2F).

Built solo with curiosity and real-world grit by **Prince Singh Rao** (`prince29-dev`) for the **Sarvam AI Year-End Hackathon 2026** (Dec 25–30, 2026).

If you find RailVaani useful or inspiring, consider starring the repo!

---

## Judge Quick-Test Prompt Gallery

Judges and testers can open **[https://railvaani.vercel.app](https://www.google.com/search?q=https%3A%2F%2Frailvaani.vercel.app)** and try any of these verified queries via voice or text:

| Category | Example Prompt | Expected Tool(s) Triggered |
| :--- | :--- | :--- |
| **Direct Train Search (Hinglish)** | *"Udaipur se Delhi jaane ke liye raat ki kaunsi train hai?"* | `search_trains` |
| **Direct Train Search (Hindi Voice)** | *"मुझे कल भोपाल से दिल्ली जाना है, सबसे तेज़ ट्रेन कौन सी है?"* | `search_trains` |
| **Live GPS Running Status** | *"12964 Mewar Express abhi kahan hai aur kitni late hai?"* | `get_live_train_status` |
| **Ticket Fare Check** | *"12964 ka kiraya kitna hoga?"* | `get_train_fare` |
| **Ordered Stop Timeline** | *"12966 Udaipur Gwalior Express ke saare stops dikhao"* | `get_train_stops` |
| **Explore: Reachable Places** | *"Main Udaipur se train se kahan-kahan ja sakta hoon?"* | `get_reachable_places` |
| **Explore: Hidden Gems** | *"December mein ghoomne ke liye hidden gems kaunse hain?"* | `explore_india_destinations` |
| **Explore: Top 10 Scenic** | *"India mein top 10 scenic rail destinations batao"* | `explore_india_destinations` |
| **Multi-Turn Follow-up** | *"Is train ka kiraya aur live status dono batao"* | `get_train_fare` + `get_live_train_status` |
| **Out-of-Scope Guardrail** | *"28 December ko mausam kaisa rahega?"* | *(None — politely declines)* |

---

## Demo Video Production Workflow (Content Studio + Cowork)

The RailVaani hackathon demo video was produced in a hybrid real-recording + AI-voiceover workflow:

1. **Sprint Planning & Script Structuring (`Cowork`):** Planned the 45–50 second demo beats (Hook → Live Voice Query → Route Map & Timeline → Outro) and tracked Day 1 & Day 2 checkpoints in one workflow.
2. **Real Live Screen Capture:** Recorded `https://railvaani.vercel.app` directly in Windows showing a real Hindi voice query from **Bhopal to Delhi**, live **Sarvam 105B** tool execution, real **Bulbul v4 Flash** Hindi audio playback, and the neon emerald **Leaflet RouteMap (`12192`) + StopTimeline**.
3. **Clean Intro & Outro Voice-Over (`Content Studio`):** Generated crisp intro (`0:00–0:13`) and outro (`0:42–0:50`) narration using Sarvam **Content Studio** while leaving the original live Bulbul v4 response (`0:14–0:42`) completely untouched and audible.
4. **Final Edit & Upload:** Assembled cleanly with zero watermarks, uploaded to YouTube, and linked directly in the hackathon **Send Update** form and Checkpoint 2.

---

## Day-by-Day Build Log (Sarvam AI Year-End Hackathon 2026)

### Day 1 — Dec 25, 2026 (Core Voice Agent MVP)
- Built indexed SQLite schedule DB (`railvaani.db`, 31.86 MB: `8,990` stations, `5,208` trains, `416,637` stops).
- Integrated **Saaras v4** ASR + **Sarvam 105B** tool calling + **Bulbul v4 Flash** TTS (`POST /api/chat-turn`, `POST /api/voice-turn`).
- Integrated live **RailRadar API** with 60-second in-memory cache (`get_live_train_status`, `get_train_fare`).
- Built Next.js 15 dark emerald split workspace with **Leaflet + OpenStreetMap**, fixed Null Island `(0,0)` bug, deduplicated `StopTimeline`.
- Submitted **Checkpoint 1** and pushed initial build to GitHub (`prince29-dev/Railvaani`).

### Day 2 — Dec 26, 2026 (Explore India, Production Deploy, Demo & Feedback)
- Created `backend/data/explore_india.json` (`22` destinations, 100% station-code verified against `railvaani.db`).
- Added 2 new deterministic tools (`explore_india_destinations`, `get_reachable_places`) + zero-credit `GET /api/explore` endpoint.
- Fixed SDK compatibility bugs (`api_subscription_key`, `language_code`), SQL column names (`train_name`, `arrival_time`, `departure_time`), and 422 payload aliasing.
- Deployed **Backend on Render (Singapore)** (`https://railvaani.onrender.com`) and **Frontend on Vercel** (`https://railvaani.vercel.app`).
- Verified live production `/health` (`db_exists: true`) and live end-to-end voice query + route map playback.
- Produced demo video with **Content Studio**, tracked planning with **Cowork**, submitted **Product Feedback**, and updated **Checkpoint 2**.

---

## Verification Commands (Reproduce Locally in 10 Seconds)

```powershell
# 1. Verify all 22 Explore India station codes exist in railvaani.db
python -c "import json, sqlite3; c=sqlite3.connect('backend/data/railvaani.db'); d=json.load(open('backend/data/explore_india.json', encoding='utf-8-sig')); missing=[x['nearest_station_code'] for x in d if not c.execute('SELECT 1 FROM stations WHERE code=?', (x['nearest_station_code'],)).fetchone()]; print('Total:', len(d), 'Missing:', missing)"

# 2. Verify live backend database & Explore endpoint
curl.exe https://railvaani.onrender.com/health
curl.exe "https://railvaani.onrender.com/api/explore?month=12&tier=hidden_gem"
curl.exe "https://railvaani.onrender.com/api/explore?origin=Udaipur"
```

---

## Quick Troubleshooting FAQ

- **`Failed to fetch` on Vercel:** Check that Render is awake (`https://railvaani.onrender.com/health`), `FRONTEND_ORIGIN` equals `https://railvaani.vercel.app` (no trailing slash), and `NEXT_PUBLIC_API_URL` is set on Vercel before building.
- **`502 Bad Gateway` on Render:** Free tier instances spin down after inactivity; wait 30–50s or trigger **Manual Deploy → Restart service**. Keep warm with a 10-minute ping on `cron-job.org` or `UptimeRobot`.
- **`curl` fails in PowerShell:** Windows PowerShell aliases `curl` to `Invoke-WebRequest`; use `curl.exe` instead.
- **`Unknown at rule @theme` in VS Code CSS:** Harmless Tailwind v4 syntax warning; Next.js compiles cleanly.

