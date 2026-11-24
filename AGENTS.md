<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# MiCurso frontend

Next.js App Router app for the MiCurso backend (`../mi-curso-backend`). Full surface: auth (incl. deleted-account recovery), profile/sessions/email/wallet, media library (upload → transcode progress → HLS playback), public catalogue + course detail, course studio (any authenticated user authors), My Learning, and the admin surface (users, groups, courses, catalogs, audit, wallets).

## Stack
- Next.js 16 (Turbopack, async `params`/`searchParams`), React 19, Tailwind v4, React Compiler.
- shadcn/ui ("radix-nova" style, unified `radix-ui` package) — components in `src/components/ui/`; `cn` comes from the `cn` package (re-exported by `src/lib/utils.ts`).
- Forms: react-hook-form + zod (v4) via `@hookform/resolvers/zod`.
- Toasts: sonner — must stay inside the `next-themes` ThemeProvider mounted in the root layout.
- HLS playback: `hls.js` (Safari uses native HLS).

## Route map
- `/login`, `/register`, `/auth/verify-email`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/recover-account` (request form; also the emailed `?token=` landing that approves recovery), `/auth/email/approve`.
- `(app)` shell (`AppHeader`, My Learning/Studio/Media/Admin nav + wallet balance chip when funded): `/media[/id]`, `/learning` (My Learning = `GET /enrollments/mine`), `/studio/courses[/new|/[id][/curriculum]]`, `/account/{password,email,wallet,sessions}` (sessions has log-out-everywhere / log-out-others), `/admin/{users,groups,courses,catalogs,audit,wallets}`. The content-creator application flow was removed — the studio is open to every authenticated user.
- `(public)`: `/courses`, `/courses/[id]`, `/catalogs`.
- Admin wallets (`/admin/wallets`): funded-wallet list (search/sort/paging), "Fund a user" user-search dialog (first credit provisions the wallet), per-row journal dialog; credits send a fresh `crypto.randomUUID()` `Idempotency-Key`.

## Conventions
- Client-side auth: access token held **in JS memory only** (`src/lib/api.ts`); the httpOnly refresh cookie is sent automatically via `credentials: 'include'`. `src/lib/auth/session.tsx` (SessionProvider) bootstraps via `POST /auth/refresh` and exposes `useSession()`.
- The API client (`src/lib/api.ts`) unwraps the `{ success, data }` / `{ success:false, error }` envelope and throws `ApiError { status, code, message, details, meta }`; it refreshes once on 401.
- All authed data fetching is client-side (server components can't read the in-memory token).
- Money crosses the API as **decimal-string USD cents** (wallets) — never floats; `src/lib/wallet.ts` (`formatUsdCents`, `dollarsToCentsString`) is the only conversion layer. Course prices stay plain integer cents (`src/lib/course.ts`).
- Destructive browser flows use `window.confirm` (native dialog); the shadcn `Dialog` covers in-page forms (credit, journal, uploads).
- Media renders with plain `<img>` / `<a download>` / `hls.js` — not `next/image` (SeaweedFS URLs are local-IP).

## Ports & env
- Frontend dev: `npm run dev` on **3001** (`next dev -p 3001`). Backend owns 3000.
- `NEXT_PUBLIC_API_URL=http://localhost:3000` (`.env.local`, gitignored; template in `.env.example`).
- Backend must allow the origin: `CORS_ORIGINS=http://localhost:3001`.
- SeaweedFS must allow CORS for `http://localhost:3001` on the S3 gateway (`-s3.allowedOrigins`) and the public file server (`-filer.allowedOrigins`) — the browser PUT preflight and hls.js segment fetches both need it.

## Commands
- `npm run dev` — dev server on 3001. First visit to a route compiles it lazily and can take 10-45s on this disk; warm with `curl` before browser-driving it.
- `npm run lint` — eslint (flat config; `next lint` is removed in Next 16). `react-hooks/set-state-in-effect` is an error: never call a state-updating function synchronously in an effect body — wrap in the async IIFE + `cancelled` guard pattern.
- `npm run build` — Turbopack production build (typechecks).
