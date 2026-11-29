<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# MiCurso frontend (themed rebuild, 2026-11-25)

Next.js App Router app for the MiCurso backend (https://github.com/saikoostark/mi-curso-backend). Full surface on a 7-theme token system: landing + auth (incl. recovery), public browse, studio + curriculum, media library, My Learning, account (profile/password/email/sessions/wallet/purchases), admin (users/groups/courses/catalogs/audit/wallets/purchases).

## Stack
- Next.js 16 (Turbopack, async `params`/`searchParams`), React 19, Tailwind v4, React Compiler.
- NO shadcn components — hand-rolled primitives driven by CSS variables.
- Toasts: sonner (`<Toaster>` themed in `src/components/app-providers.tsx`).
- HLS playback: `hls.js` via `src/components/hls-player.tsx` (Safari native).
- The legacy (pre-redesign) app is recoverable from git commit `a285261`.

## Theme system (the core convention)
- Palettes are CSS variable sets keyed by `html[data-theme]` in `src/app/globals.css`: `vibrant` (default), `vibrant-dark`, `midnight`, `aurora`, `aurora-dark`, `neon`, `neon-dark`.
- Tokens: `--bg --bg-band --card --line --text --muted --accent --accent-2 --on-accent --glow-a --glow-b --font-display`.
- Pages style ONLY via these (`bg-[var(--bg)]`, `text-[var(--muted)]`, `border-[var(--line)]`, `font-[family-name:var(--font-display)]`) — never hardcoded palette colors.
- `src/lib/themes.ts` = registry; `src/components/theme-switcher.tsx` = nav settings panel (writes `data-theme` + localStorage `micurso-theme`; active row highlighted by pure-CSS attribute rules; component holds NO theme state).
- Root layout: pre-paint script sets `data-theme` before first render (default `vibrant`), `<html>` has `suppressHydrationWarning`, and carries inter/jakarta/grotesk font variables.
- Gotcha: `react-hooks/immutability` rejects `root.dataset.theme = x` in client components — use `root.setAttribute('data-theme', x)`.

## Route map
- `/` themed landing (server component, live `/courses` + `/catalogs` data via `src/lib/landing-data.ts`).
- `/login`, `/register`, `/auth/verify-email`, `/auth/forgot-password`, `/auth/reset-password?token=`, `/auth/recover-account` (+ `?token=` approve), `/auth/email/approve?token=` — group `(auth)`, centered card shell with ThemeSwitcher.
- `(public)` (header, no guard): `/courses` (search/paging/`?catalogId=`), `/catalogs`, `/courses/[id]` (viewer state drives CTA: owner → studio, entitled → "Start learning", purchasable → wallet checkout dialog or "Enroll now" when the price is 0).
- `(app)` (header + `RequireAuth`): `/learning` + `/learning/[courseId]` (watch dialog; previews unlocked), `/media[/id]` (upload dialog → XHR PUT progress → transcode poll → HLS), `/studio/courses[/new|/[id][/curriculum]]`, `/account{,/password,/email,/sessions,/wallet,/purchases}`, `/admin/{users,groups,courses,catalogs,audit,wallets,purchases}` (shared `AdminNav`).
- `/designs` + `/designs/*` = the 8 original draft reference pages (each keeps its own light/night toggle using localStorage key `micurso-draft-theme` and the `night:` custom variant — separate mechanism from app themes).

## Conventions
- Client-side auth: access token in JS memory only (`src/lib/api.ts`); httpOnly refresh cookie via `credentials: 'include'`; `SessionProvider` (`src/lib/auth/session.tsx`) bootstraps through `POST /auth/refresh` (startedRef guard — the cookie rotates, double refresh revokes sessions).
- `src/lib/api.ts` unwraps `{success,data}` envelopes, throws `ApiError {status, code, message, details, meta}`, refreshes once on 401 (NO_REFRESH_PATHS prevents loops).
- All authed data fetching is client-side (server components can't read the in-memory token); fetch pattern = async IIFE + `cancelled` guard inside `useEffect` — `react-hooks/set-state-in-effect` is an error: never setState synchronously in an effect body (including through locally-defined async helpers called directly; inline the IIFE).
- Money: wallet amounts are decimal-string USD cents end to end (`src/lib/wallet.ts` only conversion layer); course prices are plain integer cents (`src/lib/course.ts` `formatPrice/dollarsToCents/centsToDollars/ownerName`). Compare/add with `BigInt`, never `Number`.
- The header balance chip is fed by a module-level fan-out in `src/lib/wallet.ts` (`subscribeWalletBalance`/`publishWalletBalance`). Only a page whose viewer owns the wallet may `publish` — admin credit and refund dialogs get the new balance from the API response but must not push it into the current user's chip.
- Commerce POSTs send a `crypto.randomUUID()` `Idempotency-Key`, and one dialog session reuses one key (`useState(idempotencyKey)` captured once, or `checkout.key` held in state) so a retry after a network blip replays the command instead of moving money twice.
- Checkout errors are rendered inline, not toasted: `insufficient_funds` reads `ApiError.meta.requiredCents/balanceCents` (the filter promotes top-level exception fields into `meta`), `already_enrolled` closes the dialog and refreshes the course instead.
- Destructive flows use themed `<Dialog>` confirmations — never `window.confirm`/`window.prompt` (native dialogs wedge the browser MCP and block automation). `Dialog` renders its panel with `role="dialog" aria-modal="true" aria-label={title}`, which is what `getByRole("dialog")` in browser checks relies on.
- Media renders with plain `<img>` / `<a download>` / hls.js — not `next/image` (SeaweedFS URLs are local-IP); the `@next/next/no-img-element` warning is accepted.
- Admin attribute panel: backend exposes no "list grants of user" endpoint, so grant/revoke buttons are stateless (both idempotent).

## Ports & env
- Frontend dev: `npm run dev` on **3001**. Backend owns 3000. `NEXT_PUBLIC_API_URL=http://localhost:3000` (`.env.local`).
- Backend CORS: `CORS_ORIGINS=http://localhost:3001`; SeaweedFS S3 gateway + filer need the same origins.
- If Turbopack panics ("conflicting effects for the same key") after many rapid edits: kill dev, `rm -rf .next`, restart.

## Testing (Vitest + React Testing Library)
- `npm test` = `vitest run`, `npm run test:watch` = watch. Config `vitest.config.mts` (jsdom, `@` → `src`, globals on); polyfills/matchers in `test/setup.ts` (`@testing-library/jest-dom`, matchMedia, Resize/IntersectionObserver, cleanup + localStorage reset per test).
- Tests sit next to the code as `*.test.ts[x]`; `next build` typechecks them, so keep fixtures typed against `src/lib/types.ts` instead of inventing shapes.
- Three layers, cheapest first: pure helpers (`src/lib/*.test.ts`), component states (`src/components/*.test.tsx`), page flows (render the page inside the real `SessionProvider`, stub only `fetch` + `sonner`).
- Query by role/label (`getByRole('dialog')`, `getByLabelText`) — the primitives already expose accessible names; mock `next/navigation` with `vi.hoisted` router spies, `@/lib/api` with `importOriginal` so `ApiError` stays real.
- Environmental dependencies get an injectable prop with a production default instead of a module mock: `HlsPlayer.createEngine` (`HlsEngine` interface) and `UploadDialog.uploadFile` (`UploadTransport`). Prefer this composition seam for anything that reaches the browser/network outside React.
- `npm run test:coverage` measures `src/lib/**` only (v8; HTML report in `coverage/`, gitignored). Floors are per file, not global: `course.ts`/`wallet.ts` must stay at 100%, `api.ts` has a line ratchet that should only move up. `api.ts` (~22% lines) is the biggest gap — new API-client tests are the way to raise it; don't lower a floor to get a green run.

## Commands
- `npm run dev` — dev server 3001; first visit to a route compiles lazily (cold can hit 30–60 s on this disk; warm with curl before browser automation).
- `npm run lint` — eslint flat config.
- `npm run build` — Turbopack production build (typechecks; independent cache from dev).
- `npm test` — Vitest once (jsdom); fast feedback while editing alongside `npm run test:watch`.
- `npm run test:coverage` — same run plus a v8 report for `src/lib/**` and the per-file coverage floors; fails if a floor regresses.
