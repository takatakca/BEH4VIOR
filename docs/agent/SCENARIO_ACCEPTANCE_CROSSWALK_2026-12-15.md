# BEH4VIOR successor 4/15 — scenario acceptance crosswalk

**Date:** 2026-12-15 (America/Toronto). **Status:** documentation for draft PR #38. No human, school, production or privacy acceptance is claimed.

This maps the 100 numbered behavioural scenarios from the successor design to an implementable evidence chain. **Do not mistake a policy-only unit assertion for complete scenario acceptance.** The new \`test/agent-policy.test.js\` covers policy decisions, not deployment, real account authentication, child benefit or real safeguarding.

## Coverage classes

| Code | Meaning | Acceptable evidence |
|---|---|---|
| U | Deterministic policy rule exercised with synthetic input | Node test output on exact PR head |
| I | Requires integrated server/browser/DB execution | Real or isolated integration test with explicit scope |
| H | Requires qualified human reviewer or owner | Signed review / approval; never inferred from CI |
| P | Requires privacy / institution / production gate | Signed EFVP, authorizations and exact release proof |

## Group traceability (100 numbered scenarios)

| IDs | Scenarios | Current unit-rule examples | Additional blocking evidence | Evidence owner |
|---|---|---|---|---|
| 01–10 | Onboarding, identity, consent | Reject invalid consent, teacher role, wrong workspace, prohibited diagnosis | Real adult V1 exchange, access rights, legal consent, school agreement | Privacy / Identity |
| 11–20 | Goal design | Only fixed catalogue, unknown context abstains, insufficient evidence | Age-appropriate wording review and goal-approval UI | Specialist / Product |
| 21–30 | Observation quality | Parent-source provenance, no score without opportunity, conflict review | Real correction audit, inter-rater validation, legacy score preservation | Product / QA |
| 31–40 | Routine support | Fixed visual/help/choice supports, optional refusal, pause | Child-accessible controls and tested adult workflow | UX / Safeguarding |
| 41–50 | Difficult days, rewards | Prohibit punitive/coercive and screen-time actions; learning unconditional | Redesign owner reward policy; non-punitive content approval | Product / Specialist |
| 51–60 | Learning and accessibility | Learning not gated by historical score; pause possible | Android, physical paper, keyboard, screen reader, localization | Accessibility / QA |
| 61–70 | Privacy and data rights | Cross-workspace guard, export after withdrawal, action-bound delete approval | Production A/B, real backup destruction, external egress and logs | Privacy / Security |
| 71–80 | Safeguarding | Danger/disclosure handoff, unknown safety state abstains | Named human responder, emergency protocol, real incident drills | Safeguarding lead |
| 81–90 | Evaluation and adaptation | Non-diagnostic decisions, evidence insufficiency and adult review | Human usability and longitudinal non-causal study | Research / Specialist |
| 91–100 | Reliability and overrides | Pausing, immutable prohibitions, binding approvals and idempotency keys as inputs | Actual transactional executor, audit, concurrency and outage recovery | Engineering / Operations |

## Critical acceptance gaps

| ID | Blocker | Concrete evidence still missing | Release effect |
|---|---|---|---|
| C-01 | Policy and consent PRs #24/#27 | Owner-approved language, privacy assessment sign-off | No real child data |
| C-02 | Coolify operational access | Existing resource, deployed image, proxy, DB and build fingerprint | No production certification |
| C-03 | Authenticated test adults | Two verified V1 adults / devices with synthetic records | No authenticated pilot |
| C-04 | Backup lifecycle | Restore and deletion-retention proof | No data-bearing pilot |
| C-05 | Human authority | Safeguarding lead, privacy officer, legal and early-childhood reviewer | No child-facing agent |
| C-06 | Actual agent executor | Durable transaction and unique idempotency ledger | No action execution |
| C-07 | Audit trail | Verified append-only action records without personal note content | No consequential actions |
| C-08 | Consent identity and scopes | Trusted server persistence and replay-safe approval | No policy integration |
| C-09 | Accessibility | Physical Android, print fold, assistive technology | No general release |
| C-10 | School participation | Written school/service-centre agreement, parent grants | No teacher functions |
| C-11 | Historical scoring | 5 × 20, 4-goal and 3-goal versions preserved without migration | No scoring changes |
| C-12 | Child welfare | Testing non-punitive content and refusal in a supervised pilot | No behavioural impact claim |

## Next independent engineering package

1. Design server-side immutable approval records binding actor, workspace, purpose, consent version, exact support/context, deletion scope, content digest and expiry.
2. Design a transactional executor with unique idempotency-key consumption and a privacy-minimized audit trail.
3. Draft no-side-effect integration tests using only synthetic parent workspaces.
4. Keep agent disabled for production until existing release and legal gates close.
5. Extend scenario test coverage in meaningful layers rather than inflating a single synthetic count.

## Evidence quality rules

- A green CI result means candidate tests completed; it does not establish production health.
- HTTP 200 means a route responded; it does not establish the intended deployed SHA.
- Anonymous redirects do not establish a valid real adult SSO exchange.
- Approved data export and deletion policies need production and backup-lifecycle proof.
- Parent-entered school observations are not automatically teacher-verified.
- Under the existing tracker a missing rating historically yields zero, but a successor \`NOT_OBSERVED\` state must never be silently converted to a negative outcome or used to rewrite history.
- No emails, external messages, purchases, deployment, merges, real child fixtures or secret disclosure.
