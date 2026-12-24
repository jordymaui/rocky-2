# Design contracts, version 0.1

These are illustrative JSON Schema draft-07 contracts for implementation planning, not a deployed API or permission system. Examples are synthetic; no actual collector, worker or task is enabled.

- Project: approved source scope and identity.
- Event: a source observation, not a command or verified task completion.
- Task: goal, ownership, limits and acceptance.
- Receipt: outcome with explicit verification state and evidence references.

Schema checks validate structure only. They do not prove a receipt is genuine, a URL is trustworthy, a scope is authorised, or an action occurred. Implementation must enforce grants, source authentication, referential integrity, valid state transitions, freshness, idempotency and sensitive-content filtering separately. A null budget means not configured and must block metered unattended execution, never mean unlimited spend. Timestamp patterns are illustrative and need real date validation.

Deduplication should key on stable source identity plus source_event_id, within its declared namespace. Internal event IDs alone cannot detect duplicate source delivery. A session_stopped event must never automatically complete a task. Only the trusted verifier may produce an accepted completion receipt.

Validate the committed synthetic fixtures with `npm install` followed by `npm test` from the repository root.
