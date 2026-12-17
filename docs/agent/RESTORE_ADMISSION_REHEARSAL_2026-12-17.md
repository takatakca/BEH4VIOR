# BEH4VIOR — independent restore admission rehearsal (X15)
2026-12-17 EST, ÉCRAN 2 successor. **Candidate only. No restore, activation, deploy, merge, real data or production access.**
Base #39 146aab6e5e19c693225d4391222178042f6b28bf. The 15 Dec 16:36 EST handoff claims PostgreSQL adapter/transaction rehearsal; leave that lane and #27 private consent-concurrency review untouched. This branch adds a separate read-only synthetic recovery oracle to address documentation risk X15. Existing tests and runtime files remain unchanged.
 
## Result and boundary
The synthetic SQLite fixture includes consent/epoch, pending approvals, receipts, support markers, fixture docs, audit, and clock floor. A historic copy can lose subsequent withdrawal, deletion or receipt state. Merely restoring a consistent backup does not prove safe recommencement. The new oracle reads a closed fixture file, checks SQLite integrity, schema, row ownership and receipt relationships, hashes canonical ordered schema and all table rows (including sequence/clock), and compares with a **current, independently verified** checkpoint (generation + checkpoint ID + policy + digests + counts). It never writes to the candidate. Exact state parity with zero pending approvals and markers returns ELIGIBLE_FOR_MANUAL_REVIEW, explicitly activationAuthorized:false. Everything else is blocked.
 
| Invariant | Rehearsal proof | Production dependency |
|---|---|---|
| Backup cannot vouch for itself | Missing, wrong or stale independent checkpoint blocked | Authenticated witness outside DB backup and restoration domain; owner/operator control |
| Restore cannot lose revocation | Snapshot predating synthetic withdrawal or same-version renewal blocked | Authoritative consent epoch replay/reconciliation |
| Erasure cannot be undone by restore | Snapshot predating synthetic document deletion blocked; B untouched | All actual tables, objects, caches, replicas and backups; owner retention/legal decision |
| Receipt cannot disappear | Snapshot missing committed receipt blocked | Durable independent idempotency/receipt reconciliation |
| No replay of pending effect | Even matching snapshot with pending approval or support marker blocked | Quiesce intake; revoke approvals, reconcile pending effects and sessions |
| No false activation | Success is review eligibility only | Operator and owner authorize separate recovery, production remains disabled |
| Audit and clock continuity | Both in digest; any loss blocks | Recovery evidence, role separation, monitored time and audit retention |
| No write to candidate | Read-only SQLite, query_only, consistent read transaction; bytes unchanged in fixture test | Restore DB physically isolated/read-only until approved; no real data in tests |
| Bounded fixture guard | Exact expected schema, fixture filenames and IDs, no symlink, bounded rows, integrity and ownership | Production-compatible PG schema/size streaming, safe storage role and permissions |

## Tests and evidence
35 new named checks, 59 existing executor checks run together on Node 24.24.0, 94/94 local PASS, none failed/skipped. Tests use fresh temporary files with invented IDs and do not contact a real service. A fixture-only counterexample confirms why the oracle is needed; this is not an assertion about the currently shipped app, which does not contain #39.
 
| Tests | Coverage | Result |
|---|---|---|
| 01–02 | Matching closed fixture, separate copy | PASS |
| 03–10 | Missing, stale, wrong, malformed, policy-mismatched witness | PASS |
| 11–18 | Withdrawal, synthetic deletion, receipt loss, pending approval/marker, reconsent, clock and audit | PASS |
| 19–21 | Hash and count comparison | PASS |
| 22–26 | Non-fixture ID, schema, orphan row, missing/corrupt file | PASS |
| 27–30 | Read-only exact bytes, minimal output, retained receipt, invalid checkpoint | PASS |
| 31–35 | Baseline stale-copy counterexample, wrong witness generation, orphan marker, symlink refusal, non-activation | PASS |

## Production recovery contract — NOT implemented here
1. Operator identifies existing Coolify resource/DB, proves controlled backup and isolated restore evidence; no change without explicit approval. Keep the agent feature disabled and no real child data in test.
2. Quiesce old resource and all writers under an approved recovery protocol. Take independently durable authenticated checkpoint using an authoritative monotonic generation and latest consent/revocation/erasure receipts. It must be unavailable to stale DB restoration and protected against forgery/rollback. The fixture flag independentWitnessVerified is not real authentication, and captureFixtureCheckpoint is not trusted witness issuance.
3. Restore candidate only to isolated infrastructure; reconcile through last verified checkpoint including deletions, revocations, approvals, receipts, audit, clock, object stores and cache. Never arbitrarily overwrite or erase data. If independent witness unavailable, fail closed and involve owner/operator. A stale checkpoint from the same backup is not sufficient.
4. Revoke outstanding approvals/markers through authorized controlled recovery, prove all affected stores, invalidate old sessions + recovery generation and require newly authenticated adults, current consent and fresh approval. Reconciliation MUST preserve erasure and receipts; no replay of external action.
5. Freeze candidate / isolate from writes until evidence is checked and independent reviewers agree. Snapshot checked here is only a consistent read at one point; it cannot prevent changes afterward (TOCTOU). PG needs protected immutable/staging identity and the same state at activation. Record exact build and backup/restore evidence, explicit rollback plan and authorization. No production activation by this candidate.

Constraints: full exact parity intentionally rejects legitimate data loss/disaster restore until reconciliation, favoring safety over availability. Hashes are not anonymization; protect witness data/digests as sensitive. Full-table SQLite hashing is bounded and unsuitable for actual production scale. Need PG-compatible snapshot/transaction (consistent snapshot, role restrictions, backup/restore/replay), independently authenticated witness, durable atomic witness/commit protocol, retention resolution and operational sign-off. No production mutation or actual backup verification. An unavailable witness does not disable ordinary emergency information or human support; separate independent human channel is required. 
   
LIVE status: external read-only probe 49987360137 on 17 Dec 00:53 EST root/health 200, V1 redirects 303/307, anonymous state 401, expected main 923a7d0e08b0, live build absent, i18n 404. Separate client direct request HTTP 000 timeouts (no origin status). NO-GO #37. Previous 15 Dec 16:36 operator login barrier remains last operator observation; not a fresh authenticated access. #24/#27/EFVP/retention/responsible/real SSO/Android/printed proof gates remain. This is NOT PostgreSQL restore or release certification.
