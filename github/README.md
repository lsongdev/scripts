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

- client.js: HTTP transport, common resource paths, pagination.
- repositories.js: repositories, commits, branches, tags, releases, contents.
- users.js: public user or authenticated user.
- issues.js: list, search, read, create, update.
- comments.js: list, read, create, update, delete issue comments.

List calls accept REST query keys and an optional AbortSignal. Async iterators
fetch successive pages (perPage defaults to 100). Issue listing can include
pull requests, and search results use GitHub's standard search response shape.

Public resources can be read without credentials subject to GitHub's rate
limits. Writing requires an appropriately authorized token, supplied by the
caller; do not embed secrets in public web pages. OAuth, UI and automatic
Issue creation policies are outside this layer. Not an exhaustive REST SDK:
additional endpoint groups can be added as separate modules. Use request()
for endpoints not yet wrapped.

The former integrations/github.js entry point remains compatible.
