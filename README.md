# WME Paymemt  Form

Copy these into your Next.js (App Router) project, keeping paths:
`app/page.tsx`, `app/membership.css`, `app/admin/page.tsx`, `app/api/submit/route.ts`, `lib/supabase.ts`, `middleware.ts`.
(`@/` alias must point to the project root. Default in create-next-app.)

1. `npm i @supabase/supabase-js`
2. Run `supabase/schema.sql` in the Supabase SQL editor (creates table + private bucket).
3. Add the variables from `.env.example` in Vercel > Project > Settings > Environment Variables.
4. Push to GitHub; Vercel deploys. Admin lives at `/admin` (username/password from env).
