<div align="center">

<img src="frontend/public/icon-192.png" alt="RailVaani" width="84" height="84" />

# RailVaani

**Say where you're going. The railway answers.**

Speak in any of 11 Indian languages, or drop an IRCTC ticket. RailVaani checks 416,637 real Indian Railways stops, maps the route, tracks live GPS, and reads the best trains back aloud — built end to end on Sarvam.

[Open the live app →](https://railvaani.vercel.app) · [Watch the demo →](https://youtu.be/M1aIDhoCENI) · [Architecture](#architecture) · [How Sarvam is used](#how-sarvam-is-used) · [API Reference](#api-reference)

<p>
<img src="https://img.shields.io/badge/Sarvam_105B-grounds\_%26_reasons-0b3d2e?style=flat-square&labelColor=1f2937" alt="Sarvam 105B" />
<img src="https://img.shields.io/badge/Saaras_v4-listens_in_11_langs-0b3d2e?style=flat-square&labelColor=1f2937" alt="Saaras v4" />
<img src="https://img.shields.io/badge/Bulbul_v4_Flash-speaks_back-d97706?style=flat-square&labelColor=1f2937" alt="Bulbul v4 Flash" />
<img src="https://img.shields.io/badge/Document_AI-reads_IRCTC_tickets-d97706?style=flat-square&labelColor=1f2937" alt="Document AI" />
<img src="https://img.shields.io/badge/Mayura-translates_alerts-0b3d2e?style=flat-square&labelColor=1f2937" alt="Mayura" />
</p>

<p>
<img src="https://img.shields.io/badge/Next.js_16-PWA-000000?style=flat-square&logo=nextdotjs" alt="Next.js 16" />
<img src="https://img.shields.io/badge/FastAPI-v1.4.0-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
<img src="https://img.shields.io/badge/SQLite-416%2C637_stops-003B57?style=flat-square&logo=sqlite&logoColor=white" alt="SQLite" />
<img src="https://img.shields.io/badge/Vercel-live-000000?style=flat-square&logo=vercel" alt="Vercel" />
<img src="https://img.shields.io/badge/Render-live-46E3B7?style=flat-square&logo=render&logoColor=black" alt="Render" />
</p>

<br />

<img src="docs/hero-strip.png" alt="RailVaani — Mobile Home, Verified Trains, Try Asking, Demo Trips, and 5-Step Sarvam Pipeline" width="100%" />

</div>

> RailVaani is an independent voice companion for Indian Railways schedules, live tracking, and ticket verification. It doesn't book tickets, hold payments, or claim live GPS status when a train hasn't been checked.

## Live Links & Demos

| Resource | Link | Notes | 
| ----- | ----- | ----- | 
| **Live Web App (PWA)** | https://railvaani.vercel.app | Next.js 16.5.3 (Turbopack) on Vercel — desktop & mobile installable | 
| **Final Demo Video (2m 30s)** | https://youtu.be/M1aIDhoCENI | Covers all 5 judging pillars: Hindi, English, Gujarati voice + 3.8s IRCTC ticket scan | 
| **Mobile Stranger Test** | https://youtube.com/shorts/dQURJBwC_FQ?feature=share | Checkpoint 3 real-world phone test with a first-time user (Mohit) | 
| **Backend Health (`v1.4.0`)** | https://railvaani.onrender.com/health | FastAPI on Render (Singapore) — returns version & DB status | 
| **Source Repository** | https://github.com/prince29-dev/Railvaani | Open Initiative Track — Sarvam AI Year-End Hackathon 2026 | 

## What RailVaani does

Over two crore people ride Indian Railways every day, yet checking a train online still feels designed for power users:

1. **The English & Station-Code Barrier:** Traditional portals force passengers to type exact English station codes (`UDZ`, `NDLS`, `ADI`, `BPL`, `HWH`) and juggle rigid date/class dropdowns. Millions of everyday rail travellers prefer speaking naturally in Hindi, Gujarati, Tamil, Bengali, Marathi, or Telugu.

2. **Fragmented Workflows:** Finding a direct train, figuring out a practical split-route connection when no direct train exists, checking live GPS running status, and inspecting every intermediate stop requires hopping across 4–5 different apps or tabs.

3. **LLM Timetable Hallucinations:** Ask a general-purpose chatbot *"Which train goes from Udaipur to Delhi tonight?"* and it will frequently invent non-existent train numbers, outdated departure times, or impossible hub transfers.

Most passengers don't think in station codes. They want to speak out loud — *"जयपुर से दिल्ली की ट्रेन बताइए"* or *"અમદાવાદથી નવી દિલ્હી"* — or upload a photo of their IRCTC ticket and immediately see their verified route, stops, and spoken summary.

## How Sarvam is used

RailVaani is a single, grounded voice-first railway desk. Every train number, departure time, station code, and stop list is resolved against a local **416,637-stop SQLite timetable database** before the language model ever writes a reply.

| Feature | What it actually does | 
| ----- | ----- | 
| 🎙️ **Voice in 11 Indian languages** | Speak naturally in Hindi, English, Tamil, Bengali, Marathi, Gujarati, Telugu, Kannada, Malayalam, Punjabi, or Odia. Auto-detected by **Saaras v4 ASR** with a 25-second mobile guard, and read back concisely by **Bulbul v4 Flash TTS**. | 
| 🚆 **Zero-hallucination schedules** | Queries a local SQLite database of **8,990 stations**, **5,208 trains**, and **416,637 stops**. **Sarvam 105B** reasons strictly over verified tool outputs — never invented timetables. | 
| 🗺️ **Interactive map & stop timeline** | Tap any train card to inspect its full dark-emerald **Leaflet RouteMap**, live GPS beacon (with Re-center control), and searchable **StopTimeline** showing passed, current, and upcoming halts with day labels. | 
| 🔀 **Split-route connections** | When no direct train exists (e.g., `UDZ → MDS → BPL`), computes practical hub transfers using **Haversine corridor filtering** and grades every layover as `SAFE`, `TIGHT`, or `RISKY` with a visual transfer bar. | 
| 🎫 **3.8s IRCTC ticket scanner** | Upload any IRCTC ticket PDF or screenshot. **Sarvam Document AI** extracts train number, travel class, PNR, and date, verifies it against SQLite (e.g., `12964 Mewar Express · 3A` in `3.8s`), and renders the 19-stop route map automatically. | 
| 🧭 **Explore India by rail** | Curated seasonal and New Year trip discovery from your home station — showing real, verified direct train counts for destinations like Jaisalmer, Udaipur, Darjeeling, Varanasi, and Rishikesh with one-tap train lookup. | 
| 🛡️ **Honest verification strips** | Every train card explicitly states what was checked (`✓ Train # Verified · ✓ 416,637 Stops`). When live GPS was not fetched, it honestly displays `GPS not checked` instead of faking an "ON TIME" badge. | 
| 🧠 **Multi-turn context memory** | Ask follow-up questions like *"which one is the most comfortable?"* or *"check live status of the first one"* without repeating your origin, destination, or train number. | 
| 🌐 **Live alert translation** | Translates English rail status updates into regional Indian languages via **Mayura / Sarvam Translate** with an in-memory 256-entry LRU cache. | 
| 📱 **Installable PWA & Quick Drawer** | Responsive Next.js 16 Progressive Web App with an India-first 11-language & home-station picker (`NWR · UDZ`, `NR · NDLS`, `WR · MMCT`, `SR · MAS`, `ER · HWH`, `WCR · BPL`) and a floating `Ask RailVaani` slide-in drawer. | 

## Supported Languages (11 Indian Languages)

RailVaani switches the UI copy, voice recognition, reasoning, and spoken Bulbul v4 Flash readout seamlessly across 11 locales:

| Locale Code | Language | Native Script | Example Voice / Text Prompt | 
| ----- | ----- | ----- | ----- | 
| `hi-IN` | Hindi | हिन्दी | *"जयपुर के लिए सुबह की ट्रेन"* | 
| `en-IN` | Indian English | English | *"Where is train 12964 right now?"* | 
| `gu-IN` | Gujarati | ગુજરાતી | *"અમદાવાદથી નવી દિલ્હી માટે ટ્રેન"* | 
| `ta-IN` | Tamil | தமிழ் | *"சென்னையிலிருந்து பெங்களூரு ரயில்கள்"* | 
| `bn-IN` | Bengali | বাংলা | *"হাওড়া থেকে দিল্লি ট্রেন"* | 
| `mr-IN` | Marathi | मराठी | *"पुण्याहून मुंबईसाठी ट्रेन"* | 
| `te-IN` | Telugu | తెలుగు | *"హైదరాబాద్ నుండి బెంగళూరు రైళ్లు"* | 
| `kn-IN` | Kannada | ಕನ್ನಡ | *"ಬೆಂಗಳೂರಿನಿಂದ ಮೈಸೂರು ರೈಲುಗಳು"* | 
| `ml-IN` | Malayalam | മലയാളം | *"കൊച്ചിയിൽ നിന്ന് തിരുവനന്തപുരത്തേക്ക് ട്രെയിൻ"* | 
| `pa-IN` | Punjabi | ਪੰਜਾਬੀ | *"ਅੰਮ੍ਰਿਤਸਰ ਤੋਂ ਦਿੱਲੀ ਰੇਲਾਂ"* | 
| `od-IN` | Odia | ଓଡ଼ିଆ | *"ଭୁବନେଶ୍ୱରରୁ ଦିଲ୍ଲୀ ଟ୍ରେନ୍"* | 

## How Sarvam Is Used

Sarvam AI is not a single thin wrapper call — it is the core intelligence layer driving speech input, grounded reasoning, document extraction, translation, and spoken output across the entire application:

| Sarvam Capability | Model / API | Role in RailVaani | Implementation File | 
| ----- | ----- | ----- | ----- | 
| **Speech-to-Text (ASR)** | `saaras:v4` | Auto-detects and transcribes voice queries across 11 Indian languages with 25s mobile recording guard | `backend/services/sarvam_client.py` | 
| **Grounded LLM Reasoning** | `sarvam-105b` + Sarvam Prism | Intent classification, multi-turn memory, tool orchestration, and grounded natural-language replies | `backend/services/agent_pipeline.py` | 
| **Text-to-Speech (TTS)** | `bulbul:v4-flash` | Generates low-latency spoken summaries of the top 2–3 trains in the passenger's language | `backend/services/sarvam_client.py` | 
| **Document AI** | `client.doc_ai.parse` | Parses uploaded IRCTC ticket PDFs/images into structured train number, date, class & stations, then cross-verifies against SQLite | `backend/services/ticket_parser.py` | 
| **Text Translation** | `mayura:v1` / `sarvam-translate:v1` | Translates live English rail updates into regional languages with 256-entry LRU caching | `backend/services/translator.py` | 
| **Dictate (Backend Ready)** | `dictate-v1` | Long-form spoken dictation endpoint (`/api/dictate`) ready for extended itinerary notes | `backend/services/dictate_service.py` | 
| **Voice Cloning (Backend Ready)** | Instant Voice Clone | Consented custom voice profile endpoint (`/api/voice-clone`) for personalized rail announcements | `backend/services/voice_clone.py` | 

> **Transparency note:** `Saaras v4`, `Sarvam 105B`, `Bulbul v4 Flash`, `Document AI`, and `Mayura Translate` are all wired end-to-end into the live UI (`Try Every Part`, Voice Mic, Ticket Upload, and Chat). `/api/dictate` and `/api/voice-clone` are deployed and live on the FastAPI backend (`v1.4.0`), intentionally kept off the primary mobile home screen to keep the commuter UX uncluttered.

## Architecture

```
graph LR
  U["Passenger (Voice, Text, or IRCTC Ticket)"] --> FE["Next.js 16 PWA + Leaflet RouteMap"]
  FE --> API["FastAPI Backend (v1.4.0)"]
  API --> ASR["Sarvam Saaras v4 ASR"]
  API --> DOC["Sarvam Document AI"]
  ASR --> LLM["Sarvam 105B Agent Pipeline"]
  DOC --> DB["Local SQLite (8,990 stations · 5,208 trains · 416,637 stops)"]
  LLM --> DB
  LLM --> HAV["Haversine Corridor & Transfer Buffer Engine"]
  LLM --> GPS["RailRadar Live GPS"]
  LLM --> TR["Sarvam Mayura Translate (256-entry LRU)"]
  LLM --> TTS["Sarvam Bulbul v4 Flash TTS"]
  TTS --> FE

```

### Step-by-Step Request Lifecycle

1. **Listen or Scan:**

   * **Voice turn:** Browser captures audio via MediaRecorder (25s mobile safety cap) and sends it to FastAPI → **Saaras v4 ASR** returns transcript + detected language code.

   * **Ticket turn:** Passenger uploads an IRCTC PDF or screenshot → **Sarvam Document AI** extracts tables and text → `ticket_parser.py` matches train number and station codes against SQLite.

2. **Route & Verify (Zero-Hallucination Layer):**

   * Queries the local SQLite database (`8,990` stations, `5,208` trains, `416,637` stops) for direct trains, full halt timelines, and station coordinates.

   * For non-direct routes, computes **Haversine corridor distances** to filter out absurd detours and scores hub transfer windows as `SAFE`, `TIGHT`, or `RISKY`.

3. **Track Live (When Requested):**

   * Calls **RailRadar** for live train running status, delay minutes, current station, and platform info.

   * When live GPS isn't queried for a schedule-only search, cards explicitly render `GPS not checked` rather than fabricating a live badge.

4. **Reason, Ground & Speak Back:**

   * **Sarvam 105B** synthesizes a concise, helpful response strictly grounded in the structured tool results.

   * **Bulbul v4 Flash TTS** returns base64 audio reading the top 2–3 recommendations aloud while the UI renders train cards, the Leaflet route polyline, and the searchable stop timeline — plus a transparent `"Who checked this"` latency breakdown (e.g., `3246.6ms` chat, `3849.8ms` Document AI scan).

## Judging Pillars at a Glance

| Judging Pillar (0–10) | How RailVaani Proves It | 
| ----- | ----- | 
| **1. Does it work?** | Live end-to-end on Vercel + Render (`v1.4.0`). Voice search in Hindi/English/Gujarati, multi-turn chat, interactive Leaflet RouteMap, searchable StopTimeline, Explore India, and 3.8s IRCTC ticket verification all work live in the browser. | 
| **2. Sarvam depth** | 5 Sarvam AI APIs working together in the live user flow (`Saaras v4`, `Sarvam 105B`, `Bulbul v4 Flash`, `Document AI`, `Mayura`), plus `Dictate` and `Voice Clone` deployed on the backend. | 
| **3. Usefulness** | Solves a massive real-world Indian daily need — helping non-English-first rail passengers check direct trains, split-route transfers, New Year rail trips, and IRCTC tickets without memorizing station codes. | 
| **4. Originality** | India's first voice-first, zero-hallucination railway desk combining 11-language Indian speech with a local 416,637-stop SQLite timetable, Haversine corridor filtering, and instant Document AI ticket verification. | 
| **5. Polish** | Midnight-emerald & warm-amber editorial UI, perforated Indian Railways ticket cards, installable PWA, honest GPS verification strips, transparent latency badges, real mobile stranger testing, and clear documentation. | 

## Real Testing, Edge Cases & Community Feedback

Building in public during the hackathon surfaced real issues that directly shaped `v1.4.0`:

* **Mobile Stranger Test ([Watch Short](https://youtube.com/shorts/dQURJBwC_FQ?feature=share)):** Handed RailVaani to college friend **Mohit** on a mobile phone without instructions. Result: added a 25-second mobile voice recording guard, LAN-safe UUID fallback (`crypto.randomUUID` fails on plain-HTTP local phone testing), and clearer one-tap starter prompts.

* **Local & Suburban Station Edge Cases (`fat_ball`):** Community testing highlighted suburban short-hop routes (such as `Bandel → Tribeni`), reinforcing why local station coverage and honest fallback messaging matter more than confident guesses.

* **Honest Claims & Editorial Craft (Shambhavi / Red Pen & `GExJAVA`):** Tightened UI verification strips so `"Live GPS"` and `"ON TIME"` only appear when live RailRadar data was actually fetched (otherwise explicitly showing `GPS not checked`), and adopted a cleaner, scannable README structure.

* **Future Roadmap (v2 — Digital Twin):** Following feedback from my college professor, the next milestone explores **Railway Digital Twin** integration to model real-time corridor congestion and probabilistic delay propagation at transfer hubs.

## API Reference (`v1.4.0`)

Base URL (Production): `https://railvaani.onrender.com`

| Method | Endpoint | Description | 
| ----- | ----- | ----- | 
| `GET` | `/health` | Returns service health, `version: "1.4.0"`, and SQLite database readiness | 
| `POST` | `/api/chat` | Multi-turn grounded text query → returns `reply_text`, `trains`, `connections`, `explore_results`, `live_status`, `timings`, `tool_calls`, and optional `audio_base64` | 
| `POST` | `/api/voice` | Multipart audio upload → **Saaras v4 ASR** → grounded pipeline → **Bulbul v4 Flash TTS** audio + structured cards | 
| `POST` | `/api/analyze-ticket` | Multipart IRCTC ticket PDF/image → **Sarvam Document AI** → verified train metadata, matched stations & live status | 
| `POST` | `/api/translate` | Translates rail alerts/text via **Mayura / Sarvam Translate** with 256-entry LRU cache | 
| `GET` | `/api/route/{train_number}` | Returns ordered station stops, coordinates, arrival/departure timings, and day numbers for Leaflet RouteMap & StopTimeline | 
| `POST` | `/api/dictate` | Long-form speech dictation via **Sarvam Dictate** (`dictate-v1`) | 
| `POST` | `/api/voice-clone` | Consented custom voice cloning endpoint via Sarvam Instant Voice Cloning | 

### Quick Health Verification

```
curl https://railvaani.onrender.com/health

```

## Project Structure

```
Railvaani/
├── backend/
│   ├── main.py                      # FastAPI app (v1.4.0) & all REST endpoints
│   ├── requirements.txt             # Python dependencies
│   ├── data/                        # Local SQLite DB (8,990 stations, 5,208 trains, 416,637 stops)
│   ├── scripts/                     # Timetable ingestion & verification helpers
│   └── services/
│       ├── agent_pipeline.py        # Sarvam 105B multi-turn agent & grounded tool routing
│       ├── sarvam_client.py         # Saaras v4 ASR & Bulbul v4 Flash TTS wrappers
│       ├── train_tools.py           # SQLite queries, Haversine corridor & split-route buffers
│       ├── railradar_client.py      # Live GPS train status integration
│       ├── ticket_parser.py         # Sarvam Document AI IRCTC ticket parser & DB verifier
│       ├── translator.py            # Mayura / Sarvam Translate with 256-entry LRU cache
│       ├── dictate_service.py       # Sarvam Dictate (dictate-v1) service
│       └── voice_clone.py           # Consented Instant Voice Cloning service
├── frontend/
│   ├── public/
│   │   ├── icon-192.png             # PWA icon (192x192)
│   │   └── icon-512.png             # PWA icon (512x512)
│   └── src/
│       ├── app/
│       │   ├── page.tsx             # Main RailVaani workspace, 11-lang modal & Ask drawer
│       │   ├── layout.tsx           # App shell & PWA metadata
│       │   ├── globals.css          # Midnight-emerald theme & dark Leaflet map styling
│       │   ├── manifest.ts          # Next.js PWA web manifest
│       │   └── apple-icon.png       # Apple touch icon
│       └── components/
│           ├── RouteMap.tsx         # Interactive Leaflet map, live GPS beacon & Re-center
│           ├── StopTimeline.tsx     # Searchable halt timeline with passed/current/upcoming states
│           └── TryEveryPart.tsx     # 6 one-tap live Sarvam feature showcase rows
├── docs/
│   └── hero-strip.png               # 5-screen mobile showcase strip
└── README.md

```

## Run Locally

### Prerequisites

* **Python 3.11+**

* **Node.js 20+** and `npm`

* A **Sarvam AI API Key** ([dashboard.sarvam.ai](https://www.google.com/search?q=https%3A%2F%2Fdashboard.sarvam.ai))

* *(Optional)* A **RailRadar API Key** for live GPS running status

### 1. Clone the repository

```
git clone https://github.com/prince29-dev/Railvaani.git
cd Railvaani

```

### 2. Start the Backend (FastAPI + SQLite)

```
cd backend
python -m venv .venv

# Windows PowerShell:
.\.venv\Scripts\Activate.ps1

# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt

```

Create `backend/.env`:

```
SARVAM_API_KEY=your_sarvam_api_key_here
RAILRADAR_API_KEY=your_railradar_api_key_here

```

Run the server:

```
uvicorn main:app --reload --port 8000

```

Verify it is running:

```
curl http://localhost:8000/health

```

### 3. Start the Frontend (Next.js 16)

Open a second terminal:

```
cd frontend
npm install

```

Create `frontend/.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:8000

```

Run the development server (or production build):

```
npm run dev
# Or production build:
npm run build && npm start

```

Open **http://localhost:3000** in your browser.

## Deployment & Operational Notes

* **Frontend:** Deployed on **Vercel** (`frontend/` root directory, Next.js 16.5.3 Turbopack, zero TypeScript errors, static + dynamic prerendering).

* **Backend:** Deployed on **Render** (`backend/` root directory, Singapore region, `uvicorn main:app --host 0.0.0.0 --port $PORT`).

* **Cold-Start Handling:** On Render's free tier, the backend may sleep after 15 minutes of inactivity. RailVaani handles this gracefully in the UI with a clear wake-up banner (`"Waking up the RailVaani server — please wait ~15 seconds and try again."`).

## Roadmap (Post-Hackathon v2)

* **Railway Digital Twin Integration:** Real-time corridor congestion modeling and probabilistic delay alerts at transfer hubs.

* **Expanded Suburban & Local Coverage:** Deeper integration of regional MEMU/DEMU and suburban rail timetables.

* **Offline PWA Timetable Cache:** Service-worker caching of recently viewed routes and stop timelines for low-connectivity train journeys.

* **Live Voice Interruption (Barge-In):** Full-duplex voice conversation for hands-free station concourse usage.

<div align="center">

**Built solo by Prince Singh Rao (`@prince29-dev`)**

Sarvam AI Year-End Hackathon 2026 · Open Initiative Track

[Live App](https://railvaani.vercel.app) · [Demo Video](https://youtu.be/M1aIDhoCENI) · [Stranger Test](https://youtube.com/shorts/dQURJBwC_FQ?feature=share) · [GitHub](https://www.google.com/search?q=https%3A%2F%2Fgithub.com%2Fprince29-dev%2FRailvaani)

</div>

</div>


