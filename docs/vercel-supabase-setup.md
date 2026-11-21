# Vercel & Supabase Deployment Guide

This guide walks you through deploying the **3D Urban Waterlogging Digital Twin & Situational Awareness Platform** to Vercel (Frontend) and Supabase (Backend: Database, Realtime, Edge Functions).

---

## 1. Supabase Backend Setup

### Option A: Local Supabase Development
1. Ensure Docker is running.
2. Inside `backend/`:
   ```bash
   npx supabase start
   ```
3. Apply migrations and seed data:
   ```bash
   npx supabase db reset
   ```
4. Deploy Edge Functions locally:
   ```bash
   npx supabase functions serve
   ```

### Option B: Cloud Supabase Project
1. Create a project on [supabase.com](https://supabase.com).
2. In the Supabase Dashboard, go to **SQL Editor** and run:
   - `backend/supabase/migrations/001_initial_schema.sql`
   - `backend/supabase/migrations/002_rls_policies.sql`
   - `backend/supabase/seed.sql`
3. Deploy Edge Functions via Supabase CLI:
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase functions deploy hydrology-engine
   npx supabase functions deploy weather-proxy
   ```
4. Enable Anonymous sign-ins in **Authentication -> Providers -> Anonymous Sign-in**.
5. Enable Realtime on the `awareness_alerts` table in **Database -> Publications -> supabase_realtime**.

---

## 2. Frontend Configuration & Vercel Deployment

### Environment Variables
Configure these in Vercel project settings or `frontend/.env`:

| Variable | Description | Default Fallback |
|---|---|---|
| `VITE_SUPABASE_URL` | Supabase Project URL | Client uses offline fallback |
| `VITE_SUPABASE_ANON_KEY` | Supabase Anonymous Public Key | Client uses offline fallback |
| `VITE_MAPBOX_TOKEN` | Mapbox GL Access Token (pk.*) | Clean dark-mode canvas fallback & settings prompt |
| `VITE_USE_LOCAL_SIMULATION` | Force client-side simulation | `"false"` |

### Vercel Deployment Steps
1. Push this repository to GitHub or GitLab.
2. In Vercel, import the repository.
3. Configure the **Root Directory** as `frontend`.
4. Build Command: `npm run build`
5. Output Directory: `dist`
6. Add the environment variables from the table above.
7. Click **Deploy**.
