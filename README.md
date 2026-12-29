&lt;div align=&quot;center&quot;&gt;

&lt;img src=&quot;frontend/public/icon-192.png&quot; alt=&quot;RailVaani&quot; width=&quot;84&quot; height=&quot;84&quot; /&gt;

# RailVaani

**Say where you're going. The railway answers.**

Speak in any of 11 Indian languages, or drop an IRCTC ticket. RailVaani checks 416,637 real Indian Railways stops, maps the route, tracks live GPS, and reads the best trains back aloud — built end to end on Sarvam.

[Open the live app →](https://railvaani.vercel.app) · [Watch the demo →](https://youtu.be/M1aIDhoCENI) · [Try in 60s](#try-it-in-60-seconds-for-judges) · [How Sarvam is used](#how-sarvam-is-used) · [Architecture](#architecture)

&lt;p&gt;
  &lt;img src=&quot;https://img.shields.io/badge/Sarvam_105B-grounds_%26_reasons-0b3d2e?style=flat-square&amp;labelColor=1f2937&quot; alt=&quot;Sarvam 105B&quot; /&gt;
  &lt;img src=&quot;https://img.shields.io/badge/Saaras_v4-listens_in_11_langs-0b3d2e?style=flat-square&amp;labelColor=1f2937&quot; alt=&quot;Saaras v4&quot; /&gt;
  &lt;img src=&quot;https://img.shields.io/badge/Bulbul_v4_Flash-speaks_back-d97706?style=flat-square&amp;labelColor=1f2937&quot; alt=&quot;Bulbul v4 Flash&quot; /&gt;
  &lt;img src=&quot;https://img.shields.io/badge/Document_AI-reads_IRCTC_tickets-d97706?style=flat-square&amp;labelColor=1f2937&quot; alt=&quot;Document AI&quot; /&gt;
  &lt;img src=&quot;https://img.shields.io/badge/Mayura-translates_alerts-0b3d2e?style=flat-square&amp;labelColor=1f2937&quot; alt=&quot;Mayura&quot; /&gt;
&lt;/p&gt;

&lt;p&gt;
  &lt;img src=&quot;https://img.shields.io/badge/Next.js_16-PWA-000000?style=flat-square&amp;logo=nextdotjs&quot; alt=&quot;Next.js 16&quot; /&gt;
  &lt;img src=&quot;https://img.shields.io/badge/FastAPI-v1.4.0-009688?style=flat-square&amp;logo=fastapi&amp;logoColor=white&quot; alt=&quot;FastAPI&quot; /&gt;
  &lt;img src=&quot;https://img.shields.io/badge/SQLite-416%2C637_stops-003B57?style=flat-square&amp;logo=sqlite&amp;logoColor=white&quot; alt=&quot;SQLite&quot; /&gt;
  &lt;img src=&quot;https://img.shields.io/badge/Vercel-live-000000?style=flat-square&amp;logo=vercel&quot; alt=&quot;Vercel&quot; /&gt;
  &lt;img src=&quot;https://img.shields.io/badge/Render-live-46E3B7?style=flat-square&amp;logo=render&amp;logoColor=black&quot; alt=&quot;Render&quot; /&gt;
&lt;/p&gt;

&lt;br /&gt;

&lt;img src=&quot;docs/hero-strip.png&quot; alt=&quot;RailVaani — Mobile Home, Verified Trains, Try Asking, Demo Trips, and 5-Step Sarvam Pipeline&quot; width=&quot;100%&quot; /&gt;

&lt;/div&gt;

> RailVaani is an independent voice companion for Indian Railways schedules, live tracking, and ticket verification. It doesn't book tickets, hold payments, or claim live GPS status when a train hasn't been checked.

---

## Live Links & Demos

| Resource | Link | Notes |
| :--- | :--- | :--- |
| **Live Web App (PWA)** | https://railvaani.vercel.app | Next.js 16.5.3 (Turbopack) on Vercel — desktop & mobile installable |
| **Final Demo Video (2m 30s)** | https://youtu.be/M1aIDhoCENI | Covers all 5 judging pillars: Hindi, English, Gujarati voice + 3.8s IRCTC ticket scan |
| **Mobile Stranger Test** | https://youtube.com/shorts/dQURJBwC_FQ?feature=share | Checkpoint 3 real-world phone test with a first-time user (Mohit) |
| **Backend Health (`v1.4.0`)** | https://railvaani.onrender.com/health | FastAPI on Render (Singapore) — returns version & DB status |
| **Source Repository** | https://github.com/prince29-dev/Railvaani | Open Initiative Track — Sarvam AI Year-End Hackathon 2026 |

---

## The Problem

Over two crore people ride Indian Railways every day, yet checking a train online still feels designed for power users:

1. **The English & Station-Code Barrier:** Traditional portals force passengers to type exact English station codes (`UDZ`, `NDLS`, `ADI`, `BPL`, `HWH`) and juggle rigid dropdowns. Millions of everyday travellers prefer speaking naturally in Hindi, Gujarati, Tamil, Bengali, Marathi, or Telugu.
2. **Fragmented Workflows:** Finding a direct train, figuring out a practical split-route connection when no direct train exists, checking live GPS running status, and inspecting every intermediate stop requires hopping across 4–5 different apps or tabs.
3. **LLM Timetable Hallucinations:** Ask a general-purpose chatbot *"Which train goes from Udaipur to Delhi tonight?"* and it will frequently invent non-existent train numbers, outdated timings, or impossible hub transfers.

Most passengers don't think in station codes. They want to speak out loud — *"जयपुर से दिल्ली की ट्रेन बताइए"* or *"અમદાવાદથી નવી દિલ્હી"* — or upload a photo of their IRCTC ticket and immediately see their verified route, stops, and spoken summary.

---

## What RailVaani Does

Every train number, departure time, station code, and stop list is resolved against a local **416,637-stop SQLite timetable database** before Sarvam 105B ever writes a reply.

| Feature | What it actually does |
| :--- | :--- |
| 🎙️ **Voice in 11 Indian languages** | Speak naturally in Hindi, English, Tamil, Bengali, Marathi, Gujarati, Telugu, Kannada, Malayalam, Punjabi, or Odia. Auto-detected by **Saaras v4 ASR** (25s mobile guard) and read back briefly by **Bulbul v4 Flash TTS**. |
| 🚆 **Zero-hallucination schedules** | Queries a local SQLite database of **8,990 stations**, **5,208 trains**, and **416,637 stops**. **Sarvam 105B** reasons strictly over verified tool outputs — never invented timetables. |
| 🗺️ **Interactive map & stop timeline** | Tap any train card to inspect its dark-emerald **Leaflet RouteMap**, live GPS beacon (with Re-center control), and searchable **StopTimeline** with passed, current, and upcoming halts. |
| 🔀 **Split-route connections** | When no direct train exists (e.g., `UDZ → MDS → BPL`), computes practical hub transfers using **Haversine corridor filtering** and grades every layover `SAFE`, `TIGHT`, or `RISKY`. |
| 🎫 **3.8s IRCTC ticket scanner** | Upload any IRCTC ticket PDF or screenshot. **Sarvam Document AI** extracts train number, class, and date, verifies it against SQLite (e.g., `12964 Mewar Express · 3A` in `3.8s`), and draws the 19-stop route map automatically. |
| 🧭 **Explore India by rail** | Curated seasonal and New Year trip discovery from your home station — showing verified direct train counts with one-tap route lookup. |
| 🛡️ **Honest verification strips** | Every card shows what was checked (`✓ Train # Verified · ✓ 416,637 Stops`). If live GPS wasn't fetched, it honestly says `GPS not checked` instead of faking an "ON TIME" badge. |
| 🧠 **Multi-turn context memory** | Ask follow-ups like *"which one is the most comfortable?"* without repeating your origin, destination, or train number. |
| 🌐 **Live alert translation** | Translates English rail status updates into regional Indian languages via **Mayura / Sarvam Translate** with a 256-entry LRU cache. |
| 📱 **Installable PWA & Quick Drawer** | Responsive Next.js 16 Progressive Web App with an India-first 11-language & home-station picker and floating `Ask RailVaani` slide-in drawer. |

---

## Screens

Designed phone-first and tested across mobile and desktop viewports — showing real outputs, honest verification badges, and live Sarvam voice + Document AI flows.

&lt;img src=&quot;docs/screens-grid.png&quot; alt=&quot;RailVaani Screens — Mobile Home, Verified Cards, 5-Step Pipeline, RouteMap &amp; Timeline, Gujarati Voice, and 3.8s IRCTC Ticket Verification&quot; width=&quot;100%&quot; /&gt;

- **Top row (Mobile PWA):** Home (11 languages, one input box) · Verified train cards (`✓ Train # Verified · ✓ 416,637 Stops · GPS not checked`) + live voice · 5-step Sarvam pipeline.
- **Bottom row (Desktop):** Synced dark-emerald Leaflet RouteMap + 104-stop searchable StopTimeline · Live Gujarati voice (`Saaras v4` → `Bulbul v4 Flash`) · **Sarvam Document AI** ticket scan (`12964 Mewar Express` verified in `3.8s`).

---

## Try it in 60 seconds (for judges)

1. Open [railvaani.vercel.app](https://railvaani.vercel.app) and tap **Where is train 12964 right now?** (or scroll to **Try every part** → **Track a live train**).
2. Ask in plain words: **"Delhi to Jaipur"** — watch the 4-stage loader query SQLite, draw the dark-emerald **RouteMap**, open the searchable **StopTimeline**, and play the **Bulbul v4 Flash** voice summary.
3. Look at the bottom strip of any train card — notice how it honestly displays **`✓ Train # Verified · ✓ 416,637 Stops · GPS not checked`** when live GPS wasn't requested.
4. Switch the top-right language picker to **ગુજરાતી (Gujarati)** or **தமிழ் (Tamil)** and tap the **mic** button — speak a route in your language (e.g., *"અમદાવાદથી નવી દિલ્હી"*).
5. Tap the **paperclip** icon and upload any IRCTC ticket PDF or screenshot — **Sarvam Document AI** verifies the train in ~3.8 seconds and plots its full route.
6. Expand **`Who checked this: ...ms`** below any reply to inspect the exact latency and verification steps.

---

## What real people changed

RailVaani was handed to real users and hackathon reviewers with minimal explanation. Every issue below was fixed or logged honestly:

| What happened | What RailVaani does now |
| :--- | :--- |
| During the mobile stranger test with **Mohit**, long recordings on spotty connections risked stalling the request | Added a hard **25-second mobile recording guard** on the mic with live countdown feedback |
| Plain-HTTP local phone testing broke `crypto.randomUUID()` when creating chat message IDs | Added a safe fallback UUID generator (`uid()`) so LAN mobile testing never crashes |
| Reviewers (**Shambhavi / Red Pen** & **`GExJAVA`**) flagged assumed live badges when only schedule data was fetched | Replaced generic badges with honest verification strips: **`Live GPS`** appears only with live RailRadar data; otherwise cards say **`GPS not checked`** |
| **First-time testers** weren't sure what to try first on an empty screen | Added the **`पूछिए · Try asking`** card, 4 clickable **Demo trip tickets**, and the 6-row **`Try every part`** showcase |
| **`fat_ball`** tested suburban short-hop routes (`Bandel → Tribeni`), exposing local-stop coverage gaps | Documented regional/suburban coverage transparently and prioritized MEMU/DEMU expansion on the v2 roadmap |
| **College professor** suggested simulating hub congestion instead of treating transfers purely statically | Added **Railway Digital Twin** integration to the post-hackathon v2 roadmap |

---

## How Sarvam is used

Every AI step goes through Sarvam — and every product does real work in production:

| Product | What it does in RailVaani | API it calls | Code |
| :--- | :--- | :--- | :--- |
| **Saaras v4 (ASR)** | Auto-detects & transcribes voice queries across 11 Indian languages with 25s mobile guard | `POST /speech-to-text` | [sarvam\_client.py](https://www.google.com/search?q=backend%2Fservices%2Fsarvam_client.py) |
| **Sarvam 105B + Prism** | Multi-turn context memory, intent routing, and grounded answers over SQLite tool outputs | `POST /v2/chat/completions` | [agent\_pipeline.py](https://www.google.com/search?q=backend%2Fservices%2Fagent_pipeline.py) |
| **Bulbul v4 Flash (TTS)** | Speaks concise summaries of the top 2–3 trains aloud in the user's chosen language | `POST /text-to-speech` | [sarvam\_client.py](https://www.google.com/search?q=backend%2Fservices%2Fsarvam_client.py) |
| **Document AI** | Parses uploaded IRCTC ticket PDFs & screenshots into structured train/PNR data verified against SQLite | `POST /doc-ai/v1/job/parse` | [ticket\_parser.py](https://www.google.com/search?q=backend%2Fservices%2Fticket_parser.py) |
| **Mayura / Sarvam Translate** | Translates live English rail status alerts into regional languages (256-entry LRU cache) | `POST /translate` | [translator.py](https://www.google.com/search?q=backend%2Fservices%2Ftranslator.py) |
| **Dictate (`v1.4.0` API)** | Long-form spoken dictation endpoint ready for extended travel notes | `POST /api/dictate` (`dictate-v1`) | [dictate\_service.py](https://www.google.com/search?q=backend%2Fservices%2Fdictate_service.py) |
| **Instant Voice Clone (`v1.4.0` API)** | Consented custom voice profile endpoint for personalized announcements | `POST /api/voice-clone` | [voice\_clone.py](https://www.google.com/search?q=backend%2Fservices%2Fvoice_clone.py) |

**Indian languages supported (11):** हिन्दी (Hindi), English (`en-IN`), தமிழ் (Tamil), বাংলা (Bengali), मराठी (Marathi), ગુજરાતી (Gujarati), తెలుగు (Telugu), ಕನ್ನಡ (Kannada), മലയാളം (Malayalam), ਪੰਜਾਬੀ (Punjabi), ଓଡ଼ିଆ (Odia).

---

## Architecture

```mermaid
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

1. **Listen or Scan:** Voice goes to **Saaras v4**; IRCTC tickets go to **Sarvam Document AI**.
2. **Route & Verify:** Stations, train numbers, direct routes, and Haversine split-route hubs are resolved against the local **416,637-stop SQLite database** and **RailRadar**.
3. **Reason, Ground & Speak:** **Sarvam 105B** replies strictly from verified tool outputs; **Bulbul v4 Flash** reads the top 2–3 trains aloud while the UI renders cards, map, and timeline with a transparent `"Who checked this: ...ms"` breakdown.

---

## Judging Pillars at a Glance

| Pillar (0–10) | Evidence in RailVaani |
| :--- | :--- |
| **1. Does it work?** | Live end-to-end on Vercel + Render (`v1.4.0`): voice search in Hindi/English/Gujarati, multi-turn chat, Leaflet RouteMap, StopTimeline, Explore India, and 3.8s ticket verification. |
| **2. Sarvam depth** | 5 core Sarvam AI capabilities wired live in the UI (`Saaras v4`, `Sarvam 105B`, `Bulbul v4 Flash`, `Document AI`, `Mayura`), plus `Dictate` & `Voice Clone` deployed on the backend. |
| **3. Usefulness** | Solves a daily problem for non-English-first Indian rail travellers — no station codes or multi-tab juggling. |
| **4. Originality** | India's first voice-first grounded railway desk combining 11-language speech with zero-hallucination SQLite + Haversine verification and instant Document AI ticket scans. |
| **5. Polish** | Midnight-emerald editorial UI, perforated Indian Railways ticket cards, installable PWA, honest GPS badges, mobile stranger-tested, and clear documentation. |

---

## API Reference (`v1.4.0`)

Base URL (Production): `https://railvaani.onrender.com`

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Service health, `version: "1.4.0"`, and SQLite DB readiness |
| `POST` | `/api/chat` | Multi-turn grounded text query → `reply_text`, `trains`, `connections`, `explore_results`, `live_status`, `timings`, `audio_base64` |
| `POST` | `/api/voice` | Multipart audio → **Saaras v4 ASR** → grounded pipeline → **Bulbul v4 Flash TTS** + cards |
| `POST` | `/api/analyze-ticket` | Multipart IRCTC PDF/image → **Sarvam Document AI** → verified train metadata & live status |
| `POST` | `/api/translate` | Regional translation via **Mayura / Sarvam Translate** with 256-entry LRU cache |
| `GET` | `/api/route/{train_number}` | Ordered station stops, coordinates, arrival/departure timings & day numbers for RouteMap & StopTimeline |
| `POST` | `/api/dictate` | Long-form dictation via **Sarvam Dictate** (`dictate-v1`) |
| `POST` | `/api/voice-clone` | Consented custom voice profile endpoint via Sarvam Instant Voice Cloning |

---

## Project Structure

```text
Railvaani/
├── backend/
│   ├── main.py                      # FastAPI app (v1.4.0) & REST endpoints
│   ├── requirements.txt             # Python dependencies
│   ├── data/                        # SQLite DB (8,990 stations · 5,208 trains · 416,637 stops)
│   └── services/
│       ├── agent_pipeline.py        # Sarvam 105B multi-turn agent & tool routing
│       ├── sarvam_client.py         # Saaras v4 ASR & Bulbul v4 Flash TTS wrappers
│       ├── train_tools.py           # SQLite queries, Haversine & split-route buffers
│       ├── railradar_client.py      # Live GPS status integration
│       ├── ticket_parser.py         # Sarvam Document AI IRCTC parser & DB verifier
│       ├── translator.py            # Mayura / Sarvam Translate (256-entry LRU)
│       ├── dictate_service.py       # Sarvam Dictate (dictate-v1)
│       └── voice_clone.py           # Consented Instant Voice Cloning
├── frontend/
│   ├── public/                      # icon-192.png, icon-512.png
│   └── src/
│       ├── app/                     # page.tsx, layout.tsx, globals.css, manifest.ts
│       └── components/              # RouteMap.tsx, StopTimeline.tsx, TryEveryPart.tsx
├── docs/
│   ├── hero-strip.png               # 5-screen mobile hero strip
│   └── screens-grid.png             # 6-screen mobile + desktop showcase
└── README.md
```

---

## Run Locally

### 1. Backend (FastAPI + SQLite)
```bash
git clone https://github.com/prince29-dev/Railvaani.git
cd Railvaani/backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1   # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
```

Create `backend/.env`:
```env
SARVAM_API_KEY=your_sarvam_api_key
RAILRADAR_API_KEY=your_railradar_api_key
```

Run FastAPI:
```bash
uvicorn main:app --reload --port 8000
```

### 2. Frontend (Next.js 16)
```bash
cd ../frontend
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

Open **http://localhost:3000**.

---

## Roadmap (Post-Hackathon v2)

- **Railway Digital Twin Integration:** Real-time corridor congestion modeling and probabilistic delay propagation at transfer hubs.
- **Expanded Suburban & Local Coverage:** Deeper regional MEMU/DEMU and suburban rail timetables.
- **Offline PWA Timetable Cache:** Service-worker caching of recently viewed routes for low-connectivity journeys.
- **Live Voice Interruption (Barge-In):** Full-duplex voice mode for hands-free station concourse usage.

---

&lt;div align=&quot;center&quot;&gt;

**Built solo by Prince Singh Rao (`@prince29-dev`)**  
Sarvam AI Year-End Hackathon 2026 · Open Initiative Track

[Live App](https://railvaani.vercel.app) · [Demo Video](https://youtu.be/M1aIDhoCENI) · [Stranger Test](https://youtube.com/shorts/dQURJBwC_FQ?feature=share) · [GitHub](https://www.google.com/search?q=https%3A%2F%2Fgithub.com%2Fprince29-dev%2FRailvaani)

&lt;/div&gt;

