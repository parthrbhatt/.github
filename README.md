# .github

Shared, reusable GitHub Actions workflows for the maintainer's repositories.
This repository is public, so any repository can call these workflows.

## `repo-hygiene.yml`

A reusable workflow (`on: workflow_call`) with two jobs:

| Job | What it checks |
| --- | --- |
| `pr-attribution` | The PR description and every commit message in the PR. Fails on AI tool footers and session links, and on `Co-authored-by` trailers that are in the commits but missing from the PR description. Skipped (with a notice) outside pull request events. |
| `agents-md` | A non-empty `AGENTS.md` exists at the repository root. Runs on every event. |

The attribution check is fully inline (`actions/github-script`), so the
calling repository doesn't need to check out this repo. It needs no dependencies.

### Usage

Add `.github/workflows/repo-hygiene.yml` to your repository:

```yaml
name: Repo hygiene
on:
  pull_request:
    types: [opened, edited, synchronize, reopened]
permissions:
  contents: read
  pull-requests: read
jobs:
  repo-hygiene:
    uses: parthrbhatt/.github/.github/workflows/repo-hygiene.yml@v1
```

Include the `edited` type so that the check re-runs after you fix the PR
description. To pass inputs, add a `with:` block, e.g. `with: { require_agents_md: false }`.

### Inputs

| Input | Type | Default | Description |
| --- | --- | --- | --- |
| `check_attribution` | boolean | `true` | Run the `pr-attribution` job. |
| `require_agents_md` | boolean | `true` | Run the `agents-md` job. |

### Blocked patterns

These patterns fail the check when found in the PR description or in any commit
message. The error names the source: "the PR description" or "commit `<sha>`".

- `generated with/by Claude` footers (`/generated\s+(with|by)\s+(\[)?claude/i`)
- `claude.ai/code` links
- `claude.com/claude-code` links
- `Claude-Session:` trailers

### The Co-authored-by check

- Collects every unique `Co-authored-by:` trailer from the PR's commits. Comparison
  ignores case and extra whitespace.
- If at least one commit has a trailer, every unique trailer must also appear in
  the PR description. Otherwise the check fails and prints the exact missing
  `Co-authored-by:` line(s), ready to paste into the PR description.
- If no commit has a trailer (a fully human PR), the PR description doesn't need one.
- All problems are reported together.

This keeps attribution intact under squash merging, where GitHub can build the
final commit message from the PR description.

**Known limitation:** an AI-assisted commit with no trailer and no footer looks
exactly like a human commit, so the check can't detect it. The check enforces
consistency. It does not detect AI use.

### Recommended repository settings

- **Squash merge:** set the default commit message to **"Pull request title and
  description"** so the `Co-authored-by` trailers in the PR description end up in
  the merged commit.
- **Required checks:** in branch protection or rulesets, make the `repo-hygiene`
  jobs (`PR attribution`, `AGENTS.md present`) required status checks.

## Development

```sh
node --test                          # run tests
node scripts/sync-workflow.mjs       # re-inline the script into the workflow
node scripts/sync-workflow.mjs --check
```

`scripts/pr-attribution.mjs` holds the pure, tested `checkAttribution()` function.
`scripts/pr-attribution-step.js` is the github-script runner. `sync-workflow.mjs`
inlines both into `repo-hygiene.yml` and strips the `export` keywords. The tests
check that the inlined copy matches the sources, then run the inlined script
with mocked `github`, `context` and `core` objects.

## License

[MIT](LICENSE)
