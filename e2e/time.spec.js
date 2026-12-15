import { expect, test } from '@playwright/test';

test('live clocks tick, pause together, and resume', async ({ page }) => {
  const now = new Date('2026-08-24T22:34:56Z');
  await page.clock.install({ time: now });
  await page.clock.pauseAt(new Date(now.getTime() + 100));
  await page.goto('/examples/time/');

  const clocks = page.locator('#clocks x-time');
  await expect(clocks).toHaveText(['22:34:56', '18:34:56', '06:34:56']);
  await page.clock.runFor(2000);
  await expect(clocks).toHaveText(['22:34:58', '18:34:58', '06:34:58']);
  await page.getByRole('button', { name: 'Pause clocks' }).click();
  await page.clock.runFor(3000);
  await expect(clocks).toHaveText(['22:34:58', '18:34:58', '06:34:58']);
  await page.getByRole('button', { name: 'Resume clocks' }).click();
  await expect(clocks).toHaveText(['22:35:01', '18:35:01', '06:35:01']);
});

test('time-zone comparison responds to a daylight saving transition and a custom format', async ({ page }) => {
  await page.goto('/examples/time/');
  const comparison = page.getByRole('table', { name: 'The same instant in four time zones' });
  const newYork = comparison.getByRole('row', { name: /New York/ });
  const kathmandu = comparison.getByRole('row', { name: /Kathmandu/ });
  const instant = page.getByLabel('Date and time (UTC)');
  const formatted = page.locator('#formatted');

  await expect(formatted).toHaveText('2026-08-25 06:34:56');
  await expect(kathmandu).toContainText('2026-08-25 04:19:56');

  await instant.fill('2026-03-08T06:59:59');
  await expect(newYork).toContainText('2026-03-08 01:59:59');
  await instant.fill('2026-03-08T07:00');
  await expect(newYork).toContainText('2026-03-08 03:00:00');

  await page.getByLabel('Display time zone').selectOption('America/New_York');
  await page.getByLabel('Format', { exact: true }).fill('{dd}/{MM}/{yyyy} {HH}:{mm}');
  await expect(formatted).toHaveText('08/03/2026 03:00');

  await instant.fill('');
  await expect(comparison).toBeHidden();
  await expect(page.locator('#format-error')).toHaveText('Enter a valid UTC date and time.');
  await instant.fill('2026-03-08T07:00');
  await expect(comparison).toBeVisible();
  await expect(page.locator('#format-error')).toBeEmpty();
});

test('duration comparison supports past dates, localization, and invalid input', async ({ page }) => {
  await page.goto('/examples/time/');
  const signed = page.locator('#signed-duration');
  const elapsed = page.locator('#elapsed-time');
  const relative = page.locator('#relative-time');

  await expect(signed).toHaveText('3h 2m 5s');
  await expect(elapsed).toHaveText('182:05');
  await expect(relative).toHaveText('in 3 hours');

  await page.getByRole('button', { name: 'Swap times' }).click();
  await expect(signed).toHaveText('-3h 2m 5s');
  await expect(elapsed).toHaveText('182:05');
  await expect(relative).toHaveText('3 hours ago');

  await page.getByLabel('Relative time language').selectOption('ja');
  await expect(relative).toHaveAttribute('lang', 'ja');
  await expect(relative).toContainText('時間前');

  await page.getByLabel('Target (UTC)').fill('');
  await expect(signed).toBeEmpty();
  await expect(page.locator('#duration-error')).toHaveText('Enter a valid UTC date and time.');
});
