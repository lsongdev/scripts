import { searchIssues } from '../github/issues.js';

/** Resolve the configured page key. No URL decoding or path normalization. */
export function issueTerm(term = 'pathname', document = globalThis.document) {
  if (term === 'pathname') return document.location.pathname;
  if (term === 'url') {
    const url = new URL(document.location.href);
    url.hash = '';
    return url.href;
  }
  if (term === 'title') return document.title;
  return term;
}

/** Resolve an exact issue title from GitHub search candidates. */
export async function resolveIssue(request, repo, term, { signal } = {}) {
  if (!term || /[\r\n]/.test(term)) throw new TypeError('Invalid issue term.');
  const phrase = '"' + term.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
  const query = 'repo:' + repo + ' is:issue in:title ' + phrase;
  let matches = [];
  for (let page = 1; page <= 10; page++) {
    const result = await searchIssues(request, query, { signal, page, per_page: 100 });
    if (!Array.isArray(result.items)) throw new TypeError('Invalid GitHub search response.');
    if (result.incomplete_results) throw new Error('GitHub search is incomplete. Please retry.');
    matches.push(...result.items.filter(issue => !issue.pull_request && issue.title === term));
    if (matches.length > 1) throw new Error('Multiple Issues match this page. Specify an issue number.');
    if (result.items.length < 100 || page * 100 >= result.total_count) break;
    if (page === 10) throw new Error('Too many search results. Specify an issue number.');
  }
  return matches[0]?.number ?? null;
}
