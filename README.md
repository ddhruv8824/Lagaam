# LAGAAM — *Belagaam driving par lagaam.*

A citizen-powered road-safety platform for Rajasthan. Citizens report dangerous
bus driving (private, sleeper, Rajasthan Roadways/RSRTC and school buses),
moderators review every report, and recurring, evidence-backed concerns can be
escalated to transport authorities — with a human approving every step.

> Citizen reports are **allegations, not official findings of guilt**. Nothing is
> published until a moderator has reviewed it.

Functionality was modelled on the public user journeys of a comparable civic
platform (idivandi.in): multi-step reporting, a registry with "reports ≠ proof"
framing, a moderation pipeline, statistics and a removal/grievance mechanism.
No assets, code, branding or layouts were reused.

---

## Contents

- [Quick start (demo mode)](#quick-start-demo-mode)
- [Features](#features)
- [Architecture](#architecture)
- [Supabase setup (live mode)](#supabase-setup-live-mode)
- [Deploying to Vercel](#deploying-to-vercel)
- [Serving at ddhruvvv.tech/Lagaam](#serving-at-ddhruvvvtechlagaam)
- [Security](#security)
- [Testing & quality](#testing--quality)
- [Engineering decisions](#engineering-decisions)
- [Before production launch](#before-production-launch)

---

## Quick start (demo mode)

Requirements: Node.js 20.9+ (tested on 22).

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000/Lagaam (the root `/` redirects there).

Demo mode needs **no credentials**. It serves a clearly labelled fictional
dataset from memory: every registration uses the non-existent RTO code `00`
(e.g. `RJ 00 DM 0101`), every accident record is titled `DEMO:` and links only
to `example.org`, and a banner is shown on every page. New reports you submit
are kept in memory until the server restarts.

Moderator dashboard: `/Lagaam/admin` — `admin@lagaam.demo` or
`moderator@lagaam.demo`, password `lagaam-demo` (override with `DEMO_ADMIN_PASSWORD`).

## Features

| Route | What it does |
|---|---|
| `/` | Rajasthan-themed homepage with original SVG illustrations (desert-dusk hero, parametric truck-art bus, horn, scooter, award). Sections: hero with three Hinglish CTAs, "Add to phone" (PWA manifest + install prompt / instructions), WebAudio horn button and plate search · **LAGAAM Bus Adda** (PF 1–7 platform board: LED plate screen, published photo or bus illustration, top category nickname, reviewed count, route, escalation chip — not sent / awaiting approval / sent to RTO with follow-up countdown) · dark **road report card** (total reports, buses, people, last 24 h, top district / reason, most reported today, complaints sent, acknowledged) · game banner · **buses & offences** grid (category × count tags, serious categories dark, Takkar Express award, "show N more") · top-10 **leaderboard** with plate filter · report CTA · **latest reviewed reports** as bus-ticket cards (involvement + prior-complaint chips) · **in the news** (accident-tracker sources) · **how priority points work** (category → weight → nickname) · **Shabaash Bus wall** of moderated good deeds · how it works + safety reminder |
| `/game` | "Bachke Chalo!" canvas mini-game — dodge buses on a desert highway; keyboard, tap, swipe or on-screen buttons; best score in localStorage |
| `/good-deed` | Praise a bus (good-deed form). Rate-limited, honeypot, one per bus per submitter per day; published only after moderation |
| `/report` | 4-step mobile-first form (vehicle → violations → evidence → reporter). Plate normalisation, image/video uploads with previews, size + MIME validation, consent, hide-identity, honeypot. Returns a tracking ID; status starts as **Pending Review**. `?registration=` pre-fills. |
| `/report/status` | Track a report by ID (`LGM-XXXX-XXXX`) |
| `/buses` | Registry of buses with ≥1 reviewed report. Search, district / violation / bus type / date filters, sort, pagination, empty states, loading skeletons |
| `/buses/[registration]` | Profile: big plate, type/operator, districts, reports received vs independently reviewed, category breakdown, reviewed timeline, published evidence, official-acknowledgement status, "Report this bus", operator correction/response form |
| `/incidents` | Accident & unsafe-driving tracker: 24h / 7d / 30d / all, district filter, grouped sources, verification status, casualties only when tied to a source |
| `/statistics` | Recharts: reports over time, by district, by category, bus type, reviewed vs pending, accident trend; date-range + district filters; data-table view for every chart |
| `/about`, `/privacy` | Bilingual content; public correction / removal / privacy request form |
| `/admin` | Protected dashboard: pending / reviewed / rejected queues, evidence viewer, duplicate detection & merge, approve / reject / request evidence, bus management, accident records, correction requests, escalation candidates, complaint drafting (copy / download), good-deed moderation (edit public text, approve / reject), platform statistics, audit log |

Hindi / English switch in the header (cookie-based, whole UI). Dates render in
`Asia/Kolkata`.

## Architecture

```
src/
  app/                    Next.js App Router pages, route handlers (api/), server actions
  components/             UI (shadcn-style primitives in components/ui)
  lib/
    config/               districts, violation types + weights, bus types, limits  ← single source of truth
    data/                 Db + ObjectStorage interfaces; demo (in-memory) and Supabase adapters; seed
    services/             all business rules: reports, public read models, admin/moderation, escalation
    auth/                 HMAC-signed session cookie, role checks, login (demo or Supabase Auth)
    security/             rate limiting, IP hashing, origin check, magic-byte file sniffing
    ai/                   optional AI provider interfaces (OCR, news extraction, duplicates, classification, summaries)
    i18n/                 en/hi dictionaries, server + client helpers
supabase/
  migrations/             schema + RLS + storage buckets
  seed.sql                generated from the same demo dataset (npm run db:seed-sql)
tests/                    vitest: submission, authorization, moderation, units
```

**One set of business rules, two backends.** Services talk to a tiny `Db`
gateway (`select/get/insert/update/remove`) and an `ObjectStorage` interface.
Demo mode plugs in an in-memory store; live mode plugs in Supabase. Every rule —
validation, duplicate handling, scoring, publication gates — therefore behaves
the same in both, and is unit-tested once.

**Evidence flow.** The browser asks `POST /api/uploads` for upload slots (the
server validates type/size and creates `evidence` rows with no report). It then
`PUT`s each file directly to the slot — a Supabase **signed upload URL** in live
mode (bypasses Vercel's 4.5 MB body limit), or an in-memory endpoint in demo
mode. On `POST /api/reports` the server re-inspects each object (size + magic
bytes) before attaching it. Originals stay in the **private** bucket; a
moderator can publish a copy to the **public** bucket only after the report is
approved and they confirm redaction.

**Scoring** (`lib/scoring.ts`, weights in `lib/config/violations.ts` /
`violation_types.weight`): only approved reports count; reports sharing an
`incident_group` (merged duplicates, or the same submitter reporting the same bus
within 90 minutes) count once. The score orders the moderation queue and
escalation list — it never labels anyone guilty.

**Escalation.** A bus with ≥3 independent, reviewed, evidence-supported
incidents is flagged. An admin can draft a structured complaint (registration,
incident summaries, dates/locations, evidence counts, district, references),
copy or download it, and approve it only after entering a verified official
recipient and the basis for sharing. `lib/services/escalation-email.ts` defines
the email transport interface; the default transport refuses to send.

## Supabase setup (live mode)

1. Create a project at supabase.com (PostgreSQL 15+).
2. Apply the migrations — either with the CLI:
   ```bash
   npx supabase link --project-ref <your-ref>
   ```
   ```bash
   npx supabase db push
   ```
   or paste `supabase/migrations/*.sql` (in order) into the SQL editor.
   This creates all tables, indexes, triggers, RLS policies, the
   `public_reports` view and the two storage buckets (`evidence-private`,
   `evidence-public`).
3. Optional demo data: run `supabase/seed.sql` (regenerate with
   `npm run db:seed-sql` so timestamps are recent). Skip this for a real launch.
4. Create moderator accounts: **Authentication → Users → Add user** (email +
   password). A `public.users` row is created automatically; promote it:
   ```sql
   update public.users set role = 'admin' where email = 'you@example.org';
   ```
5. Set environment variables (see `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and a strong
   `SESSION_SECRET` (`openssl rand -base64 48`).
6. Restart. Live mode switches on automatically when all three Supabase values
   are present (set `LAGAAM_DEMO_MODE=true` to force demo mode).
7. Storage CORS: in **Storage → Settings**, allow `PUT` from your site origin so
   browsers can upload to signed URLs.

## Deploying to Vercel

1. Push this repo to GitHub and import it in Vercel (framework: Next.js, no
   build overrides needed — `npm run build`).
2. Add the environment variables from `.env.example` in **Project → Settings →
   Environment Variables**. With none set, the deployment runs in demo mode.
3. Keep `BASE_PATH=/Lagaam` if it will be served under your portfolio domain
   (next section); set `BASE_PATH=` (empty) to serve from the root of its own domain.

Demo mode on Vercel keeps data per serverless instance and resets on cold
starts — fine for a showcase, not for real reports.

## Serving at ddhruvvv.tech/Lagaam

The app is built with `basePath: "/Lagaam"`, so every page, asset and API route
lives under `/Lagaam`. Use **Next.js multi-zones**: deploy LAGAAM as its own
Vercel project (e.g. `lagaam.vercel.app`) and let the portfolio project proxy the
sub-path to it.

If the portfolio at ddhruvvv.tech is a **Next.js** app, add to its
`next.config.js`:

```js
async rewrites() {
  return [
    { source: "/Lagaam", destination: "https://lagaam.vercel.app/Lagaam" },
    { source: "/Lagaam/:path*", destination: "https://lagaam.vercel.app/Lagaam/:path*" },
  ];
}
```

If it is any other site hosted on **Vercel**, put the same rules in its
`vercel.json`:

```json
{
  "rewrites": [
    { "source": "/Lagaam", "destination": "https://lagaam.vercel.app/Lagaam" },
    { "source": "/Lagaam/:path*", "destination": "https://lagaam.vercel.app/Lagaam/:path*" }
  ]
}
```

Replace `lagaam.vercel.app` with your LAGAAM deployment's domain, and set
`NEXT_PUBLIC_SITE_URL=https://ddhruvvv.tech` on the LAGAAM project. On Netlify use
an equivalent `/_redirects` proxy rule (`/Lagaam/*  https://lagaam.vercel.app/Lagaam/:splat  200`).
Path matching is case-sensitive: `/Lagaam`, not `/lagaam` — add a redirect in
the portfolio if you want lowercase to work too.

## Security

- **Validation**: every input is parsed server-side with Zod (`lib/validation.ts`);
  free text is stripped of control characters and HTML. React escapes all output.
- **AuthN/AuthZ**: moderators sign in (Supabase Auth in live mode); the server
  issues an HttpOnly, SameSite=Lax, HMAC-signed session cookie with role and
  8h expiry. `src/proxy.ts` gates `/admin/*`; every server action and service
  re-checks the role (`moderator` vs `admin`).
- **RLS**: enabled on every table. Anonymous users can read only reference
  data, accidents and buses with an approved report; `reports` (which hold
  reporter contact details) have no public policy — public reads go through the
  privacy-safe `public_reports` view. The audit log is append-only via trigger.
- **Rate limiting**: per-IP fixed windows for reports (5/h), uploads (10/h),
  corrections (5/h), tracking (30/min) and login (8/15 min).
- **Spam & duplicates**: honeypot field; one report per bus per submitter per
  24h; same-submitter same-incident grouping; moderator duplicate merge.
- **Uploads**: allow-listed MIME types, per-type size caps, server-side magic-byte
  sniffing, random storage names (no user filenames in paths), private bucket,
  `nosniff` + sandboxed CSP on served files.
- **Privacy**: reporter contact details never leave the server; IPs are stored
  only as salted SHA-256 hashes; drivers' personal information is never published.
- **Secrets**: only `NEXT_PUBLIC_*` values reach the browser. The service-role
  key is imported only from `server-only` modules.
- **Headers**: `X-Frame-Options: DENY`, `nosniff`, strict referrer policy,
  restrictive permissions policy; same-origin check on public POST endpoints.
- **Corrections**: public correction / operator-response / removal / privacy
  request form on every bus profile and on `/privacy`.

## Testing & quality

```bash
npm run lint
```
```bash
npm run typecheck
```
```bash
npm test
```
```bash
npm run build
```

`tests/` covers report submission (validation, normalisation, honeypot,
repeat-submission blocking, evidence type/size/magic-byte checks, privacy of
unreviewed reports), authorization (session signing/tampering/expiry, role
hierarchy, admin-only actions, unpublished evidence, rate limits) and moderation
(approve/reject/request-evidence, audit log, duplicate merge not inflating score,
evidence publication gates, complaint approval requirements, accident source
grouping). The migrations and seed were verified against PostgreSQL (PGlite).

## Engineering decisions

- **Next.js 16, App Router, no Cache Components.** Pages are dynamic (locale
  cookie, live counts); this keeps data fresh without cache invalidation work.
- **`proxy.ts`** (the Next 16 name for middleware) only gates `/admin`.
- **Own signed session cookie** on top of Supabase Auth: one authorization path
  for demo and live modes, and no Supabase session handling in the browser.
- **Service-role on the server, RLS as defence in depth**: all writes go through
  rate-limited, validated endpoints; RLS protects any direct anon-key access.
- **Aggregations in TypeScript** over the `Db` gateway: simple and identical in
  both modes; for very large datasets move them into SQL views/RPCs.
- **shadcn/ui-style primitives written in-repo** (`components/ui`, cva +
  tailwind-merge, `components.json` included) — native form controls keep the
  report form light and accessible on low-end phones.
- **Districts** live in `lib/config/districts.ts` (and the `districts` table).
  The list includes the 33 long-standing districts plus several created in 2023
  that remain; **verify the full current list before launch**.
- **Accident records** are entered only by moderators from cited sources. A new
  source within 12h for the same district and incident type is attached to the
  existing incident (grouping). Casualty figures display only when linked to a
  source. AI extraction exists only as an interface.
- **AI (optional)**: `lib/ai` defines provider interfaces for plate OCR, news
  extraction, duplicate detection, evidence classification and complaint
  summaries; defaults are no-ops / free heuristics. AI output is a suggestion
  to a moderator, never an automatic decision.

## Before production launch

- Legal review of the privacy policy (DPDP Act 2023), terms and grievance officer details.
- Verify the district list and official RTO / DTO contact addresses.
- Replace in-memory rate limiting with Redis (e.g. Upstash) or a Postgres table.
- Add a scheduled job to delete unattached uploads and rejected reports after 90 days.
- Add face/plate blurring (see `EvidenceClassifier`) before publishing evidence at scale.
- Consider OTP verification of reporter phone numbers.
