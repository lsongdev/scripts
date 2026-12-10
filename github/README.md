# GitHub REST API

Native ESM, no runtime dependencies, no automatic authentication or global state.

```js
import { GitHubClient } from './index.js';

const github = new GitHubClient();
const issue = await github.getIssue('owner/repo', 1);
for await (const comment of github.comments('owner/repo', issue.number)) {
  console.log(comment.body);
}
```

Resource functions may also be imported individually and called with a
`GitHubTransport` or `GitHubClient` as their first argument.

## API inventory

- `repositories.js`: `getRepositories`, `repositories`, `getRepository`, `getCommits`, `getBranches`, `getTags`, `getReleases`, `getContents`, `createRepository`, `updateRepository`, `getCommit`, `getBranch`, `getContributors`, `getLanguages`, `getReadme`, `putContents`, `deleteContents`, `getForks`, `createFork`, `getStargazers`, `starRepository`, `unstarRepository`.
- `users.js`: `getUser`, `getFollowers`, `getFollowing`, `getStarred`, `getUserOrganizations`, `getOrganization`, `getOrganizationRepositories`, `getAuthenticatedUserEmails`.
- `issues.js`: `getIssues`, `issues`, `getIssue`, `createIssue`, `updateIssue`, `searchIssues`, `getIssueLabels`, `getLabels`, `createLabel`, `addIssueLabels`, `setIssueLabels`, `removeIssueLabel`, `getMilestones`, `getAssignees`, `lockIssue`, `unlockIssue`.
- `comments.js`: `getComments`, `comments`, `getComment`, `createComment`, `updateComment`, `deleteComment`, `getRepositoryComments`.
- `pulls.js`: `getPullRequests`, `getPullRequest`, `createPullRequest`, `updatePullRequest`, `mergePullRequest`, `getPullRequestFiles`, `getPullRequestCommits`, `getPullRequestReviews`, `createPullRequestReview`, `getPullRequestReviewComments`, `createPullRequestReviewComment`, `requestPullRequestReviewers`.
- `releases.js`: `getRelease`, `getLatestRelease`, `getReleaseByTag`, `createRelease`, `updateRelease`, `deleteRelease`, `getReleaseAssets`.
- `actions.js`: `getWorkflows`, `getWorkflow`, `getWorkflowRuns`, `getRunsForWorkflow`, `getWorkflowRun`, `getWorkflowJobs`, `getWorkflowArtifacts`, `dispatchWorkflow`, `rerunWorkflow`, `cancelWorkflow`.
- `reactions.js`: `getIssueReactions`, `createIssueReaction`, `deleteIssueReaction`, `getCommentReactions`, `createCommentReaction`, `deleteCommentReaction`.
- `search.js`: `searchRepositories`, `searchUsers`, `searchCode`, `searchCommits`.
- `meta.js`: `getRateLimit`, `renderMarkdown`.
- `client.js`: request transport, path validation, pagination helpers.

List calls accept REST query keys, optional headers, responseType and AbortSignal. Async iterators
fetch successive pages (perPage defaults to 100). Issue listing can include
pull requests, and search results use GitHub's standard search response shape.

Public resources can be read without credentials subject to GitHub's rate
limits. Writing requires an appropriately authorized token, supplied by the
caller; do not embed secrets in public web pages. OAuth, UI and automatic
Issue creation policies are outside this layer. Not an exhaustive REST SDK:
additional endpoint groups can be added as separate modules. Use request()
for endpoints not yet wrapped.

The former integrations/github.js entry point remains compatible.

The common REST surface is deliberately selective. GraphQL, OAuth, organization administration, billing, Git object plumbing, and binary release uploads remain outside the current wrappers. See https://docs.github.com/en/rest for endpoint-specific permissions and parameters.
