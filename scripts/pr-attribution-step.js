// Runner for the actions/github-script step. Uses the injected `github`,
// `context` and `core` objects; `checkAttribution` is defined above it in the
// inlined workflow script (copied from scripts/pr-attribution.mjs).
const pr = context.payload.pull_request;
if (!pr) {
  core.notice(`pr-attribution: not a pull_request event (${context.eventName}); skipping attribution check.`);
} else {
  const { owner, repo } = context.repo;
  const commits = await github.paginate(github.rest.pulls.listCommits, {
    owner,
    repo,
    pull_number: pr.number,
    per_page: 100,
  });
  const result = checkAttribution({
    prBody: pr.body,
    commits: commits.map((c) => ({ sha: c.sha, message: c.commit.message })),
  });
  if (result.ok) {
    core.info(`pr-attribution: checked PR description and ${commits.length} commit(s); all good.`);
  } else {
    for (const error of result.errors) core.error(error);
    core.setFailed(`pr-attribution: ${result.errors.length} problem(s) found:\n\n${result.errors.join('\n\n')}`);
  }
}
