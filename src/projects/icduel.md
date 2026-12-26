---
title: "ICDuel"
description: "A vibecoded web app inspired by DSMDuel, adapted for Europe's WHO ICD-11 classification. Features blind-code clinical reasoning duels, Daily Challenge, Survival Run, Speed Blitz, EN/DE localization, multiplayer friend rooms, server-validated leaderboards, and a cloud-automated Gemini question pipeline."
category: "Neuroscience and Psychiatry"
tags:
  - "React"
  - "TypeScript"
  - "Cloudflare Pages"
  - "Cloudflare Workers"
  - "Supabase"
  - "Gemini API"
  - "ICD-11"
status: "Completed"
featured: true
draft: false
demo: "https://icduel.pages.dev"
---

## Overview

ICDuel is a vibecoded educational diagnostic reasoning web app inspired by **DSMDuel** and rebuilt for Europe's **WHO ICD-11** classification (`2026-01` MMS release, 35,692 coded entities imported separately from the 71,566-entity Foundation component).

It turns clinical differential diagnosis into a fast, replayable game while keeping answer validation, scoring, daily challenges, and leaderboards strictly server-authoritative.

## Game Modes & Features

- **Daily Challenge**: One shared UTC-assigned case per day with blind codes, live timer, optional chapter clue (`+15s` trade-off), and a spoiler-free share card
- **Survival Run**: 3 hearts, escalating streak multipliers (`×1` → `×2`), and personal best tracking
- **Speed Blitz**: 20-second hard countdown per case for rapid triage practice
- **Play with Friends**: Private multiplayer duel rooms with 6-character codes, shareable invite links (`/?room=CODE`), shared locked question sets, and live standings
- **Bilingual (EN / DE)**: Instant `EN / DE` language switcher, localized rank ladder (**Novice → PhD Diagnostician**), achievement badges, and German vignette generation support
- **Blind Mode & Anti-Bias Shuffling**: ICD codes are hidden until reveal and options are deterministically shuffled per round so chapter prefixes and answer slots never give away the diagnosis
- **Learning & Coverage Browser**: Fast trigram-indexed (`pg_trgm`) search across 35,692 coded WHO ICD-11 entities plus a chapter-by-chapter coverage dashboard

## Architecture & Background Automation

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS hosted on **Cloudflare Pages** with strict CSP/HSTS security headers, TTL/LRU request coalescing cache, background idle prefetching, and an offline-resilient idempotent submission outbox
- **Backend**: **Supabase** (PostgreSQL, Auth, RLS, server-scored RPCs with stripped `answer_id` columns so answer keys never reach the browser)
- **AI Generation Pipeline**: Supabase Edge Function calling the **Google Gemini API** (`gemini-3.5-flash-lite`) with structured JSON `responseSchema`, same-chapter distractor validation, ICD code verification across all 28 chapters, deduplication fingerprints, and an independent evaluator pass
- **Cloud Queue Worker**: Durable PostgreSQL job queue (`FOR UPDATE SKIP LOCKED`, exponential backoff + jitter, dead-letter queue) automatically drained every 5 minutes by a **Cloudflare Worker Cron Trigger** (`icduel-queue-cron`)

## Contact & Disclaimer

Educational game only — not a tool for diagnosing or treating real patients. Feedback or questions: [muhsinahmd@proton.me](mailto:muhsinahmd@proton.me).
