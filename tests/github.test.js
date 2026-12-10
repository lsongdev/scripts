import assert from 'node:assert/strict';
import test from 'node:test';
import * as api from '../github/index.js';
import { createRequest, GITHUB_API } from '../github/client.js';
import { GitHubClient as LegacyClient, GITHUB_API as legacyAPI } from '../integrations/github.js';
import { getComments } from '../github/comments.js';

test('legacy adapter preserves the original API without exporting a new client class', async () => {
  assert.equal(legacyAPI, GITHUB_API);
  assert.equal(api.GitHubClient, undefined);
  assert.equal(api.GitHubTransport, undefined);
  const calls = [];
  const legacy = new LegacyClient({ fetch: async (url, options) => {
    calls.push([url.pathname, options.method, options.headers.get('Authorization')]);
    return Response.json([]);
  } });
  await legacy.getRepositories('owner');
  await legacy.getCommits('owner/repo');
  await legacy.getIssues('owner/repo');
  legacy.token = 'updated';
  await legacy.createIssue('owner/repo', { title: 'Test' });
  assert.deepEqual(calls, [
    ['/users/owner/repos', 'GET', null],
    ['/repos/owner/repo/commits', 'GET', null],
    ['/repos/owner/repo/issues', 'GET', null],
    ['/repos/owner/repo/issues', 'POST', 'Bearer updated'],
  ]);
});

test('public issue and comments routes, query and cancellation', async () => {
  const calls = [];
  const signal = new AbortController().signal;
  const client = createRequest({ fetch: async (url, options) => {
    calls.push({ url, options });
    return Response.json([]);
  } });
  await api.getIssue(client, 'owner/repo', 12, { signal });
  await getComments(client, 'owner/repo', 12, { page: 2, per_page: 30, signal });
  await api.searchIssues(client, 'repo:owner/repo is:issue in:title "hello world"');
  assert.equal(calls[0].url.pathname, '/repos/owner/repo/issues/12');
  assert.equal(calls[1].url.pathname, '/repos/owner/repo/issues/12/comments');
  assert.equal(calls[1].url.searchParams.get('page'), '2');
  assert.equal(calls[1].options.signal, signal);
  assert.equal(calls[1].options.headers.has('Authorization'), false);
  assert.equal(calls[2].url.searchParams.get('q'), 'repo:owner/repo is:issue in:title "hello world"');
});

test('comments iterator reads successive pages', async () => {
  const pages = [];
  const client = createRequest({ fetch: async url => {
    const page = Number(url.searchParams.get('page'));
    pages.push(page);
    return Response.json(page === 1 ? [{ id: 1 }, { id: 2 }] : [{ id: 3 }]);
  } });
  const ids = [];
  for await (const item of api.comments(client, 'owner/repo', 1, { perPage: 2 })) ids.push(item.id);
  assert.deepEqual(ids, [1, 2, 3]);
  assert.deepEqual(pages, [1, 2]);
});

test('issue and comment mutations use the correct routes and payloads', async () => {
  const calls = [];
  const client = createRequest({ token: 'test-token', fetch: async (url, options) => {
    calls.push([url.pathname, options.method, options.body && JSON.parse(options.body), options.headers.get('Authorization')]);
    return options.method === 'DELETE' ? new Response(null, { status: 204 }) : Response.json({});
  } });
  await api.createIssue(client, 'owner/repo', { title: 'Hello' });
  await api.updateIssue(client, 'owner/repo', 1, { state: 'closed' });
  await api.createComment(client, 'owner/repo', 1, 'Hi');
  await api.updateComment(client, 'owner/repo', 23, 'Updated');
  assert.equal(await api.deleteComment(client, 'owner/repo', 23), null);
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
  const client = createRequest({ fetch: () => assert.fail('unexpected fetch') });
  await assert.rejects(client('https://example.com/'), TypeError);
  assert.throws(() => api.getIssue(client, 'owner/repo', 0), TypeError);
  assert.throws(() => api.getComment(client, 'owner/repo', '../1'), TypeError);
});
