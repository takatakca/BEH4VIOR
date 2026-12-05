# BEH4VIOR: deployment

— signed: Claude (Fable 5.2) @ claude.ai chat · 2026-11-11 00:40 EST

**Historical public reachability was verified; current status is not rechecked.** Owner monitoring records show `https://beh4vior.takatak.ca/` returned HTTP 200 and `/healthz` returned HTTP 200 on 2026-11-20; the root URL returned HTTP 200 again on 2026-11-21. These are historical HTTP probes, not proof of today's availability, deployed commit, successful TAKATAK-V1 sign-in, or account isolation. The earlier statement that nothing had ever been deployed was stale. This remains the runbook for the owner's developer. Target: `https://beh4vior.takatak.ca`, private test for the owner's own account first.

## What runs

One Node 22 container (`Dockerfile`, port 3000, health at `/healthz`) and one Postgres database. The app creates its single table (`beh4vior_docs`) at startup. No build step.

## Order of work

1. **Merge and deploy the V1 side first** (takatak-v1 PR #285: launch and exchange routes, dashboard entry). Follow V1's release rules and the owner's release switch.
2. **Generate one service token** (long random, 32+ characters). Set it in V1 as `TAKATAK_BEH4VIOR_SERVICE_TOKEN`.
3. **V1 runtime variables:**
   - `TAKATAK_BEH4VIOR_URL=https://beh4vior.takatak.ca`
   - `BEH4VIOR_EXPERIENCE_CALLBACK_URL=https://beh4vior.takatak.ca/auth/callback`
   - `TAKATAK_BEH4VIOR_SERVICE_TOKEN=<the token>`
4. **DNS:** `beh4vior.takatak.ca` → the Coolify server (same target as the other Coolify apps).
5. **Coolify:** locate the existing BEH4VIOR application first. Only if no matching application exists, create exactly one from this repository, branch `main`, Dockerfile build, domain `https://beh4vior.takatak.ca` (TLS by Coolify), health check path `/healthz`. Do not create a duplicate app or a staging copy. Confirm whether the existing Postgres database is present before provisioning another; backups must be on.
6. **BEH4VIOR runtime variables** (see `.env.example`):
   - `NODE_ENV=production`
   - `BEH4VIOR_PUBLIC_ORIGIN=https://beh4vior.takatak.ca`
   - `TAKATAK_BEH4VIOR_LAUNCH_URL=https://takatak.ca/api/experiences/beh4vior/launch`
   - `TAKATAK_BEH4VIOR_EXCHANGE_URL=https://takatak.ca/api/experiences/beh4vior/exchange`
   - `TAKATAK_BEH4VIOR_SERVICE_TOKEN=<the same token>`
   - `BEH4VIOR_SESSION_SECRET=<a different random value, 32+ characters>`
   - `BEH4VIOR_PILOT_MASTER_IDS=<one or more permitted adult TAKATAK masterIdentityId values>` **required**; private Coolify environment value only; never put names, school or child's details in this value
   - `DATABASE_URL=<the internal Postgres URL from Coolify>`
7. **Smoke test, in this order:**
   - `GET https://beh4vior.takatak.ca/healthz` answers `{"ok":true,"signIn":"takatak-v1","storage":"postgres"}`. A 503 names what is missing.
   - Signed out, the page shows "Sign in with TAKATAK" and `/api/state` answers 401.
   - Sign in with the owner's TAKATAK account: lands back on the tracker, "Signed in as …" shows.
   - Tap faces on School sheet, build the five, reload: still there. Open on a second device with the same account: same data.
   - Sign in with a second TAKATAK account: it sees an empty tracker, never the first account's sheets.

## Rules

- In production the app refuses to run as healthy without a valid `BEH4VIOR_PILOT_MASTER_IDS` list; unauthorized identities get 403 at the callback, and existing sessions stop working after their ID is removed. This is a private pilot only, not general enrollment.
- In production the app refuses to start half-configured: no file storage, no demo mode, no test login.
- Request bodies are never logged. Do not add request logging that prints bodies: they hold a child's sheet.
- **Do not rely on an unlisted URL to restrict access.** The production callback now requires an explicitly allowed adult TAKATAK master identity ID. Leave the pilot list empty until the owner approves the private access and consent plan. No child records should be entered before the owner closes the privacy gate in `TASK_QUEUE.md`.
- Rollback: redeploy the previous image. The database schema is one table and has not changed.

## Local

- `npm run demo`: page with invented example data, saved in the browser.
- `npm run dev`: real server with a local test account and a JSON file in `data/`.
- `npm test`: sign-in bridge, isolation between accounts, input cleaning, production refusals.


## Verification update — 2026-12-05

The only GitHub Actions workflow currently present is `.github/workflows/tests.yml`. It runs tests, JavaScript syntax checks, headless Chromium print checks and offline export; it does **not** deploy to Coolify. PR #9's production identity allowlist is merged. PR #10 is merged and CI is green; PR #11 is a separate draft accessibility change and is not a hosting dependency.

No successful production deployment or live V1 handoff has been recorded. Do not treat a green GitHub test run as a live release. Deployment still requires an authorized operator to configure the existing Coolify application, Postgres, DNS/TLS and runtime secrets as described above and in `docs/PRODUCTION_LAUNCH_2026-11-18.md`. Keep real child records out until the owner-signed privacy gate is complete.


## Historical reachability evidence — 2026-11-20 and 2026-11-21

Owner monitoring records documented:
- 2026-11-20 ~17:18 EST: `beh4vior.takatak.ca` root HTTP 200, `/healthz` HTTP 200, and DNS A resolution to the existing production host.
- 2026-11-21 ~17:22 EST: `beh4vior.takatak.ca` root HTTP 200 in a separate site sweep.

No current public probe was available during the 2026-12-05 ChatGPT session. The recorded checks do not identify the running image SHA and do not document a real V1 login, PostgreSQL account isolation, or privacy acceptance. The current status must be established by fresh external HTTPS probes and an authorized authenticated smoke test. Do not describe the endpoint as down based only on a local resolver failure, and do not describe it as fully launched based only on a historical HTTP 200.
