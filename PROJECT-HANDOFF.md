# Metra project handoff

Updated: 12 September 2026

## What this project is

Metra is a React/TypeScript Vinext application for a Legal Metrology instrument-verification pilot. It uses Cloudflare Workers, D1 (SQLite) and R2. It is explicitly a pilot: it must not claim to issue official government-signed certificates.

Read `README.md` and `docs/ARCHITECTURE.md` first.

## Local setup completed

- Node `v22.23.1` is installed.
- Dependencies were installed from `pnpm-lock.yaml` using `pnpm@11.25.0` via `npx` because `pnpm`/Corepack was unavailable globally.
- TypeScript check passed:

  ```bash
  node node_modules/typescript/bin/tsc --noEmit
  ```

- Production build passed:

  ```bash
  npm run build
  ```

- Workflow test suite passed (51 checks):

  ```bash
  node --disable-warning=ExperimentalWarning --experimental-loader ./tests/loader.mjs tests/workflow.mjs
  ```

## Running locally

```bash
npm run dev
```

Use the localhost URL printed by Vinext. It may select port `5173`, `5174`, etc., if another port is occupied. In this environment Vinext often binds IPv6 localhost (`::1`), so use `http://localhost:<port>` instead of `127.0.0.1`.

### Important: initialize the local D1 schema

The first local run failed because Miniflare creates the D1 file but does not automatically apply the project's Drizzle migration. The migration has already been applied to the current local state at `.wrangler/state`.

If the local database is reset or the error below appears again:

> We couldn't save or load the record. Your changes have been kept in the form.

run:

```bash
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute site-creator-d1 --config dist/server/wrangler.json --local --persist-to .wrangler/state --file drizzle/0000_white_psylocke.sql
```

Then stop and restart `npm run dev`.

The migration created these D1 tables: `members`, `instruments`, `applications`, `certificates`, `attachments`, `activity`, and `settings`.

## UI work completed in this session

The original root route (`/`) immediately required authentication and rendered the internal portal. It was changed to a public, government-style landing page.

- `/` is now public and includes:
  - departmental/service introduction;
  - Sign in and Register actions;
  - three online-service cards;
  - explanation of the application-to-verification process;
  - public noticeboard and citizen guidance;
  - clear pilot/non-official-certificate disclaimer.
- `/portal` is the protected internal portal route and contains the original dashboard.
- The public page implementation is in `app/page.tsx`.
- The protected portal wrapper is in `app/portal/page.tsx`.
- Landing-page styles were added to `app/globals.css` under `.public-*` selectors.

The layout was informed by Kerala Legal Metrology's official public-site pattern: department information, services, notices/events and citizen guidance. Sources consulted:

- https://lmd.kerala.gov.in/
- https://lmd.kerala.gov.in/2025/06/09/how-to-apply/

## Authentication: current state

### Current implementation

Custom D1-backed email/password authentication is implemented.

- `/register` and `/sign-in` provide the public account flow; `/api/auth/register`, `/api/auth/sign-in`, and `/api/auth/sign-out` perform the state changes.
- `credentials` is separate from `members` and stores a unique email, a unique random salt, PBKDF2-HMAC-SHA-256 derived hash, algorithm metadata, and 600,000 iterations. Passwords and raw session tokens are never stored in D1.
- `sessions` stores only a SHA-256 token hash, member ID and 8-hour expiry. Login rotates sessions; logout invalidates the current session. Cookies are HttpOnly, SameSite=Lax and Secure on HTTPS.
- Zod bounds all registration and login input. Auth routes reject cross-origin requests. Failed logins receive a generic message and are throttled after five attempts in a 15-minute window.
- Every custom registered account becomes a Business user. After the intended administrator has registered, an authorized deployer promotes that account directly in D1; LMO/GATC role requests then use the existing administrator approval workflow.
- `drizzle/0001_short_black_bolt.sql` is the immutable auth migration. It has been applied to the current local D1 state.
- `tests/custom-auth.mjs` verifies registration, duplicate-email protection, login failure, session rotation/logout, and origin protection.

Before production, add verified-email, password-reset, and edge/distributed rate limiting (D1-only throttling is not sufficient for a high-volume deployment).

OWASP sources consulted:

- Password Storage Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- OWASP Top 10: https://top10.owasp.org/

Key OWASP points: passwords must never be stored in plaintext; each password needs its own random salt; use a slow adaptive hash/KDF; avoid fast SHA-256 as a password hash; prefer Argon2id where available. The cited sheet lists PBKDF2-HMAC-SHA-256 at 600,000 iterations as its FIPS-compatible recommendation.

## Security and product constraints

- This is still a pilot. Keep all pilot/non-official certificate notices.
- Do not put Cloudflare credentials, secrets, live database IDs or the existing ChatGPT Sites project ID into new code or documentation.
- Do not reuse the existing hosted Sites project for a separate deployment.
- A custom credential system changes the source's stated ChatGPT Sites identity architecture. Treat it as a deliberate replacement, not a cosmetic addition.
- A public landing page is now present, but certificate verification routes currently still require authentication. Public verification would require a separate minimal-disclosure design.

## Useful files

- `app/page.tsx` — new public landing page
- `app/portal/page.tsx` — protected portal route
- `app/portal.tsx` — internal dashboard UI
- `app/api/portal/route.ts` — portal record API
- `app/api/files/route.ts` — attachment API
- `app/auth.ts` — custom credential, session and authentication helpers
- `app/sign-in/page.tsx`, `app/register/page.tsx` — account pages
- `app/api/auth/` — registration, sign-in and sign-out routes
- `lib/server.ts` — D1 access, identity-to-member creation, authorization and portal data
- `db/schema.ts` — Drizzle schema
- `drizzle/0000_white_psylocke.sql`, `drizzle/0001_short_black_bolt.sql` — immutable schema migrations
- `tests/workflow.mjs`, `tests/custom-auth.mjs`, and `tests/runtime.mjs` — workflow and auth test harnesses
