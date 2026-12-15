import { expect, test } from '@playwright/test';

// Each test renders into the blank page with the published modules. Preact
// batches renders, so tests wait a tick after changing state.
test.beforeEach(async ({ page }) => {
  await page.goto('/tests/blank.html');
});

test('Select renders array options with native defaults and updates the list', async ({ page }) => {
  await page.evaluate(async () => {
    const { h, render } = await import('/react/react.js');
    const { Select } = await import('/react/components/select.js');
    const root = document.createElement('div');
    document.body.append(root);
    const options = [
      { value: '', label: 'Choose', disabled: true },
      'preview',
      0,
      { value: 'production', label: 'Production', selected: true },
    ];
    const draw = options => render(h('form', null,
      h(Select, { name: 'target', options, 'aria-label': 'Target' }),
      h('button', { type: 'reset' }, 'Reset'),
      h('button', { type: 'button', onClick: () => draw(['staging']) }, 'Replace options')), root);
    draw(options);
  });

  const select = page.getByRole('combobox', { name: 'Target' });
  await expect(select.locator('option')).toHaveText(['Choose', 'preview', '0', 'Production']);
  await expect(select.getByRole('option', { name: 'Choose' })).toBeDisabled();
  await expect(select).toHaveValue('production');
  await select.selectOption('0');
  await expect(select).toHaveValue('0');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(select).toHaveValue('production');
  await page.getByRole('button', { name: 'Replace options' }).click();
  await expect(select.locator('option')).toHaveText(['staging']);
  await expect(select).toHaveValue('staging');
});

test('Table renders columns and rows, sorts from headers and shows an empty row', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { html, render } = await import('/react/react.js');
    const { Table } = await import('/react/components/table.js');
    const tick = () => new Promise(r => setTimeout(r, 20));
    const root = document.createElement('div');
    document.body.append(root);
    const columns = [
      { key: 'name', title: 'Name', sort: true, width: 120 },
      { key: 'size', title: 'Size', align: 'end', sort: true, render: row => `${row.size} B` },
      { key: 'note', title: 'Note', grow: true, className: 'extra' },
    ];
    const rows = [
      { id: 'a', name: 'beta', size: 10 },
      { id: 'b', name: 'Alpha', size: 2, note: 'n' },
      { id: 'c', name: 'gamma', size: null },
    ];
    const text = () => [...root.querySelectorAll('tbody tr')].map(tr => [...tr.cells].map(td => td.textContent).join('|'));
    const sortState = () => [...root.querySelectorAll('th')].map(th => th.getAttribute('aria-sort'));
    const clicks = [];
    render(html`<${Table} columns=${columns} rows=${rows} rowKey="id"
      rowProps=${row => ({ 'data-id': row.id })} onSort=${s => clicks.push(s)} />`, root);
    await tick();
    const out = { initial: text(), headers: [...root.querySelectorAll('th')].map(th => th.textContent), sortState: sortState() };
    out.align = root.querySelector('tbody td:nth-child(2)').style.textAlign;
    out.rowAttr = root.querySelector('tbody tr').dataset.id;
    out.grow = root.querySelector('tbody td:nth-child(3)').className;
    out.width = root.querySelector('th').style.width;
    root.querySelector('th:nth-child(2) button').click();
    await tick();
    out.ascending = text();
    out.ascendingState = sortState();
    root.querySelector('th:nth-child(2) button').click();
    await tick();
    out.descending = text();
    root.querySelector('th:nth-child(1) button').click();
    await tick();
    out.byName = text();
    out.clicks = clicks;
    render(html`<${Table} columns=${columns} rows=${[]} empty="Nothing here" />`, root);
    await tick();
    out.empty = [...root.querySelectorAll('tbody td')].map(td => [td.textContent, td.colSpan]);
    render(html`<${Table} className="files"><tbody><tr><td>raw</td></tr></tbody><//>`, root);
    await tick();
    out.children = root.querySelector('table.table.files td').textContent;
    out.framed = root.firstElementChild.className;
    return out;
  });
  expect(result.headers).toEqual(['Name', 'Size', 'Note']);
  expect(result.initial).toEqual(['beta|10 B|', 'Alpha|2 B|n', 'gamma|null B|']);
  expect(result.sortState).toEqual(['none', 'none', null]);
  expect(result.align).toBe('end');
  expect(result.rowAttr).toBe('a');
  expect(result.grow).toBe('table-grow extra');
  expect(result.width).toBe('120px');
  // Empty values sort last in both directions' natural order; text uses the locale.
  expect(result.ascending).toEqual(['Alpha|2 B|n', 'beta|10 B|', 'gamma|null B|']);
  expect(result.ascendingState).toEqual(['none', 'ascending', null]);
  expect(result.descending).toEqual(['beta|10 B|', 'Alpha|2 B|n', 'gamma|null B|']);
  expect(result.byName).toEqual(['Alpha|2 B|n', 'beta|10 B|', 'gamma|null B|']);
  expect(result.clicks).toEqual([
    { key: 'size', direction: 'asc' }, { key: 'size', direction: 'desc' }, { key: 'name', direction: 'asc' },
  ]);
  expect(result.empty).toEqual([['Nothing here', 3]]);
  expect(result.children).toBe('raw');
  expect(result.framed).toBe('table-scroll table-framed');
});

test('Table sorting can be controlled', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { html, render } = await import('/react/react.js');
    const { Table } = await import('/react/components/table.js');
    const tick = () => new Promise(r => setTimeout(r, 20));
    const root = document.createElement('div');
    document.body.append(root);
    const columns = [{ key: 'n', title: 'N', sort: (a, b) => a.n - b.n }];
    const rows = [{ n: 3 }, { n: 1 }, { n: 2 }];
    const asked = [];
    const draw = sort => render(html`<${Table} columns=${columns} rows=${rows} sort=${sort} onSort=${s => asked.push(s)} />`, root);
    const cells = () => [...root.querySelectorAll('tbody td')].map(td => td.textContent).join('');
    draw({ key: 'n', direction: 'desc' });
    await tick();
    const before = cells();
    root.querySelector('th button').click();
    await tick();
    return { before, after: cells(), asked };
  });
  expect(result.before).toBe('321');
  expect(result.after).toBe('321'); // the owner did not change sort
  expect(result.asked).toEqual([{ key: 'n', direction: 'asc' }]);
});

test('RouterView renders hash routes with params, query, lazy pages and Navbar state', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { html, render } = await import('/react/react.js');
    const { RouterView, lazy, Navbar } = await import('/react/components/index.js');
    const { useRoute, useRouter } = await import('/react/hooks/index.js');
    const { createRouter } = await import('/navigation/router.js');
    const tick = () => new Promise(r => setTimeout(r, 30));
    history.replaceState(null, '', '#/');
    const blob = new Blob(['export default ({ params }) => `lazy ${params.id}`;'], { type: 'text/javascript' });
    const lazyUrl = URL.createObjectURL(blob);
    let loads = 0;
    const Home = () => html`<p>home</p>`;
    function Item({ params, query }) {
      const router = useRouter();
      return html`<p>item ${params.id} tab=${query.tab || '-'}</p>
        <a id="next" href=${router.href('/items/2', { tab: 'keys' })}>next</a>
        <button id="filter" onClick=${() => router.setQuery({ tab: 'files' })}>filter</button>`;
    }
    const router = createRouter([
      ['/', Home],
      ['/items/:id', Item],
      ['/lazy/:id', lazy(() => { loads++; return import(lazyUrl); })],
    ], { hash: true });
    router.start();
    const nav = [{ href: '#/', title: 'Home' }, { href: '#/items', title: 'Items' }, { href: '#/lazy', title: 'Lazy' }];
    function App() {
      const route = useRoute(router);
      return html`<${Navbar} brand="T" items=${nav} current=${router.href(route.path)} />
        <main><${RouterView} router=${router} notFound=${html`<p>missing</p>`} /></main>`;
    }
    const root = document.createElement('div');
    document.body.append(root);
    render(html`<${App} />`, root);
    const main = () => (root.querySelector('main p') ?? root.querySelector('main')).textContent.trim();
    const active = () => root.querySelector('nav a.active')?.textContent ?? null;
    const out = {};
    await tick();
    out.home = [main(), active()];
    router.navigate('/items/1');
    await tick();
    out.item = [main(), active()];
    root.querySelector('#next').click(); // a plain fragment link
    await tick();
    out.link = [main(), location.hash];
    root.querySelector('#filter').click();
    await tick();
    out.query = [main(), location.hash];
    location.hash = '#/lazy/7';
    await tick();
    await tick();
    out.lazy = [main(), active()];
    router.navigate('/lazy/8');
    await tick();
    out.lazyAgain = [main(), loads];
    router.navigate('/nowhere');
    await tick();
    out.missing = [main(), active()];
    router.stop();
    return out;
  });
  expect(result.home).toEqual(['home', 'Home']);
  expect(result.item).toEqual(['item 1 tab=-', 'Items']);
  expect(result.link).toEqual(['item 2 tab=keys', '#/items/2?tab=keys']);
  expect(result.query).toEqual(['item 2 tab=files', '#/items/2?tab=files']);
  expect(result.lazy).toEqual(['lazy 7', 'Lazy']);
  expect(result.lazyAgain).toEqual(['lazy 8', 1]);
  expect(result.missing).toEqual(['missing', null]);
});

test('useResource reloads on deps, keeps data while loading, aborts stale loads and polls', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { html, render, useState } = await import('/react/react.js');
    const { useResource, useAction } = await import('/react/hooks/index.js');
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const aborted = [];
    const seen = [];
    let setId;
    function View() {
      const [id, set] = useState(1);
      setId = set;
      const res = useResource(signal => new Promise((resolve, reject) => {
        let settled = false;
        signal.addEventListener('abort', () => { if (!settled) aborted.push(id); reject(signal.reason); });
        setTimeout(() => {
          settled = true;
          if (id === 3) reject(new Error('boom')); else resolve(`data ${id}`);
        }, 30);
      }), [id]);
      seen.push(`${res.loading ? 'L' : '-'}:${res.data ?? ''}:${res.error?.message ?? ''}`);
      return html`<p>${res.data}</p>`;
    }
    const root = document.createElement('div');
    document.body.append(root);
    render(html`<${View} />`, root);
    await wait(60);
    setId(2);
    await wait(5);
    setId(3); // aborts the load for 2
    await wait(60);
    const states = [...new Set(seen)];

    let polls = 0;
    function Poll() {
      const res = useResource(async () => ++polls, [], { interval: data => (data < 3 ? 10 : 0) });
      return html`<p>${res.data}</p>`;
    }
    const poll = document.createElement('div');
    document.body.append(poll);
    render(html`<${Poll} />`, poll);
    await wait(150);

    let action;
    function Act() { action = useAction(); return html`<p>${action.busy ? 'busy' : 'idle'} ${action.error?.message ?? ''}</p>`; }
    const act = document.createElement('div');
    document.body.append(act);
    render(html`<${Act} />`, act);
    await wait(10);
    const first = action.run(() => wait(30).then(() => 'done'));
    const second = action.run(async () => 'twice');
    const runs = [await first, await second];
    const failed = await action.run(async () => { throw new Error('nope'); });
    await wait(20);
    render(null, root);
    return { states, aborted, polls, pollText: poll.textContent, runs, failed, actText: act.textContent.trim() };
  });
  expect(result.states).toEqual(['L::', '-:data 1:', 'L:data 1:', '-:data 1:boom']);
  expect(result.aborted).toEqual([2]);
  expect(result.polls).toBe(3);
  expect(result.pollText).toBe('3');
  expect(result.runs).toEqual(['done', undefined]);
  expect(result.failed).toBeUndefined();
  expect(result.actText).toBe('idle nope');
});

test('useEventSource opens, routes named and unnamed events, and closes on unmount', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { html, render } = await import('/react/react.js');
    const { useEventSource } = await import('/react/hooks/index.js');
    const until = async (predicate, label) => {
      const deadline = performance.now() + 5000;
      while (!predicate()) {
        if (performance.now() >= deadline) throw new Error('Timed out waiting for ' + label);
        await new Promise(resolve => setTimeout(resolve, 20));
      }
    };
    const sources = [];
    class FakeSource extends EventTarget {
      static OPEN = 1;
      static CLOSED = 2;
      readyState = 0;
      constructor(url, init) { super(); this.url = url; this.init = init; sources.push(this); }
      close() { this.readyState = FakeSource.CLOSED; this.closed = true; }
      emit(type, data) {
        const event = new MessageEvent(type, { data });
        if (type === 'message') this.onmessage?.(event); else this.dispatchEvent(event);
      }
    }
    const native = window.EventSource;
    window.EventSource = FakeSource;
    const got = [];
    let open, renderedLabel;
    function Live({ url, label }) {
      renderedLabel = label;
      open = useEventSource(url, {
        onMessage: e => got.push(`${label}:${e.data}`),
        events: { state: e => got.push(`${label}/state:${e.data}`) },
      });
      return null;
    }
    const root = document.createElement('div');
    document.body.append(root);
    render(html`<${Live} url="/events" label="a" />`, root);
    await until(() => sources.length === 1 && typeof sources[0].onopen === 'function', 'EventSource effect');
    const s = sources[0];
    const before = open;
    s.readyState = 1; s.onopen(); await until(() => open === true, 'open state');
    const opened = open;
    s.emit('message', '1');
    s.emit('state', '2');
    render(html`<${Live} url="/events" label="b" />`, root); // new handlers, same stream
    await until(() => renderedLabel === 'b', 'updated handlers');
    s.emit('message', '3');
    s.readyState = 0; s.onerror(); await until(() => open === false, 'reconnecting state');
    const reconnecting = open;
    render(html`<${Live} url=${null} label="b" />`, root);
    await until(() => s.closed, 'EventSource cleanup');
    window.EventSource = native;
    return { count: sources.length, url: s.url, before, opened, reconnecting, got, closed: s.closed };
  });
  expect(result).toEqual({
    count: 1, url: '/events', before: false, opened: true, reconnecting: false,
    got: ['a:1', 'a/state:2', 'b:3'], closed: true,
  });
});

test('debounced value and callback settle after the wait', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { html, render } = await import('/react/react.js');
    const { useDebouncedValue, useDebouncedCallback } = await import('/react/hooks/index.js');
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const values = [];
    const calls = [];
    let fire;
    function View({ value }) {
      values.push(useDebouncedValue(value, 30));
      fire = useDebouncedCallback(x => calls.push(`${value}:${x}`), 30);
      return null;
    }
    const root = document.createElement('div');
    document.body.append(root);
    render(html`<${View} value="a" />`, root);
    render(html`<${View} value="b" />`, root);
    await wait(5);
    render(html`<${View} value="c" />`, root);
    fire(1); fire(2);
    await wait(80);
    fire(3);
    render(null, root); // drops the pending call
    await wait(60);
    return { last: values.at(-1), sawB: values.includes('b'), calls };
  });
  expect(result.last).toBe('c');
  expect(result.sawB).toBe(false);
  expect(result.calls).toEqual(['c:2']);
});

test('Pagination moves between numbered pages, jumps and works without a count', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { html, render } = await import('/react/react.js');
    const { Pagination } = await import('/react/components/pagination.js');
    const tick = () => new Promise(r => setTimeout(r, 20));
    const root = document.createElement('div');
    document.body.append(root);
    const asked = [];
    const draw = props => render(html`<${Pagination} onChange=${n => asked.push(n)} ...${props} />`, root);
    const items = () => [...root.querySelectorAll('.pagination > *')]
      .filter(el => !el.matches('label'))
      .map(el => (el.getAttribute('aria-current') ? `[${el.textContent}]` : el.disabled ? `(${el.textContent})` : el.textContent));
    const out = {};
    draw({ page: 1, pageCount: 1 });
    await tick();
    out.single = root.innerHTML;
    draw({ page: 5, pageCount: 10, jump: true, labels: { jump: '跳至', page: n => `第 ${n} 页` } });
    await tick();
    out.middle = items();
    out.label = root.querySelector('[aria-current="page"]').getAttribute('aria-label');
    root.querySelector('[aria-label="Next page"]').click();
    root.querySelectorAll('.pagination-item')[1].click(); // page 1
    const input = root.querySelector('.pagination-jump input');
    out.jumpLabel = root.querySelector('.pagination-jump').textContent;
    input.value = '42';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await tick();
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    draw({ page: 1, pageCount: 10 });
    await tick();
    out.first = items();
    draw({ page: 3, hasMore: false });
    await tick();
    out.open = items();
    return { ...out, asked };
  });
  expect(result.single).toBe('');
  expect(result.middle).toEqual(['‹', '1', '…', '4', '[5]', '6', '…', '10', '›']);
  expect(result.label).toBe('第 5 页');
  expect(result.jumpLabel).toBe('跳至');
  expect(result.first).toEqual(['(‹)', '[1]', '2', '…', '10', '›']);
  expect(result.open).toEqual(['‹', '[Page 3]', '(›)']);
  expect(result.asked).toEqual([6, 1, 10]);
});

test('Table pages its rows, keeps a footer and returns to page one on sort', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { html, render } = await import('/react/react.js');
    const { Table } = await import('/react/components/table.js');
    const tick = () => new Promise(r => setTimeout(r, 20));
    const root = document.createElement('div');
    document.body.append(root);
    const rows = Array.from({ length: 25 }, (_, i) => ({ n: i + 1 }));
    const columns = [{ key: 'n', title: 'N', sort: true }];
    const cells = () => [...root.querySelectorAll('tbody td')].map(td => Number(td.textContent));
    const draw = list => render(html`<${Table} columns=${columns} rows=${list} pageSize=${10}
      footer=${html`<span class="count">${list.length} rows</span>`} />`, root);
    draw(rows);
    await tick();
    const out = { first: cells(), footer: root.querySelector('.table-footer .count').textContent };
    out.structure = [root.firstElementChild.className, root.querySelector('.table-framed > .table-scroll > table') !== null];
    root.querySelector('[aria-label="Page 3"]').click();
    await tick();
    out.third = cells();
    draw(rows.slice(0, 12)); // shrinks to two pages
    await tick();
    out.clamped = cells();
    root.querySelector('th button').click(); // sort asc: back to page one
    await tick();
    out.sorted = [cells()[0], root.querySelector('[aria-current="page"]').textContent];
    render(html`<${Table} columns=${columns} rows=${rows.slice(0, 3)} pageSize=${10} />`, root);
    await tick();
    out.noPager = [root.querySelector('.pagination'), root.querySelector('.table-footer') !== null];
    return out;
  });
  expect(result.first).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  expect(result.footer).toBe('25 rows');
  expect(result.structure).toEqual(['table-framed', true]);
  expect(result.third).toEqual([21, 22, 23, 24, 25]);
  expect(result.clamped).toEqual([11, 12]);
  expect(result.sorted).toEqual([1, '1']);
  // A single page needs no pagination, so nothing renders below the rows.
  expect(result.noPager).toEqual([null, false]);
});

test('ProgressBar exposes its value', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { html, render } = await import('/react/react.js');
    const { ProgressBar } = await import('/react/components/progressbar.js');
    const root = document.createElement('div');
    document.body.append(root);
    render(html`<${ProgressBar} value=${30} max=${120} label="Download" />`, root);
    await new Promise(r => setTimeout(r, 20));
    const bar = root.querySelector('[role="progressbar"]');
    const zero = document.createElement('div');
    render(html`<${ProgressBar} value=${5} max=${0} />`, zero);
    await new Promise(r => setTimeout(r, 20));
    return {
      aria: ['aria-label', 'aria-valuenow', 'aria-valuemax'].map(a => bar.getAttribute(a)),
      width: bar.firstElementChild.style.width,
      zero: zero.querySelector('.progress-bar-inner').style.width,
    };
  });
  expect(result).toEqual({ aria: ['Download', '30', '120'], width: '25%', zero: '0%' });
});

test('Switch is a native checkbox with the switch role', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { html, render } = await import('/react/react.js');
    const { Switch } = await import('/react/components/field.js');
    const root = document.createElement('div');
    document.body.append(root);
    const seen = [];
    render(html`<${Switch} label="Wi-Fi" checked=${false} onChange=${e => seen.push(e.currentTarget.checked)} />`, root);
    await new Promise(r => setTimeout(r, 20));
    const input = root.querySelector('label.switch > input');
    input.focus();
    const focused = document.activeElement === input;
    input.click();
    return { role: input.getAttribute('role'), type: input.type, text: root.textContent, focused, seen };
  });
  expect(result).toEqual({ role: 'switch', type: 'checkbox', text: 'Wi-Fi', focused: true, seen: [true] });
});

test('Sidebar renders one nested menu tree and discloses collapsible groups', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { html, render } = await import('/react/react.js');
    const { Sidebar } = await import('/react/components/sidebar.js');
    const tick = () => new Promise(r => setTimeout(r, 20));
    const root = document.createElement('div');
    document.body.append(root);
    const items = active => [
      { href: '#/', title: 'Dashboard' },
      { id: 'docker', title: 'Docker', icon: 'D', items: [{ href: '#/c', title: 'Containers', active: active === 'c' }] },
      { id: 'storage', title: 'Storage', open: false, items: [
        { href: '#/disks', title: 'Disks', active: active === 'disks', items: [{ href: '#/disks/smart', title: 'SMART' }] },
      ] },
    ];
    const shape = list => [...list.children].map(li => li.classList.contains('menu-group')
      ? { group: li.querySelector(':scope > .menu-heading').textContent, tag: li.querySelector(':scope > .menu-heading').localName, hidden: li.querySelector(':scope > ul').hidden, items: shape(li.querySelector(':scope > ul')) }
      : { link: li.querySelector(':scope > a').textContent, ...(li.querySelector(':scope > ul') && { items: shape(li.querySelector(':scope > ul')) }) });
    const menu = () => root.querySelector('nav > ul.menu.menu-vertical');
    render(html`<${Sidebar} brand="B" items=${items('c')} />`, root);
    await tick();
    const out = { static: shape(menu()) };
    const heading = root.querySelector('.menu-group .menu-heading');
    out.labelled = root.querySelector(`ul[aria-labelledby="${heading.id}"]`) !== null;
    render(null, root);
    render(html`<${Sidebar} brand="B" items=${items('c')} collapsible menuClassName="menu-custom" />`, root);
    await tick();
    out.tree = menu().classList.contains('menu-custom');
    const storage = [...root.querySelectorAll('button.menu-heading')][1];
    out.closed = [storage.getAttribute('aria-expanded'), document.getElementById(storage.getAttribute('aria-controls')).hidden];
    storage.click();
    await tick();
    out.opened = [storage.getAttribute('aria-expanded'), document.getElementById(storage.getAttribute('aria-controls')).hidden];
    storage.click();
    await tick();
    render(html`<${Sidebar} brand="B" items=${items('disks')} collapsible menuClassName="menu-custom" />`, root);
    await tick();
    out.activeOpens = storage.getAttribute('aria-expanded');
    return out;
  });
  expect(result).toEqual({
    static: [
      { link: '•Dashboard' },
      { group: 'DDocker', tag: 'span', hidden: false, items: [{ link: '•Containers' }] },
      { group: 'Storage', tag: 'span', hidden: false, items: [{ link: '•Disks', items: [{ link: '•SMART' }] }] },
    ],
    labelled: true,
    tree: true,
    closed: ['false', true],
    opened: ['true', false],
    activeOpens: 'true',
  });
});

test('Sidebar collapsed to icons opens each group in a flyout panel', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 700 });
  await page.evaluate(async () => {
    const { html, render } = await import('/react/react.js');
    const { Sidebar } = await import('/react/components/sidebar.js');
    const root = document.createElement('div');
    document.body.append(root);
    const items = [
      { href: '#/', title: 'Dashboard', icon: 'D' },
      { id: 'docker', title: 'Docker', items: [{ href: '#/c', title: 'Containers', icon: 'C', active: true }, { href: '#/i', title: 'Images', icon: 'I' }] },
    ];
    render(html`<${Sidebar} brand="B" items=${items} />`, root);
  });
  await page.click('.sidebar-toggle');
  const button = page.locator('.menu-flyout > button.menu-heading');
  const panel = page.locator('.menu-flyout > ul');
  await expect(button).toHaveText('CDocker'); // the first link's icon stands in for the group's
  await expect(page.locator('.menu-flyout')).toHaveClass(/menu-group-active/);
  await expect(panel).toBeHidden();
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(panel).toBeVisible();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toHaveAttribute('aria-labelledby', await button.getAttribute('id'));
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(button).toBeFocused();
  await page.keyboard.press('Enter');
  await page.mouse.click(600, 600);
  await expect(panel).toBeHidden();
  await page.click('.sidebar-toggle');
  await expect(page.locator('.menu-flyout')).toHaveCount(0);
  await expect(page.locator('.menu-group > ul')).toBeVisible();
});

test('Sidebar remembers its icons-only state and open groups under storageKey', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 700 });
  const mount = () => page.evaluate(async () => {
    const { html, render } = await import('/react/react.js');
    const { Sidebar } = await import('/react/components/sidebar.js');
    document.body.replaceChildren();
    const root = document.createElement('div');
    document.body.append(root);
    const items = [
      { id: 'a', title: 'A', items: [{ href: '#/a', title: 'A1' }] },
      { id: 'b', title: 'B', open: false, items: [{ href: '#/b', title: 'B1' }] },
    ];
    render(html`<${Sidebar} brand="B" items=${items} collapsible storageKey="test-sidebar" />`, root);
    await new Promise(r => setTimeout(r, 30));
  });
  await page.evaluate(() => localStorage.removeItem('test-sidebar'));
  await mount();
  const heading = title => page.locator('button.menu-heading', { hasText: title });
  await expect(heading('A')).toHaveAttribute('aria-expanded', 'true');
  await expect(heading('B')).toHaveAttribute('aria-expanded', 'false');
  await heading('A').click();
  await heading('B').click();
  await page.click('.sidebar-toggle');
  await expect(page.locator('.sidebar')).toHaveClass(/sidebar-open/);
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => setTimeout(r, 20))));
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('test-sidebar'))))
    .toEqual({ compact: true, groups: { a: false, b: true }, scrollTop: 0 });
  await mount();
  await expect(page.locator('.sidebar')).toHaveClass(/sidebar-open/);
  await page.click('.sidebar-toggle');
  await expect(heading('A')).toHaveAttribute('aria-expanded', 'false');
  await expect(heading('B')).toHaveAttribute('aria-expanded', 'true');
  // Unreadable storage falls back to the defaults. (Wait for the save the
  // last click scheduled: Preact runs effects after the next frame.)
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => setTimeout(r, 20))));
  await page.evaluate(() => localStorage.setItem('test-sidebar', '{not json'));
  await mount();
  await expect(page.locator('.sidebar')).not.toHaveClass(/sidebar-open/);
  await expect(heading('B')).toHaveAttribute('aria-expanded', 'false');
});

test('Sidebar restores the scroll position without overwriting its group state', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 700 });
  const mount = () => page.evaluate(async () => {
    const { html, render } = await import('/react/react.js');
    const { Sidebar } = await import('/react/components/sidebar.js');
    const root = document.querySelector('#sidebar-scroll-test') ?? document.body.appendChild(document.createElement('div'));
    root.id = 'sidebar-scroll-test';
    render(null, root);
    const items = [{ id: 'a', title: 'A', items: Array.from({ length: 30 }, (_, i) => ({ href: `#/${i}`, title: `Link ${i}` })) }];
    render(html`<${Sidebar} brand="B" items=${items} collapsible storageKey="test-scroll" />`, root);
    const menu = root.querySelector('.sidebar-nav > .menu');
    Object.assign(menu.style, { height: '100px', overflow: 'auto' });
    return menu.scrollTop;
  });
  await page.evaluate(() => {
    localStorage.setItem('test-scroll', JSON.stringify({ compact: false, groups: { a: true } }));
    localStorage.setItem('test-scroll.scrollTop', '80');
  });
  await mount();
  const menu = page.locator('#sidebar-scroll-test nav > .menu');
  await expect.poll(() => menu.evaluate(el => el.scrollTop)).toBe(80);
  await menu.evaluate(el => { el.scrollTop = 120; });
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('test-scroll'))))
    .toEqual({ compact: false, groups: { a: true }, scrollTop: 120 });
  await mount();
  await expect.poll(() => menu.evaluate(el => el.scrollTop)).toBe(120);
});

test('Terminal loads the emulator into its frame, connects it and detaches on unmount', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { html, render } = await import('/react/react.js');
    const { Terminal } = await import('/react/components/terminal.js');
    const until = async (predicate, label) => {
      const deadline = performance.now() + 5000;
      while (!predicate()) {
        if (performance.now() >= deadline) throw new Error('Timed out waiting for ' + label);
        await new Promise(resolve => setTimeout(resolve, 20));
      }
    };
    const log = [];
    // A stand-in for xterm with the parts the component uses.
    class FakeTerm {
      constructor(options) { this.options = options; log.push('new'); }
      loadAddon(addon) { this.addon = addon; }
      open(el) {
        this.element = document.createElement('div');
        this.element.className = 'terminal xterm';
        this.element.innerHTML = '<div class="xterm-viewport"></div>';
        el.append(this.element);
      }
      write(text) { log.push('write ' + text); }
      dispose() { log.push('dispose'); }
    }
    class FakeFit { fit() { log.push('fit'); } }
    const load = () => Promise.resolve({ Terminal: FakeTerm, FitAddon: FakeFit });
    const connect = term => { term.write('hello'); return () => log.push('detach'); };

    const host = document.createElement('div');
    document.body.append(host);
    const shadow = host.attachShadow({ mode: 'open' });
    const root = document.createElement('div');
    shadow.append(root);
    render(html`<${Terminal} load=${load} css="/x.css" connect=${connect} readOnly options=${{ fontSize: 15 }} />`, root);
    await until(() => root.querySelector('.xterm') && log.includes('write hello'), 'terminal initialization');
    const frame = shadow.querySelector('.terminal-frame');
    const term = frame.querySelector('.xterm');
    const out = {
      links: shadow.querySelectorAll('link[href="/x.css"]').length,
      inDocument: document.head.querySelectorAll('link[href="/x.css"]').length,
      height: term.style.height,
      viewport: term.querySelector('.xterm-viewport').style.backgroundColor,
    };
    render(null, root);
    render(html`<${Terminal} load=${load} css="/x.css" />`, root);
    await until(() => root.querySelector('.xterm') && log.filter(entry => entry === 'new').length === 2, 'terminal remount');
    out.linksAfterRemount = shadow.querySelectorAll('link[href="/x.css"]').length;
    render(null, root);
    await until(() => log.filter(entry => entry === 'dispose').length === 2, 'terminal cleanup');
    out.log = log.filter(l => l !== 'fit');
    out.fitted = log.includes('fit');
    let error;
    render(html`<${Terminal} load=${() => Promise.reject(new Error('nope'))} onError=${e => { error = e.message; }} />`, root);
    await until(() => error === 'nope' && root.querySelector('.terminal-frame')?.dataset.failed === 'true', 'terminal error state');
    out.error = error;
    out.failed = root.querySelector('.terminal-frame').dataset.failed;
    return out;
  });
  expect(result).toEqual({
    links: 1, inDocument: 0, height: '100%', viewport: 'transparent',
    linksAfterRemount: 1,
    log: ['new', 'write hello', 'detach', 'dispose', 'new', 'dispose'],
    fitted: true, error: 'nope', failed: 'true',
  });
});

test('LogView renders ANSI colours, custom lines and keeps following at the cap', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { html, render } = await import('/react/react.js');
    const { LogView } = await import('/react/components/log-view.js');
    const tick = () => new Promise(r => setTimeout(r, 30));
    const root = document.createElement('div');
    document.body.append(root);
    render(html`<${LogView} ansi lines=${['plain', '\x1b[1;31merr\x1b[0m ok', { text: 'x', stream: 'stderr' }, '\x1b[38;5;196mhot']} />`, root);
    await tick();
    const spans = [...root.querySelectorAll('.log-line')];
    const out = {
      text: root.querySelector('pre').textContent,
      red: root.querySelector('.ansi-fg-1.ansi-bold')?.textContent,
      stderr: spans[2].classList.contains('log-stderr'),
      hot: spans[3].querySelector('span').style.color,
    };
    render(html`<${LogView} lines=${[{ text: 'a', level: 'warn', key: 'k1' }]} renderLine=${l => html`<b class=${l.level}>${l.text}</b>`} />`, root);
    await tick();
    out.custom = root.querySelector('.log-line b.warn')?.textContent;
    // A capped buffer keeps its length; following must not depend on it.
    const many = n => Array.from({ length: 50 }, (_, i) => `line ${n + i}`);
    render(html`<${LogView} style="height:100px;overflow:auto" lines=${many(0)} />`, root);
    await tick();
    render(html`<${LogView} style="height:100px;overflow:auto" lines=${many(1)} />`, root);
    await tick();
    const pre = root.querySelector('pre');
    out.atEnd = pre.scrollHeight - pre.scrollTop - pre.clientHeight < 2;
    return out;
  });
  expect(result).toEqual({
    text: 'plain\nerr ok\nx\nhot\n', red: 'err', stderr: true, hot: 'rgb(255, 0, 0)',
    custom: 'a', atEnd: true,
  });
});

test('useLineStream reads SSE, WebSocket and fetch sources into lines', async ({ page }) => {
  await page.route('**/sse-test', route => route.fulfill({
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
    body: 'event: line\ndata: {"text":"one","stream":"stdout"}\n\nevent: line\ndata: {"text":"two","stream":"stderr"}\n\nevent: end\ndata: null\n\n',
  }));
  await page.route('**/sse-fail', route => route.fulfill({
    status: 200, headers: { 'Content-Type': 'text/event-stream' },
    body: 'event: error\ndata: {"message":"no such container"}\n\n',
  }));
  await page.route('**/fetch-test', route => route.fulfill({ status: 200, body: 'a\nb\r\nc' }));
  await page.routeWebSocket('**/ws-test', ws => {
    // Give the page its open event before the messages and the close.
    setTimeout(() => {
      ws.send('first li');
      ws.send(Buffer.from('ne\nsecond\n'));
      setTimeout(() => ws.close({ code: 1000 }), 50);
    }, 50);
  });
  // WebSocket routes apply to pages loaded after them.
  await page.reload();
  const result = await page.evaluate(async () => {
    const { html, render } = await import('/react/react.js');
    const { useLineStream, sseLines, webSocketLines, fetchLines } = await import('/react/hooks/line-stream.js');
    const until = async test => { for (let i = 0; i < 100 && !test(); i++) await new Promise(r => setTimeout(r, 20)); };
    const run = async source => {
      let state;
      const Probe = () => { state = useLineStream(source); return null; };
      const root = document.createElement('div');
      document.body.append(root);
      render(html`<${Probe} />`, root);
      await until(() => ['ended', 'failed'].includes(state?.status));
      render(null, root);
      return { lines: state.lines, status: state.status, error: state.error?.message };
    };
    return {
      sse: await run(sseLines('/sse-test', { event: 'line', endEvent: 'end', parse: JSON.parse })),
      sseError: await run(sseLines('/sse-fail', { event: 'line', errorEvent: 'error' })),
      ws: await run(webSocketLines(`ws://${location.host}/ws-test`)),
      fetch: await run(fetchLines('/fetch-test', { parse: t => (t === 'b' ? null : t.toUpperCase()) })),
      idle: await (async () => {
        let state;
        const Probe = () => { state = useLineStream(null); return null; };
        const root = document.createElement('div');
        render(html`<${Probe} />`, root);
        await new Promise(r => setTimeout(r, 20));
        return state.status;
      })(),
    };
  });
  expect(result).toEqual({
    sse: { lines: [{ text: 'one', stream: 'stdout' }, { text: 'two', stream: 'stderr' }], status: 'ended', error: undefined },
    sseError: { lines: [], status: 'failed', error: 'no such container' },
    ws: { lines: ['first line', 'second'], status: 'ended', error: undefined },
    fetch: { lines: ['A', 'C'], status: 'ended', error: undefined },
    idle: 'idle',
  });
});

test('React Toaster delegates to DOM toast handles and cleans up on unmount', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { h, render } = await import('/react/react.js');
    const { Toaster, toast } = await import('/react/components/toast.js');
    const root = document.createElement('div');
    const input = document.createElement('input');
    document.body.append(root, input);
    render(h(Toaster, { duration: 0 }), root);
    await new Promise(resolve => setTimeout(resolve, 100));
    input.focus();
    const first = toast('Working');
    const second = toast('Done', { variant: 'success', duration: 0 });
    first.update('Updated');
    const before = [...root.querySelectorAll('.toast [role="status"]')].map(node => node.textContent);
    const focused = document.activeElement === input;
    const stack = root.querySelector('.toasts');
    const open = typeof stack.showPopover !== 'function' || stack.matches(':popover-open');
    second.clear();
    const remaining = root.querySelectorAll('.toast').length;
    render(null, root);
    await new Promise(resolve => setTimeout(resolve, 20));
    return { before, focused, open, remaining, cleaned: !stack.querySelector('.toast') };
  });
  expect(result).toEqual({ before: ['Updated', 'Done'], focused: true, open: true, remaining: 1, cleaned: true });
});
