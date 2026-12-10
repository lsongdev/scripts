import test from 'node:test';
import assert from 'node:assert/strict';
import { issueTerm, resolveIssue } from '../elements/github-issue.js';

test('page key modes and literal overrides', () => {
  const doc = { location: new URL('https://example.com/posts/a?q=1#comments'), title: 'Hello' };
  assert.equal(issueTerm('pathname', doc), '/posts/a');
  assert.equal(issueTerm('url', doc), 'https://example.com/posts/a?q=1');
  assert.equal(issueTerm('title', doc), 'Hello');
  assert.equal(issueTerm('stable-key', doc), 'stable-key');
});

test('issue lookup requires exact title and rejects ambiguous results', async () => {
  const request = async (path, options) => {
    assert.equal(path, '/search/issues');
    assert.equal(options.query.q, 'repo:owner/repo is:issue in:title "/posts/a"');
    return { total_count: 2, items: [{ number: 2, title: '/posts/ab' }, { number: 3, title: '/posts/a' }] };
  };
  assert.equal(await resolveIssue(request, 'owner/repo', '/posts/a'), 3);
  assert.equal(await resolveIssue(async () => ({ items: [], total_count: 0 }), 'owner/repo', 'missing'), null);
  await assert.rejects(resolveIssue(async () => ({ items: [{ title: 'x', number: 1 }, { title: 'x', number: 2 }], total_count: 2 }), 'owner/repo', 'x'), /Multiple/);
});
