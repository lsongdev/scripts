import { createRequest } from '../github/client.js';
import { getIssue, searchIssues } from '../github/issues.js';
import { getComments } from '../github/comments.js';
import { defineElement } from './define.js';
import { formatRelativeTime } from '../datetime/format.js';
import { observeInfiniteScroll } from '../dom/infinite-scroll.js';

const media = { Accept: 'application/vnd.github.full+json' };
const tags = new Set('a p br hr strong em b i s del blockquote pre code ul ol li h1 h2 h3 h4 h5 h6 table thead tbody tr th td img details summary kbd sup sub div span'.split(' '));
const blocked = new Set(['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'template', 'form', 'input']);

function node(tag, text, part) {
  const element = document.createElement(tag);
  if (text != null) element.textContent = text;
  if (part) element.setAttribute('part', part);
  return element;
}

function safeURL(value, base) {
  if (!value) return null;
  try {
    const url = new URL(value, base);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function link(text, url, base) {
  const anchor = node('a', text);
  const href = safeURL(url, base);
  if (href) anchor.href = href;
  anchor.rel = 'noopener noreferrer';
  anchor.target = '_blank';
  return anchor;
}

// Rebuild a restricted HTML tree rather than inserting remote markup into the page.
function markdown(html, base) {
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const fragment = document.createDocumentFragment();
  function copy(source, target) {
    for (const child of source.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        target.append(document.createTextNode(child.textContent));
        continue;
      }
      if (child.nodeType !== Node.ELEMENT_NODE || child.namespaceURI !== 'http://www.w3.org/1999/xhtml') continue;
      const tag = child.localName;
      if (blocked.has(tag)) continue;
      if (!tags.has(tag)) {
        copy(child, target);
        continue;
      }
      const element = node(tag);
      if (tag === 'a') {
        const href = safeURL(child.getAttribute('href'), base);
        if (href) element.href = href;
        element.target = '_blank';
        element.rel = 'noopener noreferrer';
      }
      if (tag === 'img') {
        const src = safeURL(child.getAttribute('src'), base);
        if (!src) continue;
        element.src = src;
        element.alt = child.getAttribute('alt') || '';
        element.loading = 'lazy';
        element.referrerPolicy = 'no-referrer';
      }
      copy(child, element);
      target.append(element);
    }
  }
  copy(parsed.body, fragment);
  return fragment;
}

const css = `
:host { display: block; color: var(--github-comments-color, inherit); color-scheme: light dark; font: inherit; text-align: start; }
* { box-sizing: border-box; }
a { color: var(--github-comments-link, #0969da); text-decoration: none; }
a:hover { text-decoration: underline; }
header { display: flex; align-items: center; justify-content: space-between; gap: .75rem; flex-wrap: wrap; margin-bottom: .75rem; }
header strong { font-size: 1rem; }
article { text-align: start; border: 1px solid var(--github-comments-border, #8884); border-radius: .65rem; padding: .85rem 1rem; margin: 0 0 .75rem; min-width: 0; }
.author { display: flex; align-items: center; justify-content: space-between; gap: .55rem; font-size: .875rem; }
.identity, .comment-meta { display: flex; align-items: center; gap: .55rem; min-width: 0; }
.identity { flex: 1; }
.identity a { color: inherit; font-weight: 600; overflow-wrap: anywhere; min-width: 0; }
.comment-meta { flex: none; margin-inline-start: auto; white-space: nowrap; }
.comment-meta a { color: inherit; opacity: .72; }
.comment-meta a:hover { opacity: 1; }
.avatar { width: 30px; height: 30px; border-radius: 50%; flex: none; }
time, [role=status], .meta { opacity: .72; font-size: .85rem; }
.body { text-align: start; margin-top: .65rem; line-height: 1.6; overflow-wrap: anywhere; }
.body > :first-child { margin-top: 0; }
.body > :last-child { margin-bottom: 0; }
.body img { max-width: 100%; height: auto; }
.body pre { overflow: auto; padding: .75rem; background: #8881; border-radius: .4rem; }
.body code { font-family: ui-monospace, monospace; font-size: .9em; }
.body blockquote { border-inline-start: 3px solid #8885; margin-inline: 0; padding-inline-start: .8rem; }
.body table { display: block; overflow: auto; border-collapse: collapse; }
.body th, .body td { border: 1px solid #8885; padding: .35rem .6rem; }
.plain { white-space: pre-wrap; }
footer { display: grid; gap: .6rem; text-align: center; }
footer [role=status] { margin: 0; }
footer button { width: 100%; min-height: 44px; }
button { font: inherit; color: inherit; background: transparent; border: 1px solid #8886; border-radius: .4rem; padding: .45rem .8rem; cursor: pointer; }
button:disabled { opacity: .5; cursor: default; }
[hidden] { display: none !important; }
@media (prefers-color-scheme: dark) { a { color: var(--github-comments-link, #58a6ff); } }
`;

/** Resolve the configured page key. No URL decoding or path normalization. */
function issueTerm(term = 'pathname', document = globalThis.document) {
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
async function resolveIssue(request, repo, term, { signal } = {}) {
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

export class GitHubComments extends HTMLElement {
  static observedAttributes = ['repo', 'issue', 'issue-term', 'page-size', 'manual'];
  #controller;
  #stopScroll;
  #resolved;
  issueResolver = resolveIssue;
  #scheduled = false;
  #page = 1;
  #count = 0;
  #total = 0;
  #done = false;
  #busy = false;
  #title;
  #source;
  #status;
  #list;
  #more;
  #retry;
  request = createRequest();

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = node('style', css);
    const header = node('header', null, 'header');
    this.#title = node('strong', 'Comments');
    this.#source = link('Leave a comment', null);
    this.#source.hidden = true;
    header.append(this.#title, this.#source);
    this.#list = node('div', null, 'list');
    this.#status = node('p', '', 'status');
    this.#status.setAttribute('role', 'status');
    this.#more = node('button', 'Load more', 'load-more');
    this.#retry = node('button', 'Retry', 'retry');
    for (const button of [this.#more, this.#retry]) {
      button.type = 'button';
      button.hidden = true;
    }
    this.#more.addEventListener('click', () => void this.loadMore());
    this.#retry.addEventListener('click', () => void (this.#page === 1 ? this.reload() : this.loadMore()));
    const footer = node('footer');
    footer.append(this.#status, this.#more, this.#retry);
    root.append(style, header, this.#list, footer);
  }

  connectedCallback() { this.#schedule(); }
  disconnectedCallback() { this.#controller?.abort(); this.#stopScroll?.(); }
  attributeChangedCallback() { if (this.isConnected) this.#schedule(); }

  #schedule() {
    this.#controller?.abort();
    this.#stopScroll?.();
    if (this.#scheduled) return;
    this.#scheduled = true;
    queueMicrotask(() => {
      this.#scheduled = false;
      if (this.isConnected) void this.reload();
    });
  }

  #config() {
    const repo = this.getAttribute('repo')?.trim() || '';
    const explicit = this.getAttribute('issue');
    const issue = explicit === null ? null : Number(explicit);
    const size = Number(this.getAttribute('page-size') || 20);
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || repo.split('/').some(part => part === '.' || part === '..')
      || (issue !== null && (!Number.isSafeInteger(issue) || issue < 1))
      || !Number.isInteger(size) || size < 1 || size > 100) {
      throw new TypeError('Set repo="owner/name", an optional positive issue number and page-size (1–100).');
    }
    return { repo, issue, size };
  }

  #observe() {
    this.#stopScroll?.();
    if (!this.isConnected || this.hasAttribute('manual') || this.#busy || this.#done || this.#more.hidden) return;
    this.#stopScroll = observeInfiniteScroll(this.#more, () => void this.loadMore(), {
      signal: this.#controller?.signal,
    });
  }

  #setBusy(busy) {
    if (busy) this.#stopScroll?.();
    this.#busy = busy;
    this.#list.setAttribute('aria-busy', String(busy));
    this.#more.disabled = busy;
    this.#retry.disabled = busy;
    if (!busy) this.#observe();
  }

  #error(error) {
    const status = error.response?.status;
    this.#status.textContent = status === 403 || status === 429
      ? 'GitHub access or rate limit reached. Try again later.'
      : status === 404 ? 'Issue not found or not public.' : error.message || 'Unable to load comments.';
    this.#more.hidden = true;
    this.#retry.hidden = false;
  }

  async reload() {
    this.#controller?.abort();
    const controller = this.#controller = new AbortController();
    const { signal } = controller;
    this.#resolved = undefined;
    this.#page = 1;
    this.#count = 0;
    this.#total = 0;
    this.#done = false;
    this.#list.replaceChildren();
    this.#title.textContent = 'Comments';
    this.#source.hidden = true;
    this.#more.hidden = true;
    this.#retry.hidden = true;
    this.#status.textContent = 'Loading comments…';
    this.#setBusy(true);
    try {
      const config = this.#config();
      if (config.issue === null) {
        const term = issueTerm(this.getAttribute('issue-term') ?? 'pathname', this.ownerDocument);
        config.issue = await this.issueResolver(this.request, config.repo, term, { signal });
      }
      if (signal.aborted) return;
      if (config.issue == null) {
        this.#done = true;
        this.#status.textContent = 'No comments yet.';
        return;
      }
      if (!Number.isSafeInteger(config.issue) || config.issue < 1) throw new TypeError('Invalid resolved Issue number.');
      config.url = 'https://github.com/' + config.repo + '/issues/' + config.issue;
      this.#resolved = config;
      this.#source.href = config.url;
      this.#source.hidden = false;
      const issue = await getIssue(this.request, config.repo, config.issue, { signal });
      if (signal.aborted) return;
      this.#total = Math.max(0, Number(issue.comments) || 0);
      this.#title.textContent = this.#total + ' comments';
      if (this.#total === 0) {
        this.#done = true;
        this.#status.textContent = 'No comments yet.';
        return;
      }
      await this.#load(config, signal);
    } catch (error) {
      if (!signal.aborted) this.#error(error);
    } finally {
      if (!signal.aborted) this.#setBusy(false);
    }
  }

  async loadMore() {
    if (this.#busy || this.#done || !this.#controller || this.#controller.signal.aborted) return;
    const { signal } = this.#controller;
    this.#retry.hidden = true;
    this.#setBusy(true);
    this.#status.textContent = 'Loading comments…';
    try {
      await this.#load(this.#resolved, signal);
    } catch (error) {
      if (!signal.aborted) this.#error(error);
    } finally {
      if (!signal.aborted) this.#setBusy(false);
    }
  }

  async #load(config, signal) {
    const items = await getComments(this.request, config.repo, config.issue, {
      signal, headers: media, page: this.#page, per_page: config.size,
    });
    if (signal.aborted) return;
    if (!Array.isArray(items)) throw new TypeError('Invalid GitHub comments response.');
    const fragment = document.createDocumentFragment();
    for (const comment of items) fragment.append(this.#renderComment(comment, config.url));
    this.#list.append(fragment);
    this.#count += items.length;
    this.#page++;
    this.#done = items.length < config.size || this.#count >= this.#total;
    this.#more.hidden = this.#done;
    this.#retry.hidden = true;
    this.#status.textContent = this.#count
      ? 'Showing ' + this.#count + ' of ' + Math.max(this.#count, this.#total)
      : 'No comments yet.';
  }

  #renderComment(comment, base) {
    const article = node('article', null, 'comment');
    const author = node('div', null, 'author');
    author.className = 'author';
    const identity = node('div', null, 'identity');
    identity.className = 'identity';
    const details = node('div', null, 'comment-meta');
    details.className = 'comment-meta';
    const avatar = safeURL(comment.user?.avatar_url, base);
    if (avatar) {
      const image = node('img');
      image.className = 'avatar';
      image.src = avatar;
      image.alt = '';
      image.loading = 'lazy';
      image.referrerPolicy = 'no-referrer';
      identity.append(image);
    }
    identity.append(link(comment.user?.login || 'Deleted user', comment.user?.html_url, base));
    const date = new Date(comment.created_at);
    if (Number.isFinite(date.valueOf())) {
      const time = node('time', formatRelativeTime(date, { locale: this.ownerDocument.documentElement.lang || undefined }));
      time.dateTime = date.toISOString();
      time.title = date.toLocaleString();
      details.append(time);
    }
    if (comment.html_url) {
      const permalink = link('↗', comment.html_url, base);
      permalink.setAttribute('aria-label', 'View comment on GitHub');
      details.append(permalink);
    }
    author.append(identity, details);
    const body = node('div', null, 'body');
    body.className = 'body';
    body.dir = 'auto';
    if (typeof comment.body_html === 'string') body.append(markdown(comment.body_html, base));
    else {
      body.classList.add('plain');
      body.textContent = comment.body || '';
    }
    article.append(author, body);
    const reactions = Object.entries(comment.reactions || {}).filter(([key, value]) =>
      ['+1', '-1', 'laugh', 'hooray', 'confused', 'heart', 'rocket', 'eyes'].includes(key) && value > 0);
    if (reactions.length) {
      const symbols = { '+1': '👍', '-1': '👎', laugh: '😄', hooray: '🎉', confused: '😕', heart: '❤️', rocket: '🚀', eyes: '👀' };
      const meta = node('p', reactions.map(([key, value]) => symbols[key] + ' ' + value).join(' · '), 'reactions');
      meta.className = 'meta';
      article.append(meta);
    }
    return article;
  }
}

export const defineGitHubComments = registry => defineElement('github-comments', GitHubComments, undefined, registry);
