// Pure attribution-check logic for pull requests. Zero dependencies.
//
// This file is the single source of truth. scripts/sync-workflow.mjs inlines it
// (with `export` keywords stripped) together with scripts/pr-attribution-step.js
// into .github/workflows/repo-hygiene.yml, and the test suite verifies the
// inlined copy is up to date.

const BLOCKED_PATTERNS = [
  { pattern: /generated\s+(with|by)\s+(\[)?claude/i, label: 'a "Generated with/by Claude" footer' },
  { pattern: /claude\.ai\/code/i, label: 'a claude.ai/code link' },
  { pattern: /claude\.com\/claude-code/i, label: 'a claude.com/claude-code link' },
  { pattern: /^\s*claude-session\s*:/im, label: 'a Claude-Session trailer' },
];

function normalizeTrailerValue(value) {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

function extractCoAuthors(text) {
  const found = [];
  for (const match of String(text ?? '').matchAll(/^\s*co-authored-by\s*:\s*(.+)$/gim)) {
    const value = match[1].trim();
    if (value) {
      found.push({ key: normalizeTrailerValue(value), line: match[0].trim().replace(/\s+/g, ' ') });
    }
  }
  return found;
}

export function checkAttribution({ prBody, commits }) {
  const body = String(prBody ?? '');
  const commitList = Array.isArray(commits) ? commits : [];
  const errors = [];

  const sources = [
    { where: 'the PR description', text: body },
    ...commitList.map((c) => ({ where: `commit ${String(c.sha ?? '').slice(0, 12)}`, text: String(c.message ?? '') })),
  ];
  for (const { where, text } of sources) {
    for (const { pattern, label } of BLOCKED_PATTERNS) {
      const match = text.match(pattern);
      if (match) {
        errors.push(`Found ${label} in ${where}: "${match[0].trim()}". Remove it (see AGENTS.md).`);
      }
    }
  }

  // Unique Co-authored-by trailers across all commits, first spelling wins.
  const commitCoAuthors = new Map();
  for (const c of commitList) {
    for (const { key, line } of extractCoAuthors(c.message)) {
      if (!commitCoAuthors.has(key)) commitCoAuthors.set(key, line);
    }
  }

  if (commitCoAuthors.size > 0) {
    const bodyKeys = new Set(extractCoAuthors(body).map((t) => t.key));
    const missing = [...commitCoAuthors].filter(([key]) => !bodyKeys.has(key)).map(([, line]) => line);
    if (missing.length > 0) {
      errors.push(
        'The commits carry Co-authored-by trailers that are missing from the PR description. ' +
          'Add these line(s) to the PR description:\n' +
          missing.join('\n'),
      );
    }
  }

  return { ok: errors.length === 0, errors };
}
