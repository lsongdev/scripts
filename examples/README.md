# Examples

Run `npm ci`, `npm run vendor`, and `node tools/serve.js` from the repository root.
Then open [Scripts Playground](http://127.0.0.1:4173/examples/).

| Implementation | Form | Table | Navigation |
| --- | --- | --- | --- |
| Native HTML / Web Components | [Project settings](./elements/form.html) | [Deployments](./elements/table.html) | [Navbar](./elements/navbar.html), [Sidebar](./elements/sidebar.html) |
| Preact | [Project settings](./react/form.html) | [Deployments](./react/table.html) | [Navbar](./react/navbar.html), [Sidebar](./react/sidebar.html) |

Component examples import the Stylesheets files they need over HTTPS and use inline
scripts. Enter `demo` as the project slug to trigger field validation. Both tables
show sorting, pagination, page jumping, and loading and empty states. The Navbar
examples mark the active page, and the Sidebar examples include a collapsible group.

Import `defineDataTable()` from `elements/table.js` to register the native table.
Set `table.columns` and `table.rows`, and optionally `table.sort` and `table.page`.
Use `caption`, `empty`, `loading`, and `page-size` attributes for the caption,
messages, and pagination. Interactions emit bubbling `sortchange` and `pagechange` events.

The native and Preact tables use the same column format. The former `data` property
is now `rows`, and column `label` is now `title`. Custom cells use
`render(row, index)`. Set `sort: true` or pass a comparator to enable column sorting.

The [IndexedDB example](./indexeddb/) stores notes in the browser. Save another note
with the same title to update it. Notes persist after a reload and can be deleted
individually.

The [date and time example](./time/) has live clocks, a time-zone comparison with
editable formatting, and a duration calculator with localized relative time.
