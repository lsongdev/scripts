import { cls } from './stylesheets.js';

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const blank = value => value == null || value === '';

function compareValues(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (a instanceof Date && b instanceof Date) return a - b;
  return collator.compare(String(a), String(b));
}

export function sortTableRows(rows, columns, sort) {
  const column = sort && columns.find(column => column.key === sort.key && column.sort);
  if (!column) return rows;
  const sign = sort.direction === 'desc' ? -1 : 1;
  const compare = typeof column.sort === 'function'
    ? (a, b) => sign * column.sort(a, b)
    : (a, b) => {
      const left = a[column.key];
      const right = b[column.key];
      if (blank(left) || blank(right)) return Number(blank(left)) - Number(blank(right));
      return sign * compareValues(left, right);
    };
  return [...rows].sort(compare);
}

export function tablePage(rows, pageSize, requestedPage) {
  if (!Number.isInteger(pageSize) || pageSize <= 0) return { rows, page: 1, pageCount: 1 };
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(pageCount, Math.max(1, requestedPage));
  return { rows: rows.slice((page - 1) * pageSize, page * pageSize), page, pageCount };
}

export function tableCellProps(column) {
  const style = {};
  if (column.align) style.textAlign = column.align;
  if (column.width != null) style.width = typeof column.width === 'number' ? `${column.width}px` : column.width;
  return { className: cls(column.grow && 'table-grow', column.className), style };
}

export function tableSortDirection(column, sort) {
  return sort?.key === column.key ? sort.direction : null;
}

export function nextTableSort(column, direction) {
  return { key: column.key, direction: direction === 'asc' ? 'desc' : 'asc' };
}

export function tableSortAria(direction) {
  return direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none';
}

export function tableSortIndicator(direction) {
  return direction === 'asc' ? '▲' : direction === 'desc' ? '▼' : '';
}
