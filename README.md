# RailVaani

**A zero-UI, multilingual Indian-language voice agent for Indian Railways — built for the Sarvam AI Year-End Hackathon (Track: Stop Procrastinating).**

Speak naturally in Hindi, Hinglish, or English (*"Udaipur se Delhi jaane ke liye raat ki kaunsi train hai?"*) — no language dropdowns, no station codes, no hallucinated schedules. RailVaani resolves real trains from an indexed **416,637-stop SQLite database** via **Sarvam 105B** tool calling and speaks back the answer using **Bulbul v4**.

---

## Problem Statement

Millions of Indian railway passengers — especially non-English speakers, parents, elders, and Tier-2/3 commuters — struggle with complex booking apps that require:
- Navigating English-only forms and dropdown filters
- Knowing cryptic station codes (e.g., `UDZ` → `NDLS` / `DEE` / `NZM` / `DLI`)
- Decoding multi-day arrival times, running days, and intermediate halts manually

Generic LLM chatbots fail here too because they **hallucinate train numbers, timings, and stops**.

## Vision & Goal

- **Vision:** Make everyday railway planning in India as simple as asking a knowledgeable station helpdesk in your own language.
- **Goal:** Build a deployed, low-latency, deterministic voice agent where **zero schedules are ever guessed by the LLM**, end-to-end turn latency is measured transparently on every request, and users can go from a spoken question to an actionable trip plan in seconds.

## How I Solve It

Instead of relying on RAG over PDFs or letting an LLM invent schedules, RailVaani separates **language understanding** from **schedule lookup**:

```text
User Voice (Hindi / Hinglish / English, ≤25s)
        │
        ▼
[1. Saaras v4]   Auto-detects language (no dropdown), mode="codemix" → transcript + asr_ms
        │
        ▼
[2. Sarvam 105B] Tool-calling loop (`sarvam-105b-conversations`)
        │        ├── search_trains(origin, destination, day)
        │        └── get_train_stops(train_number)
        │                    │
        │                    ▼
        │        Indexed SQLite DB (railvaani.db · 31.86 MB)
        │        8,990 stations · 5,208 trains · 416,637 ordered stops
        │
        ▼
[3. Bulbul v4]   Speaks concise, grounded reply in natural Indian prosody + tts_ms
