# MiCurso — Frontend

The web client for the MiCurso platform: a course marketplace and learning app with a
creator studio, a media library and an admin back office. It is a **Next.js 16 App
Router** app (React 19, TypeScript, Tailwind v4) that talks to the NestJS API in
[saikoostark/mi-curso-backend](https://github.com/saikoostark/mi-curso-backend) over HTTP.

All application data comes from that API. This repo has **no server-side database,
no server actions and no route handlers** — it renders, authenticates against the API
from the browser, and nothing else.

---

## What it supports

| Area | Routes | What you can do |
| --- | --- | --- |
| Landing | `/` | Themed marketing page with live course and catalog data pulled from the API. |
| Auth | `/login`, `/register`, `/auth/verify-email`, `/auth/forgot-password`, `/auth/reset-password?token=`, `/auth/recover-account`, `/auth/email/approve?token=` | Sign in, sign up, email verification, password reset, deleted-account recovery. |
| Browse (public) | `/courses`, `/catalogs`, `/courses/[id]` | Search and page through courses, filter by catalog, open a course and see its CTA: manage (if you own it), "Start learning" (if entitled), buy with wallet credits, or enroll for free. |
| Learning | `/learning`, `/learning/[courseId]` | Your enrolled courses, lesson list, video player with unlocked previews. |
| Media library | `/media`, `/media/[id]` | Upload videos and documents with progress, watch transcode status, then stream over HLS. |
| Studio | `/studio/courses`, `/studio/courses/new`, `/studio/courses/[id]`, `/studio/courses/[id]/curriculum` | Create and edit your courses, manage their curriculum (sections, lessons, ordering, attachments). |
| Account | `/account`, `/account/password`, `/account/email`, `/account/sessions`, `/account/wallet`, `/account/purchases` | Profile, password change, email change, active sessions, wallet balance and top-ups, purchase history. |
| Admin | `/admin/users`, `/admin/groups`, `/admin/courses`, `/admin/catalogs`, `/admin/audit`, `/admin/wallets`, `/admin/purchases` | User/group management, course moderation, catalog curation, audit trail, wallet credits and refunds, purchase lookup. Permissions are enforced by the API; non-admins get the error response. |
| Design gallery | `/designs`, `/designs/*` | Static reference pages for the theme directions the current UI was built from. Developer-only. |

UI details worth knowing:

- **7 themes** across a CSS-variable token system (`vibrant` is the default), switched
  from the header. The choice survives reloads and is applied before first paint.
- Money is shown in USD from integer cents; the wallet layer keeps amounts as decimal
  strings and does arithmetic with `BigInt`, never `Number`.
- Destructive actions use a themed confirmation dialog, never the browser's native
  `confirm`/`prompt`.
- Toasts come from `sonner`; validation is `zod` + `react-hook-form`.

---

## How it works

### Route groups

The App Router tree is split into three shells so each area owns its layout:

```
src/app/
  (public)/   header, no guard      → /courses, /catalogs, /courses/[id]
  (auth)/     centered card shell   → /login, /register, /auth/*
  (app)/      header + auth guard   → /learning, /media, /studio, /account, /admin
  designs/    reference gallery
```

Server components are used for static shells and the landing page only. Anything that
needs the session is a client component, because the access token lives in JavaScript
memory and never reaches a server render.

### Authentication and sessions

`src/lib/auth/session.tsx` exposes `SessionProvider` and `useSession`. On mount it calls
`POST /auth/refresh` once (guarded against React's double-invoked effects, because the
refresh cookie rotates and a second call would revoke the session) and gets back a
user plus a short-lived access token.

- Access token: kept in a module variable in `src/lib/api.ts`. Never in `localStorage`.
- Refresh token: an httpOnly cookie set by the API, sent with
  `credentials: 'include'` and scoped to the API origin.
- Logout posts to `/auth/logout/current` and clears the in-memory token.
- `RequireAuth` (`src/components/require-auth.tsx`) wraps the `(app)` group: while the
  session bootstraps it shows a loading state, and an anonymous visitor is redirected
  to `/login`.

### API client

`src/lib/api.ts` is the only place that knows about HTTP. It:

- prefixes requests with `NEXT_PUBLIC_API_URL` and sends `Authorization: Bearer …`;
- unwraps the backend's `{ success, data }` envelope;
- throws `ApiError { status, code, message, details, meta }` on failure, so callers
  branch on `code` (`insufficient_funds`, `already_enrolled`, …) rather than parsing
  prose;
- transparently refreshes once on a `401` and retries the original request, with a
  deny-list of paths (`/auth/refresh`, `/auth/login`, …) to avoid loops.

Every endpoint the UI needs is a typed method on the exported `api` object, so a page
never builds a URL by hand.

### Fetching pattern

Authenticated data is fetched on the client, always as an async IIFE inside
`useEffect` with a `cancelled` flag so a late response cannot write state into an
unmounted component. State is never set synchronously in an effect body — the ESLint
rule `react-hooks/set-state-in-effect` is treated as an error here.

### Media pipeline

Uploads go through three steps: `POST /media/uploads` mints an upload, the browser
`PUT`s the bytes to the returned URL (with real progress events), then
`POST /media/uploads/:id/complete` starts the transcode. The media page polls the
asset until it is playable, then plays it.

`src/components/hls-player.tsx` uses native HLS where the browser supports it and
`hls.js` everywhere else. It accepts an optional `createEngine` prop so tests can pass a
fake engine instead of patching modules.

### Theming

`src/app/globals.css` defines every palette as CSS variables on `html[data-theme]`
(`vibrant`, `vibrant-dark`, `midnight`, `aurora`, `aurora-dark`, `neon`, `neon-dark`).
Tokens are `--bg --bg-band --card --line --text --muted --accent --accent-2 --on-accent
--glow-a --glow-b --font-display`. Components style themselves only through these
(`bg-[var(--bg)]`, `text-[var(--muted)]`, …), so no page carries hardcoded colors and a
theme can be added by adding one variable block to `themes.ts` + `globals.css`. The
switcher is stateless: it writes `data-theme` and `localStorage['micurso-theme']`, and
the root layout applies the stored value before first paint.

> The `/designs/*` pages are the exception: they keep their own light/night toggle so
> the original design drafts stay untouched.

### Testing seams

Two dependencies reach outside React and are injected by prop with a production
default: `HlsPlayer.createEngine` and `UploadDialog.uploadFile`. Call sites never pass
them; tests do. That keeps the components mock-free while staying testable.

---

## Requirements

- **Node.js ≥ 20.9** (required by Next.js 16; developed on Node 24)
- **npm** (the repo ships a `package-lock.json`)
- A running **MiCurso API** — see [saikoostark/mi-curso-backend](https://github.com/saikoostark/mi-curso-backend)

## Install

```bash
cd mi-curso-frontend
npm install
```

## Configure

Copy the example env file and point it at the API:

```bash
cp .env.example .env.local
```

```dotenv
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:3000
```

`NEXT_PUBLIC_API_URL` is the only variable this app reads. It is inlined into the
client bundle at build time, so **rebuild after changing it** in a production build.

The API must allow this origin: `CORS_ORIGINS=http://localhost:3001` on the backend
(the dev server runs on **3001**, not 3000 — the backend owns 3000). Cookies are sent
with `credentials: 'include'`, so CORS needs `Access-Control-Allow-Credentials: true`
as well.

## Run

Start the API first, then:

```bash
npm run dev
```

Open <http://localhost:3001>. Routes compile lazily on first visit; a cold first hit can
take 30–60 s on a slow disk.

Production build:

```bash
npm run build
npm start        # next start → :3000 by default

# to serve on the same origin the API allowlists:
PORT=3001 npm start
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with Turbopack on port 3001. |
| `npm run build` | Production build (also typechecks). |
| `npm start` | Serve the production build (`next start`, port 3000 unless `PORT` is set). |
| `npm run lint` | ESLint (flat config). |
| `npm test` | Vitest + React Testing Library, single run on jsdom. |
| `npm run test:watch` | Same, in watch mode. |
| `npm run test:coverage` | Tests plus a v8 coverage report for `src/lib`. |

## Testing

The suite runs entirely without a browser (jsdom), in three layers:

1. **Pure helpers** — `src/lib/*.test.ts` cover formatting, money conversion and the API
   client (with `fetch` stubbed).
2. **Component states** — `src/components/*.test.tsx` assert rendered structure by role
   and accessible label, not by class name.
3. **Page flows** — pages render inside the real `SessionProvider`; only `fetch` and
   `sonner` are mocked, so routing, loading, error and success states are exercised for
   real.

`npm run test:coverage` enforces per-file floors on `src/lib` (currently
`course.ts`/`wallet.ts` at 100%, `api.ts` as a ratchet). Add tests to raise a floor —
never lower it. `AGENTS.md` documents the mocking conventions.

---

## Project structure

```
src/
  app/
    (public)/        marketing + catalog browsing
    (auth)/          login, register, recovery flows
    (app)/           authenticated app: learning, media, studio, account, admin
    designs/         theme reference pages
    layout.tsx       fonts, theme pre-paint script, providers
    globals.css      theme tokens and base styles
  components/        shared UI (header, dialog, pager, players, auth gate…)
  lib/
    api.ts           HTTP client, envelope unwrapping, token, refresh-retry
    auth/session.tsx SessionProvider / useSession
    types.ts         API contract types
    course.ts        price formatting and helpers
    wallet.ts        wallet amounts and the header balance fan-out
    themes.ts        palette registry
test/setup.ts        jest-dom matchers and browser API polyfills
```

## Troubleshooting

- **Blank page / CORS errors** — the API is down or `CORS_ORIGINS` does not include
  `http://localhost:3001`.
- **Everyone is logged out after a reload** — the refresh cookie is not being set: the
  API must be reachable on the exact origin in `NEXT_PUBLIC_API_URL` and CORS must allow
  credentials.
- **Videos never leave "processing"** — the backend's S3/SeaweedFS services are not
  running, or the transcode worker is stalled.
- **Turbopack panics** ("conflicting effects for the same key") after many rapid edits —
  stop the server, `rm -rf .next`, restart.

A license is not included in this repository.
