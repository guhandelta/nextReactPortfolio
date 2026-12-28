# Next.js Portfolio (`nextReactPortfolio`)

Personal portfolio, engineering journal, career archive, YouTube gallery, and admin studio for **Guhaprasaanth Nandagopal (`@guhandelta`)** — rebuilt from a 2020 Next.js 7 + Node.js/Express/MongoDB monolith into a decoupled **Next.js 16 (React 19, Turbopack)** frontend powered entirely by an edge-native **Cloudflare Workers** backend ([`NextJS-React-Portfolio-API`](../NextJS-React-Portfolio-API)).

- **Production Website:** [https://guhaprasaanth.com](https://guhaprasaanth.com) (Vercel)
- **Production Edge API:** [https://portfolio-api.next-hono-redis-quicksearch.workers.dev](https://portfolio-api.next-hono-redis-quicksearch.workers.dev) (Cloudflare Workers)
- **YouTube Channel:** [https://www.youtube.com/guhandelta](https://www.youtube.com/guhandelta) (`@guhandelta`)
- **Related Docs:** [Next.js 7 → 16 Upgrade Log (`appUpgrade.md`)](./appUpgrade.md) · [Backend API README](../NextJS-React-Portfolio-API/README.md)

---

## Table of Contents

1. [How the Application Was (Legacy v1 Architecture)](#how-the-application-was-legacy-v1-architecture)
2. [How It Was Rewritten: Offloading Backend Logic to Cloudflare Workers (v2)](#how-it-was-rewritten-offloading-backend-logic-to-cloudflare-workers-v2)
3. [Choosing This Transition: Pros, Cons, and Watchouts](#choosing-this-transition-pros-cons-and-watchouts)
4. [Application Pages & Edge API Reference](#application-pages--edge-api-reference)
5. [Local Development & Environment Setup](#local-development--environment-setup)
6. [Testing & Coverage](#testing--coverage)

---

## How the Application Was (Legacy v1 Architecture)

Originally built around 2020, the project split logic across **two always-on Node.js/Express servers** and a legacy MongoDB database:

```mermaid
flowchart LR
  Browser["Browser"] --> NextExpress["Embedded Express + Next.js 7 (port 4000)"]
  NextExpress -->|"server/index.js + routes.js"| LocalMongo["MongoDB (Mongoose 5)"]
  NextExpress -->|"axios over HTTP"| LegacyAPI["Standalone Express 4 API (port 3001)"]
  LegacyAPI -->|"Mongoose 5"| Atlas["MongoDB Atlas"]
  LegacyAPI -->|"express-jwt + jwks-rsa + request"| Auth0["Auth0 Tenant"]
```

### Legacy Frontend (`nextReactPortfolio`)
- **Framework & Runtime:** Next.js `7.0.3`, React `16.9.0`, Node.js `16.x`.
- **Styling & Build:** Deprecated `@zeit/next-css`, `@zeit/next-sass`, `node-sass`, and `optimize-css-assets-webpack-plugin`.
- **Routing & Assets:** Unmaintained `next-routes` (`routes.js`) for dynamic URLs and `/static/` directory for images and fonts.
- **UI & Auth Dependencies:** `bootstrap@4.3.1`, `reactstrap@6.5.0`, `react-typed@1.2.0`, `react-datepicker@1.8.0`, `formik@1.5.8`, and Node-only `jsonwebtoken` with manual JWKS certificate fetching (which broke modern browser bundling because Node core modules are no longer polyfilled).
- **Coupled Express Wrapper:** `server.js` and `server/index.js` wrapped Next.js inside Express with `body-parser`, `mongoose`, `express-jwt`, and `jwks-rsa`, serving demo endpoints (`/api/v1/books`, `/api/v1/portfolios`, `/api/v1/secret`, `/api/v1/onlysiteowner`) directly inside the UI process.

### Legacy Standalone API (`NextJS-React-Portfolio-API`, `master` branch)
- **Runtime:** Long-running Node.js server (`express@4.17.1`, `nodemon` in dev) listening on `PORT` (`3001`).
- **Database:** MongoDB via `mongoose@5.9.27` with seed scripts in `populate/`.
- **Auth & HTTP:** `express-jwt@6.0.0`, `jwks-rsa@1.8.1`, and the deprecated `request@2.88.2` library.
- **Surface Area:** Only two route groups — `/api/v1/portfolios` and `/api/v1/blogs` — with no caching layer, no rate limiting, no comments, no analytics, no YouTube feed, and no AI endpoints.
- **Operational Friction:** Hosting required keeping a stateful Node.js backend alive (or suffering slow PaaS cold starts), managing MongoDB connections/pooling, and disabling standard serverless Next.js hosting optimizations because of the custom Express server.

---

## How It Was Rewritten: Offloading Backend Logic to Cloudflare Workers (v2)

The rewrite had two coordinated goals: **modernize the UI onto standard Next.js 16** and **move 100% of backend API, persistence, caching, rate limiting, and AI logic onto Cloudflare Workers**.

```mermaid
flowchart LR
  Browser["Browser"] --> Next["Next.js 16 / React 19 (Vercel)"]
  Next -->|"actions/index.js (REST / Bearer JWT)"| Worker["Cloudflare Workers (Hono + TypeScript)"]
  Worker --> D1["Cloudflare D1 (SQLite + Drizzle ORM)"]
  Worker --> KV["Cloudflare KV (CACHE & Rate Limits)"]
  Worker --> AI["Cloudflare Workers AI (Llama 3.1 8B)"]
  Worker --> Auth0["Auth0 JWKS (jose Web Crypto)"]
  Worker --> YT["YouTube Feed (RSS + Innertube Fallback)"]
```

### Before vs. After

| Layer | Legacy v1 (Node.js / Express) | Rewritten v2 (Cloudflare Workers) |
| :--- | :--- | :--- |
| **Frontend Runtime** | Next.js `7.0.3`, React `16.9.0`, custom Express wrapper (`server/index.js`) | Next.js `16.5.1` (Turbopack), React `19.3.1`, standard `next dev` / `next start` |
| **Backend Runtime** | Always-on Node.js process (`express@4.17.1`, `body-parser`) | Cloudflare Workers (`workerd`, Wrangler v4, `nodejs_compat`) |
| **API Framework** | CommonJS Express routers | [Hono](https://hono.dev) + TypeScript + Zod (`@hono/zod-validator`) + exported `AppType` RPC |
| **Database** | MongoDB + `mongoose@5.9.27` | Cloudflare D1 (SQLite) + Drizzle ORM with versioned SQL migrations (`drizzle/`) |
| **Auth / JWT** | `express-jwt`, `jwks-rsa`, `jsonwebtoken`, `request` | Edge-native `jose` (`createRemoteJWKSet` + `jwtVerify`) using Web Crypto APIs |
| **Caching** | None | Cloudflare KV (`CACHE`) — YouTube feeds (1h TTL), AI blog TL;DRs (7d TTL); Auth0 M2M user lookup is isolate-cached in memory |
| **Rate Limiting** | None | Fail-open per-IP fixed-window KV rate limiter exposing `X-RateLimit-*` and `Retry-After` |
| **YouTube Integration** | None | `@guhandelta` RSS feed with automatic Innertube `youtubei/v1/browse` JSON fallback |
| **AI Capabilities** | None | Workers AI (`@cf/meta/llama-3.1-8b-instruct-fast`): `/ai/ask` (SSE), `/ai/role-fit`, `/ai/tldr` |
| **Analytics & Comments** | None | D1 `page_visits` daily aggregation + `/admin` stats & authenticated `blog_comments` |
| **Testing** | None | Vitest + V8 coverage (**100%** Stmts / Branch / Funcs / Lines) + live E2E suites in both repos |

### 1. Backend Offload (`NextJS-React-Portfolio-API`)
All server logic was rebuilt in TypeScript inside `src/` and deployed globally on Cloudflare's network:

- **Hono Entrypoint & Typed RPC (`src/index.ts`):** Uses Web-standard `Request`/`Response`, global CORS with `exposeHeaders: ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'Retry-After']`, per-request Drizzle DB attachment, structured JSON error logging, and exported `AppType` for typed clients.
- **Relational Schema on D1 (`src/db/schema.ts` + `drizzle/`):** Replaced MongoDB collections with 6 versioned SQLite tables managed via `drizzle-kit`:
  - `0000_thankful_gorgon.sql` — `portfolios` and `blogs` (nullable unique `slug` mirroring MongoDB's sparse unique index for unpublished drafts).
  - `0001_tiresome_mercury.sql` — `site_profile` (singleton `'default'` row for About Me / `/now`) and `playground_demos`.
  - `0002_blog_comments.sql` — `blog_comments` (any authenticated Auth0 user can post; comment author or admin can delete).
  - `0003_page_visits.sql` — `page_visits` (composite primary key `(visit_date, path)` for privacy-friendly daily visit counting powering `/admin`).
- **Edge-Safe Auth0 Middleware (`src/middleware/auth.ts`):** Replaced Node-only `express-jwt` and `jwks-rsa` with `jose`, verifying RS256 tokens directly via Web Crypto against edge-cached JWKS and checking roles under the `https://guhaprasaanth-portfolio.com` namespace (`AUTH0_NAMESPACE`).
- **KV Caching & Fail-Open Rate Limiting (`src/middleware/rate-limit.ts`):** Fixed-window per-IP rate limiting backed by Cloudflare KV. If KV errors out transiently, requests fail open with a structured warning instead of causing user-facing outages.
- **Resilient YouTube Channel Feed (`src/routes/videos.ts`):** Fetches uploads for `@guhandelta` (`UC59rNuAbYgOS-IWkQz3tw1g`). When YouTube's RSS feed (`feeds/videos.xml`) returns non-200 (such as HTTP 503), the Worker automatically falls back to YouTube's Innertube `youtubei/v1/browse` JSON endpoint, parsing both `lockupViewModel` and `videoRenderer` payloads, raising the `limit` clamp to `30`, and caching results in KV for 1 hour.
- **Grounded Workers AI (`src/routes/ai.ts`, `src/lib/ai-context.ts`):** Aggregates D1 portfolio/blog data and cached YouTube videos into grounded context for SSE-streaming Q&A (`/ai/ask`), structured role-fit matching (`/ai/role-fit`), and 7-day KV-cached blog summaries (`/ai/tldr`).

### 2. Frontend Modernization & Decoupling (`nextReactPortfolio`)
Full step-by-step Next.js 7 → 16 upgrade details live in [`appUpgrade.md`](./appUpgrade.md). Key architectural changes for the backend offload include:

- **Decoupled from Embedded Express:** Standard `next dev -p 4000` / `next start -p 4000` scripts replace the custom Express wrapper. All API calls go through [`actions/index.js`](./actions/index.js), which defaults to `https://portfolio-api.next-hono-redis-quicksearch.workers.dev/api/v1/` (and supports `NEXT_PUBLIC_API_URL=http://localhost:8787` for local `wrangler dev`, automatically setting `proxy: false` for localhost).
- **Isomorphic Auth0 (`services/auth0.js`):** Replaced `jsonwebtoken` with `jose` so both SSR (`serverAuth`) and client (`clientAuth`) validate JWTs identically without Node core polyfills, forwarding `access_token` (with fallback to `jwt`) as `Authorization: Bearer <token>`.
- **Built-in Legacy Route Redirects (`next.config.js`):** Redirects legacy paths (`/blogs/dashboard` → `/admin`, `/blogs/new` → `/admin/create-blog`, `/portfolios/new`, `/portfolioNew`, `/portfolio/new` → `/admin/create-portfolio`).
- **Legacy Files Retained:** `server/`, `server.js`, `"dev:legacy"`, `"start:legacy"`, and legacy Express dependencies (`express`, `body-parser`, `express-jwt`, `jwks-rsa`, `mongoose`, `win-node-env`) are **no longer used in production** and remain only for archival reference. They can be safely removed at any time.

### Highlights of Features Built on the New Stack
- **`/about`:** Streamlined profile layout with portrait, 5 official certification badges, work principles, high-impact highlights, live `/now` panel, and verified social/contact links.
- **`/portfolios` & `/portfolio/[id]`:** Full-width responsive cards (`3em` horizontal padding) featuring animated 70%-coverage company logo hover backgrounds (local vector SVGs & official PNGs), bold outlined hover typography for legibility, technology filter pills, and executive case-study detail pages with Previous/Next navigation.
- **`/blog` & `/blog/[slug]`:** Editorial index with featured article, tag/search filtering, illustrated articles, reading progress bar, click-to-zoom `ImageLightbox`, copy-link control, and authenticated reader comments.
- **`/videos`:** `@guhandelta` YouTube gallery with a "Latest upload" hero card, 3-column "More uploads" grid, HD thumbnail fallback (`maxresdefault.jpg` → `hqdefault.jpg`), and a hover-to-play **muted interactive inline `youtube-nocookie.com` player** (350ms hover-intent delay, single active player, fullscreen-safe leave handling, and `prefers-reduced-motion` support).
- **`/admin` Command Center:** Auth0 admin-gated dashboard displaying D1 visit analytics, content stats, blog/portfolio management controls, and dedicated `/admin/create-blog` & `/admin/create-portfolio` routes.
- **5-Option Color Theme Switcher (`Auto`, `Calm`, `Energize`, `Focus`, `Warm`):** FOUC-free boot script in `pages/_document.js`, `<meta name="color-scheme">` sync, and theme-adaptive semantic status tokens verified at **WCAG AAA (≥ 7:1)** contrast.
- **Global `SneakyNinja` Easter Egg:** Sporadic multi-animation stealth ninja (`6` non-repeating animations, frequently faded, dismissed on scroll while sneaking) that sulks face-down when caught and prompts the user to visit *Syndicate Ledger* or walks sadly into the nearest corner on decline.

---

## Choosing This Transition: Pros, Cons, and Watchouts

Deciding to offload a Node.js/Express API to Cloudflare Workers is an architectural tradeoff, not a universal upgrade. Here is an honest breakdown based on migrating and running this production portfolio.

### Why Opt for This Transition
This rewrite made sense because the portfolio is **read-heavy, bursty, globally visited, and solo-maintained**:
- Most traffic hits public reads (portfolio timeline, blogs, YouTube videos, profile, analytics pings).
- Writes are low-concurrency (admin CRUD, occasional blog comments, daily visit count increments).
- Maintaining a dedicated Node.js server plus separate MongoDB and Redis instances adds cost, patching, and ops overhead disproportionate to the workload.
- Cloudflare bundles compute (`Workers`), SQL database (`D1`), caching/rate limiting (`KV`), and LLM inference (`Workers AI`) under one CLI (`wrangler`) and one billing/observability dashboard.

### Pros
1. **Near-Zero Cold Starts & Global Edge Latency:** V8 isolates boot in milliseconds across hundreds of PoPs worldwide instead of waiting seconds for a sleeping Node.js container in a single region.
2. **Dramatically Lower Cost & Zero Server Ops:** No VM patching, PM2/Docker process supervision, connection pool tuning, or idle PaaS dyno costs. Most personal and mid-traffic apps run comfortably inside Cloudflare's generous free/entry tiers.
3. **Integrated First-Party Bindings (D1 + KV + AI):** Database queries, cache reads, rate-limit counters, and LLM calls happen via typed `env.*` bindings (`DB`, `CACHE`, `AI`) without managing external VPCs, connection strings, or separate Redis/LLM vendor keys.
4. **Modern Web-Standard TypeScript Stack:** Hono + Zod + Drizzle ORM + `jose` uses standard Web APIs (`Request`, `Response`, `fetch`, `crypto.subtle`). End-to-end typed RPC (`AppType`) eliminates manual API contract drift between backend and frontend.
5. **Unlocks Standard Serverless Frontend Hosting:** Removing the embedded Express server (`server/index.js`) lets Next.js run natively on Vercel with Turbopack builds, automatic route optimization, and zero custom-server maintenance.
6. **High-Fidelity Local Testing:** Vitest + Wrangler `getPlatformProxy` runs tests against real local SQLite D1 and KV emulation with ephemeral RS256 JWKS keys — enabling strict 100% coverage without mocking out the entire database layer.

### Cons & Tradeoffs
1. **Not Full Node.js:** Even with `nodejs_compat`, Workers lack full filesystem access, native C++ add-ons, long-lived background threads, and arbitrary raw TCP sockets. Libraries relying on Node internals (like `express-jwt`, `mongoose`, or `request`) must be replaced.
2. **D1 Is SQLite (Single-Primary Writes):** Excellent for read-heavy apps, relational queries, and modest writes, but not a drop-in fit for massive write-heavy concurrency, multi-region active-active writes, or complex MongoDB aggregation pipelines.
3. **KV Is Eventually Consistent:** Cloudflare KV updates can take up to ~60 seconds to propagate globally and are unsuitable for strict atomic counters or financial transactions (use Durable Objects or D1 transactions when strong consistency is required).
4. **Platform Limits:** Workers enforce strict per-request CPU time, memory, and subrequest limits. Heavy PDF generation, video transcoding, or massive ETL jobs belong on dedicated containers or queues rather than synchronous HTTP Workers.
5. **Ecosystem Lock-In:** Bindings (`env.DB`, `env.CACHE`, `env.AI`) are Cloudflare-specific. Hono itself is portable to Node/Deno/Bun, but migrating off D1, KV, or Workers AI later requires swapping adapters and migrations.
6. **Cross-Origin Architecture Complexity:** Hosting the UI on `guhaprasaanth.com` and the API on `*.workers.dev` introduces CORS preflight handling, explicit `exposeHeaders`, and deliberate Auth0 token propagation (cookies aren't automatically shared cross-origin).

### Watchouts & Real-World Lessons Learned
Every item below surfaced directly during this migration — keep them in mind if you make the same move:

- **Auth0 Audience, Client ID & Role Namespace Alignment:**
  - Use the **API `access_token`** (scoped to `AUTH0_AUDIENCE`) rather than assuming an ID token works everywhere; fall back gracefully only where appropriate.
  - Ensure `NEXT_PUBLIC_AUTH0_CLIENT_ID`, `NEXT_PUBLIC_AUTH0_DOMAIN`, `NEXT_PUBLIC_AUTH0_AUDIENCE`, and `NEXT_PUBLIC_AUTH0_NAMESPACE` match `wrangler.jsonc` **exactly** (`https://guhaprasaanth-portfolio.com`). A mismatch silently hides admin controls or rejects valid logins with HTTP `401`/`403`.
- **Upstream Blocking from Shared Edge IPs:**
  - Third-party endpoints sometimes rate-limit or return `503` to Cloudflare's shared egress IPs. For example, YouTube's RSS feed (`feeds/videos.xml`) began returning HTTP `503`, requiring a pure-JSON Innertube `youtubei/v1/browse` fallback paired with 1-hour KV caching.
- **CORS Header Exposure for Rate Limiting:**
  - Standard CORS hides custom headers from browser JS. Explicitly set `exposeHeaders: ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'Retry-After']` on `/api/*` so the frontend can display accurate `429` retry feedback.
- **Fail-Open Rate Limiting & KV Budget:**
  - Always wrap KV reads/writes for non-critical middleware (rate limiting, caching) in `try/catch` and fail open so a transient KV error doesn't take down your API. Remember KV has daily write quotas on free plans.
- **D1 Migrations: Local vs. Remote Discipline:**
  - `npm run db:migrate:local` only migrates your local Wrangler SQLite file. Forgetting `npm run db:migrate:remote` before `npm run deploy` causes runtime `no such table` 500 errors in production.
- **Draft Uniqueness in SQLite vs. MongoDB:**
  - MongoDB sparse unique indexes ignore missing fields; in SQLite/D1, store `NULL` (never `""`) for unpublished draft slugs so multiple drafts can coexist under a `UNIQUE` constraint.
- **Secrets Hygiene in Wrangler:**
  - Public values belong in `wrangler.jsonc` (`vars`), local secrets in gitignored `.dev.vars`, and production secrets exclusively via `wrangler secret put <NAME>`. Never bake Auth0 M2M secrets into client `NEXT_PUBLIC_*` variables.
- **Remove or Guard Legacy Server Scripts:**
  - Keep `npm run dev` / `npm run start` pointed strictly at Next.js (`next dev` / `next start`) so deployment platforms never accidentally boot the legacy embedded Express server (`server/index.js`) and crash looking for `DB_URI` / MongoDB.
- **Testing Time-Sensitive Code & Edge Emulation:**
  - Fixed-window rate-limit tests can flake when crossing `:59.999` minute boundaries — pin the clock with `vi.useFakeTimers()`.
  - Keep `isLocalApi` handling (`proxy: false` for `localhost` / `127.0.0.1`) in Axios so local proxy env vars don't break SSR calls to local `wrangler dev`.

---

## Application Pages & Edge API Reference

### Frontend Routes (`nextReactPortfolio`)

| Route | Access | Description |
| :--- | :--- | :--- |
| `/` | Public | Hero landing page with typed roles and cover theme gradient |
| `/about` | Public | Bio, portrait, 5 certifications, work principles, `/now`, availability, contact |
| `/portfolios` | Public | Full-width experience archive with animated company logo hover cards & tech filters |
| `/portfolio/[id]` | Public | Case-study detail view with highlights, tech stack, facts sidebar & Prev/Next pager |
| `/blog` | Public | Editorial blog index with featured article, tag pills, and live search |
| `/blog/[slug]` | Public | Article reader with reading progress bar, lightbox, copy link & comments |
| `/videos` | Public | `@guhandelta` YouTube gallery with hover-to-play muted interactive inline player |
| `/cv` | Public | Embedded resume viewer with PDF download and Google Drive link |
| `/admin` | Admin | Analytics command center (visits, content counts, blog/portfolio management) |
| `/admin/create-blog` | Admin | Create new blog drafts or published articles |
| `/admin/create-portfolio` | Admin | Create new portfolio/experience entries |
| `/blogs/[id]/edit` | Admin | Edit existing blog entries |
| `/portfolio/[id]/edit` | Admin | Edit existing portfolio entries |
| `/callback` | Public | Auth0 OAuth / email-password login callback handler |

### Backend Endpoints (`NextJS-React-Portfolio-API`)

| Prefix | Key Endpoints | Auth |
| :--- | :--- | :--- |
| Meta | `GET /`, `GET /health` | Public |
| `/api/v1/portfolios` | `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id` | Reads public · Writes `admin` |
| `/api/v1/blogs` | `GET /`, `GET /s/:slug`, `GET /:id`, `GET /me`, `POST /`, `PATCH /:id` | Public reads · Admin CRUD |
| `/api/v1/blogs/.../comments` | `GET /s/:slug/comments`, `POST /s/:slug/comments`, `DELETE /comments/:commentId` | Read public · Post any Auth0 user · Delete author or `admin` |
| `/api/v1/profile` | `GET /`, `GET /now`, `PUT /`, `PATCH /` | Reads public · Writes `admin` |
| `/api/v1/playground` | `GET /`, `GET /:slug`, `POST /`, `PATCH /:id`, `DELETE /:id` | Reads public · Writes `admin` |
| `/api/v1/videos` | `GET /?limit=1..30&tag=...`, `GET /featured` | Public (KV-cached 1h, RSS + Innertube fallback) |
| `/api/v1/ai` | `GET /prompts`, `POST /ask` (SSE/JSON), `POST /role-fit`, `POST /tldr` | Public (KV rate-limited) |
| `/api/v1/analytics` | `POST /visit`, `GET /stats` | Visit public · Stats `admin` |

---

## Local Development & Environment Setup

### 1. Prerequisites
- **Node.js `>= 20.9.0`** (`.nvmrc`: `22.18.0`) and **npm `>= 10`**

### 2. Run the Frontend against the Production Cloudflare Workers API
```bash
cd nextReactPortfolio
cp .env.local.example .env.local
npm install
npm run dev
# Available at http://localhost:4000
```

### 3. (Optional) Run the Cloudflare Workers API Locally
```bash
cd ../NextJS-React-Portfolio-API
npm install
cp .dev.vars.example .dev.vars   # Optional: Auth0 M2M secrets
npm run db:migrate:local
npm run db:seed:local
npm run dev
# Available at http://localhost:8787
```

Then point the frontend at your local Worker in `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8787
```

### Environment Variables (`.env.local.example`)

| Variable | Purpose |
| :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Base origin of the Cloudflare Workers API (defaults to production Worker URL) |
| `NEXT_PUBLIC_AUTH0_DOMAIN` | Auth0 tenant domain (e.g. `guhaprasaanth.auth0.com`) |
| `NEXT_PUBLIC_AUTH0_CLIENT_ID` | Auth0 SPA Client ID |
| `NEXT_PUBLIC_AUTH0_AUDIENCE` | Auth0 API audience matching `wrangler.jsonc` |
| `NEXT_PUBLIC_AUTH0_NAMESPACE` | Custom claim namespace for roles (`https://guhaprasaanth-portfolio.com`) |

---

## Testing & Coverage

Both repositories enforce **100% Statements / 100% Branches / 100% Functions / 100% Lines** coverage via Vitest + V8, plus live E2E test suites.

### Frontend (`nextReactPortfolio`)
```bash
npm run test:coverage   # 22 unit test files, 107 tests, 30 covered modules — 100% across all metrics
npm run build           # Next.js 16 Turbopack production build (18 routes)
npm run test:e2e        # 6 live E2E tests (SSR routes, 32 image assets, redirects, Auth0 gates, CSS tokens)
```

### Backend (`NextJS-React-Portfolio-API`)
```bash
npm run typecheck       # TypeScript strict check (`tsc --noEmit`)
npm run test:coverage   # 10 test suites, 37 tests — 100% across all metrics
npm run test:e2e        # 6 live E2E tests against production Cloudflare Workers
```
