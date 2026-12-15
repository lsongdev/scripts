import {
  nextTableSort, sortTableRows, tableCellProps, tablePage, tableSortAria,
  tableSortDirection, tableSortIndicator,
} from '../dom/table.js';
import { defineElement } from './define.js';

/**
 * A light DOM table styled by stylesheets. Set columns and rows as properties.
 * Columns support title, sort, align, width, grow, className and render(row, index).
 * Use caption, empty, loading and page-size attributes for presentation.
 */
export class DataTable extends HTMLElement {
  static observedAttributes = ['caption', 'empty', 'loading', 'page-size'];

  #columns = [];
  #rows = [];
  #sort = null;
  #page = 1;
  #table;
  #frame;
  #footer;
  #previous;
  #next;
  #pageInput;

  connectedCallback() {
    if (this.#table) return;
    const doc = this.ownerDocument;
    this.#frame = doc.createElement('div');
    this.#frame.className = 'table-framed';
    const scroll = doc.createElement('div');
    scroll.className = 'table-scroll';
    this.#table = doc.createElement('table');
    this.#table.className = 'table';
    this.#table.createTHead();
    this.#table.createTBody();
    scroll.append(this.#table);
    this.#frame.append(scroll);
    this.#createPagination();
    this.replaceChildren(this.#frame);
    this.#renderHeaders();
    this.#render();
  }

  attributeChangedCallback() {
    this.#render();
  }

  get columns() {
    return this.#columns;
  }

  set columns(columns) {
    if (!Array.isArray(columns)) throw new TypeError('columns must be an array');
    this.#columns = Object.freeze(columns.map(column => {
      if (typeof column?.key !== 'string' || !column.key) {
        throw new TypeError('Each table column requires a non-empty key');
      }
      if (column.render !== undefined && typeof column.render !== 'function') {
        throw new TypeError('column.render must be a function');
      }
      return Object.freeze({ ...column });
    }));
    if (this.#table) this.#renderHeaders();
    this.#render();
  }

  get rows() {
    return this.#rows;
  }

  set rows(rows) {
    if (!Array.isArray(rows)) throw new TypeError('rows must be an array');
    this.#rows = Object.freeze([...rows]);
    this.#render();
  }

  get sort() {
    return this.#sort;
  }

  set sort(sort) {
    this.#sort = sort;
    this.#page = 1;
    this.#render();
  }

  get page() {
    return this.#page;
  }

  set page(page) {
    if (!Number.isInteger(page)) throw new TypeError('page must be an integer');
    this.#page = page;
    this.#render();
  }

  #createPagination() {
    const doc = this.ownerDocument;
    this.#footer = doc.createElement('div');
    this.#footer.className = 'table-footer';
    const nav = doc.createElement('nav');
    nav.className = 'pagination';
    nav.setAttribute('aria-label', 'Pagination');
    const button = (label, text, step) => {
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'pagination-item';
      button.setAttribute('aria-label', label);
      button.textContent = text;
      button.addEventListener('click', () => this.#goToPage(this.page + step));
      return button;
    };
    this.#previous = button('Previous page', '‹', -1);
    this.#next = button('Next page', '›', 1);
    const label = doc.createElement('label');
    label.className = 'pagination-jump';
    label.textContent = 'Go to';
    this.#pageInput = doc.createElement('input');
    this.#pageInput.type = 'number';
    this.#pageInput.className = 'input';
    this.#pageInput.min = 1;
    this.#pageInput.addEventListener('change', () => this.#commitPage());
    this.#pageInput.addEventListener('keydown', event => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      this.#commitPage();
    });
    label.append(this.#pageInput);
    nav.append(this.#previous, this.#next, label);
    this.#footer.append(nav);
  }

  #commitPage() {
    const value = this.#pageInput.valueAsNumber;
    if (Number.isFinite(value)) this.#goToPage(Math.round(value));
    this.#pageInput.value = this.page;
  }

  #goToPage(target) {
    const previous = this.page;
    this.page = target;
    if (this.page !== previous) {
      this.dispatchEvent(new CustomEvent('pagechange', { bubbles: true, detail: { page: this.page } }));
    }
  }

  #renderHeaders() {
    const doc = this.ownerDocument;
    const row = doc.createElement('tr');
    for (const column of this.#columns) {
      const heading = doc.createElement('th');
      heading.scope = 'col';
      this.#styleCell(heading, column);
      const title = column.title ?? column.key;
      if (column.sort) {
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = 'table-sort';
        const indicator = doc.createElement('span');
        indicator.className = 'table-sort-indicator';
        indicator.setAttribute('aria-hidden', 'true');
        button.append(title, indicator);
        button.addEventListener('click', () => {
          this.sort = nextTableSort(column, tableSortDirection(column, this.sort));
          this.dispatchEvent(new CustomEvent('sortchange', { bubbles: true, detail: this.sort }));
        });
        heading.append(button);
      } else {
        heading.append(title);
      }
      row.append(heading);
    }
    this.#table.tHead.replaceChildren(row);
  }

  #styleCell(cell, column) {
    const { className, style } = tableCellProps(column);
    cell.className = className;
    Object.assign(cell.style, style);
  }

  #render() {
    if (!this.#table) return;
    const caption = this.getAttribute('caption');
    if (caption == null) this.#table.deleteCaption();
    else this.#table.createCaption().textContent = caption;

    Array.from(this.#table.tHead.rows[0].cells).forEach((cell, index) => {
      const column = this.#columns[index];
      if (!column.sort) return;
      const direction = tableSortDirection(column, this.sort);
      cell.setAttribute('aria-sort', tableSortAria(direction));
      cell.querySelector('.table-sort-indicator').textContent = tableSortIndicator(direction);
    });

    const loading = this.getAttribute('loading');
    if (loading != null) this.#table.setAttribute('aria-busy', 'true');
    else this.#table.removeAttribute('aria-busy');
    const sorted = sortTableRows(this.#rows, this.#columns, this.sort);
    const current = tablePage(sorted, Number(this.getAttribute('page-size')), this.page);
    this.#page = current.page;
    const body = this.#table.tBodies[0];
    body.replaceChildren();
    if (loading != null || !current.rows.length) {
      const message = loading == null ? (this.getAttribute('empty') ?? 'No rows') : (loading || 'Loading…');
      const row = body.insertRow();
      row.className = 'table-empty-row';
      const cell = row.insertCell();
      cell.className = 'table-empty';
      cell.colSpan = this.#columns.length;
      if (loading == null) {
        cell.textContent = message;
      } else {
        const status = this.ownerDocument.createElement('span');
        status.setAttribute('role', 'status');
        status.textContent = message;
        cell.append(status);
      }
    } else {
      current.rows.forEach((item, index) => {
        const row = body.insertRow();
        for (const column of this.#columns) {
          const cell = row.insertCell();
          this.#styleCell(cell, column);
          const value = column.render ? column.render(item, index) : item[column.key];
          cell.append(value ?? '');
        }
      });
    }
    this.#previous.disabled = current.page === 1;
    this.#next.disabled = current.page === current.pageCount;
    this.#pageInput.max = current.pageCount;
    this.#pageInput.value = current.page;
    if (current.pageCount <= 1 || loading != null) this.#footer.remove();
    else if (!this.#footer.parentNode) this.#frame.append(this.#footer);
  }
}

export const defineDataTable = registry =>
  defineElement('data-table', DataTable, undefined, registry);
