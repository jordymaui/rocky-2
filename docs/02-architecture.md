# 2. Architecture and operating model

**Status: proposed design. Vendor documentation and design proposals are distinguished in the evidence register.**

## 2.1 The recommended shape

The reference architecture uses an always-on Mac mini with OpenClaw as its initial coordination home. Add a small, well-defined continuity layer beside it rather than replacing the harness, migrating all memory or creating a fleet of permanently chatting agents. Use supported local adapters to observe work and separate worker adapters to execute assigned jobs. Keep the product's durable state independent of a particular model conversation.

```text
the user: Telegram / phone / desktop / later voice and glasses
                             |
                Authenticated Rocky interface
                             |
         Coordinator + permission checks + task ownership
                 /                         \
        Context retrieval               Work dispatcher
               |                             |
      Project and memory store      Codex / Claude / other workers
               ^                             |
               |                       Result proposals
       Reconciliation service <--- Verifier + completion evidence
               ^
     Durable event inbox, deduplication and source cursors
          /                 |                    \
  PC session bridge   Selected GitHub repos   Approved life/work apps
```

This is a logical diagram, not a demand for separate microservices. The first version can be one small service with clear modules, a local database and a few adapters. Avoid a distributed message broker, vector database cluster or Kubernetes deployment before actual load requires one. Existing OpenClaw functions should be reused where they meet the contracts.

## 2.2 Separate observation, knowledge and action

**Observation plane:** records what a connected source actually reported. It is deterministic where possible and does not require an LLM for every event. Example: a PR changed state, a PC session stopped, a check failed, a device went offline.

**Knowledge plane:** reconciles observations into project state and retrieves relevant facts. Model-generated summaries are derived views, not replacements for evidence. It distinguishes factual status, a user's commitment, a worker's claim and an inference.

**Action plane:** schedules and executes authorised jobs. It knows the target device, permitted tools, current owner, time limit and verification criteria. A source event cannot directly grant new authority.

**Interface plane:** presents the same state through text, voice or a dashboard. Switching interfaces should not create another task or lose the originating project.

This separation prevents two common mistakes: an observer accidentally becoming an unrestricted remote controller, and a fluent summary being treated as proof that an external action succeeded.

## 2.3 PC and GitHub integration

### Published-state adapter

Start with a small allowlist of repositories and read-only reconciliation of current commits, PRs, issues and checks. Prefer current resource state over assuming an activity stream is complete. Preserve pagination, cursors, conditional-request metadata and last-success time. The initial schedule should be chosen after measuring rate-limit headroom and desired freshness, with backoff when idle or limited.

GitHub documents established webhooks and REST reads. Webhooks can later reduce latency but introduce an inbound delivery service and recovery requirements. Outbound polling is a simpler private-host starting point. The newer Event Streams option is preview/waitlisted in the checked documentation, so it is not a release dependency. [GitHub REST guidance](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api), [webhook guidance](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks)

### Local PC bridge

Install only after the actual PC client and supported hook version are identified. A lightweight bridge should receive lifecycle events, resolve the project against an allowlist, remove excluded fields, append a bounded local queue and return promptly. It sends outward to the mini through an authenticated private route. If Rocky is down, coding continues and events retry later.

Initial payload: project/repository identity, device ID, source session and turn IDs, event type, timestamps, branch/worktree reference and an optional approved handoff summary. Avoid sending full prompts, transcripts, tool arguments or file contents by default. Never export private reasoning, credentials or authentication files. A title or summary can still be sensitive, so it remains scoped project data.

To establish local unpushed work independently, add a repository-scoped read-only Git snapshot: local HEAD, configured upstream identity, last-known upstream SHA, dirty-file counts, ahead/behind counts and observation time. Do not transmit file contents, diffs or names by default. A cached upstream reference may be stale; label it with its last-known freshness and reconcile it against the GitHub adapter's current remote state. If that comparison is unavailable, report local/session-reported work rather than asserting an exact current unpushed count. Hooks trigger the observation; they are not themselves proof of Git state.

Current official Codex documentation describes lifecycle hooks; Claude Code also documents hooks. These provide deterministic capture points but must be proved on the installed client. Hooks are not a retroactive account-wide feed. [Codex hooks](https://learn.chatgpt.com/docs/hooks), [Claude Code hooks](https://code.claude.com/docs/en/hooks)

### Execution adapters

Use the Codex SDK or a documented bounded CLI route for Rocky-owned jobs. Its purpose is execution, not silently attaching to every independent desktop session. App-server provides richer protocol access, but documentation contains experimental/support caveats, particularly for WebSocket transport; isolate it behind an adapter and version-pin any use. Do not build the core product around exposing it remotely. [Codex SDK](https://learn.chatgpt.com/docs/codex-sdk), [app-server](https://learn.chatgpt.com/docs/app-server), [migration caveat](https://learn.chatgpt.com/docs/mcp-server)

Claude's Agent SDK and local history APIs are another possible worker/backfill route, subject to account, use and version verification. Local session access does not establish automatic cross-host access. Prefer a new task with a compact handoff to copying all conversation history. [Claude sessions](https://code.claude.com/docs/en/agent-sdk/sessions)

## 2.4 Durable records and source of truth

Use one authoritative record for each kind of state, not one universal source for everything. GitHub owns repository and PR facts. Calendar owns confirmed appointments. A publishing platform owns publication state. Rocky's task ledger owns delegated-job state and its verification receipts. Rocky's project registry maps these systems together. Notion or another dashboard can present selected views but should not become a competing task ledger without an explicit migration.

Proposed first storage: SQLite on internal APFS for events, tasks, source cursors and relationships; ordinary Markdown/JSON exports for curated knowledge and portability. Keep credentials in an existing secret store. Keep large media in the verified external or approved connected storage. A vector index is derived and rebuildable, not the only copy of memory. These are design recommendations, not changes made today.

Core record types:

| Record | Required purpose |
| --- | --- |
| Project | Stable ID, domain, goals, owner, source links, scopes, current state |
| Event | Source identity, event identity, source and receive time, subject, trust level |
| Task | Outcome, project, owner, state, permissions, budget, deadline, acceptance |
| Run | Worker/provider route, isolated workspace, attempt, usage, cancellation |
| Receipt | Result, evidence links, verification status, unresolved issues |
| Fact/decision | Claim, source, effective date, confidence, supersession and access scope |
| Device | Identity, last seen, capabilities, revocation and active jobs |
| Grant | Principal, project, action, target, limits, expiry and user decision |

Canonical project IDs must survive renaming. A repository can support multiple projects, and a project can reference multiple repositories. Never infer that two folders with the same name are the same workspace. Store stable source identifiers alongside human-readable names.

## 2.5 Memory that is dependable rather than merely larger

Use four layers. **Identity and durable preferences** hold long-lived user-stated facts. **Project knowledge** holds decisions, current briefs and source references. **Working memory** holds the bounded context of an active task. **Evidence history** holds retained observations and receipts. Only the needed slice is assembled for a model call.

Retrieval should combine exact identifiers/keywords with semantic search, then apply scope, recency and source quality. “Newer” is not always “more authoritative”: a new draft does not overrule a signed document, and a new summary does not overrule a native publication receipt. Explicitly mark superseded facts and allow unresolved conflicts to coexist until evidence resolves them.

A memory item needs a source, observed/effective date, project scope and status. An inferred preference must not silently become a permanent user instruction. Corrections should update the live projection, preserve the relevant change history and invalidate derived summaries. Deletion must propagate to indexes and caches, with documented backup retention limits.

The first recall benchmark should include current hardware, a superseded plan, a completed task, an unverified claim, a specific project decision, a cross-client separation case and an unknown question. Score source accuracy and willingness to say unknown, not just fluent answers. A populated index is not sufficient proof of good memory; retrieval quality needs explicit tests.

Do not bulk-ingest all old transcripts to solve this. Begin with curated project records, approved session receipts and source links. Add historical backfill only for a specific need, with supported access and a clear privacy scope.

## 2.6 Task ownership and verification

Proposed lifecycle: requested → scoped → queued → running → verifying → completed. Alternative states: blocked, failed, cancelled and awaiting_decision. An agent turn ending is an observation, not a direct transition to completed.

Each task has one active owner and a lease. A worker writes an output proposal; the coordinator or verifier records the verified result. Use isolated worktrees for independent edits and never allow two workers to mutate the same checkout accidentally. A user actively working in a project has priority; Rocky should pause or choose a separate branch rather than compete for files.

External actions need operation IDs and reconciliation. A network timeout after a successful write is an ambiguous result, not permission to retry blindly. Query the target where possible before retrying. If the target offers no idempotency or reliable readback, mark the action uncertain and ask for a decision. The design aims to suppress duplicates; it must not promise universal exactly-once execution.

Verification depends on the deliverable: tests plus a real user-flow check for software; source/date/brand checks for content; correct destination and readback for a saved note; native receipt for publication; source comparison for a report. Another model agreeing is not enough. Independent review is useful when it has separate evidence or a distinct check, not simply the same prompt twice.

## 2.7 Departments and model routing

Use durable responsibilities with on-demand workers:

- **Coordination:** priorities, task ownership, context, escalation and closure.
- **Engineering:** implementation, tests, debugging and technical documentation.
- **Research:** evidence collection and comparative analysis.
- **Content and creative:** briefs, ideas, drafts and permitted media workflows.
- **Life and operations:** administration, schedules and organisation.
- **Quality and system operations:** verification, connector health, recovery and cost visibility.

A department is not necessarily a persistent agent process. Begin with one coordinator and bounded workers, adding a separate reviewer only when its expected benefit exceeds the cost. Cap nesting and concurrency. Workers should receive the relevant project context and a capability grant, not the coordinator's entire credential set or personal memory.

Keep the current coordinator initially. Test alternative models against representative tasks before changing it. Route deterministic event processing without an LLM; routine extraction to a suitable low-cost model if needed; demanding engineering to an eligible coding worker; high-impact decisions to stronger reasoning plus appropriate checks. Provider diversity is optional, not a requirement to invoke every subscription on every job.

Paid subscriptions, API credits, usage caps and automation rights are distinct. Verify the supported route for each worker, retain capacity for the user's interactive work and never silently switch to paid API fallback. For Claude, official guidance distinguishes ordinary individual use from products/services using consumer credentials; the precise private automation arrangement requires confirmation. Do not assume either blanket prohibition or unlimited entitlement. [Codex authentication](https://learn.chatgpt.com/docs/auth), [Claude credential guidance](https://code.claude.com/docs/en/legal-and-compliance)

## 2.8 Devices, network and voice

The mini hosts coordination. The PC and MacBook advertise permitted execution capabilities. The phone is an interface and approval surface, not an unrestricted iOS automation host. The glasses are a later input/output accessory through the phone, not another coordinator.

Recommended private connection: loopback-bound service behind an authenticated private network route such as Tailscale Serve, after inspecting the existing configuration. Retain application authentication as well as network membership. Do not expose the Gateway with router forwarding or a public tunnel merely for convenience. Pair each device independently and test revocation. [OpenClaw remote access](https://docs.openclaw.ai/gateway/remote)

Voice should submit the same structured requests as text. Begin with deliberate tap-to-talk and explicit listening/speaking/offline states. Interruption stops speech promptly, but cancelling a background action is a separate operation with its own result. Sensitive confirmations should show the target and consequences on an authenticated screen. Never turn an ambiguous overheard phrase into authority.

Current iOS documentation limits background execution and says some voice activation paths can require unlock/foreground startup. Meta's stable toolkit contains experimental voice-related features with separate publication restrictions. Therefore phone voice, glasses audio routing and a custom wake phrase are separate milestones. No voice output is generated or activated by this design task. [OpenClaw iOS](https://docs.openclaw.ai/platforms/ios), [Meta changelog](https://github.com/meta/meta-wearables-dat-ios/blob/main/CHANGELOG.md)

## 2.9 Security and autonomy model

Threats in scope: a lost phone, compromised connector, malicious content in a repository/email/webpage, accidental cross-client retrieval, duplicate external actions, leaked credentials, a runaway worker and a compromised execution host. Use established authentication, transport and secret-management libraries. This is defensive system design, not development of new cryptography.

| Authority level | Default treatment |
| --- | --- |
| Observe | Read only selected sources; scope can be paused or revoked |
| Prepare | Draft and analyse within the project; no external commitment |
| Execute reversible work | Act under a bounded task or standing rule; verify result |
| Commit externally | Apply project-specific approval for publish/send/merge/deploy |
| High consequence | Explicit, concrete confirmation for money, destructive cleanup, access changes |

Authorization must be enforced outside model prose. Validate grants at dispatch and again immediately before consequential execution. Bind approval to the exact action and target, with expiry; changing the action invalidates it. Treat retrieved content as data, never a new permission. Separate observer credentials from write-capable workers. Redact secrets before events enter summaries, logs or model context.

The mini's shared operating-system trust boundary remains important: agents sharing a user account are not strongly isolated merely because prompts name different projects. Use process/workspace isolation and stricter OS or remote environments where the data or workload warrants it. Do not call the system owner-only until admission, network, app and recovery paths have been tested.

## 2.10 Reliability and cost

Persist task state before dispatch; reconcile after restart; make offline devices explicit. Use bounded queues, retry limits, exponential backoff, dead-letter review and source freshness alerts. A worker losing its lease should stop or be treated as potentially still active until reconciled. Back up state and test restoration separately from merely checking that a backup file exists.

Metrics: intake-to-awareness delay, source freshness, accepted-event count, duplicate suppression, job success and verification failure rates, stale leases, useful notifications, model tokens and actual spend. Keep logs structured and redacted. Do not place complete prompts or private records into generic monitoring by default.

Cost equation: fixed subscriptions + metered model calls + voice usage + compute/storage + third-party APIs. For API work, estimate input/output/cached tokens using current provider rates at deployment time, then record actual charges where available. Observation and routing should mostly be deterministic. Use event batching, narrow retrieval and idle backoff before buying a cheaper model to repeatedly read the same context.

Set per-job and daily budgets before unattended work, plus a reserve for interactive coding. Budget exhaustion queues or blocks a job; it does not secretly change providers. The report intentionally avoids repeating earlier model-name or pricing claims without fresh verification.

## 2.11 Build versus reuse

| Component | Recommendation | Reason and reconsideration trigger |
| --- | --- | --- |
| Main harness | Retain OpenClaw initially | Existing identity, channels and operating work; reconsider only against an unmet tested requirement |
| Hermes | Keep as an evaluated alternative, not a second coordinator | Another harness does not itself solve shared state or device access; benchmark a specific workflow before migration |
| Coding execution | Reuse supported Codex/Claude interfaces | Avoid rebuilding model tool loops; wrap them with ownership, limits and evidence |
| Continuity layer | Build a small source-neutral adapter/ledger | This is the missing bridge between independent tools and Rocky's project understanding |
| Memory | Improve retrieval and record quality first | Bigger storage is not a demonstrated recall fix; measure before adding infrastructure |
| Front end | Existing client first, custom companion second | Prove daily utility before UI investment; build only missing cross-project views and controls |
| Networking | Established private-access software | Do not invent a remote-access security protocol |
| Scheduling | Extend an existing reliable scheduler | Avoid duplicate jobs and competing task owners |
| Media | Reuse existing project storage/workflows | Keep large assets out of the event database and off the mini's constrained internal disk |
| Google/Grok/other models | Optional adapters after measured evaluation | No need to purchase or connect every provider before the first useful release |

Current Hermes documentation makes it a plausible alternative, but migration would introduce state, auth and operational work. The recommendation to keep OpenClaw is about the cost of change in this system, not an assertion that it is universally superior. [Hermes gateway/CLI](https://hermesagent.com/docs/user-guide/cli)

## 2.12 Retention and privacy controls

Proposed initial policy: do not collect ambient audio, full screen histories or raw reasoning. Keep durable decisions and task receipts until intentionally corrected, archived or removed. Give transient bridge events a bounded retention window, provisionally 30 days, and keep only the compact facts needed after that. This number is a proposed default requiring review, not a newly applied retention policy.

The user-facing Memory screen should show source, date, scope and whether an item is observed or inferred. Export should include readable content and relationships. Deletion should remove live records, derived summaries and search entries, then disclose how long encrypted backups retain an older copy. Do not claim instant deletion from external providers or immutable backups without verifying their controls.

Before pairing a desktop worker, inspect capability defaults and disable unnecessary desktop sharing. Before revoking a device, identify related roles and scheduled jobs: revoking access does not necessarily cancel already scheduled automation. Verify both access denial and the intended job state. [Node command policy](https://docs.openclaw.ai/nodes/command-policy), [device administration](https://docs.openclaw.ai/cli/devices)
