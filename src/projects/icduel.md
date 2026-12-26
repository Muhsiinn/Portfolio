---
title: "ICDuel"
description: "A web game inspired by DSMDuel, built for Europe's WHO ICD-11 classification. Includes daily cases, survival mode, speed blitz, EN/DE support, private friend rooms, and server-side scoring."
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

ICDuel is an educational diagnosis game inspired by **DSMDuel**, adapted for Europe's **WHO ICD-11** classification (`2026-01` MMS release: 35,692 coded entities imported separately from the 71,566-entity Foundation component).

Answers, scoring, daily challenges, and leaderboards are validated on the server.

## Game Modes & Features

- **Daily Challenge**: One shared UTC case per day with hidden ICD codes, a timer, an optional chapter clue (`+15s` penalty), and a share card without spoilers
- **Survival Run**: 3 hearts, streak multipliers (`×1` → `×2`), and personal best tracking
- **Speed Blitz**: 20-second countdown per case
- **Play with Friends**: Private rooms with 6-character codes, invite links (`/?room=CODE`), shared question sets, and live standings
- **Bilingual (EN / DE)**: English/German switcher, localized ranks (**Novice → PhD Diagnostician**), achievement badges, and German case text
- **Hidden Codes & Shuffled Options**: ICD codes stay hidden until you answer, and answer choices are shuffled per round
- **Learning & Coverage Browser**: Trigram-indexed (`pg_trgm`) search across 35,692 WHO ICD-11 entities and a chapter coverage view

## Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS on **Cloudflare Pages** with CSP/HSTS headers, request caching, prefetching, and queued offline submissions
- **Backend**: **Supabase** (PostgreSQL, Auth, RLS, and RPCs that score answers without sending `answer_id` to the browser)
- **Question Generation**: Supabase Edge Function using the **Google Gemini API** (`gemini-3.5-flash-lite`) with JSON schema output, same-chapter distractors, code checks across 28 chapters, deduplication, and a second review pass
- **Job Queue**: PostgreSQL queue (`FOR UPDATE SKIP LOCKED`, backoff, dead-letter queue) run every 5 minutes by a **Cloudflare Worker Cron Trigger** (`icduel-queue-cron`)

## Contact & Disclaimer

Educational game only, not for diagnosing or treating real patients. Feedback or questions: [muhsinahmd@proton.me](mailto:muhsinahmd@proton.me).
