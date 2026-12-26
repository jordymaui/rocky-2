# One Rocky app across devices

[Try the app preview](https://rocky-2.vercel.app/#app) · [Meet Rocky](https://rocky-2.vercel.app/#character) · [Current baseline](../ROCKY-1.0.md)

The public preview is a simulation in one browser tab. It never submits a model request or controls a device. Refreshing discards the example job. Everything below describes the proposed private implementation.

## Keep one owner per job

Start with the Mac mini as the always-on host and OpenClaw as the first coordinator. Build a private web app that works on iPhone, PC and Mac. Keep the public site separate. Rocky gives a job its permanent ID before dispatch and remembers which coordinator owns it. After a reconnect, look up that ID before considering a retry.

| Layer | Responsibility |
| --- | --- |
| Rocky app | Ask, pick a provider or a team, read progress, stop work and approve a specific change. All authorised screens show the same project and job. |
| Private Rocky service | Pair clients, enforce permissions and budget, and keep a portable record of decisions, approvals and verified results. Associate each job with its runtime, session, attempts and evidence. |
| Active coordinator | Own the execution queue, worker claims, dependencies and cancellation. Use the existing Gateway where it proves capable. Keep Hermes in an isolated comparison until it passes the same tests. |
| Provider connections | Send only the selected project context to the approved model. Keep credentials on the private host. Do not silently switch providers on failure. |
| Device connections | Treat access to a workspace, the phone microphone and a Stream Deck shortcut as separate capabilities. Indicate disconnection and the last verified state. |

[OpenClaw’s client guide](https://docs.openclaw.ai/gateway/clients) documents pairing, reconnects and scopes for reading, writing and approvals. Its [Workboard](https://docs.openclaw.ai/plugins/workboard) documents how a worker claims a card and records checks. Verify the installed Gateway version and available tools before relying on either.

## Choose a provider for a job

Use [supported provider connections](https://docs.openclaw.ai/concepts/model-providers/official-provider-plugins) where the existing accounts permit it. Check entitlement, data handling and usage limits separately for each connection. The app should say which account route a job will use and what it can spend.

- **Single provider** keeps each step with the chosen service.
- **Team** assigns named steps to different services. For a release check, two readers can inspect the source and deployment independently. The reviewer gets both results and reports any discrepancy. Limit edits to one owner.
- **Change provider** starts a new attempt or step. Preserve the origin, evidence and cost of completed work. Show the exact context that would cross provider boundaries first.

A Rocky thread is the portable record. Connecting a model does not automatically bring conversations from Claude, Grok or ChatGPT into Rocky. Use an approved summary and selected artefacts for a handoff. Provider-specific conversation mechanics are documented in [Claude Messages](https://platform.claude.com/docs/en/build-with-claude/working-with-messages), [Grok Responses](https://docs.x.ai/developers/rest-api-reference/inference/responses) and [OpenAI conversation state](https://developers.openai.com/api/docs/guides/conversation-state).

## First real proof

1. Pair one PC and one iPhone to a private test workspace with read access. Confirm both read the same synthetic job and that a revoked client can no longer read it.
2. Start a test on the PC. Disconnect it. Resume viewing on the iPhone by job ID. Both should show the same owner, attempt count and last event without starting another worker.
3. Request a stop from the iPhone. Show “stop requested” until the worker acknowledges. Resume from the last safe checkpoint. Retry a duplicate request and confirm only one execution.
4. Give a reviewer deliberately different GitHub and Vercel revisions. The reviewer must hold the release. Repeat with matching revisions and a working page. Preserve evidence for both outcomes.
5. Compare the installed OpenClaw baseline, a separately staged upgrade and isolated Hermes on the same cases. Measure dropped work, duplicate runs, recovery time and cost. Keep the live bot, schedules and memory out of the test.
6. Add the Stream Deck and iPhone audio path once the shared record is reliable. Start with a status shortcut and deliberate voice playback. Verify locked-phone behaviour and physical audio routing separately.

A coordinator earns production work by recovering the same job safely, respecting a stop, staying inside its scope and returning verifiable evidence. A provider change alone is no reason to replace the coordinator.
