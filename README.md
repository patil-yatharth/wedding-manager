# VivahLedger — Sister's Wedding Budget Tracker

A clean, collaborative wedding budget tracker built for 4 family members with nested event/subsection rollups, **Planned vs. Practical (Actual)** segregation, delta tracking, and **$0-cost deployment**.

## Features
- **Summary Dashboard**: Total Planned, Total Practical (Actual), Net Delta, % Utilized, event-group bar comparison, Delta Spotlight (over-budget & top savings), and 4-person contribution breakdown.
- **Nested Budget Tree**: Create top-level event groups (e.g., *Marriage Day*, *Mehendi & Sangeet*) and nest subsections and line items inside them. Parent totals automatically roll up from their children.
- **Planned vs. Actual Segregated Table**: Side-by-side comparison of Planned vs. Practical segments with inline amount editing and variance filters.
- **4-Person Collaboration**: Switch active family member in the header, customize all 4 names/roles, and optionally enable **free live cloud sync** with Supabase.

## Run Locally
```bash
npm install
npm run dev
```

## Zero-Cost Deployment (Vercel / Netlify / Cloudflare Pages + Supabase)
1. **Free Hosting ($0)**: Push this folder to GitHub and import the repo on **Vercel** (`vercel.com`), **Netlify**, or **Cloudflare Pages** (Build command: `npm run build`, Output directory: `dist`).
2. **Free 4-Person Live Sync ($0, Optional)**:
   - Create a free project on [Supabase](https://supabase.com).
   - Open **SQL Editor** and run `supabase_schema.sql`.
   - Either paste your Project URL, Anon Key, and a shared Room Code inside **Team & Sync** in the app, or set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_ROOM_CODE` in your hosting environment variables so all 4 family members connect automatically.
