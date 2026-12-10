import assert from 'node:assert/strict';
import test from 'node:test';
import * as api from '../github/index.js';

const methods = ["getRepositories","repositories","getRepository","getCommits","getBranches","getTags","getReleases","getContents","getUser","getIssues","issues","getIssue","createIssue","updateIssue","searchIssues","getComments","comments","getComment","createComment","updateComment","deleteComment","createRepository","updateRepository","getCommit","getBranch","getContributors","getLanguages","getReadme","putContents","deleteContents","getForks","createFork","getStargazers","starRepository","unstarRepository","getFollowers","getFollowing","getStarred","getUserOrganizations","getOrganization","getOrganizationRepositories","getAuthenticatedUserEmails","getIssueLabels","getLabels","createLabel","addIssueLabels","setIssueLabels","removeIssueLabel","getMilestones","getAssignees","lockIssue","unlockIssue","getRepositoryComments","getPullRequests","getPullRequest","createPullRequest","updatePullRequest","mergePullRequest","getPullRequestFiles","getPullRequestCommits","getPullRequestReviews","createPullRequestReview","getPullRequestReviewComments","createPullRequestReviewComment","requestPullRequestReviewers","getRelease","getLatestRelease","getReleaseByTag","createRelease","updateRelease","deleteRelease","getReleaseAssets","getWorkflows","getWorkflow","getWorkflowRuns","getRunsForWorkflow","getWorkflowRun","getWorkflowJobs","getWorkflowArtifacts","dispatchWorkflow","rerunWorkflow","cancelWorkflow","getIssueReactions","createIssueReaction","deleteIssueReaction","getCommentReactions","createCommentReaction","deleteCommentReaction","searchRepositories","searchUsers","searchCode","searchCommits","getRateLimit","renderMarkdown"];
test('all documented endpoints have standalone exports', () => {
  for (const name of methods) {
    assert.equal(typeof api[name], 'function', name);
  }
});

test('common resources use standard REST routes, verbs and request bodies', async () => {
  const calls = [];
  const github = api.createRequest({ fetch: async (url, opts) => {
    calls.push([url.pathname, opts.method, opts.body && JSON.parse(opts.body), url.search]);
    return Response.json({});
  } });
  await api.getBranch(github, 'o/r', 'feature/test');
  await api.putContents(github, 'o/r', 'docs/hello world.md', { message: 'update', content: 'YQ==' });
  await api.getPullRequestFiles(github, 'o/r', 2, { page: 3 });
  await api.mergePullRequest(github, 'o/r', 2, { merge_method: 'squash' });
  await api.getReleaseByTag(github, 'o/r', 'v1');
  await api.dispatchWorkflow(github, 'o/r', 'ci.yml', { ref: 'master' });
  await api.createCommentReaction(github, 'o/r', 9, { content: '+1' });
  await api.deleteIssueReaction(github, 'o/r', 1, 8);
  await api.searchRepositories(github, 'hello world');
  await api.starRepository(github, 'o/r');
  assert.deepEqual(calls, [
    ['/repos/o/r/branches/feature%2Ftest', 'GET', undefined, ''],
    ['/repos/o/r/contents/docs/hello%20world.md', 'PUT', { message: 'update', content: 'YQ==' }, ''],
    ['/repos/o/r/pulls/2/files', 'GET', undefined, '?page=3'],
    ['/repos/o/r/pulls/2/merge', 'PUT', { merge_method: 'squash' }, ''],
    ['/repos/o/r/releases/tags/v1', 'GET', undefined, ''],
    ['/repos/o/r/actions/workflows/ci.yml/dispatches', 'POST', { ref: 'master' }, ''],
    ['/repos/o/r/issues/comments/9/reactions', 'POST', { content: '+1' }, ''],
    ['/repos/o/r/issues/1/reactions/8', 'DELETE', undefined, ''],
    ['/search/repositories', 'GET', undefined, '?q=hello+world'],
    ['/user/starred/o/r', 'PUT', undefined, ''],
  ]);
});

test('Markdown renders text and media types can be requested without leaking headers into query', async () => {
  const github = api.createRequest({ fetch: async (url, opts) => {
    assert.equal(url.searchParams.has('headers'), false);
    if (url.pathname === '/markdown') {
      assert.deepEqual(JSON.parse(opts.body), { text: '# Hi', mode: 'gfm', context: 'o/r' });
      return new Response('<h1>Hi</h1>');
    }
    assert.equal(opts.headers.get('Accept'), 'application/vnd.github.html+json');
    return Response.json([]);
  } });
  assert.equal(await api.renderMarkdown(github, '# Hi', { mode: 'gfm', context: 'o/r' }), '<h1>Hi</h1>');
  await api.getComments(github, 'o/r', 1, { headers: { Accept: 'application/vnd.github.html+json' } });
});
