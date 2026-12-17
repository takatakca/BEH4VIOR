# BEH4VIOR successor 4/15 — synthetic transaction executor rehearsal

15 December 2026 (America/Toronto). **Unshipped draft, no production activation, no actual child-facing action.** Continues PR #38 at exact head e55407acc17a3d7e5618453274bb9382d21d8612 (CI 49468471612). Do not merge either draft without explicit owner approval. The new branch is stacked on that head but targets main solely to allow normal tests.yml CI (which triggers only PRs to main); never merge both independently without reviewing overlap.

## Why this is an independent prototype

Production already uses PostgreSQL (pg 8.13.1) and V1 identity; the existing shipped Docker paths are server.js, lib/, app/ and npm manifests. The candidate is under scripts/ and test/ only. SQLite via node:sqlite is a local durable transaction oracle, not a proposal to replace PostgreSQL. No new npm dependency, migrations, route, model, network, credential, or real data. Only IDs beginning fixture- are accepted, and requests accept fixed vocabulary; this is an additional fixture guard, not a production authentication mechanism. Local run Node 24.24.0: 59/59 new tests pass. Node 22 exact-head CI and Postgres adapter still required.

## Architecture and invariants

| Component | Responsibility | Implemented in rehearsal | Production prerequisite |
|---|---|---|---|
| V1 identity adapter | Verify session, pilot, role, adult/workspace rights | Trusted synthetic principal plus stored actor match | Server-origin identity, revocation, role/guardian verification |
| Canonical request | Strict known keys, enum evidence, exact scope | Validated fixed ordered encoding + SHA-256 | Versioned canonicalization; bind server-fetched observation revision, approved text version, child opt-out revision and plan ID |
| Approval store | One reservation per workspace + idempotency key; exact actor/digest | Immutable approval; five-minute validity; policy/consent/epoch binding | Authenticated explicit adult review, CSRF, audit ID, immutable database rows, approval purpose on server |
| Transaction | Acquire write lock, re-read consent/guardian state and consumable approval; commit collectively | BEGIN IMMEDIATE; rollback all changes at injected faults | PostgreSQL row lock, deterministic lock ordering, unique constraints, deadlock retries, read/write roles |
| Receipt | Prevent double commit after retry, process restart or timeout | Unique tenant + idempotency key; opaque receipt only | Retention horizon and authenticated lookup, reject identifiers after erasure policy |
| Support marker | Internal adult-facing availability only | Fixed support ID; no action delivered | Explicit UI, current child choice and adult review, no autonomous delivery |
| Delete | Remove synthetic account fixture documents/support/approvals | Transactional scope isolation; remaining ledger/minimal state | All actual tables, file blobs, export caches, replicas and backup lifecycle; legal decision on retained metadata |
| Pause/withdraw | Invalidate all outstanding approvals, clear pending markers, bump epoch | Atomic control, independent of approval clock and withdrawn consent | Same PostgreSQL lock ordering; UI revocation and queue cancellation |
| Emergency | Independent minimal human handoff | No persistence; returns policy status, no service/contact invoked | Human responder and escalation protocol; independent emergency information even when login/backend unavailable |
| Audit | Append-only event, fixture workspace, receipt, time (nullable if invalid), policy version | SQLite ordinary UPDATE/DELETE triggers; atomic effect audit | DB roles; tamper-evident checkpoints, retention, access and privacy review |

## Decision flow and state machine

1. Authenticate server-side; derive tenant and parent privileges. Reject cross-tenant access.
2. Validate the action and canonical input; never include free text, real child identifiers, or school records.
3. Handle emergency outside normal evidence and consent requirements. Do not imply that help has been contacted. Pause/withdraw always available to authorized adults.
4. Adult review proposes approved support or explicit deletion. Create immutable time-limited approval bound to canonical digest + actor/workspace + purpose + consent version + revocation epoch + policy version.
5. Under the same transaction lock, read current authority, reject stale policy/consent/epoch/time, check receipt, consume approval, effect only internal marker or synthetic deletion, record receipt and audit, then commit.
6. If response lost, same key/digest returns opaque receipt, not support text. Changed digest rejected. No return of active support after consent withdrawal/pause; pending markers deleted. Reaccepting the same policy version cannot revive a previous approval because epoch changes.

| State/event | Transition | Effect |
|---|---|---|
| Valid review, no existing key | PENDING -> APPROVED | Issue one approval |
| Same key/digest review retry | APPROVED -> APPROVED | Same approval ID, no extra audit |
| Same key, changed digest | -> BLOCKED | No execution |
| Valid exact unexpired approval | APPROVED -> COMMITTED | Atomic receipt, marker/deletion, audit |
| Commit lost response | COMMITTED -> REPLAY | Opaque receipt, no duplicate write |
| Pause or withdraw | Any -> REVOKED | Clear approvals and pending markers; fence epoch |
| Renewal + resume | REVOKED -> ACTIVE state | New approval required |
| Guardian dispute | -> HUMAN_REVIEW | No mutation to support/delete |
| Crisis | -> HUMAN_EMERGENCY / HUMAN_REVIEW | Nonpersisting human guidance only |
| Exception before commit | -> prior state | Approval, data and audit rollback together |

## Test evidence

Run node --test test/agent-executor.test.js. Local test environment Node 24, temporary SQLite file per test, no network. Two concurrent Node child processes exercise a shared fixture file; no real account or child information. These are **59 new tests, not 59 complete user scenarios**.

| Test IDs | Assertion | Local |
|---|---|---|
| 01–05 | Approval no effect, missing approval, commit, replay and approval retry | PASS |
| 06–10 | Payload/evidence/context/key substitution and cross-workspace token denial | PASS |
| 11–16 | Identity, role, authenticated/pilot flags, tenant collision | PASS |
| 17–22 | Strict schema, no unknown fields, opportunity/refusal/conflict/candidate catalogue | PASS |
| 23–25 | No-persistence danger handoff, after withdrawal, guardianship dispute | PASS |
| 26–30 | Withdrawal, pause, consent renewal and same-version epoch fencing | PASS |
| 31–33 | Exact TTL boundaries and no silent replacement | PASS |
| 34–39 | Delete approval, isolation, replay, withdrawal, conflicting keys | PASS |
| 40–43 | Fault injection after consume/effect/audit, delete rollback | PASS |
| 44–47 | Reopen receipt, ordinary audit/approval immutability, fixture-only IDs | PASS |
| 48–50 | Independent processes race same approval, no evidence in audit, delete authorization | PASS |
| 51–56 | Marker cancellation, stale guardianship, clock failure, independent revocation, competing withdrawal/execution | PASS |
| 57–59 | Persisted high-water clock regression, clock-independent pause/withdraw/emergency | PASS |

## PostgreSQL integration contract — NOT YET IMPLEMENTED

Do not run against production or add schema to lib/ without approval. Build a new, isolated postgres-only test job with temporary DB. Use tables separated from beh4vior_docs until owner consent architecture signed. In a single transaction with SELECT ... FOR UPDATE on an account/workspace control row, read consent and guardian/member status, validate approval with DB time, compare digest and unique key, consume via DELETE ... RETURNING or immutable consumed receipt, then write effect/receipt/audit. Every control path uses same lock before revoking approvals and clearing pending work. COMMIT precedes any UI receipt. Never use asynchronous external effects in a database transaction; if future permitted, use a transactional outbox with revocation epoch check at delivery, but no external effects are permitted in v1. Use PostgreSQL grants and isolated service roles; an append-only trigger alone is not tamper proof. Enforce statement/lock timeouts; retry only same idempotency key and exact digest on serialization/deadlock; no blind retry on ambiguous success.

| Acceptance test | Expected production-like proof |
|---|---|
| PG-01 | Two independent connections simultaneously consume same approval: one commit, one replay |
| PG-02 | Withdrawal wins lock: execute blocked; execute wins lock: withdrawal clears all still-pending effects |
| PG-03 | Mid-transaction crash, deadlock, network interruption: no half-effect; retry from receipt |
| PG-04 | Wrong session/tenant/guardian status and CSRF denied before data read / mutation |
| PG-05 | Consent changed or revoked between review and commit; identical version new epoch denied |
| PG-06 | Server-issued plan digest includes content and immutable observation revision; edited plan cannot execute |
| PG-07 | Disputed consent and expired V1 session invalidate authority |
| PG-08 | Deletion after withdrawal: all approved actual data/scope and backup lifecycle verified, B intact |
| PG-09 | Audit permissions prevent update/delete by runtime role; privileged restore and retention access reviewed |
| PG-10 | Export after withdrawal, no tracking processing or forced reconsent; whole history incl >500 days |
| PG-11 | No real data during tests; no network or real production DSN, test DB explicitly verified |
| PG-12 | Exact build and routes, actual two adults and devices; feature default disabled until independent approvals |

## Risk and trade-offs (delta)

| ID | Risk / issue | Mitigation / residual |
|---|---|---|
| X01 | SQLite serializes writes globally; PostgreSQL concurrent transactions differ | PG adapter + independent sessions and lock-order tests remain mandatory |
| X02 | Caller-supplied principal flag could be forged | This is fixture-only; real HTTP adapter must derive server authority |
| X03 | Consent/revocation after action already performed | No external actions in v1; pending marker erased, cannot undo actual human intervention |
| X04 | Canonical enum digest omits future observation/content versions | Must bind actual server snapshot and policy content revision; no arbitrary prose |
| X05 | Replay ledger metadata is personal when linked to real identity | No real data; privacy owner to approve retention/pseudonymization and erasure handling |
| X06 | Hash of low-cardinality data is not anonymization | Use privacy-minimized binding and restricted access; never claim hashing anonymizes |
| X07 | SQLite audit trigger bypass by privileged schema changes | Production roles and tamper-evident storage needed |
| X08 | Clock drift/regression | Persisted high water for approvals; fail closed for actions, allow pause/withdraw even without valid time; production DB time and drift monitoring |
| X09 | Approval created without adult UI ceremony | Fixture approve() is not consent or real signature; require explicit review UI and CSRF |
| X10 | Real export/delete incomplete if backups/other stores excluded | Map all stores, test restore and expiry; ledger remains synthetic only |
| X11 | Crisis notification misunderstood as already delivered | No contact; human guidance separate from execution, clinical/safeguarding review |
| X12 | Outbox duplicate delivery, stale record, leaked payload | No outbox or delivery in candidate; require gated feature and recheck if ever added |
| X13 | Child refusal changed since approval | Real interface must actively revalidate latest choice and context at commit/display, not trust snapshot |
| X14 | Policy and scoring contradictions | Preserve historical 5/4/3-goal records, prohibit coercive score-based restrictions in agent |
| X15 | Rollback after restore can revive approvals | Invalidate outstanding approvals and rotate release epoch on approved restore; test recovery |
| X16 | Unbounded receipt/audit growth | Defined retention, quotas, privacy assessment, bounded queries and monitoring, never erase silently |

## Release decision

- No app, lib, server, Dockerfile, dependencies or production configuration changed. No merge, deployment, production backup, real SSO, school access, live child data or actual support action.
- #24/#27 legal/owner gates; #36 strict release and #37 incident remain independent. Latest external historic probe root/health 200 with missing build and stale assets; current client request timed out (HTTP 000 is not an HTTP response).
- The branch intentionally includes #38 as ancestor and must not be merged as a workaround for outstanding review. CI success cannot authorize this.
- Next independent phase: isolated PostgreSQL adapter and fixture DB lock/replay/withdrawal verification; before any integration, owner decides privacy, safeguarding, consent, data rights, retention, access and authorized production release.

## Exact code-head qualification and fresh public observation

Code head `ffcb50dd55fcfd7e61f45e878838b402cda1f14a`: [CI 49469722251](https://github.com/takatakca/BEH4VIOR/actions/runs/49469722251) SUCCESS 2/2; Node 22 212 tests, 212 pass, 0 fail/skip; existing PostgreSQL 16 job 10/10 and REHEARSAL PASS. New executor tests use SQLite, not PostgreSQL. Browser at approximately 00:17–00:18 HNE loaded public /healthz displaying ok=true, mode=app, signIn=takatak-v1, storage=postgres, no build; root showed title Five Good Things. Exact HTTP status not exposed by browser. Coolify navigation timed out; no authenticated operator access established. The separate prior client timeout (HTTP 000) was not an origin status. Do not infer deployed SHA or production restoration. No real data or mutations. Next: exact docs-only head CI and isolated PG adapter, after resolving existing consent/write atomicity and privacy gates.
