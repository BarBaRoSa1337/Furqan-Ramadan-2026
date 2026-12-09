# Furqan Ramadan Coach (T01 — Foundation)

A calm, mobile-first Quran learning web application built for the Ramadan Global Buildathon 2026. Currently scoped to **Surah Al-Fil (Chapter 105)**, all five ayahs, with an architecture designed to support additional Surahs without rewriting screens.

## Features (T01 Foundation)

- **Home**: Ramadan journey introduction, Surah Al-Fil card, local learning progress summary, Start/Resume navigation, and Settings & Sources access.
- **Surah Roadmap**: Organic winding path with circular Introduction node, five circular Ayah nodes, and a final Mastery Checkpoint, with separate Understanding and Memorization indicators and locked/available/in-progress/completed states.
- **Ayah Learning Screen Foundation**: Close button, integrated session progress, authentic Uthmani Hafs script (`dir="rtl"`, `translate="no"`), real recitation audio player (play/pause, replay, loading, error handling, single active player, stops on exit), verified English translation, and manual Continue.
- **Settings & Sources**: Reciter, translation, and tafsir attribution, local progress reset with confirmation, Privacy Policy, and Terms of Use aligned with Quran Foundation Developer Terms.
- **Guest-only & Local-first**: Progress is stored exclusively in browser `localStorage`. No authentication, database, subscriptions, admin dashboard, or AI features.

## Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide icons, Wouter, TanStack Query
- **Backend**: Express 5 (TypeScript) proxy for Quran Foundation Content API v4 (OAuth2 Client Credentials)
- **Contracts**: OpenAPI 3.1 + Orval (`@workspace/api-client-react`, `@workspace/api-zod`)
- **Testing**: Vitest

## Folder Structure

```text
artifacts/
  api-server/              # Express backend & Quran Foundation OAuth2/Content API v4 client
    src/routes/            # /api/healthz, /api/learning/surahs/:chapterNumber, /api/learning/sources
    src/services/quran-foundation/
      config.ts            # Env config & supported Surah allowlist
      client.ts            # Backend-only OAuth2 token cache & Content API v4 fetcher
      normalizer.ts        # Resource discovery & canonical data normalization
      sanitizer.ts         # Safe provider HTML sanitization
  furqan-coach/            # Mobile-first React + Vite frontend
    src/types/             # Learning domain types (LearningActivity, AyahProgress, SessionProgress)
    src/lib/               # LocalStorage progress store & single-active HTMLAudioElement manager
    src/pages/             # Home, Roadmap, SurahIntro, AyahLearning, Mastery, Settings, Privacy, Terms
lib/
  api-spec/                # OpenAPI 3.1 specification (single source of truth)
  api-client-react/        # Generated React Query hooks & TypeScript schemas
  api-zod/                 # Generated Zod validation schemas
```

## Environment Variables

Copy `.env.example` or configure Replit Secrets (never commit credentials):

- `QF_CLIENT_ID` (Secret, backend-only): Quran Foundation OAuth2 client ID.
- `QF_CLIENT_SECRET` (Secret, backend-only): Quran Foundation OAuth2 client secret.
- `QF_ENV` (optional, default `production`): `production` (full 114-surah dataset including Surah 105) or `prelive` (Surahs 1–2 only).

When credentials are not configured, the application renders explicitly labeled non-Quranic placeholders and never fabricates Quranic verses, translations, tafsir, or audio.

## Commands

- `pnpm run typecheck` — Full TypeScript check across workspace libraries and artifacts
- `pnpm test` — Run Vitest unit tests (data normalization, HTML sanitization, learning progress)
- `pnpm --filter @workspace/api-spec run codegen` — Regenerate Zod schemas and React Query hooks from `lib/api-spec/openapi.yaml`
- `pnpm --filter @workspace/api-server run build` — Production build for the API server
- `PORT=3000 BASE_PATH=/ pnpm --filter @workspace/furqan-coach run build` — Production build for the web app

## Quran Foundation API Integration & Known Limitations

- **Resource Discovery**: Translation, tafsir, and recitation IDs are discovered dynamically via `/resources/translations`, `/resources/tafsirs`, and `/resources/recitations` (preferring Dr. Mustafa Khattab's *The Clear Quran*, English *Tafsir Ibn Kathir*, and *Mahmoud Khalil Al-Husary* Hafs Murattal).
- **Audio Streaming**: Audio streams directly from authorized Quran Foundation CDN URLs (`verses.quran.com` / `audio.qurancdn.com`). No audio files or Quran datasets are stored offline or committed to Git.
- **Caching**: Short-lived in-memory server TTL cache (15 minutes) for discovered catalogs and normalized Surah bundles.
- **Pre-live Limitation**: Quran Foundation's pre-live environment only includes Surahs 1 and 2; production credentials are required to load Surah Al-Fil (105).
- **Scope Limitation (T01)**: Only Surah 105 is enabled in T01; word meanings and tafsir are fetched and normalized on the backend ready for T02 interactive activities.
