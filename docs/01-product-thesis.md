# 1. Product thesis: one Rocky, continuous context

**Rocky 2.0 | Design edition 0.1 | 24 December 2026 | Public design proposal**

This is a proposed product and implementation direction for a personal AI assistant, not a claim that the system described is already running. The immediate brief is to move from disconnected AI sessions towards a dependable personal system, starting with Codex on the PC and GitHub. The vision includes work, content, clients, life administration, voice and action across devices. The architecture must make those ambitions buildable without requiring a wholesale replacement of existing tools.

## 1.1 The central thesis

Rocky should be a persistent coordination and context layer around the user's life and work. Its identity, useful memory, project records and permissions should survive changes of model, device and coding tool. the user should not have to become the integration layer, repeatedly copying a brief from Telegram into Codex, explaining the same decision to Claude, then reporting the outcome back to Rocky.

The desired experience is not merely a chatbot with a longer history. It is a system that knows what it has been allowed to observe, can explain the evidence behind its understanding, notices meaningful changes, acts within a clear remit, and closes the loop after a task. Its most valuable output is reduced cognitive load and completed useful work, not a busier dashboard or a larger number of agents.

The product promise should be: **wherever you work, the relevant context follows; wherever you ask, Rocky can tell you what is happening and help with the next action.** This is a design goal. We earn it through tested integrations and visible coverage, not an assertion of universal awareness.

## 1.2 What Jarvis means in practical terms

The useful elements of the Jarvis analogy are continuity, easy conversation, broad capabilities, initiative and trust. Translate each into a product requirement:

| Aspiration | Buildable interpretation | Evidence required |
| --- | --- | --- |
| Knows what I am doing | Receives scoped activity and completion events from connected projects | Freshness stamps and source-linked answers |
| Remembers me | Stores sourced preferences, commitments and decisions with correction support | Recall tests, conflict handling, delete/export controls |
| Works while I am away | Runs bounded queued jobs with budgets, recovery and cancellation | Durable job records and verified outcomes |
| Helps on any device | Shared task state with authenticated interfaces and execution nodes | Cellular phone test and correct-device action receipt |
| Speaks naturally | Voice is another interface to the same tasks and memory | Physical-device audio, interruption and reconnect tests |
| Anticipates needs | Detects agreed triggers and prepares useful work | Low-noise alerts and measured usefulness |
| Uses the best AI | Selects an eligible worker by task and measured results | Per-job route, usage and quality evidence |

Not promised: mind reading, perfect judgement, unrestricted control of every app, indefinite unattended operation without maintenance, or absolute security. These exclusions do not shrink the ambition. They prevent a convincing demo from being mistaken for a dependable product.

## 1.3 The immediate problem: PC work does not automatically become Rocky knowledge

The reference workflow uses Codex on a PC with GitHub. A successful GitHub connection establishes access to published repository state. It does not reveal unsaved edits, uncommitted work, local test results, the purpose of a Codex session, or decisions that were never written to the repository.

We therefore need three distinct awareness channels:

1. **Published work:** commits, pull requests, issues, checks and deployment receipts from selected repositories.
2. **Work in progress:** a local PC adapter emits selected project/session lifecycle events, branch and worktree identity, and compact progress or completion records. A session ending does not prove the task succeeded.
3. **Meaning and intent:** deliberate handoff notes capture the goal, important decisions, blockers and next action. Git diffs show what changed; they rarely explain the whole reason.

These channels should converge into one project view without pretending they are interchangeable. The app might say: “Latest pushed change observed 10:40. PC session last reported 10:43. Local work not yet pushed. Tests reported passed, not independently checked.” That is more valuable than a confident but unsupported “all done.”

## 1.4 Product principles

- **One relationship, many engines.** Rocky remains the interface and continuity layer. Models and harnesses are replaceable components.
- **Awareness before autonomy.** Start by accurately describing state. Then add actions whose success can be verified.
- **Consent by scope, not constant interruption.** Agree project and action boundaries once where possible. Ask again when the action falls outside them or is materially consequential.
- **Context follows the task.** Retrieve what the worker needs, not the entire personal archive.
- **Evidence beats confidence.** Every completion statement should distinguish a worker assertion from independent evidence.
- **Useful initiative stays quiet by default.** Summarise meaningful changes; interrupt for an actionable blocker, deadline or explicitly requested notification.
- **Keep existing habits.** Codex on PC should remain usable. Integration must not demand that all work moves into a new Rocky app on day one.
- **No surveillance by default.** Project events are preferable to recording screens, audio, keystrokes or whole browsing histories.
- **Portable state.** Export projects, decisions, tasks and permissions in ordinary documented formats.
- **Stop is a product feature.** Pausing observation, cancelling jobs and revoking a device must be visible and reliable.

## 1.5 Main use cases

The following catalogue is proposed, not a list of integrations already enabled. P0 means required for the first useful work-continuity release; P1 follows that proof; P2 is later expansion. Scope and current service access still govern execution.

### U01. Continue the PC project from the phone | P0

**Situation:** the user leaves the PC after a Codex session and asks what remains. **Inputs:** selected repository, recent session receipt, branch, checks and open task. **Behaviour:** Rocky explains completed work, outstanding decisions, unpushed changes and the next useful action. **Action:** open the right project or queue a clearly bounded follow-up. **Proof:** answer cites the relevant commit/session receipt and says when the PC last reported. **Failure:** if the PC is offline, show the last known state rather than claiming live knowledge. **Boundary:** do not resume or take over an active Codex thread silently.

### U02. Keep a project current without a catch-up message | P0

**Trigger:** a selected commit, pull request, check result or local session completion arrives. **Behaviour:** reconcile facts and propose a concise project update; store the confirmed event and derived summary. **Proof:** duplicates do not create duplicate tasks, a failed check is not promoted to success, and a reverted change supersedes the earlier status. **Boundary:** observation access does not grant permission to edit code or publish updates elsewhere.

### U03. Delegate a bounded engineering change | P0/P1

**Request:** “Fix the broken filter and show me it working.” **Behaviour:** resolve project, acceptance criteria and owner; create an isolated workspace; dispatch an eligible worker; run the relevant tests and inspect the real interaction where necessary. **Output:** reviewed change, evidence, unresolved concerns and durable project update. **Boundary:** merge and deployment obey the project's established rules. **Failure:** a stalled worker returns a truthful blocker; another worker does not start modifying the same checkout concurrently.

### U04. Daily coordination across commitments | P1

**Trigger:** the chosen morning window or an explicit “what matters today?” **Inputs:** calendar, active commitments and project blockers, only from connected sources. **Behaviour:** recommend a small priority set grounded in deadlines and user decisions. **Proof:** completed work stays closed and a conflicting appointment is surfaced. **Boundary:** no automatic calendar reshuffling or messages to other people without the applicable authority. A missing calendar connection is visible, not filled in from inference.

### U05. Client delivery preparation | P1

**Situation:** a deliverable is approaching for an authorised client. **Behaviour:** retrieve the correct brief, current source material and brand constraints; draft the deliverable; run its project-specific checks; prepare a reviewable package. **Proof:** sources are current, required assets exist and the intended destination is correct. **Boundary:** client workspaces remain separated; personal finance and another client's material never enter the prompt merely because they share the same coordinator.

### U06. Content and show production | P1

**Situation:** A show or personal-brand project moves from idea to production to release. **Behaviour:** retain ideas, associate assets with the correct episode, prepare shot lists, track edit versions and publication evidence. **Proof:** filmed, edited, uploaded and published are separate states. **Boundary:** large assets stay in existing approved storage; the event system stores references, not video copies. Publishing remains its own permitted action, not an automatic side effect of creating a draft.

### U07. Research that becomes usable knowledge | P1

**Request:** investigate a topic or evaluate a tool. **Behaviour:** gather dated evidence, separate established capability from promises, create a concise recommendation, and save only durable conclusions to the relevant project. **Proof:** source links and open uncertainties survive the handoff. **Boundary:** new research does not silently overturn a user's prior decision; a proposed change is labelled as such.

### U08. Personal administration | P1

**Examples:** travel preparation, renewal tracking, parcel follow-up, appointment preparation and document organisation. **Behaviour:** assemble the relevant records, identify missing information and prepare the next step. **Proof:** confirmed bookings and payments are distinguished from quotes or plans. **Boundary:** buying, cancelling, signing or sending is separate from research and drafting. The assistant does not need blanket access to the whole email account for every task.

### U09. Money and company administration | P2 or separately scoped P1

**Behaviour:** read authorised statements or accounting records, reconcile known obligations, prepare reports and flag missing evidence. **Proof:** figures link to source records and data dates. **Boundary:** no autonomous trading, payments or tax filing in the initial release. Financial data should have a stricter workspace and provider policy than a public website project. This is workflow design, not financial or tax advice.

### U10. Voice capture and conversational control | P1

**Request:** “Save this idea to the episode,” or “what did we finish on the PC?” **Behaviour:** identify the intended project, capture the request, return the actual result and let the user interrupt or stop. **Proof:** the saved note can be read back from the correct destination. **Boundary:** a recognised voice or wake phrase is not authentication. A misunderstood project name must not redirect a write.

### U11. Remote device action | P1

**Request:** run an approved check on a named machine, locate a file in an allowed folder, or start a known export. **Behaviour:** target the correct device and capability, show queued/running/blocked states and return evidence. **Proof:** output exists on the intended machine and replay does not repeat a completed action. **Boundary:** background execution and interactive desktop control are different permissions and different tests.

### U12. Glasses assistance while out | P2

**Behaviour:** use the phone as the authorised bridge to glasses audio, and eventually a requested visual snapshot where supported. **Proof:** actual glasses microphone selection, playback, interruption, locked-phone behaviour and battery impact are measured on the real devices. **Boundary:** no always-on camera or ambient audio collection. Normal media import remains separate from live camera APIs. Experimental SDK functions are not treated as shippable production features.

### U13. System operations above the projects | P0/P1

**Trigger:** stale connector, failed backup, queue backlog, worker limit or device disconnect. **Behaviour:** detect, record and resolve known low-risk issues within authority; otherwise raise one useful blocker. **Proof:** a recovery action is read back and the incident closes only after a successful check. **Boundary:** do not let an agent grant itself more permissions, reset application state or change provider billing to solve an inconvenient failure.

### U14. Personal reflection and commitments | P2

**Behaviour:** help with routines, journaling and decisions when invited, using user-stated goals rather than inferring psychological diagnoses. **Proof:** preferences and commitments are editable and retain their original context. **Boundary:** sensitive reflection stays in a private scope and does not appear in client briefs, shared channels or generic daily dashboards.

## 1.6 The proposed app

The app is a window into shared state, not the place where all intelligence or authority must live. Start with an existing interface for testing, then build a responsive companion once its missing functions are clear.

**Today:** a short priority view, live work, blockers and requested decisions. **Projects:** goal, current state, recent changes, sources and next action. **Ask Rocky:** text and later voice with a visible project scope. **Activity:** what Rocky observed and did, with timestamps and evidence. **Devices:** availability, last seen, permitted capabilities and stop controls. **Memory:** what Rocky believes, why, and how to correct or remove it. **Connections:** scope, freshness, permission and revocation. **Approvals:** the exact action, target and expected effect, not a vague “allow agent?” prompt.

Notifications must be categorised as urgent, decision-needed, completion or digest. An urgent classification needs a stated reason. The notification should offer an action or convey a meaningful change, not announce every tool call. The first interface must work comfortably on a phone before pursuing cinematic desktop effects.

## 1.7 Success measures and anti-goals

Measure time spent repeating context, accuracy of project-state answers, independently verified task completion, duplicate-action incidents, useful versus noisy notifications, total job cost and recovery after interruption. Start with a small labelled test set and a week of real use. The precise numeric targets in the roadmap are proposed engineering gates, not measured performance or promises.

Do not optimise for agent count, token consumption, archive size or the number of integrations listed on a settings page. Do not rebuild a feature that the existing tools already provide reliably. Do not require every source to be copied into one giant database or every model to see every fact.

**Product recommendation:** first make Rocky reliably aware of one real PC/GitHub workflow. Then make Rocky able to assist with that workflow from anywhere. Expand to voice and the rest of life using the same tested records, permissions and verification model.
