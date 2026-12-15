import { h, useEffect, useState } from '../react.js';
import { cls } from '../../dom/stylesheets.js';
import {
  nextTableSort, sortTableRows, tableCellProps, tablePage, tableSortAria,
  tableSortDirection, tableSortIndicator,
} from '../../dom/table.js';
import { Loading } from './feedback.js';
import { Pagination } from './pagination.js';

/**
 * A table that scrolls sideways on narrow screens instead of wrapping its
 * cells; framed (the default) draws a border for a table standing on its
 * own, and false suits one inside a card. table.css.
 *
 * Give it `columns` and `rows` to have it render the header and body:
 *
 *   columns: [{ key, title, render(row, index), align, grow, width, className, sort }]
 *
 * A cell shows `render(row, index)`, or `row[key]` without render. `align`
 * ("start", "center", "end") aligns the header and cells; `grow` lets the
 * column take the free width and wrap (cells otherwise stay on one line);
 * `width` fixes a column's width (any CSS length); `className` goes on both. `sort` makes the column sortable from its header: true compares
 * `row[key]` (numbers numerically, text in the user's locale, empty values
 * last), or pass a compare(a, b) function of rows. Sorting is the table's
 * own state, starting from `defaultSort` ({ key, direction: "asc" | "desc" }),
 * unless `sort` and `onSort` control it.
 *
 * `rowKey` names the field (or is a function of the row) that keys rows;
 * `rowProps(row, index)` adds attributes to a row, such as a class or a
 * click handler. With no rows, `empty` shows in a single cell. Pass `loading` to show
 * a loading status, or pass content as `loading` to customize the message.
 *
 * `pageSize` shows that many rows at a time, with a Pagination below them;
 * `pagination` passes it props such as `jump` or `labels`. Sorting returns
 * to the first page. Rows paged by a server instead are shown as given, with
 * your own Pagination in `footer`, which renders below the rows inside the
 * frame.
 *
 * Without columns, children are the table's sections and rows.
 */
export function Table({
  columns, rows = [], rowKey, rowProps, empty, loading, caption,
  sort: controlled, defaultSort = null, onSort,
  pageSize, pagination, footer,
  framed = true, className = '', children, ...props
}) {
  const [own, setOwn] = useState(defaultSort);
  const [wanted, setPage] = useState(1);
  const sort = controlled !== undefined ? controlled : own;
  const current = columns ? tablePage(sortTableRows(rows, columns, sort), pageSize, wanted) : null;
  const page = current?.page;
  useEffect(() => {
    if (page !== undefined) setPage(wanted => Math.min(wanted, page));
  }, [page]);
  const pager = !loading && current?.pageCount > 1
    ? h(Pagination, { ...pagination, page: current.page, pageCount: current.pageCount, onChange: setPage })
    : null;
  const content = columns
    ? [
      caption != null && h('caption', { key: 'caption' }, caption),
      h('thead', { key: 'head' }, h('tr', null, columns.map(column => header(column, sort, next => {
        if (controlled === undefined) setOwn(next);
        setPage(1);
        onSort?.(next);
      })))),
      h('tbody', { key: 'body' }, loading
        ? messageRow(columns, loading === true ? h(Loading) : h(Loading, null, loading))
        : body(columns, current.rows, rowKey, rowProps, empty)),
    ]
    : children;
  const table = h('table', { ...props, 'aria-busy': loading ? 'true' : props['aria-busy'], className: cls('table', className) }, content);
  if (footer == null && !pager) {
    return h('div', { className: cls('table-scroll', framed && 'table-framed') }, table);
  }
  // The footer stays put while a wide table scrolls sideways above it.
  return h('div', { className: cls(framed && 'table-framed') },
    h('div', { className: 'table-scroll' }, table),
    h('div', { className: 'table-footer' }, footer, pager));
}

function header(column, sort, setSort) {
  const props = { key: column.key, scope: 'col', ...tableCellProps(column) };
  if (!column.sort) return h('th', props, column.title);
  const direction = tableSortDirection(column, sort);
  return h('th', { ...props, 'aria-sort': tableSortAria(direction) },
    h('button', { type: 'button', className: 'table-sort', onClick: () => setSort(nextTableSort(column, direction)) },
      column.title,
      h('span', { className: 'table-sort-indicator', 'aria-hidden': 'true' }, tableSortIndicator(direction))));
}

function messageRow(columns, content) {
  return h('tr', { className: 'table-empty-row' },
    h('td', { className: 'table-empty', colSpan: columns.length }, content));
}

function body(columns, rows, rowKey, rowProps, empty) {
  if (!rows.length) {
    return empty == null ? null : messageRow(columns, empty);
  }
  return rows.map((row, index) => {
    const key = typeof rowKey === 'function' ? rowKey(row, index) : rowKey != null ? row[rowKey] : index;
    return h('tr', { key, ...rowProps?.(row, index) }, columns.map(column =>
      h('td', { key: column.key, ...tableCellProps(column) },
        column.render ? column.render(row, index) : row[column.key])));
  });
}
