import { expect, test } from '@playwright/test';

test('Markdown snapshots share a safe Preact render path', async ({ page }) => {
  const requested = [];
  page.on('request', request => requested.push(request.url()));
  await page.goto('/tests/blank.html');
  await page.evaluate(async () => {
    const { h, render } = await import('/react/react.js');
    const { renderMarkdown } = await import('/text/markdown-render.js');
    const root = document.createElement('div');
    document.body.append(root);
    const draw = source => render(h('div', { id: 'message' }, ...renderMarkdown(source, h)), root);
    draw('**working');
    root.querySelector('#message').insertAdjacentElement('afterend', document.createElement('button'));
    root.lastChild.textContent = 'Next chunk';
    root.lastChild.onclick = () => draw([
      '**working**', '<aside>raw markup</aside>',
      '![Picture](https://example.org/test-image.png)',
      '```swift\nlet value = 7\n```',
      '| A | B |\n| :- | -: |\n| 1 | 2 |',
    ].join('\n\n'));
  });

  const message = page.locator('#message');
  await expect(message).toHaveText('**working');
  await page.getByRole('button', { name: 'Next chunk' }).click();
  await expect(message.locator('strong')).toHaveText('working');
  await expect(message.locator('code.language-swift')).toHaveText('let value = 7');
  await expect(message.locator('td')).toHaveText(['1', '2']);
  await expect(message).toContainText('<aside>raw markup</aside>');
  await expect(message.locator('aside,img')).toHaveCount(0);
  await expect(message.getByRole('link', { name: 'Picture' })).toHaveAttribute('href', 'https://example.org/test-image.png');
  expect(requested.filter(url => url.includes('example.org'))).toEqual([]);
});
