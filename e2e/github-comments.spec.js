import { expect, test } from '@playwright/test';

async function mockGitHub(page) {
  await page.addInitScript(() => {
    const originalFetch = globalThis.fetch.bind(globalThis);
    globalThis.githubRequests = [];
    globalThis.fetch = async (input, options) => {
      const url = new URL(input, location.href);
      if (url.hostname !== 'api.github.com') return originalFetch(input, options);
      githubRequests.push(url.href);
      if (url.pathname.endsWith('/issues/2')) return Response.json({ comments: 0 });
      if (url.pathname.endsWith('/issues/3')) return new Response('', { status: 403 });
      if (url.pathname.endsWith('/issues/4')) return new Response('', { status: 404 });
      if (!url.pathname.endsWith('/comments')) return Response.json({ comments: 21 });
      const second = url.searchParams.get('page') === '2';
      const items = Array.from({ length: second ? 1 : 20 }, (_, i) => ({
        id: i + (second ? 21 : 1),
        user: { login: 'tester' },
        created_at: '2024-01-01T00:00:00Z',
        body_html: '<p><strong>Comment ' + (i + (second ? 21 : 1)) + '</strong></p><a href="javascript:alert(1)">unsafe</a><img src="javascript:alert(2)" onerror="alert(3)"><script>alert(4)</script><iframe src="https://example.com"></iframe>',
      }));
      return Response.json(items);
    };
  });
}

test('example reads and paginates comments, sanitizes markdown, and switches issues', async ({ page }) => {
  await mockGitHub(page);
  await page.addInitScript(() => { globalThis.IntersectionObserver = undefined; });
  await page.goto('/examples/github/');
  const widget = page.locator('github-comments');
  await expect(widget.locator('article')).toHaveCount(20);
  await widget.evaluate(el => { el.parentElement.style.textAlign = 'center'; el.style.textAlign = 'center'; });
  const layout = await widget.locator('article').first().evaluate(article => {
    const author = article.querySelector('.author');
    const identity = author.querySelector('.identity');
    const details = author.querySelector('.comment-meta');
    return {
      bodyAlign: getComputedStyle(article.querySelector('.body')).textAlign,
      color: getComputedStyle(identity.querySelector('a')).color,
      inherited: getComputedStyle(identity).color,
      left: identity.getBoundingClientRect().left,
      right: details.getBoundingClientRect().right,
      headerLeft: author.getBoundingClientRect().left,
      headerRight: author.getBoundingClientRect().right,
    };
  });
  expect(layout.bodyAlign).toBe('start');
  const body = widget.locator('article').first().locator('.body');
  await expect(body).toHaveAttribute('dir', 'auto');
  await expect(body).toHaveCSS('direction', 'ltr');
  const originalMarkup = await body.evaluate(el => { const markup = el.innerHTML; el.textContent = 'مرحبا بالعالم'; return markup; });
  await expect(body).toHaveCSS('direction', 'rtl');
  await expect(body).toHaveCSS('text-align', 'start');
  await body.evaluate((el, markup) => { el.innerHTML = markup; }, originalMarkup);
  expect(layout.color).toBe(layout.inherited);
  expect(Math.abs(layout.left - layout.headerLeft)).toBeLessThan(1);
  expect(Math.abs(layout.right - layout.headerRight)).toBeLessThan(1);
  await expect(widget.locator('strong').last()).toHaveText('Comment 20');
  await expect(widget.locator('article script, article iframe, article img, article a[href^="javascript:"]')).toHaveCount(0);
  await widget.getByRole('button', { name: 'Load more' }).click();
  await expect(widget.locator('article')).toHaveCount(21);
  await expect(widget.getByRole('button', { name: 'Load more' })).toBeHidden();
  await page.getByLabel('Issue', { exact: true }).fill('2');
  await page.getByRole('button', { name: 'Load', exact: true }).click();
  await expect(widget.getByRole('status')).toHaveText('No comments yet.');
  await expect(widget.locator('article')).toHaveCount(0);
  await page.getByLabel('Issue', { exact: true }).fill('3');
  await page.getByRole('button', { name: 'Load', exact: true }).click();
  await expect(widget.getByRole('status')).toContainText('rate limit');
  await expect(widget.getByRole('button', { name: 'Retry' })).toBeVisible();
  await page.getByLabel('Issue', { exact: true }).fill('4');
  await page.getByRole('button', { name: 'Load', exact: true }).click();
  await expect(widget.getByRole('status')).toContainText('not found');
  expect(await page.evaluate(() => githubRequests.filter(url => url.includes('/comments?')).length)).toBe(2);
});

test('scrolling automatically loads next page and keeps a full-width fallback', async ({ page }) => {
  await mockGitHub(page);
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto('/examples/github/');
  const widget = page.locator('github-comments');
  await expect(widget.locator('article')).toHaveCount(20);
  const button = widget.getByRole('button', { name: 'Load more' });
  const width = await button.evaluate(el => ({ button: el.offsetWidth, footer: el.parentElement.clientWidth }));
  expect(width.button).toBe(width.footer);
  await button.scrollIntoViewIfNeeded();
  await expect(widget.locator('article')).toHaveCount(21);
  await expect(button).toBeHidden();
  await expect(widget.locator('time').first()).toHaveAttribute('datetime', '2024-01-01T00:00:00.000Z');
  await expect(widget.locator('time').first()).toHaveAttribute('title', /2024/);
});

test('matches page keys and exact issue titles through the component', async ({ page }) => {
  await mockGitHub(page);
  await page.addInitScript(() => {
    const previous = globalThis.fetch.bind(globalThis);
    globalThis.searchKeys = [];
    globalThis.fetch = async (input, options) => {
      const url = new URL(input, location.href);
      if (url.hostname !== 'api.github.com' || url.pathname !== '/search/issues') return previous(input, options);
      const key = url.searchParams.get('q').slice('repo:utterance/utterances is:issue in:title "'.length, -1);
      searchKeys.push(key);
      const items = key === 'missing' ? [] : key === 'ambiguous'
        ? [{ number: 1, title: key }, { number: 2, title: key }]
        : [{ number: 4, title: key + '-other' }, { number: 2, title: key }];
      return Response.json({ total_count: items.length, items });
    };
  });
  await page.goto('/examples/github/?q=1#comments');
  const widget = page.locator('github-comments');
  await expect(widget.locator('article').first()).toBeVisible();
  const expected = await page.evaluate(() => ({
    pathname: location.pathname, url: location.href.split('#')[0], title: document.title,
  }));
  await widget.evaluate(el => { el.removeAttribute('issue'); });
  await expect(widget.getByRole('status')).toHaveText('No comments yet.');
  await expect(widget.getByRole('link', { name: 'Leave a comment' })).toHaveAttribute('href', /\/issues\/2$/);
  for (const term of ['url', 'title', 'stable-key']) {
    await widget.evaluate((el, value) => el.setAttribute('issue-term', value), term);
    await expect.poll(() => page.evaluate(() => searchKeys.at(-1))).toBe(expected[term] ?? term);
    await expect(widget.getByRole('status')).toHaveText('No comments yet.');
  }
  expect(await page.evaluate(() => searchKeys[0])).toBe(expected.pathname);
  await widget.evaluate(el => el.setAttribute('issue-term', 'missing'));
  await expect(widget.getByRole('link', { name: 'Leave a comment' })).toBeHidden();
  await expect(widget.getByRole('status')).toHaveText('No comments yet.');
  await widget.evaluate(el => el.setAttribute('issue-term', 'ambiguous'));
  await expect(widget.getByRole('status')).toContainText('Multiple Issues');
});
