# Interface design

The Rocky preview uses the owner's JordyMaui identity: Cobalt, Porcelain and Night, the shared palm, Maui Creative Display headlines, Public Sans body text and a restrained Pinyon Script accent. It is not a separate unbranded software template. Brand assets retain their existing rights; public repository visibility does not license unrelated reuse.

## Calm interfaces for a deep system

Inspired by [gkurttech's interface critique](https://x.com/gkurttech/status/2136014514784989589), with project-specific interpretation:

- Give colour a purpose instead of adding arbitrary decorative stripes.
- Remove redundant instructions and use literal product labels.
- Keep dialogs single-layered and deeper workflows navigable.
- Review finished screens and subtract low-value decoration and metrics.
- Emphasise exceptions instead of badging every ordinary state.
- Reserve space for loading content and make targets generous.
- Learn from working applications, including keyboard and mobile interaction.
- Keep loading feedback coherent and restrained.

These are defaults, not reasons to conceal uncertainty, pending approvals, device targets, cost implications or failures. Information needed for a decision must stay visible. Use colour alongside text rather than as the only status signal.

## Preview implementation

Eleven explorable views cover the vision, embodied companion, multi-format character studio, spatial workspace, system connections, devices, specialist intelligence, memory and trust, glasses and voice, daily scenarios, and the full build catalogue. All operational activity is illustrative. No sign-in, microphone, camera, device access, analytics or model call is wired into this static preview.

The interface uses hash navigation so a view can be linked and restored. Motion can be paused, and system reduced-motion preferences are respected. Walkthroughs can be replayed; task scenarios also support manual stepping. Mobile navigation has an explicit close control and Escape handling.

## Delivery

`npm run build` copies only `site/` to `dist/` and writes a build revision. Vercel deploys that output from the connected GitHub project. The full design documents and test scripts remain available on GitHub rather than being inadvertently served from the web root.

Validate the implemented interaction, not just a deployment status: phone/tablet/desktop widths, short-height landscape, font loading, route restoration, catalogue filtering and empty results, all connection/device/role selectors, task playback, keyboard focus, reduced motion and excluded-path responses.
