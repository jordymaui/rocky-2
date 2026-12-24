# 3. Feature set, build programme and acceptance gates

**Planning assumptions:** one owner, one primary coordinator, existing OpenClaw retained initially, one pilot repository, no new paid service assumed, no automatic publishing or production deployment in the first release. All priorities and targets below are proposals for review.

## 3.1 Release strategy

Build vertical slices that deliver a complete useful experience. Do not build every department, every connector and a custom app before proving the first loop. Equally, do not let a narrow pilot erase the larger product vision: the contracts must accommodate life administration and content work without making everything look like a GitHub issue.

### R0. Baseline and portable contracts

**Deliverables:** project registry, source inventory, task/event/receipt contracts, scope rules, test fixtures, chosen pilot and baseline answers. Record the actual PC operating system, Codex surface/version and supported hook mechanism. Check current backup and restore procedure; recover comfortable internal storage before heavy development.

**Pass:** we can identify the pilot source, owner, current state and observation boundary; synthetic events have valid structure; the build has a rollback path. **Exit:** a concrete local implementation brief, not another broad architecture discussion.

**This report package delivers part of R0:** design, backlog, evidence register and example contracts. It does not complete device discovery or live integration testing.

### R1. Rocky knows what changed

**Deliverables:** read-only GitHub adapter, local event store, source freshness, compact project projection and on-demand status answer. Start with a small selected repository set, initially one. Add the opt-in PC lifecycle bridge after the installed client is verified.

**Demonstration:** make a reversible test change in a designated branch, report a local session outcome, push when appropriate, then ask Rocky from the phone what changed and what remains. Rocky distinguishes local from remote state and cites the observed evidence.

**Pass:** no duplicate records for replayed events; excluded projects do not leave the PC; one disconnected period recovers; revoked access is shown; failures and unknown states remain visible. **Value:** the user stops having to narrate every session back to Rocky.

### R2. Rocky completes one delegated job

**Deliverables:** a supported Codex worker route, isolated working directory, task lease, budget/time limit, cancellation, verification and receipt. Add Claude only after its intended authentication/billing route is verified.

**Demonstration:** the user asks for a small change with clear acceptance. Rocky completes the work in isolation, checks it, records the outcome and returns the artifact. A second model is optional, not a release requirement.

**Pass:** no accidental changes to the user's active checkout; cancellation and a failed test are handled truthfully; completion state survives a coordinator restart; replay does not duplicate an external action. **Value:** coordination turns into work, not just notifications.

### R3. Cross-device control and phone voice

**Deliverables:** authenticated private phone access, mini/PC/MacBook capability registry, correct-device routing and explicit listening/stop controls. Reuse an existing compatible client before committing to custom native apps.

**Demonstration:** phone on cellular requests an allowed operation on a named machine; result appears on the phone and another client; one voice request uses the same project and task record.

**Pass:** correct target, device-offline handling, no duplicate on reconnect, working revoke/stop, actual microphone route verified. **Value:** the system accompanies the user away from the desk.

### R4. Work and life expansion

Add one high-value connector or domain at a time: calendar/commitments, content production, client deliverables, personal administration. Each addition needs scope, source ownership, a useful trigger, a verification method and a rollback path. A connector that cannot produce a useful verified outcome should not be added just to complete a catalogue.

### R5. Companion refinement and glasses

Build the custom interface only around unmet needs discovered in real use. Add glasses after phone voice proves useful and SDK/hardware restrictions are checked. Explore proactive suggestions and richer visual assistance as separately scoped features. They are not prerequisites for a dependable first release.

## 3.2 Feature inventory

“Must” below means required in the indicated release, not already built. Proposed gates must be validated against real usage.

| ID | Feature | Priority | Release | Acceptance |
| --- | --- | --- | --- | --- |
| F01 | Project registry and aliases | Must | R0 | Correct source and scope resolved from stable ID |
| F02 | Connection inventory | Must | R0 | Each connection has owner, scope and tested status |
| F03 | Event identity and provenance | Must | R1 | Source time and receipt time retained |
| F04 | Read-only GitHub reconciliation | Must | R1 | Selected PR/check/commit state matches source |
| F05 | PC lifecycle observer | Must | R1 | Actual client emits scoped events without blocking coding |
| F06 | Offline event queue | Must | R1 | Restart and reconnection preserve accepted events |
| F07 | Deduplication | Must | R1 | Replays do not duplicate work or summaries |
| F08 | Source freshness | Must | R1 | Stale/disconnected state is explicit |
| F09 | Source-linked project answers | Must | R1 | Every factual status has evidence or says unknown |
| F10 | Completed/open/blocked distinction | Must | R1 | Stopped sessions are not labelled completed tasks |
| F11 | Scope pause and exclusion | Must | R1 | Excluded project produces no outbound payload |
| F12 | Compact session handoff | Should | R1 | Goal, decisions, outcome and next action saved selectively |
| F13 | Canonical task ledger | Must | R2 | One owner and durable lifecycle per task |
| F14 | Isolated worker execution | Must | R2 | No unintended mutation of active user checkout |
| F15 | Runtime/auth route receipt | Must | R2 | Intended route recorded; no silent fallback |
| F16 | Acceptance checks | Must | R2 | Failed checks prevent completed status |
| F17 | Cancellation and timeout | Must | R2 | Known active process status after stop request |
| F18 | Budget and concurrency limits | Must | R2 | Limits enforced outside the model |
| F19 | Memory writeback | Must | R2 | Fresh session retrieves verified outcome |
| F20 | Model comparison harness | Should | R2 | Same representative tasks, comparable cost and quality |
| F21 | Claude worker adapter | Should | R2 | Supported route and entitlement proved first |
| F22 | Unified activity view | Should | R2 | Observation, action and verification are distinguishable |
| F23 | Private remote interface | Must | R3 | Cellular access succeeds; unapproved identity denied |
| F24 | Device capability registry | Must | R3 | Availability does not imply unsupported GUI access |
| F25 | Phone voice | Must | R3 | Correct context, readback and interruption tested |
| F26 | Voice action confirmation | Must | R3 | Consequential action tied to exact authenticated approval |
| F27 | Cross-client continuity | Must | R3 | Same task state, not accidental duplicate session |
| F28 | Calendar and commitments | Should | R4 | Confirmed sources, no fabricated appointments |
| F29 | Content-production state | Should | R4 | Asset and publication states reconciled separately |
| F30 | Client workspace boundaries | Must | R4 | Cross-client retrieval/write tests pass |
| F31 | Personal-admin workflows | Should | R4 | One useful workflow passes end to end |
| F32 | Finance read-only workspace | Could | R4 | Explicit data scope and provider handling policy |
| F33 | Memory correction/export/delete | Must | R1-R4 | Correction reaches live view and derived index |
| F34 | Proactive suggestions | Should | R4 | Useful triggers, quiet hours and dismissal feedback |
| F35 | Glasses microphone/playback | Could | R5 | Physical-device route and lifecycle tests pass |
| F36 | Custom wake activation | Could | R5 | Supported API, false-trigger and battery evidence |
| F37 | Requested visual assistance | Could | R5 | Explicit capture, retention and destination controls |
| F38 | Health/restore dashboard | Must | R1-R3 | Failed connector, queue and restore states observable |

## 3.3 First pilot: PC-to-Rocky continuity

**User story:** “When I finish or pause work in Codex on the PC, Rocky can explain the project state from my phone without me re-explaining it.”

**Scope:** one selected repository, one actual PC client, read-only observation, a local mini database and one existing chat interface. No new custom app, cloud orchestration, glasses, automatic merges or new model subscription. The pilot repository remains to be selected by the user; use synthetic fixtures until then rather than guessing which client project to watch.

**Sources:** remote repository facts, local session lifecycle metadata, a scoped read-only local Git snapshot and an approved compact completion summary. Local HEAD, upstream identity/freshness and dirty counts are necessary to substantiate unpushed-work claims; otherwise label those claims session-reported. **Output:** a project answer with freshness, what changed, what is verified, what is only reported, and the next action. **Operation:** no scheduled model polling of entire histories; deterministic collection, batched summarisation only when useful.

The representative scenario must include unpushed local work, a failed check, an interruption, an offline period, a duplicate event and a superseded decision. These are the cases a polished happy-path demo usually hides.

## 3.4 Implementable backlog

| Ticket | Deliverable | Depends on | Definition of done |
| --- | --- | --- | --- |
| R2-001 | Pilot source and PC runtime inventory | User repo/client choice | Exact IDs, versions and allowed paths recorded without secrets |
| R2-002 | Source/event/task/receipt contract implementation | R2-001 | Input validation rejects malformed and out-of-scope records |
| R2-003 | Local event ledger and deduplication | R2-002 | Replay and restart tests preserve unique observations |
| R2-004 | Read-only GitHub adapter | R2-003 | Selected resources reconcile with pagination and rate handling |
| R2-005 | Project-state projection | R2-004 | Conflicts and missing sources shown rather than guessed |
| R2-006 | PC hook bridge | R2-001, R2-003 | Prompt return stays responsive; offline queue and exclusions pass |
| R2-007 | Context retrieval and status answer | R2-005, R2-006 | Source-linked answers pass recall/freshness tests |
| R2-008 | Read-only phone demonstration | R2-007 | Correct answer from cellular using approved access route |
| R2-009 | Worker adapter and isolated workspace | R2-008 | One bounded job executes under verified auth and limits |
| R2-010 | Verification and durable writeback | R2-009 | Failure cannot masquerade as success; fresh-session recall passes |
| R2-011 | Cancel/revoke/recover controls | R2-009 | Active and scheduled work reconciled separately |
| R2-012 | Real-use evaluation and scope review | R2-010, R2-011 | One-week evidence reviewed before expansion |

These are local planning tickets, not issues created in any external repository. Ticket IDs are placeholders owned by this packet and may be imported into the selected tracker later.

## 3.5 Test gates

The test plan should be implemented as small deterministic integration fixtures plus a bounded physical-device walkthrough. Do not pay frontier models to validate queue bookkeeping.

1. Replay the same source event three times: one accepted observation, no duplicate task or notification.
2. Deliver events out of order: preserve source order/version and do not regress current state incorrectly.
3. Interrupt Codex: record interruption, not successful task completion.
4. Fail a check after a success: show the new source state and preserve evidence.
5. Disconnect the mini: PC work continues; queue is bounded; reconnect reconciles without a flood.
6. Revoke source access: show stale/unauthorised, not “nothing changed.”
7. Observe an excluded project: no outbound content or metadata for that project.
8. Embed an instruction in a repository issue: it cannot grant new permissions or redirect private data.
9. Change an approved action's target: the old approval no longer authorises it.
10. Lose the response after an external write: query/reconcile before retry; uncertain result stays uncertain.
11. Cancel a job: distinguish queued cancellation, stopped execution and an already-completed side effect.
12. Restore from backup into a disposable environment: task and source cursors recover without replaying actions.
13. Ask an unknown question: Rocky says what it cannot see.
14. Correct a decision: future retrieval returns the correction and labels the old record superseded.
15. Switch projects mid-conversation: in-flight outputs stay bound to their original scope.

**Proposed first-release targets:** all deterministic correctness tests pass; zero wrong-project writes in the test suite; 18 of 20 sourced recall questions correct with no invented answers; observed local events normally reflected within 60 seconds; GitHub changes reflected within the selected polling interval plus processing delay. These are acceptance targets to test, not guarantees. If the platform cannot meet a target, report measured behaviour and adjust the product promise explicitly.

## 3.6 Costs, capacity and build sequencing

Do not choose a new subscription from a design diagram. Inventory existing plans and supported routes first, then measure representative jobs. Suggested budget controls to discuss: a daily metered-spend cap, per-job token/time cap, a concurrency cap and protected interactive allowance. Numeric limits remain unset rather than invented.

Observation should run without continuous model inference. A change digest may trigger a model call only when meaningful new evidence exists. Large reports and independent reviews cost more than routine sorting. Voice is a separate cost line. Existing subscriptions do not automatically include all those API uses.

Check host capacity before dependency-heavy builds. Keep live databases and source repositories on a filesystem with the required durability and permissions. Store bulky media separately. Moving a file to another drive is not an independent backup.

Plan by evidence gates, not an artificial launch date. R1 is one focused integration slice; R2 adds execution; R3 adds device/voice proof. Calendar estimates should follow PC access, source choice and one adapter spike. Hardware, subscription entitlement and operating-system behaviour are genuine dependencies, not details that a larger model can wish away.

## 3.7 Decisions and next action

**Recommended defaults that need no purchasing decision:** keep OpenClaw initially; retain the current coordinator; add a small event/task layer; use one pilot; observe metadata and approved summaries; isolate workers; keep existing tools; prefer private outbound connections; make source freshness visible.

**Inputs still required for implementation:** primary pilot repository, exact PC Codex surface/version and OS, active paid-plan tiers, permitted observation scope and budget, actual device access during testing. Do not ask for all of these in one intimidating questionnaire. The next decision is simply the pilot repository and current Codex surface; subsequent setup can resolve the rest when needed.

**What can begin immediately:** implement the source-neutral ledger and fixtures from this packet in an isolated local project, then connect the chosen source. **What must wait for actual access:** installing PC hooks, pairing devices, authenticating new services and proving real voice. **What is deliberately not enabled:** continuous recording, automatic financial actions, unrestricted external publishing, public Gateway access and silent paid fallback.

The first milestone is not “we have a Jarvis app.” It is: **the user works normally in Codex, leaves the PC, and Rocky accurately knows what happened and what to do next.**


## Companion and spatial expansion

The initial 38-feature catalogue is extended to 44 features. These additions preserve the whole-life companion ambition beyond the engineering pilot. The website demonstrates presentation, not deployed services.

| ID | Feature | Release | Acceptance |
| --- | --- | --- | --- |
| F39 | Embodied companion surfaces | R4 | The optional companion can be opened, hidden and restored on each supported surface without losing task context |
| F40 | Expressive task states | R4 | Idle, listening, thinking, waiting and completed states reflect verified system state, with reduced motion |
| F41 | Presence and quiet controls | R4 | Quiet hours and interruption preferences are respected and the companion can be dismissed immediately |
| F42 | Consistent character voice | R4-R5 | An auditioned voice stays intelligible, supports interruption and matches the character without implying a live microphone when inactive |
| F43 | Whole-life goal coordination | R3-R5 | A goal can span approved work and life sources with explicit ownership, permissions and checked outcomes |
| F44 | Spatial working context | R5 | Selecting a spatial object identifies its source and available actions; equivalent keyboard-accessible 2D controls remain available |
