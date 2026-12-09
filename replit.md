# Furqan Ramadan Coach

A calm, mobile-first Quran learning web application for Ramadan focused on Surah Al-Fil (Chapter 105), built with React, TypeScript, Vite, Tailwind CSS, Express, and Quran Foundation Content APIs.

## Run & Operate

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm test` — run Vitest unit tests (data normalization, HTML sanitization, learning progress)
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from `lib/api-spec/openapi.yaml`
- `pnpm --filter @workspace/api-server run build` — build API server
- `PORT=24540 BASE_PATH=/ pnpm --filter @workspace/furqan-coach run build` — build web frontend
- Required secrets (backend-only): `QF_CLIENT_ID`, `QF_CLIENT_SECRET` (optional `QF_ENV=production|prelive`, defaults to `production`)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React, Vite, Tailwind CSS, Framer Motion, Lucide, Wouter, TanStack Query (`artifacts/furqan-coach`)
- Backend: Express 5 (`artifacts/api-server`), Zod (`@workspace/api-zod`), Orval OpenAPI codegen (`lib/api-spec`)
- Persistence: Browser `localStorage` only (no database, no auth, no AI)
- Testing: Vitest (`vitest.config.ts`)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract for `/api/learning/surahs/:chapterNumber` and `/api/learning/sources`
- `artifacts/api-server/src/services/quran-foundation/` — OAuth2 client credentials, resource discovery, sanitizer, and normalizer
- `artifacts/api-server/src/routes/learning.ts` — Scoped learning content endpoints (currently Surah 105)
- `artifacts/furqan-coach/src/types/learning.ts` & `src/lib/progress-store.ts` — Learning progress models & localStorage store
- `artifacts/furqan-coach/src/lib/audio-manager.ts` & `src/hooks/use-ayah-audio.ts` — Single-active real HTMLAudioElement recitation player
- `artifacts/furqan-coach/src/pages/` — Home, Roadmap, SurahIntro, AyahLearning, Mastery, Settings, Privacy, Terms

## Architecture decisions

- Backend-only Quran Foundation OAuth2 client credentials with automatic granular-to-legacy scope fallback and 15-minute in-memory TTL cache (no offline Quran dataset committed to Git).
- Content retrieval is strictly separated from learning logic (`progress-store.ts`) and UI screens, keyed by stable `verseKey` (`105:1`–`105:5`) and word positions so additional Surahs can be enabled without rewriting screens.
- When `QF_CLIENT_ID` / `QF_CLIENT_SECRET` are absent, endpoints return `status: "credentials_missing"` and UI renders explicitly labeled non-Quranic placeholders with zero fabricated verses or simulated audio.
