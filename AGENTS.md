# AGENTS.md

Guidelines for contributors and coding agents working in this repository.

## Principles

- Keep checks minimal and zero-dependency: plain Node.js (22+) and GitHub Actions only, no npm packages.
- Keep everything public-safe. This repository is public: don't reference private repositories, internal tools, personal details or private links.
- One change per PR.

## Workflow

- Run `node --test` locally before opening a PR.
- If you edit `scripts/pr-attribution.mjs` or `scripts/pr-attribution-step.js`, run
  `node scripts/sync-workflow.mjs` and commit the regenerated
  `.github/workflows/repo-hygiene.yml`. CI fails if they drift.
- Don't hand-edit the code between the `BEGIN`/`END pr-attribution script` markers in the workflow.

## Attribution

- The human contributor authors the commits. AI-assisted commits carry a
  `Co-authored-by:` trailer, e.g. `Co-authored-by: Claude <noreply@anthropic.com>`.
- The PR description must include the same `Co-authored-by:` trailer(s) as the commits.
- Don't add "Generated with ..." footers or AI session links to commits or PR descriptions.
