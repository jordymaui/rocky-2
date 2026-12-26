# Rocky 2.0

**One personal AI. Continuous context. Specialist workers. Across your devices.**

Rocky 2.0 is a public design and build programme for a persistent personal AI system: a coordinator that understands selected work, keeps useful memory, delegates bounded jobs and returns verified outcomes.

> **Status: design edition 0.1.** This repository contains the product thesis, architecture, roadmap and synthetic contracts. It is not an installable Jarvis application. A public interactive design preview is available. No live monitoring, device control or voice is enabled by cloning it.

## Start here: understand the existing Rocky

**[Rocky 1.0 brief](ROCKY-1.0.md)** explains the companion that already exists: identity, OpenClaw runtime, memory, capabilities, working rules and current limits. Read it before extending the 2.0 vision. It is a public-safe context handoff, not a private memory export or live integration.

Coding-agent entry points: [AGENTS.md](AGENTS.md) for Codex and other collaborators, [CLAUDE.md](CLAUDE.md) for Claude.

## Explore the interactive preview

**[Open Rocky 2.0](https://rocky-2.vercel.app/)**

The overview maps the proposed device connections and the isolated Hermes trial. [Meet Rocky](https://rocky-2.vercel.app/#character) lets you try four sample conversations and open the film stills on Framestore's site. The [character and voice notes](docs/13-character-and-voice.md) explain how the script and production interviews informed those examples.

Choose **Field guide** to explore eleven views covering devices, agent roles, memory and the build plan. The [character studio](https://rocky-2.vercel.app/#studio) starts with the original cobalt artwork. Pixel art and the early 3D prototype are optional. The public preview reads its own build revision. All conversations and system examples are simulated.

The site is built from `site/` using `npm run build`, with GitHub-connected deployment on Vercel. [Interface design and delivery notes](docs/05-interface-design.md).

[Companion, voice and spatial vision](docs/06-companion-and-spatial-vision.md).

## The idea

Keep using your preferred tools, starting with Codex on a PC and GitHub. Rocky should retain relevant context without making you relay every session manually. An always-on home coordinator connects approved projects, devices and services, with one shared task and memory system behind its interfaces.

Models are replaceable engines. Durable state, permissions and verification belong to the system.

```mermaid
flowchart TD
    User[Phone / desktop / chat / later voice] --> Rocky[Rocky coordinator]
    PC[Opt-in PC session and Git bridge] --> Events[Event ledger and reconciliation]
    GitHub[Selected GitHub repositories] --> Events
    Events --> Memory[Scoped project context and memory]
    Memory --> Rocky
    Rocky --> Jobs[Bounded task dispatcher]
    Jobs --> Workers[Codex / Claude / other eligible workers]
    Workers --> Verify[Verification and result receipts]
    Verify --> Events
```

## Read the design

1. [Product thesis and 14 use cases](docs/01-product-thesis.md)
2. [Architecture and operating model](docs/02-architecture.md)
3. [44 features, staged roadmap and 12 build tickets](docs/03-build-roadmap.md)
4. [Evidence, assumptions and open decisions](docs/04-evidence-and-decisions.md)
5. [Synthetic data contracts](contracts/README.md)

## First milestone: awareness before autonomy

**Work normally in Codex, leave the PC, and ask Rocky what changed and what remains.**

The first pilot observes one explicitly selected repository. It combines GitHub facts, opt-in session lifecycle events, scoped local Git snapshots and approved compact handoffs. Answers must distinguish local from pushed changes, reported from verified results, and fresh from stale observations.

A stopped session is not a completed task. GitHub access is not access to every PC session. Seeing a source does not grant permission to change it.

## Roadmap

- **R0:** contracts, scope and source inventory.
- **R1:** accurate PC/GitHub project awareness.
- **R2:** one isolated, verified delegated job.
- **R3:** authenticated cross-device actions and phone voice.
- **R4:** selected work and life workflows.
- **R5:** companion refinement and tested glasses integration.

## Validate the design contracts

Requires Node.js and npm:

```sh
npm install
npm test
```

Nine structural checks cover valid synthetic examples and rejected malformed completion/budget/transcript cases. Passing them does not prove a production runtime, genuine evidence, security isolation or provider entitlement.

## Build principles

- Scope observation; no ambient surveillance by default.
- Keep private state and credentials out of this public repository.
- Use source-linked memory, correction and freshness.
- Enforce task ownership, permissions, cancellation and budgets outside the model.
- Preserve current tools and avoid competing coordinators.
- Verify outcomes instead of trusting agent claims.

## Contributing and rights

Issues and design feedback are welcome. Do not include private transcripts, credentials or client material in issues or pull requests. Public visibility does not imply an open-source licence; no licence has been selected yet.

This is an independent project, not an official product of OpenAI, Anthropic, Google, Meta or the referenced harness providers.
