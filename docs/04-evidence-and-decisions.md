# 4. Evidence and design decisions

Public design edition 0.1, 24 December 2026.

## Claim boundaries

This repository contains a design proposal and synthetic JSON contracts. It does not contain a deployed coordinator, working PC collector, paired devices or production voice integration. Official documentation describes candidate capabilities, not proof that any installed client or account supports them. Recheck documentation, versions and entitlements before implementation.

Private host audits, account inventories, client names, filesystem paths, transcripts and delivery receipts are intentionally excluded from this public edition. No private report PDF or internal implementation archive is published here.

## Official-source findings


1. **Codex lifecycle hooks exist in current documentation.** Use them as the candidate PC observation mechanism, subject to installed-client validation. Do not assume every cloud task uses local hooks. [Hooks](https://learn.chatgpt.com/docs/hooks)
2. **Codex SDK supports programmatic workers.** Python is documented as stable alongside the TypeScript route. This does not establish an account-wide feed of independent desktop activity. [SDK](https://learn.chatgpt.com/docs/codex-sdk)
3. **App-server needs version/support caution.** The protocol page marks WebSocket transport experimental/unsupported, and the MCP migration page carries broader production caveats. Keep it behind an adapter and do not expose a listener by default. [Protocol](https://learn.chatgpt.com/docs/app-server), [migration](https://learn.chatgpt.com/docs/mcp-server)
4. **Authentication routes have different billing.** ChatGPT sign-in and API keys are not interchangeable. [Codex authentication](https://learn.chatgpt.com/docs/auth)
5. **Claude hooks and local session APIs are useful but scoped.** They do not automatically connect every device. [Hooks](https://code.claude.com/docs/en/hooks), [sessions](https://code.claude.com/docs/en/agent-sdk/sessions)
6. **Claude custom-worker entitlement requires precision.** Do not treat a consumer subscription as a general API pool or declare all personal SDK use forbidden. Check the actual arrangement. [Credential guidance](https://code.claude.com/docs/en/legal-and-compliance), [SDK quickstart](https://code.claude.com/docs/en/agent-sdk/quickstart)
7. **GitHub has several event routes with different guarantees.** Start with selected resource reconciliation; webhooks require duplicate/missed-delivery handling; Event Streams is preview and access-dependent. [REST guidance](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api), [webhooks](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks), [Event Streams](https://docs.github.com/en/integrations/how-tos/using-github-event-streams)
8. **OpenClaw nodes are capability providers, not duplicate coordinators.** Remote access and device pairing are separate from granting an execution capability. [Nodes](https://docs.openclaw.ai/nodes), [remote access](https://docs.openclaw.ai/gateway/remote)
9. **Phone lifecycle limits remain real.** Background voice and foreground-only capabilities require physical testing. [iOS](https://docs.openclaw.ai/platforms/ios)
10. **Stable Meta toolkit does not mean all voice features are production-ready.** Current FAQ and dated changelog are more useful than older preview wording; experimental functions retain restrictions. [FAQ](https://developers.meta.com/wearables/faq/), [changelog](https://github.com/meta/meta-wearables-dat-ios/blob/main/CHANGELOG.md)

Vendor documentation can change; recheck the selected versions and entitlements at implementation time. No leaderboard, model-price table or earlier chat claim is used as a hard dependency in this design.


## Initial decisions

- Retain an existing harness initially; the reference design uses OpenClaw.
- First pilot: one selected PC Codex and GitHub project, read-only awareness.
- Combine lifecycle events with scoped local Git snapshots; neither alone proves all project state.
- Keep durable context independent of models and providers.
- Run bounded workers only after awareness, ownership and verification work.
- Add phone voice before experimental glasses integrations.
- Enforce permissions and spending limits outside model instructions.

## Outstanding implementation inputs

Pilot repository, actual PC client/version, device access, supported authentication routes, observation scope and explicit budgets. The public repository does not grant access to any private source or authorize monitoring.
