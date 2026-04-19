# Fitnez AI

Phase 0 + Phase 1 starter for an AI-powered gym and home workout mobile app.

## What is included

- Expo React Native project scaffold
- Supabase authentication (sign up / sign in / sign out)
- Supabase-backed onboarding profile persistence
- AI workout generator (gym + home logic)
- Workout player with sets, reps, weight logging, and rest timer
- Exercise database with instructions
- Progress dashboard (streaks, volume, weekly chart)
- OpenAI-powered chat and smart coaching via Supabase Edge Function
- Roadmap execution file

## Quick start

```bash
npm.cmd install
```

1. Create a Supabase project.
2. In Supabase SQL editor, run `supabase/schema.sql`.
3. Copy `.env.example` to `.env` and add your values:

```env
EXPO_PUBLIC_SUPABASE_URL=...
EXPO_PUBLIC_SUPABASE_ANON_KEY=...
```

4. Start app:

```bash
npm.cmd start
```

Then scan the QR code in Expo Go (Android/iOS) or run web preview.

## OpenAI setup (for richer chat + adaptive planning)

1. In Supabase project root (CLI), deploy edge function:

```bash
supabase functions deploy ai-coach
```

2. Set secret for OpenAI key:

```bash
supabase secrets set OPENAI_API_KEY=your_openai_api_key
```

3. Keep using your existing app env values (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`).

If the function or key is missing, app automatically falls back to local rule-based coach logic.

## Current app flow

1. Sign up or sign in with Supabase Auth
2. Complete onboarding form (goal, level, location, schedule)
3. Profile saves to Supabase `profiles` table
4. Session restores on app relaunch
5. Starter dashboard shows generated workout plan
6. Workout player logs sets/reps/weight and saves history
7. Progress dashboard visualizes streak and volume metrics
8. Community tab includes AI chat coach (OpenAI-backed with fallback)

## Key files

- `App.tsx`: end-to-end app flow (auth, onboarding, player, progress)
- `src/authService.ts`: Supabase auth/profile service layer
- `src/supabase.ts`: Supabase client configuration
- `src/types.ts`: domain models
- `src/exerciseDatabase.ts`: exercise metadata and instructions
- `src/workoutGenerator.ts`: AI-style plan generation logic
- `src/workoutStorage.ts`: workout log persistence and analytics helpers
- `ROADMAP.md`: execution plan from your PDF roadmap

## Next implementation step

Connect workout history and progress metrics to Supabase tables for cross-device sync.
