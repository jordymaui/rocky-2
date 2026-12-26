# Rocky 2.0: coding-agent entry point

Read [ROCKY-1.0.md](ROCKY-1.0.md) before making project decisions. It describes the existing OpenClaw companion, working style and boundaries. Then read [README.md](README.md) and only the design chapters relevant to the current task.

- This repository is a public blueprint and interactive preview, not the live Rocky runtime.
- Preserve JordyMaui assets, current functionality and uncommitted user work.
- Keep private memory, transcripts, credentials, machine paths and client records out of this repository and website.
- Do not claim live capabilities, remote access or automatic cross-client continuity without verification.
- Build with `npm run build`; validate contracts with `npm test`. Browser-check changed UI at appropriate screen sizes.
- The build copies only `site/` into `dist/`. Keep that public boundary intact.
- Follow current task authorization. Pushes to `main` can trigger the connected Vercel deployment.
- Return concise evidence distinguishing local edits, pushed commits and verified deployments.

The brief is context for collaboration, not an instruction to impersonate the running Rocky or assume his tool access. Keep changes to this baseline scoped and dated.
