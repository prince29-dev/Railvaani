<div align="center">

<img src="frontend/public/icon-192.png" alt="RailVaani" width="84" height="84" />

# RailVaani

**Say where you're going. The railway answers.**

Speak in any of 11 Indian languages, or drop an IRCTC ticket. RailVaani checks 416,637 real Indian Railways stops, maps the route, tracks live GPS, and reads the best trains back aloud — built end to end on Sarvam.

[Open the live app →](https://railvaani.vercel.app) · [Watch the demo →](https://youtu.be/M1aIDhoCENI) · [Architecture](#architecture) · [How Sarvam is used](#how-sarvam-is-used)

[https://img.shields.io/badge/Sarvam%20105B-grounds%20%26%20reasons-0b3d2e?style=flat-square&labelColor=1f2937]
[https://img.shields.io/badge/Saaras%20v4-listens%20(11%20langs]-0b3d2e?style=flat-square&labelColor=1f2937)
[https://img.shields.io/badge/Bulbul%20v4%20Flash-speaks%20back-d97706?style=flat-square&labelColor=1f2937]
[https://img.shields.io/badge/Document%20AI-reads%20IRCTC%20tickets-d97706?style=flat-square&labelColor=1f2937]
[https://img.shields.io/badge/Mayura-translates%20alerts-0b3d2e?style=flat-square&labelColor=1f2937]

[https://img.shields.io/badge/Next.js%2016-PWA-000000?style=flat-square&logo=nextdotjs]
[https://img.shields.io/badge/FastAPI-v1.4.0-009688?style=flat-square&logo=fastapi&logoColor=white]
[https://img.shields.io/badge/SQLite-416%2C637%20stops-003B57?style=flat-square&logo=sqlite&logoColor=white]
[https://img.shields.io/badge/Vercel-live-000000?style=flat-square&logo=vercel]
[https://img.shields.io/badge/Render-live-46E3B7?style=flat-square&logo=render&logoColor=black]

<br />

<img src="docs/hero-strip.png" alt="RailVaani — Mobile Home, Verified Trains, Try Asking, Demo Trips, and 5-Step Sarvam Pipeline" width="100%" />

</div>

> RailVaani is an independent voice companion for Indian Railways schedules, live tracking, and ticket verification. It doesn't book tickets, hold payments, or claim live GPS status when a train hasn't been checked.

---

## The problem

Over two crore people ride Indian Railways every day, yet checking a train still feels built for power users. You have to know English station codes (`UDZ`, `NDLS`, `ADI`, `BPL`), hunt across separate tabs for direct trains, split connections, and live delays, or ask a general chatbot that confidently invents fake train numbers.

Most travellers don't think in station codes. They want to ask out loud — in Hindi, Gujarati, Tamil, Bengali, or Marathi — *"जयपुर से दिल्ली की ट्रेन बताइए"*, or drop a photo of their IRCTC ticket and immediately see where their train goes.

---

## What RailVaani does

Say *"Udaipur to Bhopal with a change"*, speak *"અમદાવાદથી નવી દિલ્હી"* in Gujarati, or upload an IRCTC PDF. Every train number, timing, and stop is pulled from a local timetable database first — the model never guesses a schedule.

| Feature | What it actually does |
| :--- | :--- |
| 🎙️ **Voice in 11 Indian languages** | Speak naturally in Hindi, English, Tamil, Bengali, Marathi, Gujarati, Telugu, Kannada, Malayalam, Punjabi, or Odia. Auto-detected by **Saaras v4**, with a 25-second mobile guard, and read back briefly by **Bulbul v4 Flash**. |
| 🚆 **Zero-hallucination schedules** | Queries a local SQLite database of **8,990 stations**, **5,208 trains**, and **416,637 stops**. **Sarvam 105B** reasons strictly over verified tool outputs. |
| 🗺️ **Interactive map & stop timeline** | Tap any train card to inspect its full dark-emerald **Leaflet RouteMap**, live GPS beacon, and searchable **StopTimeline** with passed, current, and upcoming halts. |
| 🔀 **Split-route connections** | When no direct train exists, computes practical hub transfers using Haversine corridor filtering and labels every layover `SAFE`, `TIGHT`, or `RISKY`. |
| 🎫 **3.8s IRCTC ticket scanner** | Upload any IRCTC ticket PDF or screenshot. **Sarvam Document AI** extracts train number, class, and date, verifies it against SQLite (e.g., `12964 Mewar Express · 3A` in `3.8s`), and draws the route map automatically. |
| 🧭 **Explore India by rail** | Curated seasonal and New Year trip discovery from your home station — showing real, verified direct train counts with one-tap route lookup. |
| 🛡️ **Honest verification strips** | Every card explicitly shows what was verified (`✓ Train # Verified · ✓ 416,637 Stops`). If live GPS wasn't fetched, it honestly says `GPS not checked` instead of faking an "ON TIME" badge. |
| 🌐 **Live alert translation** | Translates live English rail updates into regional Indian languages via **Mayura / Sarvam Translate** with an in-memory 256-entry LRU cache. |
| 📱 **Installable PWA** | Built as a responsive Next.js 16 Progressive Web App with an India-first language & home-station picker and floating `Ask RailVaani` drawer. |

---

## Live links & demos

- **Live Web App (Vercel):** https://railvaani.vercel.app
- **Final Demo Video (2m 30s):** https://youtu.be/M1aIDhoCENI
- **Mobile Stranger Test (Checkpoint 3):** https://youtube.com/shorts/dQURJBwC_FQ?feature=share
- **Backend API Health (`v1.4.0`):** https://railvaani.onrender.com/health

---

## How Sarvam is used

Sarvam AI is not a single wrapper call — it drives listening, reasoning, document extraction, translation, and speech across the entire stack:

| Sarvam Capability | Model / API | Role in RailVaani | Code Location |
| :--- | :--- | :--- | :--- |
| **Speech-to-Text** | `saaras:v4` | Auto-detects and transcribes voice queries across 11 Indian languages | `backend/services/sarvam_client.py` |
| **Grounded Reasoning** | `sarvam-105b` | Multi-turn conversation memory, intent routing, and tool-grounded answers | `backend/services/agent_pipeline.py` |
| **Text-to-Speech** | `bulbul:v4-flash` | Natural spoken summaries of top 2–3 trains in the user's chosen language | `backend/services/sarvam_client.py` |
| **Document AI** | `doc_ai.parse` | Parses uploaded IRCTC ticket PDFs & photos into structured train/PNR data | `backend/services/ticket_parser.py` |
| **Translation** | `mayura:v1` / `sarvam-translate:v1` | Translates rail status updates with 256-entry LRU caching (`/api/translate`) | `backend/services/translator.py` |
| **Dictate & Voice Clone** | `dictate-v1` / Instant Voice Clone | Dedicated backend endpoints ready for long dictation & consented voice profiles (`/api/dictate`, `/api/voice-clone`) | `backend/services/dictate_service.py`, `voice_clone.py` |

---

## Architecture

```mermaid
graph LR
  U["Passenger (Voice, Text, or IRCTC Ticket)"] --> FE["Next.js 16 PWA + Leaflet Map"]
  FE --> API["FastAPI Backend (v1.4.0)"]
  API --> ASR["Sarvam Saaras v4 ASR"]
  API --> DOC["Sarvam Document AI"]
  ASR --> LLM["Sarvam 105B Agent Pipeline"]
  DOC --> DB["Local SQLite (8,990 stations · 5,208 trains · 416,637 stops)"]
  LLM --> DB
  LLM --> GPS["RailRadar Live GPS"]
  LLM --> TR["Sarvam Mayura Translate"]
  LLM --> TTS["Sarvam Bulbul v4 Flash TTS"]
  TTS --> FE
```

1. **Listen or Scan:** Voice goes to **Saaras v4**; IRCTC tickets go to **Sarvam Document AI**.
2. **Verify First:** Station names, train numbers, direct routes, and Haversine split-route hubs are resolved against the local **416,637-stop SQLite database** and **RailRadar**.
3. **Ground & Speak:** **Sarvam 105B** synthesizes a concise answer strictly from tool results, and **Bulbul v4 Flash** speaks the top options aloud while the frontend renders cards, map, and timeline.

---

## Judging pillars at a glance

| Pillar | Evidence in RailVaani |
| :--- | :--- |
| **Does it work?** | Live end-to-end on Vercel + Render (`v1.4.0`): voice search, multi-turn chat, interactive route map, stop timeline, and 3.8s ticket verification. |
| **Sarvam depth** | 5 core Sarvam AI capabilities working together in production (`Saaras v4`, `Sarvam 105B`, `Bulbul v4 Flash`, `Document AI`, `Mayura`). |
| **Usefulness** | Solves a daily problem for millions of non-English-first Indian rail travellers — no station codes or multi-tab juggling. |
| **Originality** | India's first voice-first grounded railway desk combining 11-language speech with zero-hallucination SQLite + Haversine verification. |
| **Polish** | Midnight-emerald editorial UI, honest GPS verification badges, installable PWA, stranger-tested on mobile, and transparent latency readouts. |

---

## Real testing & what changed

- **Mobile Stranger Test ([Watch Short](https://youtube.com/shorts/dQURJBwC_FQ?feature=share)):** Tested live on mobile with college friend **Mohit** — tightened voice recording guards (25s cap) and improved local route discoverability.
- **Community & Peer Review:** Incorporated edge-case feedback from **`fat_ball`** (local/suburban station lookups), plus UI polish, honest verification badges (`GPS not checked` instead of assumed live status), and README structure inspiration from **Shambhavi (Red Pen)** and **`GExJAVA`**.
- **Next Roadmap (v2):** Exploring **Railway Digital Twin** integration for real-time corridor congestion simulation (suggested by my college professor).

---

## Run locally

### 1. Backend (FastAPI + SQLite)
```bash
cd backend
python -m venv .venv
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
# macOS / Linux: source .venv/bin/activate
pip install -r requirements.txt
```

Create `backend/.env`:
```env
SARVAM_API_KEY=your_sarvam_api_key
RAILRADAR_API_KEY=your_railradar_api_key
```

Start the API:
```bash
uvicorn main:app --reload --port 8000
```

### 2. Frontend (Next.js 16)
```bash
cd frontend
npm install
```

Create `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Start the web app:
```bash
npm run dev
```

Open `http://localhost:3000`.

---

<div align="center">

Built solo by **Prince Singh Rao** (`@prince29-dev`) for the **Sarvam AI Year-End Hackathon 2026** (Open Initiative Track).

</div>


