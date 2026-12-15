# BEH4VIOR successor 4/15 — deterministic behaviour-policy candidate

**Status:** isolated, unshipped research candidate. **Date:** 2026-12-15 (America/Toronto). **No approval to merge, deploy, use real child records, or publish privacy wording.**

## Why it lives under scripts/

The existing Dockerfile copies only server.js, lib/ and app/. \`lib/build-id.js\` fingerprints these shipped paths. Placing the candidate in \`scripts/agent-policy.cjs\` allows \`npm test\` to evaluate it **without** adding files to the Docker image, altering the existing production fingerprint or changing the existing 5 × 20 tracker. This is intentional. The module has no network calls, persistence, model calls, generated prose, score calculations or runtime imports.

## Boundary contract

| Boundary | Input source | Invariant | Responsibility before any integration |
|---|---|---|---|
| Identity | TAKATAK-V1 adult session | Parent-only, authenticated | Server must resolve principal; never trust request JSON |
| Workspace | BEH4VIOR session | Exact workspace match | Server must verify tenant ownership |
| Pilot | Deployment allowlist | Must be explicitly allowed | Server only |
| Consent | Versioned stored consent | Tracker processing denied without active, verified consent | PR #27 needs owner approval; no inference from sign-in |
| Human approval | Server-side approval store | Bound to actor, workspace, action, purpose, idempotency key, expiry, requested support/context, consent version or deletion scope | Verified by server, not a client flag |
| Time | Server clock | Approval valid for at most 15 further minutes | Never take client-supplied time |
| Child choice | Explicit declined flag | Optional child-facing actions suppressed | Human-controlled interface |
| Safeguarding | Validated safety category | Human handoff or emergency outcome | Designated human must actually handle case |
| Data rights | Parent request | Pause/withdraw/export survive consent withdrawal | Legal and authority disputes resolved by humans |
| Auditing | Consequential executor | Policy only returns authorization decision | Executor must guarantee audit writes and idempotency |

## Output statuses

| Status | Meaning | Required next step |
|---|---|---|
| BLOCKED | Unauthorized, prohibited or invalid | Do not execute |
| NO_ACTION | No opportunity, insufficient evidence, pause or child refusal | Abstain |
| HUMAN_REVIEW | Conflict, disputed authority or safeguarding | Designated adult review |
| HUMAN_EMERGENCY | Immediate danger signal | Human emergency protocol; module does not contact services |
| PENDING_APPROVAL | Explicit binding approval missing | Adult review, separate server-side approval |
| ALLOWED | Policy permits request in principle | Executor must independently verify and audit; not execution proof |

**ALLOWED is not executed, saved, sent or verified.** Nothing in this module can write any data or carry out the recommendation.

## Candidate action matrix

| Action(s) | Policy |
|---|---|
| PAUSE_AGENT, WITHDRAW_CONSENT | Accessible after identity and workspace verification, even with withdrawn consent |
| EXPORT_DATA | Available after withdrawal unless guardian authority disputed |
| DELETE_DATA | Requires verified, short-lived action-bound approval for the explicit ALL_MY_DATA scope |
| VIEW_PLAN, SUMMARIZE_OBSERVATIONS | Consent and parent workspace required; descriptive only |
| RECORD_OBSERVATION | Only parent-origin or parent-entered paper sheet provenance; missing opportunity cannot have a score |
| SHOW_ACTIVITY | Learning available regardless of historical score |
| PROPOSE_GOAL, PROPOSE_SUPPORT | Preapproved support catalogue only; evidence required; parent approval required |
| EXECUTE_SUPPORT | Matching support and trusted approval required; no direct execution |
| RESUME_AGENT | Authenticated parent only; does not override consent |
| Teacher sharing, photo scoring, external AI, diagnosis, discipline, rankings, punishment, screen-time manipulation | Prohibited in this candidate |

## Evidence and support selection

| Context | Fixed suggested support | Condition |
|---|---|---|
| TRANSITION | VISUAL_PREVIEW | Parent observation, observed opportunity |
| TASK_INITIATION | SMALL_STEPS | Same |
| HELP_REQUEST | HELP_PROMPT | Same |
| TURN_TAKING | TURN_TAKING_SCRIPT | Same |
| SENSORY_LOAD | VOLUNTARY_QUIET_CHOICE | Same |
| CHOICE | TWO_ACCEPTABLE_OPTIONS | Same |

No free-text prompt is interpreted. Unknown contexts, sources and evidence states are not guessed. Contradictory reports go to HUMAN_REVIEW. A copied school sheet is **parent-entered**, never automatically teacher-verified.

## Testing

\`node --test test/agent-policy.test.js\` runs only synthetic tests; \`npm test\` includes the file because the existing package script matches \`test/*.test.js\`.

| Coverage | Assertion |
|---|---|
| Forbidden actions | Every prohibited action denied |
| Identity and tenancy | Wrong role, no pilot grant or wrong workspace denied |
| Consent | Invalid, withdrawn, missing purpose denied for tracker; data rights preserved |
| Approval | Wrong actor, purpose, workspace, time, idempotency binding denied |
| Child autonomy | Refusal suppresses optional child-facing action |
| Safety | Danger requires human emergency response, disclosures human review |
| Evidence | Missing opportunity is not a negative score; unknown/contradictory evidence abstains or escalates |
| Educational access | Historical score cannot disable learning |
| Confidentiality | Untrusted sensitive free text not reflected in policy decisions |
| Release preservation | No edits to server.js, app/, lib/, Dockerfile or npm dependency manifests |

## Not established by tests

| Gap | Owner or successor dependency |
|---|---|
| Server-issued authority tokens | Design and integrate after privacy/consent review |
| Safeguarding response service | Designated safeguarding person, tested human handoff |
| Durable audit and idempotent executor | Separate future implementation |
| Role sharing with teacher | School agreement, full authorization model |
| All 100 prior scenario acceptance tests | Map scenario catalogue and add integration/browser/physical tests in separate phase |
| Actual child benefit or causal impact | Cannot be inferred from synthetic tests |
| Production parity | Authorized Coolify/operator proof and real V1 adult sessions |
| Legal/privacy certification | Owner decisions, EFVP signature, qualified review |

## Contradictions resolved

- Existing main decisions intentionally preserve the five-goal 20/10/0 scoring model. This candidate **does not rewrite** it.
- The earlier behavioural vision describes punishment-like catch-up learning and score-dependent screen minutes. This candidate **never calculates behavioural punishment or controls games**, while retaining historical records unchanged.
- Consent withdrawal must block new behavioural processing but **must not block data export, deletion requests or the pause control**.
- An adult-entered transcription of a school record is not equivalent to teacher-confirmed evidence.
- Human approval must come from a trusted server-side store. The pure function cannot establish that a client-supplied boolean is truthful.
- The first release remains parent-only. Teacher accounts are not simulated as active capabilities.

## Release gates

No merge or deployment is approved by this document. Maintain all existing PRs #24/#27/#32/#35/#36 independently. Existing release issue #37 remains NO-GO. Real-child-data processing remains prohibited until the privacy, consent, hosting, backups, actual SSO and owner-approved release gates are closed.

**Next:** run candidate CI, inspect the actual test count and exact head SHA, then prepare a separate proposal for server-backed immutable approval and audit contracts. Do not wire agent policy into production ahead of signed privacy approvals.

## Approval replay and payload-substitution caveat

An approval must bind the exact context and support, or the exact deletion scope. Consent-version changes invalidate tracker approvals. These are checked by the candidate policy, but persistent idempotency-key consumption, replay storage, transaction boundaries and immutable server-generated plan digests are **not implemented**. A real executor must implement them before any live use.
