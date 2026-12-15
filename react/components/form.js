import { h } from '../react.js';
import { cls } from '../../dom/stylesheets.js';

/** A styled native form. Submission and validation use the standard form events. */
export function Form({ className, children, ...props }) {
  return h('form', { ...props, className: cls('form', className) }, children);
}

export function FormActions({ fill = false, className, children, ...props }) {
  return h('div', { ...props, className: cls('form-actions', fill && 'form-actions-fill', className) }, children);
}
