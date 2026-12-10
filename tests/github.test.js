import assert from 'node:assert/strict';
import test from 'node:test';
import { GitHubClient, GITHUB_API } from '../github/index.js';
import { GitHubClient as LegacyClient, GITHUB_API as legacyAPI } from '../integrations/github.js';
import { getComments } from '../github/comments.js';

test('legacy entry point exports the same client and API constant', () => {
  assert.equal(LegacyClient, GitHubClient);
  assert.equal(legacyAPI, GITHUB_API);
});

test('public issue and comments routes, query and cancellation', async () => {
  const calls = [];
  const signal = new AbortController().signal;
  const client = new GitHubClient({ fetch: async (url, options) => {
    calls.push({ url, options });
    return Response.json([]);
  } });
  await client.getIssue('owner/repo', 12, { signal });
  await getComments(client, 'owner/repo', 12, { page: 2, per_page: 30, signal });
  await client.searchIssues('repo:owner/repo is:issue in:title "hello world"');
  assert.equal(calls[0].url.pathname, '/repos/owner/repo/issues/12');
  assert.equal(calls[1].url.pathname, '/repos/owner/repo/issues/12/comments');
  assert.equal(calls[1].url.searchParams.get('page'), '2');
  assert.equal(calls[1].options.signal, signal);
  assert.equal(calls[1].options.headers.has('Authorization'), false);
  assert.equal(calls[2].url.searchParams.get('q'), 'repo:owner/repo is:issue in:title "hello world"');
});

test('comments iterator reads successive pages', async () => {
  const pages = [];
  const client = new GitHubClient({ fetch: async url => {
    const page = Number(url.searchParams.get('page'));
    pages.push(page);
    return Response.json(page === 1 ? [{ id: 1 }, { id: 2 }] : [{ id: 3 }]);
  } });
  const ids = [];
  for await (const item of client.comments('owner/repo', 1, { perPage: 2 })) ids.push(item.id);
  assert.deepEqual(ids, [1, 2, 3]);
  assert.deepEqual(pages, [1, 2]);
});

test('issue and comment mutations use the correct routes and payloads', async () => {
  const calls = [];
  const client = new GitHubClient({ token: 'test-token', fetch: async (url, options) => {
    calls.push([url.pathname, options.method, options.body && JSON.parse(options.body), options.headers.get('Authorization')]);
    return options.method === 'DELETE' ? new Response(null, { status: 204 }) : Response.json({});
  } });
  await client.createIssue('owner/repo', { title: 'Hello' });
  await client.updateIssue('owner/repo', 1, { state: 'closed' });
  await client.createComment('owner/repo', 1, 'Hi');
  await client.updateComment('owner/repo', 23, 'Updated');
  assert.equal(await client.deleteComment('owner/repo', 23), null);
  assert.deepEqual(calls.map(call => call.slice(0, 3)), [
    ['/repos/owner/repo/issues', 'POST', { title: 'Hello' }],
    ['/repos/owner/repo/issues/1', 'PATCH', { state: 'closed' }],
    ['/repos/owner/repo/issues/1/comments', 'POST', { body: 'Hi' }],
    ['/repos/owner/repo/issues/comments/23', 'PATCH', { body: 'Updated' }],
    ['/repos/owner/repo/issues/comments/23', 'DELETE', undefined],
  ]);
  assert.ok(calls.every(call => call[3] === 'Bearer test-token'));
});

test('rejects cross-origin requests and invalid identifiers', async () => {
  const client = new GitHubClient({ fetch: () => assert.fail('unexpected fetch') });
  await assert.rejects(client.request('https://example.com/'), TypeError);
  assert.throws(() => client.getIssue('owner/repo', 0), TypeError);
  assert.throws(() => client.getComment('owner/repo', '../1'), TypeError);
});
