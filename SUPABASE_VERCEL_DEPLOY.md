# Deploying TukQueue with Supabase & Vercel

Your app currently runs live with **Firebase Firestore + Google Auth** inside AI Studio. Because AI Studio cannot authenticate with external Supabase or Vercel accounts automatically, use this checklist and the included config files (`vercel.json` and `supabase/schema.sql`) to connect Supabase and publish on Vercel.

---

## 1. Create & Configure Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Open **SQL Editor → New Query**, paste the full contents of **`supabase/schema.sql`**, and click **Run**.
   - Creates `stands`, `user_profiles`, `drivers`, `rides`, `missed_turns`, `ride_exchanges`, `notifications`, `complaints`, and `audit_logs` (including live GPS coordinate columns).
   - Enables Row Level Security (RLS) policies and Realtime replication.
3. Open **Authentication → Providers** and enable **Google** (or your preferred sign-in provider).
   - Add your Vercel URL (`https://your-app.vercel.app`) to **Authentication → URL Configuration → Redirect URLs**.
4. Open **Project Settings → API** and copy:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon public key** (`VITE_SUPABASE_ANON_KEY`)
5. *(Promote your first admin)* Sign in once, then in Supabase SQL Editor run:
   ```sql
   update public.user_profiles set role = 'admin' where id = 'YOUR_AUTH_USER_UUID';
   ```

---

## 2. Export to GitHub & Install Supabase Client (Optional Switch)

1. Push this project to a GitHub repository.
2. If replacing Firebase with Supabase in the client:
   ```bash
   npm install @supabase/supabase-js
   ```
3. Create `src/services/supabase.ts`:
   ```ts
   import { createClient } from '@supabase/supabase-js';

   const url = import.meta.env.VITE_SUPABASE_URL;
   const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

   export const supabase = url && anonKey ? createClient(url, anonKey) : null;
   ```
4. Replace the Firestore read/write helpers in `src/services/store.ts` with `supabase.from(...)` queries and subscribe to live updates via `supabase.channel('tukqueue-live').on('postgres_changes', ...)`.

> **Tip:** Never put your Supabase `service_role` key in any `VITE_*` variable or frontend file. Only the `anon` public key belongs in the browser.

---

## 3. Publish on Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
2. Vercel automatically detects `vercel.json`:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - SPA route fallback rewrites are already configured.
3. Under **Settings → Environment Variables**, add:
   - `VITE_GOOGLE_MAPS_API_KEY` — your own restricted Google Maps JavaScript API key
   - `VITE_SUPABASE_URL` — your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` — your Supabase `anon` public key
4. Click **Deploy**.
5. After deployment, add your live `https://<your-app>.vercel.app/*` domain to:
   - Google Cloud Console → API Key HTTP referrer restrictions
   - Supabase → Authentication → Redirect URLs

---

## Security Reminder
Review and tighten the starter RLS policies in `supabase/schema.sql` (for example, scoping reads/writes to each user's assigned `stand_id`) before opening the app broadly to the public.
