import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('https://lsong.org/stylesheets/**', route => route.fulfill({
    contentType: 'text/css',
    body: '',
  }));
});

test('Playground links to the component collections', async ({ page }) => {
  await page.goto('/examples/');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'Web APIs', 'Utilities', 'Components', 'Integrations',
  ]);
  await page.getByRole('link', { name: 'Web Components' }).click();
  await expect(page.getByRole('link', { name: 'Navbar' })).toHaveAttribute('href', 'navbar.html');
  await expect(page.getByRole('link', { name: 'Sidebar' })).toHaveAttribute('href', 'sidebar.html');
  await page.goBack();
  await page.getByRole('link', { name: 'React Components' }).click();
  await expect(page.getByRole('link', { name: 'Navbar' })).toHaveAttribute('href', 'navbar.html');
  await expect(page.getByRole('link', { name: 'Sidebar' })).toHaveAttribute('href', 'sidebar.html');
});

for (const [directory, implementation] of [['elements', 'native'], ['react', 'preact']]) {
  test(`${directory} form preserves native validation and associates inline errors`, async ({ page }) => {
    await page.goto(`/examples/${directory}/form.html`);
    const selector = `#${implementation}-form`;
    const form = page.locator(selector);
    const slug = form.getByRole('textbox', { name: 'Project slug', exact: true });
    const environment = form.getByRole('combobox', { name: 'Environment' });
    const save = form.getByRole('button', { name: 'Save settings' });
    await expect(slug).toHaveAccessibleDescription('Used in the project URL. Use letters, numbers, and hyphens.');
    await save.click();
    await expect(slug).toBeFocused();
    await expect(slug).toHaveJSProperty('required', true);
    await slug.fill('demo');
    await save.click();
    await expect(slug).toBeFocused();
    await expect(slug).toHaveAttribute('aria-invalid', 'true');
    await expect(slug).toHaveAccessibleDescription('The project slug demo is already taken.');
    await expect(slug).toHaveClass('input');
    await expect(environment).toHaveClass('input');
    await expect(environment).toHaveValue('preview');
    await environment.selectOption('production');
    await expect(environment).toHaveValue('production');
    await slug.fill('atlas');
    await expect(slug).not.toHaveAttribute('aria-invalid');
    await form.getByRole('checkbox', { name: 'Receive deployment notifications' }).check();
    await save.click();
    await expect(form.locator('[data-result]')).toHaveText('Saved settings for atlas.');
    await form.getByRole('button', { name: 'Reset' }).click();
    await expect(form.locator('[data-result]')).toBeEmpty();
    await expect(slug).toHaveValue('');
    await expect(environment).toHaveValue('preview');
    await expect(form.getByRole('checkbox', { name: 'Receive deployment notifications' })).not.toBeChecked();
  });

  test(`${directory} table sorts, jumps to pages and exposes loading and empty states`, async ({ page }) => {
    await page.goto(`/examples/${directory}/table.html`);
    const states = page.getByLabel('Data state');
    const selector = `#${implementation}-table`;
    const widget = page.locator(selector);
    const table = widget.getByRole('table', { name: 'Deployments' });
    const sort = widget.getByRole('button', { name: 'Duration' });
    const durations = table.locator('tbody tr td:nth-child(3)');
    const jump = widget.getByRole('spinbutton');
    await expect(durations).toHaveCount(3);
    await sort.press('Enter');
    await expect(sort).toBeFocused();
    await expect(sort.locator('..')).toHaveAttribute('aria-sort', 'ascending');
    await expect(durations).toHaveText(['18s', '25s', '41s']);
    await jump.fill('3');
    await jump.press('Enter');
    await expect(durations).toHaveText(['92s', '126s']);
    await sort.click();
    await expect(jump).toHaveValue('1');
    await expect(durations).toHaveText(['126s', '92s', '79s']);
    await states.selectOption('loading');
    await expect(table).toHaveAttribute('aria-busy', 'true');
    await expect(table.getByText('Loading deployments…')).toBeVisible();
    await states.selectOption('empty');
    await expect(table).not.toHaveAttribute('aria-busy');
    await expect(table.getByText('No deployments.')).toBeVisible();
  });

  test(`${directory} navbar marks the current page and follows links`, async ({ page }) => {
    await page.goto(`/examples/${directory}/navbar.html`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Atlas');
    const nav = page.getByRole('navigation', { name: 'Primary navigation' });
    await expect(nav.getByRole('link', { name: 'Navbar' })).toHaveAttribute('aria-current', 'page');
    await nav.getByRole('link', { name: 'Form' }).click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Project settings form');
  });

  test(`${directory} sidebar discloses a group and opens the menu on mobile`, async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.goto(`/examples/${directory}/sidebar.html`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Atlas');
    const nav = page.getByRole('navigation', { name: 'Example navigation' });
    const group = nav.getByRole('button', { name: 'Examples' });
    const table = nav.getByRole('link', { name: 'Table' });
    await expect(nav.getByRole('link', { name: 'Sidebar' })).toHaveAttribute('aria-current', 'page');
    await expect(group).toHaveAttribute('aria-expanded', 'false');
    await expect(table).toBeHidden();
    await group.press('Enter');
    await expect(group).toHaveAttribute('aria-expanded', 'true');
    await expect(table).toBeVisible();

    await page.setViewportSize({ width: 390, height: 800 });
    const toggle = page.getByRole('button', { name: /^(Toggle navigation|Open menu)$/ });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(page.locator('.sidebar-toggle')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.sidebar')).toHaveClass(/sidebar-open/);
    await table.click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('Deployment table');
  });
}
