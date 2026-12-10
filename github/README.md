# GitHub REST API

Native ESM, no runtime dependencies, no automatic authentication or global state.

```js
import { createRequest } from './client.js';
import { getIssue } from './issues.js';
import { comments } from './comments.js';

const request = createRequest();
const issue = await getIssue(request, 'owner/repo', 1);
for await (const comment of comments(request, 'owner/repo', issue.number)) {
  console.log(comment.body);
}
```

Each endpoint is a named function accepting a request function as its first
argument. Create a request function once per API/token configuration and
share it across resource modules. Direct imports load only the required
modules. The optional index.js only re-exports the public functions.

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
- `client.js`: `createRequest`, `GITHUB_API` (HTTP, authentication and responses).
- `paths.js`: internal path encoding and validation.
- `pagination.js`: internal list and pagination helpers.

List calls accept REST query keys, optional headers, responseType and AbortSignal. Async iterators
fetch successive pages (perPage defaults to 100). Issue listing can include
pull requests, and search results use GitHub's standard search response shape.

Public resources can be read without credentials subject to GitHub's rate
limits. Writing requires an appropriately authorized token, supplied by the
caller; do not embed secrets in public web pages. OAuth, UI and automatic
Issue creation policies are outside this layer. Not an exhaustive REST SDK:
additional endpoint groups can be added as separate modules. Use request()
for endpoints not yet wrapped.

The original five resource methods and request method remain available through the legacy integrations/github.js adapter. The new github/ API intentionally does not export a class or duplicate resource methods.

The common REST surface is deliberately selective. GraphQL, OAuth, organization administration, billing, Git object plumbing, and binary release uploads remain outside the current wrappers. See https://docs.github.com/en/rest for endpoint-specific permissions and parameters.

## Read-only Web Component

```html
<script type="module">
  import { defineGitHubComments } from '../elements/github-comments.js';
  defineGitHubComments();
</script>
<github-comments repo="utterance/utterances" issue="1" page-size="20"></github-comments>
```

See [the live-data example](../examples/github/index.html). The component
reads public Issue comments using GitHub's HTML media type, renders a
restricted HTML tree, and loads more on demand. It supports explicit Issue numbers and optional page matching, but not OAuth. The component can be styled
with CSS custom properties and shadow parts; registration is explicit.

When `issue` is omitted, the component searches for an exact Issue title
using `issue-term` (default `pathname`, also `url`, `title`, or a literal
key). An explicit issue number bypasses search. A caller may replace the
`issueResolver(request, repo, term, { signal })` function, returning a
positive Issue number or null, then call reload(). No caching or automatic
Issue creation is performed. The URL mode excludes the fragment.

Comments use relative time with the exact date in a tooltip. The full-width
Load more button also serves as the automatic loading target. Set the
`manual` attribute to disable automatic loading.
