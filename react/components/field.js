import { cloneElement, h, toChildArray, useId } from '../react.js';
import { cls } from '../../dom/stylesheets.js';
import { Input } from './input.js';
import { Select } from './select.js';

const fieldControls = ['input', 'select', 'textarea', Input, Select];

/** Label a native control and expose its hint or error as an accessible description. */
export function Field({ label, hint, error, required, className, children, ...props }) {
  const id = useId();
  const items = toChildArray(children);
  const controlIndex = items.findIndex(child =>
    fieldControls.includes(child?.type) && child.props.type !== 'hidden');
  const control = items[controlIndex];
  const controlId = control?.props.id || id;
  const message = error || hint;
  const messageId = `${id}-description`;
  const isRequired = required ?? control?.props.required;
  const labelContent = [
    label,
    isRequired && h('span', { className: 'field-required', 'aria-hidden': 'true' }, '*'),
  ];
  if (control) {
    const description = [control.props['aria-describedby'], message && messageId].filter(Boolean).join(' ');
    items[controlIndex] = cloneElement(control, {
      id: controlId,
      required: control.props.required ?? required,
      'aria-describedby': description || undefined,
      'aria-invalid': error ? 'true' : control.props['aria-invalid'],
    });
  }
  return h(control ? 'div' : 'label', { ...props, className: cls('field', error && 'field-invalid', className) },
    h(control ? 'label' : 'span', { className: 'field-label', htmlFor: control ? controlId : undefined }, labelContent),
    items,
    message && h('span', { id: messageId, className: error ? 'field-error' : 'field-hint' }, message));
}

/** A checkbox or radio with its label to the right. Load field.css. */
export const Check = ({ label, className = '', ...inputProps }) =>
  h('label', { className: cls('field-check', className) },
    h('input', { type: 'checkbox', ...inputProps }),
    label);

/**
 * An on/off switch: a native checkbox with role="switch", so it keeps focus,
 * keyboard use and form submission. The label is optional; without one, give
 * it an aria-label or title. Input props such as checked, disabled and
 * onChange go to the checkbox. Load switch.css.
 */
export const Switch = ({ label, className = '', ...inputProps }) =>
  h('label', { className: cls('switch', className) },
    h('input', { type: 'checkbox', role: 'switch', ...inputProps }),
    label);

/**
 * Edits a list of strings, always keeping one empty row to type in.
 * Load field.css.
 */
export function ListInput({ values, onChange, placeholder, inputClassName = 'input', removeLabel = 'Remove' }) {
  const rows = values.length && values[values.length - 1] === '' ? values : [...values, ''];
  const set = (i, value) => onChange(rows
    .map((row, j) => (j === i ? value : row))
    .filter((row, j, all) => row !== '' || j === all.length - 1));
  return h('div', { className: 'list-input' }, rows.map((value, i) =>
    h('div', { className: 'list-input-row', key: i },
      h('input', { className: inputClassName, value, placeholder, onInput: e => set(i, e.currentTarget.value) }),
      value && h('button', {
        type: 'button', className: 'button button-ghost', 'aria-label': removeLabel,
        onClick: () => onChange(rows.filter((_, j) => j !== i)),
      }, '×'))));
}
