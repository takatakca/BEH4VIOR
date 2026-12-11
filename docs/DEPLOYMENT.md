# BEH4VIOR: deployment

— signed: Claude (Fable 5.2) @ claude.ai chat · 2026-11-11 00:40 EST

**Public endpoint freshly verified on 2026-12-05.** A GitHub-hosted, read-only probe returned root HTTP 200; `/healthz` HTTP 200 with `ok=true`, `mode=app`, `signIn=takatak-v1`, `storage=postgres`; `/auth/start` HTTP 303; the resulting TAKATAK-V1 launch route HTTP 307 to `/login`; and unauthenticated `/api/state` HTTP 401. This confirms the public application, health-reported V1/Postgres configuration, V1 launch endpoint, and unauthenticated API guard are responding. It does **not** prove a real adult login completed, two accounts are isolated in a live session, export/deletion works, or the privacy gate is approved. Historical 2026-11-20 and 2026-11-21 checks are also recorded below. Target: `https://beh4vior.takatak.ca`, private test for the owner's own account first.

## What runs

One Node 22 container (`Dockerfile`, port 3000, health at `/healthz`) and one Postgres database. The app creates its single table (`beh4vior_docs`) at startup. No build step.

## Order of work

**Important: this is the original bootstrap checklist. The public endpoint is already live as verified on 2026-12-05. Do not repeat provisioning steps or rotate secrets blindly. First locate and inspect the existing Coolify app and V1 configuration. Only change them if a concrete mismatch is found and an authorized operator approves the coordinated change.**

1. **TAKATAK-V1 bridge:** PR #285 (launch and exchange routes, dashboard entry) is already merged. Do not re-merge it; verify the production route and current release only.
2. **Service token:** verify the existing `TAKATAK_BEH4VIOR_SERVICE_TOKEN` is configured identically in V1 and BEH4VIOR. Do not generate a replacement unless rotating both sides together is explicitly approved.
3. **V1 runtime variables to verify (not overwrite blindly):**
   - `TAKATAK_BEH4VIOR_URL=https://beh4vior.takatak.ca`
   - `BEH4VIOR_EXPERIENCE_CALLBACK_URL=https://beh4vior.takatak.ca/auth/callback`
   - `TAKATAK_BEH4VIOR_SERVICE_TOKEN=<the token>`
4. **DNS:** verify `beh4vior.takatak.ca` still points to the existing Coolify production ingress. Do not change DNS if the current record serves the live app.
5. **Coolify:** locate and inspect the existing BEH4VIOR application from this repository, branch `main`, Dockerfile build, domain `https://beh4vior.takatak.ca`, health check path `/healthz`. Create an app only if the operator proves none exists. Do not create a duplicate app or staging copy. Confirm the existing Postgres database and backups; do not provision a second database if one already exists.
6. **BEH4VIOR runtime variables to verify, not overwrite blindly** (see `.env.example`):
   - `NODE_ENV=production`
   - `BEH4VIOR_PUBLIC_ORIGIN=https://beh4vior.takatak.ca`
   - `TAKATAK_BEH4VIOR_LAUNCH_URL=https://takatak.ca/api/experiences/beh4vior/launch`
   - `TAKATAK_BEH4VIOR_EXCHANGE_URL=https://takatak.ca/api/experiences/beh4vior/exchange`
   - `TAKATAK_BEH4VIOR_SERVICE_TOKEN=<the same token>`
   - `BEH4VIOR_SESSION_SECRET=<a different random value, 32+ characters>`
   - `BEH4VIOR_PILOT_MASTER_IDS=<one or more permitted adult TAKATAK masterIdentityId values>` **required**; private Coolify environment value only; never put names, school or child's details in this value
   - `DATABASE_URL=<the internal Postgres URL from Coolify>`
7. **Smoke test, in this order:** The unauthenticated public checks below already passed on 2026-12-05; the remaining checks require a real adult session and explicit owner approval:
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

The public application is live and its unauthenticated production probe passed on 2026-12-05 (see the fresh probe below). Do not confuse that with a completed credentialed sign-in or two-account data-isolation test. Before changing infrastructure, locate the existing Coolify application and inspect its current configuration; do not create a duplicate or replace the hosting provider. Keep real child records out until the owner-signed privacy gate is complete.


## Historical reachability evidence — 2026-11-20 and 2026-11-21

Owner monitoring records documented:
- 2026-11-20 ~17:18 EST: `beh4vior.takatak.ca` root HTTP 200, `/healthz` HTTP 200, and DNS A resolution to the existing production host.
- 2026-11-21 ~17:22 EST: `beh4vior.takatak.ca` root HTTP 200 in a separate site sweep.

These historical checks are supplemented by the fresh GitHub-hosted external probe below. They do not identify the running image SHA or document a real V1 login, PostgreSQL account isolation, or privacy acceptance. Do not describe the endpoint as down based only on a local resolver failure, and do not describe the full authenticated pilot as complete based only on a public HTTP 200.


## Fresh public production probe — 2026-12-05 ~17:54 EST

GitHub Actions run `47579672361` (read-only, no credentials) verified:
- `GET /` → HTTP 200
- `GET /healthz` → HTTP 200; JSON: `ok=true`, `mode=app`, `signIn=takatak-v1`, `storage=postgres`
- `GET /auth/start` → HTTP 303 with a valid 43-character state and a redirect to the TAKATAK-V1 BEH4VIOR launch route
- Following that launch route without a signed-in user → HTTP 307 to the TAKATAK `/login` page
- `GET /api/state` without a BEH4VIOR session → HTTP 401

This is a successful public, unauthenticated smoke test. It does not perform a credentialed login or prove two adult accounts' records remain isolated in the live database. The probe workflow is read-only and does not deploy or modify production.


## Live check — 2026-12-06 ~13:20 EST (Taktak)

Fetched live, no cache: `/healthz` HTTP 200 `{"ok":true,"mode":"app","signIn":"takatak-v1","storage":"postgres"}`; but `/i18n.js` HTTP 404 and the served `/app.js` has neither the data export/delete nor the French strings. **Production still runs an image older than PR #15 and PR #16** (merged on main 2026-12-06 08:14 and 08:34 EST). Nothing in GitHub deploys: someone with Coolify access must press Redeploy on the existing BEH4VIOR app (branch `main`). Do not create a new app.

**From now on this is visible without guessing:** `/healthz` returns `build`, a 12-character fingerprint of the shipped code (`server.js`, `lib/`, `app/`; `node lib/build-id.js` computes it from any checkout). The public probe workflow runs after every merge to main and every 6 hours, and warns "BEH4VIOR production is behind main" when the live `build` differs from main's. Until the image with this change is deployed, `build` is absent, which also means "behind".

— signed: Taktak (Claude Opus 5.5 @ claude.ai) · 2026-12-06


## Préparation de redéploiement — 2026-12-10 18:30 HNE (GPT-6)

État vérifié : main 4a447a6 (commit 4a447a6fbb902f1e2b10991d53b14d7402d9c958). CI 48660395648 SUCCESS : 42 tests, 42 pass, 0 fail; syntaxe, impression PDF et export hors ligne réussis. Sonde read-only 48660395449 SUCCESS : root 200, /healthz 200 (ok=true, signIn=takatak-v1, storage=postgres), /auth/start 303, lancement V1 anonyme 307, /api/state anonyme 401. Build main 923a7d0e08b0; LIVE build absent (« live build: none »), donc l'image servie est antérieure au code main. /i18n.js a retourné 404 au contrôle direct du 10 décembre 17:14 HNE.

### Cible et ordre opérateur
- Application Coolify EXISTANTE uniquement; dépôt takatakca/BEH4VIOR, branche main, Dockerfile, domaine https://beh4vior.takatak.ca, health check /healthz.
- Vérifier sans écraser : NODE_ENV=production; BEH4VIOR_PUBLIC_ORIGIN=https://beh4vior.takatak.ca; TAKATAK_BEH4VIOR_LAUNCH_URL=https://takatak.ca/api/experiences/beh4vior/launch; TAKATAK_BEH4VIOR_EXCHANGE_URL=https://takatak.ca/api/experiences/beh4vior/exchange; TAKATAK_BEH4VIOR_SERVICE_TOKEN identique des deux côtés; BEH4VIOR_SESSION_SECRET existant (32+ caractères); DATABASE_URL vers le PostgreSQL existant.
- BEH4VIOR_PILOT_MASTER_IDS reste vide tant que Matt n'a pas approuvé explicitement les identités adultes autorisées et le plan privacy. Ne pas créer/ajouter d'accès ni entrer de données d'enfant.
- Seulement après inspection et autorisation opérateur : Redeploy de l'app existante. Ne pas créer de doublon, changer DNS, secrets, variables ou base, ni provisionner Postgres.
- Après redeploy, exiger /healthz.build = 923a7d0e08b0 et /i18n.js HTTP 200, puis probe fraîche. Tests authentifiés et d'isolation après approbation et avec deux comptes adultes autorisés et des données fictives.

Blocage : aucun connecteur ou navigateur Coolify authentifié dans cette session; le redeploy n'a pas été exécuté. PR #24 et #27 restent ouvertes et non fusionnées, en attente de Matt. Aucun achat, paiement, rotation de secret, changement prod ou courriel TERMINÉ.


## Résultats CI/probe et certification authentifiée — 2026-12-10 18:42 HNE

- Run tests 48673540173 SUCCESS, job 149605534024 : npm ci réussi, npm audit 0 vulnérabilité, npm test : 42 tests, 42 réussis, 0 échec; trois node --check réussis; Chrome headless print QA, PDF une page, export hors ligne et impression réussis. Artefact 16468956019.
- Avertissements non bloquants observés : Chromium runner headless sans DBus/UPower; Node DEP0040 punycode et DEP0169 url.parse; GitHub annonce le passage forcé Node 24 pour actions checkout/setup-node/upload-artifact qui ciblent encore Node 20. Aucun test échoué.
- Run sonde 48673540169 SUCCESS, job 149605534121 : root 200; /healthz 200 (ok=true, mode=app, signIn=takatak-v1, storage=postgres); /auth/start 303; launch V1 anonyme 307 vers /login; /api/state anonyme 401. Build main 923a7d0e08b0 (commit 5e0c71b); LIVE build absent. Le job est vert pour les contrôles HTTP anonymes, mais la version LIVE n'est pas certifiée. Redéployer l'application Coolify existante, puis exiger /healthz.build=923a7d0e08b0 et /i18n.js 200.
- Certification authentifiée (après approbation Matt) : compte adulte A autorisé, login V1, consentement explicite à la politique approuvée, fiche synthétique uniquement, persistance après reload, export, suppression et retrait du consentement; compte adulte B séparé, absence de visibilité des données A; refaire sur un second navigateur/appareil; tester 403 sans consentement et 401 anonyme. Capturer seulement timestamps, SHA, status HTTP et résultats anonymisés; aucun cookie, token, nom ou donnée d'enfant.
- PR #24/#27 toujours ouvertes/non fusionnées, sans reviews ni threads; GitHub renvoie mergeable=false pour les deux sur base 5def3cbeca24de3cba51f6213b6e85a51efa970e. Ne pas fusionner, rebaser ou résoudre automatiquement; Matt réservé.
- Blocages : aucun accès Coolify authentifié, aucun compte de test adulte autorisé, validations privacy Matt manquantes. Aucun courriel final avant certification intégrale.


## Before pressing Redeploy: what was rehearsed — 2026-12-11 (Taktak)

Live state, public probe run `48810193340` (15:08 UTC) and a direct fetch at 17:36 EST: `/healthz` 200 `{"ok":true,"mode":"app","signIn":"takatak-v1","storage":"postgres"}`, **no `build`**; `/i18n.js` 404. Production still runs an image built before PR #15. Nothing below touched production, hosting, DNS or secrets.

What was checked so that the first redeploy since seven code PRs holds no surprise:

1. **No configuration change is needed.** The environment variables read by main are exactly the ones read by the last commit before PR #15 (`6cf3919`): same twelve names, none added, none removed.
2. **No database change is needed.** `lib/storage.js` on main is byte-for-byte the file of `6cf3919`, unchanged since 2026-11-10: same table, same columns, `create table if not exists` at start-up. PR #27 (consent) adds one kind of row in the same table and no column.
3. **The image contents start.** The files the `Dockerfile` copies (`package*.json`, `server.js`, `lib/`, `app/`) were laid out as in the image, `npm ci --omit=dev` run, and the server started with `NODE_ENV=production` on Node 22: every static route answers (`/`, `/i18n.js`, `/app.js`, `/foldable`, both fonts), `/api/state` is 401 without a session, and `/healthz` carries `"build":"923a7d0e08b0"`, the same value `node lib/build-id.js` gives on main. The Docker build itself was not run (no Docker daemon in the agent session).
4. **The upgrade was rehearsed on a real PostgreSQL 16** (`scripts/upgrade-rehearsal.cjs`, invented data, throwaway database): the pre-PR-15 code creates the table and saves two accounts; main starts on that database and each account reads exactly its own unchanged data, exports it, and saves a new day; the PR #27 code starts on it, keeps everything, answers 403 to a write until the parent agrees, 200 after; main starts again (rolling #27 back) and still reads everything; "Delete everything" leaves zero rows for that account and the other account is intact.
5. **The server tests now also run on PostgreSQL** in CI (job `postgres`), not only on the JSON file store, and CI replays the rehearsal on every change.

Expected `/healthz` `build` after redeploying main: `923a7d0e08b0`. After PR #27 is merged it becomes `7a54b5e3dc5d` if nothing else that ships has changed; always confirm with `node lib/build-id.js` on the commit being deployed.

Not covered by any of this, and still to be done by the owner after the redeploy: a real adult sign-in through TAKATAK-V1, and the two-account check on the production database.

— signed: Taktak (Claude Fable 5.2 @ claude.ai) · 2026-12-11

