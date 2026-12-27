# Supabase Authentication Setup (Login & Signup)

CampusCare uses **Supabase Auth** for optional **student**, **moderator**, and **counsellor** accounts while keeping anonymous rooms, stories, and Mood Buddy completely decoupled.

---

## 1. Create a Supabase Project & Get Your API Keys

1. Go to [https://supabase.com/dashboard](https://supabase.com/dashboard) and create a new project (or open your existing project).
2. Open **Project Settings → Data API** (or **API**):
   - Copy **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - Copy **anon / public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. *(Optional for faster local testing)* Under **Authentication → Providers → Email**, you can toggle **Confirm email** off if you want users to be logged in immediately upon signup without clicking a confirmation email.

---

## 2. Add Keys to `.env.local` (Local) and Vercel (Production)

### Local Development
Edit `campus-care-platform/apps/web/.env.local`:

```env
DATABASE_URL=postgres://campuscare:campuscare_dev@localhost:5432/campuscare
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

*(Never commit `.env.local` or `.env` to Git—`.gitignore` already excludes them.)*

### Vercel Deployment
In **Vercel Project Settings → Environment Variables**, add:
- `DATABASE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Then redeploy.

---

## 3. How It Works in Code

- **Browser Client ([apps/web/src/lib/supabase.ts](../apps/web/src/lib/supabase.ts)):**
  - `getSupabaseClient()` initializes `@supabase/supabase-js` with `persistSession: false` so Supabase tokens stay in tab-scoped `sessionStorage` (`role` key) and never leak into anonymous peer routes.
- **Login & Signup UI ([apps/web/src/app/login/form.tsx](../apps/web/src/app/login/form.tsx)):**
  - **Sign up** calls `supabase.auth.signUp({ email, password, options: { data: { role } } })`.
  - **Log in** calls `supabase.auth.signInWithPassword({ email, password })`.
  - **Continue anonymously** routes straight to `/rooms` with zero account required.
- **Server Verification ([apps/web/src/lib/server.ts](../apps/web/src/lib/server.ts)):**
  - `getStaff(req)` verifies the Bearer token against Supabase (`/auth/v1/user`) and reads `user_metadata.role` (`student`, `moderator`, or `counsellor`) for `/api/slots` and `/api/moderation/*`.
  - Built-in demo accounts remain available as a fallback when testing without Supabase keys.
