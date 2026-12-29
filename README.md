# RailVaani â€” Say Where Youâ€™re Going. The Railway Answers.

> A live, multilingual, voice-first Indian Railways assistant across **11 Indian languages**, built end-to-end on **Sarvam AI** (`Saaras v4`, `Sarvam 105B`, `Bulbul v4 Flash`, `Document AI`, and `Sarvam Prism`) and grounded in a local **SQLite database of 8,990 stations, 5,208 trains, and 416,637 stops** plus real-time **RailRadar GPS** data.

**Live App:** [railvaani.vercel.app](https://railvaani.vercel.app) Â· **API Health:** [railvaani.onrender.com/health](https://www.google.com/search?q=https%3A%2F%2Frailvaani.onrender.com%2Fhealth) (`v1.3.0`) Â· **Source:** [github.com/prince29-dev/Railvaani](https://www.google.com/search?q=https%3A%2F%2Fgithub.com%2Fprince29-dev%2FRailvaani) Â· **Track:** `Open Initiative` Â· **Hackathon:** Sarvam AI Year-End Hackathon 2026









---

## Table of Contents

1. [The Problem](#the-problem)
2. [Try It in 60 Seconds (For Judges)](#try-it-in-60-seconds-for-judges)
3. [What RailVaani Does](#what-railvaani-does)
4. [What Real People Changed](#what-real-people-changed)
5. [Real Measured Latency Benchmarks](#real-measured-latency-benchmarks)
6. [How Sarvam AI Is Used](#how-sarvam-ai-is-used)
7. [Engineering Highlight 1: Haversine Corridor Filter](#engineering-highlight-1-haversine-corridor-filter)
8. [Engineering Highlight 2: IRCTC Ticket Scanner (`Document AI`)](#engineering-highlight-2-irctc-ticket-scanner-document-ai)
9. [Architecture](#architecture)
10. [The 7 Grounded Agent Tools](#the-7-grounded-agent-tools)
11. [Database Schema (`railvaani.db`)](#database-schema-railvaanidb)
12. [REST API Reference](#rest-api-reference)
13. [Frontend Design System ("Indian Railways Editorial")](#frontend-design-system-indian-railways-editorial)
14. [Supported Languages (11)](#supported-languages-11)
15. [Privacy, Grounding & Honest Limits](#privacy-grounding--honest-limits)
16. [Local Development Setup](#local-development-setup)
17. [Deployment (Render + Vercel)](#deployment-render--vercel)
18. [Repository Structure](#repository-structure)
19. [Demo & Testing Videos](#demo--testing-videos)
20. [Roadmap](#roadmap)
21. [Credits & Hackathon Context](#credits--hackathon-context)

---

## The Problem

Over 20 million passengers ride Indian Railways every day. For millions of travelers in tier-2, tier-3 towns, and villages, checking a train shouldn't require navigating cramped English-only dropdowns, typing exact 5-digit train numbers, or guessing station codes like `BDTS` or `NDLS`.

When a passenger simply asks out loud â€” *"Arey meri train kahan pahunchi?"* or *"Udaipur se Bhopal kaise jaun?"* â€” existing tools fall short in three ways:

1. **Language & Literacy Friction:** Most railway apps assume comfortable English typing and exact station spellings.
2. **Unreliable AI Answers:** Generic chatbots hallucinate train numbers, invent timings, or guess platform delays from stale memory.
3. **The Missing-Direct-Train Dead End:** When no direct train exists (or seats are waitlisted), travelers are left manually cross-checking junctions and transfer times on separate tabs.
4. **Manual Ticket Re-Entry:** Even when a passenger already has an IRCTC ticket PDF or screenshot, they still have to read out the 5-digit train number and re-type it to check live delays and route maps.

**RailVaani** turns the entire Indian Railways timetable, live GPS tracking, corridor-aware split-route planning, and IRCTC ticket parsing into a single voice-first conversation in the passenger's own language â€” where **models listen, read, reason, and speak, while deterministic SQLite code and live RailRadar APIs supply every fact.**

---

## Try It in 60 Seconds (For Judges)

> **Note:** The backend runs on Render's free tier (Singapore region). If it has been idle, the first request may take ~15â€“45 seconds to wake up; the UI displays a friendly amber notice instead of a raw error.

1. Open **[railvaani.vercel.app](https://railvaani.vercel.app)**. Switch the top-right language dropdown between **à¤¹à¤¿à¤¨à¥à¤¦à¥€**, **à®¤à®®à®¿à®´à¯**, **à¦¬à¦¾à¦‚à¦²à¦¾**, and **English** â€” watch the editorial serif headline and subhead switch immediately.
2. Tap the **UDZ â†’ MDS â†’ BPL** perforated ticket (`SAFE Â· 122m`). This calls `GET /api/connecting?origin=Udaipur&destination=Bhopal` directly (zero LLM credits) and renders real split-route connecting tickets with **View Leg 1 Map** and **View Leg 2 Map** toggles.
3. Tap **Explore Hidden Gems** (`December`). This calls `GET /api/explore?month=12&tier=hidden_gem` and displays curated offbeat destinations with verified station codes (`BDM`, `RMM`, etc.).
4. Tap **12964 Mewar Express** (`à¤¹à¤¿à¤¨à¥à¤¦à¥€`) to run the full voice-ready pipeline (`Sarvam 105B â†’ RailRadar live GPS â†’ Bulbul v4 Flash audio`). Watch the 4-stage live progress indicator and the emerald route polyline plot on the Leaflet map.
5. Tap the **Paperclip** button beside the message bar to upload an **IRCTC ticket PDF or screenshot** (`Document AI`). RailVaani extracts the train number and station codes, verifies them against `railvaani.db`, fetches live RailRadar status, and renders a perforated **`TICKET VERIFIED`** card.
6. Expand **Who checked this** on any assistant reply to inspect exact `ASR`, `LLM`, `TTS`, and `Total` latencies plus the raw `tool_calls` JSON.
7. Tap the **microphone button**, ask a follow-up question in Hindi, Tamil, or English (up to 25 seconds with live countdown & auto-stop), and notice how **multi-turn conversation memory** understands references like *"inmein sabse comfortably kaunsi?"* without repeating the route.

---

## What RailVaani Does

- **11-Language Voice-First Interface:** Speak naturally using **Saaras v4 ASR** (auto language detection) and hear crisp, natural spoken replies generated with **Bulbul v4 Flash TTS** (`24kHz`).
- **IRCTC Ticket Scanner (`Document AI`):** Upload a ticket PDF, JPEG, PNG, or TIFF via the Paperclip button. **Sarvam Document AI** extracts structured text, deterministic code verifies the 5-digit train number and station codes against `railvaani.db`, and RailRadar fetches live running status â€” all surfaced in a perforated **`TICKET VERIFIED`** card.
- **Hybrid Schedule + Live GPS Tracking:** Combines instant offline SQLite schedule lookups (**8,990 stations**, **5,208 trains**, **416,637 stops**) with live **RailRadar** running status, current station, delay in minutes, and class-wise fare estimates.
- **Buffer-Aware Connecting Trains (`find_connecting_trains`):** When direct trains don't exist or travelers need split routes, RailVaani computes 2-leg hub transfers (`origin â†’ hub â†’ destination`), handles midnight wraparound (`00:53 â†’ 02:55 = 122 min`), filters out geographic detours using **Haversine geometry**, and labels every transfer **`SAFE`** (`60+ min`), **`TIGHT`** (`35â€“59 min`), or **`RISKY`** (`< 35 min`).
- **Multi-Turn Memory Without Repeating Routes:** Retains the last 8 conversation turns so follow-up questions (*"Which one is most comfortable?"*, *"What's the fare?"*) resolve naturally.
- **Interactive RailRadar Route Map & Stop Timeline:** Plots every halt on a dark emerald **Leaflet + OpenStreetMap** canvas with a pulsing live marker, station-code labels, and ordered halt timeline â€” including **Leg 1 / Leg 2** map switching for split routes.
- **Explore India by Train:** Curated **22-destination dataset** (`10` iconic `top_10` + `12` `hidden_gem` spots, every station code verified against `railvaani.db`) filterable by month, tier, theme tag, or starting city with real direct train counts attached.
- **Per-Reply Transparency ("Who checked this"):** Every assistant turn shows exact millisecond latency breakdowns (`ASR`, `LLM`, `TTS`, `Total`) and an expandable `tool_calls` log so anyone can verify grounding instead of trusting blind prose.
- **Zero-Key-Leak Architecture:** The Sarvam API key lives strictly on the FastAPI backend (`backend/.env` / Render environment variables) and never reaches the browser.

---

## What Real People Changed

RailVaani was tested live on real phones, handed to an unscripted first-time user (**Checkpoint 3: The Stranger Test**), and shared with fellow builders during **Checkpoint 4: Swap and Cheer**. Every finding below resulted in a shipped fix (or a tracked bug in [Known Limitations](#privacy-grounding--honest-limits)):

| What Happened in Real Testing | Root Cause | What RailVaani Does Now |
|---|---|---|
| A mobile user saw a huge wall of raw HTTP headers ending in `Audio duration exceeds the maximum limit of 30 seconds.` | Saaras v4 REST API enforces a hard 30s audio cap, and raw SDK exception strings leaked straight to the client. | Added a **25-second live recording countdown + auto-stop** in `page.tsx`, plus friendly HTTP `400` / `429` / `500` error mapping in `backend/main.py` with zero header leaks. |
| During the **Stranger Test** (`my college friend`, unscripted Hindi query on mobile), he stared quietly at the screen for ~4â€“6 seconds waiting for the answer. | There was no step-by-step status feedback during ASR + LLM + TTS processing. | Added an honest **4-stage cycling progress indicator** (*"Reading your questionâ€¦ â†’ Searching 416,637 stopsâ€¦ â†’ Checking live RailRadar dataâ€¦ â†’ Preparing Bulbul v4 voiceâ€¦"*). |
| In the same Stranger Test, the first spoken reply read **all 7 trains aloud (~33s)**, forcing the user to wait before asking a follow-up. | Verbose spoken responses inflated Bulbul v4 TTS duration and time-to-turn. | Updated `_build_system_prompt()` in `agent_pipeline.py` so Bulbul v4 speaks **only the top 2â€“3 best trains (< ~55 words)** while displaying all trains on screen cards. |
| Connecting train search for **Udaipur â†’ Bhopal** initially returned **Etawah (`ETUE`, UP)** and **Barddhaman (`BWN`, West Bengal)** as transfer hubs. | `stops.distance` in `railvaani.db` is sparse/`null`, so naive SQL self-joins returned the first arbitrary rows in index order. | Implemented a **Haversine geographic corridor filter** on `stations(lat, lon)` (`route_km <= 1.45 * direct_km`). `UDZ â†’ BPL` now cleanly returns **Mandasor (`MDS`, `404.2 km`, `122 min SAFE`)**. |
| Asking *"à¤®à¥à¤à¥‡ à¤‰à¤¦à¤¯à¤ªà¥à¤° à¤¸à¥‡ à¤­à¥‹à¤ªà¤¾à¤² à¤œà¤¾à¤¨à¤¾ à¤¹à¥ˆ"* left the map stuck on the previous train (`19216 Â· Saurashtra Express`). | `syncMapFromResponse()` only inspected `live_status` and `trains`, ignoring the new `connections[]` array. | Updated `syncMapFromResponse()` to load `connections[0].leg1.train_number` automatically, added **View Leg 1 Map / View Leg 2 Map** buttons, and added a `routeRequest` race-condition guard. |
| iPhone Safari & plain-HTTP LAN testing risked broken audio uploads or missing `crypto.randomUUID`. | `MediaRecorder` outputs `mp4` on Safari, and `crypto.randomUUID()` requires a secure context. | Added MIME-aware `voice.mp4` / `voice.webm` detection and a safe `uid()` fallback for local phone testing. |
| Idle Render free-tier spin-down showed a raw `Failed to fetch` error banner. | Browser network exceptions surfaced verbatim without context. | Wrapped all fetches in a typed `api<T>()` helper catching network failures and `502`/`503`/`504` with a clear server wake-up notice and amber status dot. |
| Community tester **`fat_ball`** reported **Bandel â†’ Tribeni** returning an express train where only suburban locals stop. | Local/suburban EMU stops and tool-skip edge cases need a strict DB-presence guardrail. | Logged under [Known Limitations](#privacy-grounding--honest-limits) for Day 4 deterministic DB verification & forced-tool guardrail fix. |

---

## Real Measured Latency Benchmarks

Actual end-to-end timings captured from live production screenshots (Render free tier in Singapore â†’ Sarvam AI APIs â†’ Browser):

| Query Type | Route / Prompt | `ASR` (`Saaras v4`) | `LLM` (`Sarvam 105B` + Tools) | `TTS` (`Bulbul v4 Flash`) | `Total` |
|---|---|---:|---:|---:|---:|
| Direct trains (Hindi) | Rajkot â†’ Mumbai | `833.1 ms` | `1771.9 ms` | `2517.8 ms` | **`5122.8 ms`** |
| Connecting split route (Hindi) | Udaipur â†’ Bhopal (`UDZ â†’ MDS â†’ BPL`) | `680.3 ms` | `3343.4 ms` | `2535.4 ms` | **`6559.1 ms`** |
| Follow-up / direct LLM turn* | Jaipur â†’ Nasik (tool skipped â€” see [Known Limits](#privacy-grounding--honest-limits)) | `497.7 ms` | `406.2 ms` | `2150.0 ms` | `3053.9 ms` |

**Key Engineering Insight:** Across grounded turns, **`Bulbul v4 Flash` TTS accounts for ~39%â€“49% of total perceived latency**. That measurement directly drove the Stranger Test prompt upgrade limiting spoken output to concise 2â€“3 sentence summaries (top 2â€“3 options aloud, full structured results on cards).

---

## How Sarvam AI Is Used

Every core language, voice, and document-reading step in RailVaani runs on **Sarvam AI** â€” no filler integrations:

| Sarvam Product | Role in RailVaani | Model / API Used | File |
|---|---|---|---|
| **Saaras v4** | Auto-detects spoken language across 11 Indian languages and transcribes passenger audio (with 25s mobile guard). | `saaras:v4` Â· `client.speech_to_text.transcribe` | `backend/services/agent_pipeline.py` |
| **Sarvam 105B** | Multi-turn conversation memory, intent detection, tool calling across 7 deterministic tools, and natural spoken-friendly summaries. | `sarvam-105b-conversations` Â· `client.chat.completions` | `backend/services/agent_pipeline.py` |
| **Bulbul v4 Flash** | Synthesizes crisp `24kHz` natural voice responses in the user's detected/selected language (`shubh_enhi_ads` default speaker). | `bulbul:v4-flash` Â· `client.text_to_speech.convert` | `backend/services/agent_pipeline.py` |
| **Document AI** | Parses uploaded IRCTC ticket PDFs/images asynchronously into structured Markdown before deterministic SQLite verification + live RailRadar tracking. | `client.doc_ai.parse` Â· `get_status` Â· `get_download_url` | `backend/services/ticket_parser.py` |
| **Sarvam Prism** | Credited in the hackathon product evaluation for routing/verification architecture exploration. | Tracked in project evaluation | â€” |

---

## Engineering Highlight 1: Haversine Corridor Filter

Indian Railways has **416,637 stop rows** in `railvaani.db`, and the `stops.distance` column is frequently `NULL`. A naive 2-leg SQL self-join (`origin â†’ hub â†’ destination`) produced absurd detours like routing **Udaipur â†’ Bhopal** through **Barddhaman (`BWN`, West Bengal)** (~2,900 km!).

RailVaani fixes this deterministically with **zero external geospatial libraries**:

1. Look up `(lat, lon)` for origin and destination from the `stations` table.
2. Compute great-circle **direct distance** using the Haversine formula:
   ```text
   a = sinÂ²(Î”lat / 2) + cos(latâ‚) Â· cos(latâ‚‚) Â· sinÂ²(Î”lon / 2)
   d = 2R Â· atan2(âˆša, âˆš(1 âˆ’ a))   where R = 6371 km
   ```
3. Pre-filter candidate hubs in SQL via a latitude/longitude bounding box for millisecond performance.
4. Keep only hub stations satisfying:
   - `leg1_km >= 30` and `leg2_km >= 30`
   - `leg1_km + leg2_km <= max(direct_km * 1.45, direct_km + 120)`
5. Compute hub transfer buffer with **midnight wraparound**:
   ```python
   buffer_mins = dep_m - arr_m
   if buffer_mins < 0:
       buffer_mins += 1440
   ```
6. Classify each transfer using Railway 12306-inspired safety thresholds:
   - **`SAFE`**: `60â€“360 min`
   - **`TIGHT`**: `35â€“59 min`
   - **`RISKY`**: `< 35 min` (excluded by default unless `min_buffer_mins` is lowered)
7. Sort by `(total_air_km, status_rank, buffer_mins)`.

**Verified Live Output (`GET /api/connecting?origin=Udaipur&destination=Bhopal`):**

- **Hub:** Mandasor (`MDS`) Â· **`404.2 km`** Â· **`122 min` (`SAFE`)**
  - Leg 1: `19658` Udaipur Indore Express (`UDZ 20:35 â†’ MDS 00:53`)
  - Leg 2: `19711` Jaipur-Bhopal Express (`MDS 02:55 â†’ BPL 11:25`)
- **Hub:** Mandasor (`MDS`) Â· **`404.2 km`** Â· **`53 min` (`TIGHT`)**
  - Leg 1: `12996` Udaipur Bandra SF Express Slip (`UDZ 21:35 â†’ MDS 02:02`)
  - Leg 2: `19711` Jaipur-Bhopal Express (`MDS 02:55 â†’ BPL 11:25`)

---

## Engineering Highlight 2: IRCTC Ticket Scanner (`Document AI`)

Passengers often receive their ticket as a PDF or WhatsApp screenshot. Instead of asking them to type a 5-digit train number manually, RailVaani lets them tap the **Paperclip** icon right inside the chat bar and upload the ticket directly.

### How `backend/services/ticket_parser.py` Works

1. **Validate Upload:** `POST /api/analyze-ticket` checks the uploaded MIME type (`application/pdf`, `image/jpeg`, `image/jpg`, `image/png`, `image/tiff`).
2. **Submit Async Job to Sarvam Document AI:** Calls the exact `sarvamai` SDK v0.1.52+ signature:
   ```python
   job = client.doc_ai.parse(
       file=[(filename, file_obj, content_type)],
       language="en-IN",
       output_format="md",
   )
   ```
3. **Poll Until Terminal State:** Polls `client.doc_ai.get_status(job_id=job.job_id)` until status reaches one of `{"completed", "partially_completed", "failed", "rejected"}`.
4. **Extract Markdown Content:** Downloads the output ZIP via `client.doc_ai.get_download_url(job_id=...)` and extracts the `.md` text (with `client.doc_ai.get_results(job_id=...)` fallback).
5. **Zero-Hallucination SQLite Verification:** Uses deterministic regex matching to find candidate 5-digit train numbers and uppercase station codes, then verifies every extracted candidate directly against `railvaani.db` (`trains` and `stations`). Unverified tokens are discarded.
6. **Live GPS Enrichment:** Once a verified train number is found, RailVaani fetches live status via `railradar_client.py` (60s TTL cache) and returns both structured `ticket_verified` metadata and map-ready route plotting.
7. **Perforated Ticket UI:** `frontend/src/app/page.tsx` displays a tactile **`TICKET VERIFIED`** card right inside the chat stream and lets the user view the train route on the dark emerald Leaflet map in one tap.

> **Document AI limits:** Supports PDF, JPEG, PNG, and TIFF (provider caps: up to 20 pages / 100 MiB). Use single-page IRCTC e-tickets or clear mobile screenshots for fastest turnaround.

---

## Architecture

```mermaid
flowchart LR
    U["Passenger (Mobile / Desktop)"] --> FE["Next.js 16 + Tailwind v4<br/>(Vercel)"]
    FE -->|"Voice (max 25s) / Text / REST"| BE["FastAPI v1.3.0<br/>(Render Singapore)"]
    FE -->|"IRCTC PDF / Image"| DOC["Sarvam Document AI<br/>(ticket_parser.py)"]

    BE -->|"Audio"| ASR["Sarvam Saaras v4<br/>(ASR + Lang Detect)"]
    ASR --> LLM["Sarvam 105B<br/>(Tool-Calling Agent)"]
    BE -->|"Text"| LLM

    DOC --> T1["SQLite railvaani.db<br/>(8,990 stations Â· 5,208 trains Â· 416,637 stops)"]
    DOC --> T3["RailRadar Live API<br/>(60s TTL Cache)"]
    LLM --> T1
    LLM --> T2["Haversine Corridor Engine<br/>(SAFE / TIGHT / RISKY)"]
    LLM --> T3
    LLM --> T4["Explore India JSON<br/>(22 verified destinations)"]

    T1 --> LLM
    T2 --> LLM
    T3 --> LLM
    T4 --> LLM

    LLM -->|"Top 2-3 trains (<55 words)"| TTS["Sarvam Bulbul v4 Flash<br/>(24kHz WAV Base64)"]
    TTS --> FE
    DOC --> FE
    FE --> MAP["Leaflet Dark Emerald Map<br/>+ Ordered StopTimeline"]
```

---

## The 7 Grounded Agent Tools

Registered in `backend/services/agent_pipeline.py` and executed deterministically by `_execute_tool()`:

| # | Tool Name | Data Source | Purpose |
|---:|---|---|---|
| 1 | `search_trains(origin, destination)` | SQLite `railvaani.db` | Finds direct trains with city aliases (`delhi` â†’ `NDLS/DEE/NZM/DLI/ANVT`, `mumbai`, `bhopal`, `bengaluru`, etc.). |
| 2 | `find_connecting_trains(origin, destination, min_buffer_mins=35)` | SQLite + Haversine | Finds 2-leg hub transfers along the real geographic corridor with midnight-safe `SAFE` / `TIGHT` / `RISKY` badges. |
| 3 | `get_train_stops(train_number)` | SQLite `railvaani.db` | Returns ordered intermediate halts, arrival/departure times, journey day, and station names. |
| 4 | `get_live_train_status(train_number, lang)` | RailRadar API (60s cache) | Fetches live GPS running status, current station, delay in minutes, next halt, and coach info. |
| 5 | `get_train_fare(train_number)` | RailRadar API | Retrieves approximate class-wise fare estimates. |
| 6 | `explore_india_destinations(month, tier, tag, origin, limit)` | `explore_india.json` + SQLite | Filters 22 curated `top_10` and `hidden_gem` rail trips and attaches real direct trains when `origin` is supplied. |
| 7 | `get_reachable_places(origin, limit)` | SQLite `stops` self-join | Answers *"main [city] se kahan-kahan ja sakta hoon?"* with direct train counts and sample trains. |

---

## Database Schema (`railvaani.db`)

Tracked directly in Git (`backend/data/railvaani.db`, **31.86 MB**, indexed on `stops(station_code)`, `stops(train_number)`, and `stations(name)`):

| Table | Rows | Columns |
|---|---:|---|
| `stations` | **8,990** | `code`, `name`, `state`, `zone`, `lat`, `lon` |
| `trains` | **5,208** | `train_number`, `train_name`, `type`, `source_code`, `dest_code`, `distance_km`, `running_days` |
| `stops` | **416,637** | `id`, `train_number`, `sequence`, `station_code`, `station_name`, `arrival_time`, `departure_time`, `journey_day`, `distance` |

`backend/data/explore_india.json` holds **22 curated destinations** (`10` `top_10` + `12` `hidden_gem`). All 22 station codes are verified directly against `railvaani.db` (`Total: 22, Missing: []`).

---

## REST API Reference

Base URL (production): `https://railvaani.onrender.com`

### `GET /health`
Verifies service status, version, and SQLite DB presence.
```json
{
  "status": "ok",
  "service": "RailVaani API",
  "version": "1.3.0",
  "db_exists": true
}
```

### `POST /api/chat-turn`
Runs Sarvam 105B tool-calling loop + optional Bulbul v4 Flash TTS.
```json
{
  "message": "Udaipur se Bhopal connecting train batao",
  "language_code": "hi-IN",
  "history": [],
  "with_audio": true
}
```
Returns: `reply_text`, `transcript`, `user_text`, `user_transcript`, `language_code`, `audio_base64`, `trains[]`, `connections[]`, `live_status`, `explore_results[]`, `tool_calls[]`, and `timings` (`asr_ms`, `llm_ms`, `tts_ms`, `total_ms`).

### `POST /api/voice-turn`
Accepts `multipart/form-data` with `file` (or `audio`), optional `language_code`, and JSON-encoded `history`. Runs `Saaras v4 â†’ Sarvam 105B â†’ Bulbul v4 Flash` and returns the same unified response shape. Clips exceeding 30s return a friendly `HTTP 400` instead of raw provider headers.

### `POST /api/analyze-ticket`
Accepts `multipart/form-data` with `file` (`application/pdf`, `image/jpeg`, `image/jpg`, `image/png`, `image/tiff`) and optional `language` (defaults to `"en-IN"`). Runs `Sarvam Document AI â†’ SQLite verification â†’ RailRadar live status` and returns structured `ticket_verified` metadata, live delay info, and map-ready train details.
```bash
curl.exe -X POST https://railvaani.onrender.com/api/analyze-ticket \
  -F "file=@ticket.pdf" \
  -F "language=en-IN"
```

### `GET /api/connecting`
Zero-Sarvam-credit direct endpoint for Haversine-filtered connecting train tickets.
```bash
GET /api/connecting?origin=Udaipur&destination=Bhopal&min_buffer_mins=35&limit=5
```

### `GET /api/explore`
Zero-Sarvam-credit direct endpoint for Explore India cards.
```bash
GET /api/explore?month=12&tier=hidden_gem
GET /api/explore?origin=Udaipur
```

### `GET /api/train/{train_number}/route`
Returns train metadata and deduplicated ordered halts enriched with `lat`, `lon`, and `state` from `stations` for Leaflet plotting.
```bash
GET /api/train/12964/route
```

---

## Frontend Design System ("Indian Railways Editorial")

The frontend (`frontend/src/app/page.tsx` + `frontend/src/app/globals.css`) rejects generic SaaS boxes in favor of a tactile Indian Railways identity:

- **Palette:** Deep midnight railway emerald (`#041612` / `#061d17`), warm ticket cardstock (`#f4f3ee`), deep ink (`#06231b`), signal emerald (`#10b981` for LIVE/SAFE), brass amber (`#f59e0b` for TIGHT/Rajdhani/focus), and coral red (`#ef4444` for RISKY/recording).
- **Atmosphere:** Inline SVG `.timetable` grid watermark with sleeper ticks and vanishing perspective tracks leading to a glowing amber signal lamp.
- **Tactile E-Ticket Cards:** CSS `radial-gradient` punched side notches (`.ticket`), dashed tear lines (`.tear`), inline barcode strips, subtle hover-straightening tilt on landing cards, perforated **`TICKET VERIFIED`** Document AI cards, and split-route Leg 1 / Leg 2 transfer cards with **View Leg Map** controls.
- **Accessibility & Motion:** High-contrast `:focus-visible` amber rings, `aria-live="polite"` chat updates, `role="alert"` friendly errors, full native language names in selector, and complete `@media (prefers-reduced-motion: reduce)` support.
- **Responsive Layout:** Built with `h-dvh` for mobile browsers, featuring a clean map/timeline toggle drawer below `1024px` and a permanent side-by-side Route View panel on desktop.

---

## Supported Languages (11)

| Code | Native Name | Hero Headline |
|---|---|---|
| `hi-IN` | à¤¹à¤¿à¤¨à¥à¤¦à¥€ | à¤¬à¥‹à¤²à¤¿à¤, à¤•à¤¹à¤¾à¤ à¤œà¤¾à¤¨à¤¾ à¤¹à¥ˆà¥¤ à¤°à¥‡à¤² à¤†à¤ªà¤•à¥€ à¤­à¤¾à¤·à¤¾ à¤®à¥‡à¤‚à¥¤ |
| `en-IN` | English | Say where youâ€™re going. The railway answers. |
| `ta-IN` | à®¤à®®à®¿à®´à¯ | à®Žà®™à¯à®•à¯‡ à®ªà¯‹à®• à®µà¯‡à®£à¯à®Ÿà¯à®®à¯? à®šà¯Šà®²à¯à®²à¯à®™à¯à®•à®³à¯. |
| `bn-IN` | à¦¬à¦¾à¦‚à¦²à¦¾ | à¦•à§‹à¦¥à¦¾à¦¯à¦¼ à¦¯à¦¾à¦¬à§‡à¦¨? à¦¶à§à¦§à§ à¦¬à¦²à§à¦¨à¥¤ |
| `mr-IN` | à¤®à¤°à¤¾à¤ à¥€ | à¤•à¥à¤ à¥‡ à¤œà¤¾à¤¯à¤šà¤‚ à¤†à¤¹à¥‡? à¤«à¤•à¥à¤¤ à¤¸à¤¾à¤‚à¤—à¤¾. |
| `gu-IN` | àª—à«àªœàª°àª¾àª¤à«€ | àª•à«àª¯àª¾àª‚ àªœàªµà«àª‚ àª›à«‡? àª¬àª¸ àª¬à«‹àª²à«‹. |
| `te-IN` | à°¤à±†à°²à±à°—à± | à°Žà°•à±à°•à°¡à°¿à°•à°¿ à°µà±†à°³à±à°³à°¾à°²à°¿? à°šà±†à°ªà±à°ªà°‚à°¡à°¿. |
| `kn-IN` | à²•à²¨à³à²¨à²¡ | à²Žà²²à³à²²à²¿à²—à³† à²¹à³‹à²—à²¬à³‡à²•à³? à²¹à³‡à²³à²¿. |
| `ml-IN` | à´®à´²à´¯à´¾à´³à´‚ | à´Žà´™àµà´™àµ‹à´Ÿàµà´Ÿà´¾à´£àµ à´¯à´¾à´¤àµà´°? à´ªà´±à´¯àµ‚. |
| `pa-IN` | à¨ªà©°à¨œà¨¾à¨¬à©€ | à¨•à¨¿à©±à¨¥à©‡ à¨œà¨¾à¨£à¨¾ à¨¹à©ˆ? à¨¬à©±à¨¸ à¨¦à©±à¨¸à©‹à¥¤ |
| `od-IN` | à¬“à¬¡à¬¼à¬¿à¬† | à¬•à­‡à¬‰à¬à¬ à¬¾à¬•à­ à¬¯à¬¿à¬¬à­‡? à¬•à­‡à¬¬à¬³ à¬•à­à¬¹à¬¨à­à¬¤à­à¥¤ |

*(Note: Voice auto-detection runs via Saaras v4 across all 11 languages; Bulbul v4 synthesis and UI headline switching work across all 11 languages.)*

---

## Privacy, Grounding & Honest Limits

- **API Keys Stay Server-Side:** `SARVAM_API_KEY` and `RAILRADAR_API_KEY` live exclusively in backend environment variables.
- **Ephemeral Ticket Processing:** Uploaded IRCTC ticket PDFs/images are processed in-memory/temporarily for Document AI parsing and are not persisted in a database or committed to Git.
- **Browser-Local Chat History:** Conversation history (stripped of `audioBase64` to avoid storage quota issues) and selected language stay in `localStorage` (`railvaani_chat_v1`). Clicking **New journey** resets the session view cleanly.
- **Known Limitations (Honest Disclosure):**
  1. **Occasional Tool-Skip Guardrail Needed:** In one live Hindi voice test (*"à¤“à¤•à¥‡, à¤®à¥à¤à¥‡ à¤œà¤¯à¤ªà¥à¤° à¤¸à¥‡ à¤¨à¤¾à¤¸à¤¿à¤• à¤œà¤¾à¤¨à¤¾ à¤¹à¥ˆ"*), `Sarvam 105B` answered in `406.2 ms` without calling `search_trains`. Because no tool ran, no train cards appeared and the reply wasn't grounded â€” our expandable **Who checked this** badge explicitly warns *"No tool calls were reported for this reply."* Fixing this via a deterministic route-intent pre-check / forced tool retry is planned next.
  2. **Suburban / Local-Only Stops (`fat_ball` report):** Community testing flagged **Bandel â†’ Tribeni** returning an express train where only suburban locals halt. Checking `railvaani.db` coverage for suburban EMUs and enforcing strict DB-only replies is queued alongside the tool-skip guardrail.
  3. **Schedule-Only Connecting Buffers:** `find_connecting_trains` currently computes buffers from scheduled timings (not yet subtracting live RailRadar Leg 1 delay).
  4. **Saaras v4 REST Limit:** Voice clips are capped at 25 seconds on the frontend (30s provider REST limit).
  5. **Duplicate Train Pairs on Nearby Stops:** In `UDZ â†’ BPL`, `19658 â†’ 19711` can appear at adjacent stops (`MDS`, `PIP`, `MLG`); deduplicating by `(l1_train, l2_train)` will surface even more distinct train pairs.
  6. **Free-Tier Cold Start:** Render free tier sleeps after idle periods (~15â€“45s wake-up).

---

## Local Development Setup

### Prerequisites
- Python `3.10+`
- Node.js `18+` (Next.js 16 Turbopack)
- A Sarvam AI API key (`SARVAM_API_KEY`) and optional RailRadar key

### 1. Clone & Install Backend (Windows PowerShell)
```powershell
git clone https://github.com/prince29-dev/Railvaani.git
cd Railvaani
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
```

Create `backend/.env`:
```env
SARVAM_API_KEY=your_sarvam_api_key_here
FRONTEND_ORIGIN=http://localhost:3000
```

Run the FastAPI server:
```powershell
cd backend
uvicorn main:app --reload
```
Verify: `curl.exe http://127.0.0.1:8000/health`

### 2. Run the Frontend (Second Terminal)
```powershell
cd Railvaani/frontend
npm install
npm run dev
```
Create `frontend/.env.local` (if not already present):
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```
Open **`http://localhost:3000`**.

### 3. Quick Backend Sanity Checks
```powershell
# Syntax-check backend files before pushing
python -m py_compile backend\main.py backend\services\ticket_parser.py

# Test Haversine connecting trains directly (zero API credits)
python backend/services/train_tools.py

# Test full Sarvam 105B tool-calling loop without TTS credits
python -c "import sys; sys.path.append('backend'); from services.agent_pipeline import run_chat_turn; r = run_chat_turn('Udaipur se Bhopal connecting train batao', 'hi-IN', with_audio=False); print(r['reply_text']); print('TOOLS:', r['tool_calls']); print('COUNT:', len(r['connections']))"
```

---

## Deployment (Render + Vercel)

| Layer | Platform | Settings |
|---|---|---|
| **Backend API** | Render (Singapore, Free tier) | Start: `uvicorn main:app --host 0.0.0.0 --port $PORT` Â· Env: `SARVAM_API_KEY`, `FRONTEND_ORIGIN=https://railvaani.vercel.app` (no trailing slash) |
| **Frontend UI** | Vercel (Next.js 16 Turbopack) | Root Directory: `frontend` Â· Env: `NEXT_PUBLIC_API_URL=https://railvaani.onrender.com` |

---

## Repository Structure

```text
Railvaani/
â”œâ”€â”€ backend/
â”‚   â”œâ”€â”€ data/
â”‚   â”‚   â”œâ”€â”€ explore_india.json       # 22 curated destinations (all station codes verified)
â”‚   â”‚   â””â”€â”€ railvaani.db             # 31.86 MB indexed SQLite DB (416,637 stops)
â”‚   â”œâ”€â”€ scripts/
â”‚   â”‚   â””â”€â”€ build_db.py              # Rebuilds indexed SQLite database
â”‚   â”œâ”€â”€ services/
â”‚   â”‚   â”œâ”€â”€ agent_pipeline.py        # Saaras v4 + Sarvam 105B (7 tools) + Bulbul v4 Flash
â”‚   â”‚   â”œâ”€â”€ railradar_client.py      # Live GPS status & fare client (60s TTL cache)
â”‚   â”‚   â”œâ”€â”€ ticket_parser.py         # Sarvam Document AI IRCTC ticket parser & DB verifier
â”‚   â”‚   â””â”€â”€ train_tools.py           # SQLite search, Haversine connecting trains, Explore India
â”‚   â”œâ”€â”€ main.py                      # FastAPI v1.3.0 routes & friendly error handling
â”‚   â””â”€â”€ requirements.txt
â””â”€â”€ frontend/
    â””â”€â”€ src/
        â”œâ”€â”€ app/
        â”‚   â”œâ”€â”€ globals.css          # Editorial railway theme, .ticket masks, Leaflet overrides
        â”‚   â”œâ”€â”€ layout.tsx
        â”‚   â””â”€â”€ page.tsx             # Hero, 11-lang switcher, chat, ticket scanner, E-tickets
        â””â”€â”€ components/
            â”œâ”€â”€ RouteMap.tsx         # Dynamic Leaflet dark emerald map + pulsing live dot
            â””â”€â”€ StopTimeline.tsx     # Ordered halt timeline component
```

---

## Demo & Testing Videos

- **Product Demo Video (YouTube):** [youtu.be/9aU9Ltmk4b4](https://youtu.be/M1aIDhoCENI)
- **Checkpoint 3 â€” Stranger Test (Unscripted Mobile Test):** [youtube.com/shorts/dQURJBwC_FQ](https://youtube.com/shorts/dQURJBwC_FQ?feature=share)

---

## Roadmap

- [x] **IRCTC Ticket Scanner (`Document AI`):** Upload a ticket PDF/screenshot â†’ extract train number and station codes via Sarvam Document AI â†’ verify against `railvaani.db` â†’ launch live GPS tracking and route map in one tap.
- [ ] **Deterministic Tool-Call Guardrail:** Force `search_trains` / `find_connecting_trains` whenever a message contains a route transition so `Sarvam 105B` never answers schedules from memory (also resolving `fat_ball`'s **Bandel â†’ Tribeni** edge case).
- [ ] **Live Delay-Adjusted Transfer Safety:** Subtract live RailRadar Leg 1 delay from `buffer_mins` (`effective_buffer = buffer_mins - leg1_delay`) to downgrade `SAFE â†’ TIGHT â†’ RISKY` in real time.
- [ ] **Unique Train-Pair Deduplication:** Deduplicate connecting results by `(l1_train, l2_train)` so all 5 split-route cards offer distinct train combinations.
- [ ] **Keep-Alive Ping:** Configure a free 10-minute ping (`cron-job.org` / `UptimeRobot`) on `/health` so judges never hit a Render cold start.
- [ ] **Last-Mile Tips:** Add concise auto/metro/bus arrival hints to Explore India destination cards.

---

## Credits & Hackathon Context

Built solo by **Prince Singh Rao** (`prince29-dev`) for the **Sarvam AI Year-End Hackathon 2026** (**Open Initiative** track Â· Dec 25â€“30, 2026).

- Powered by **[Sarvam AI](https://www.google.com/search?q=https%3A%2F%2Fwww.sarvam.ai)** (`Saaras v4`, `Sarvam 105B`, `Bulbul v4 Flash`, `Document AI`)
- Live status & fare feeds via **RailRadar**
- Maps rendered with **Leaflet** & **OpenStreetMap** contributors
- Connecting-route buffer design inspired by **Railway 12306** transfer rules and **ConfirmTkt** split-route alternates
- Peer feedback & swap review during **Checkpoint 4: Swap and Cheer** (`VidyaVaani`) and community testing by **`fat_ball`**



