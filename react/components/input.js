import { h } from '../react.js';
import { cls } from '../../dom/stylesheets.js';

/** A native input styled by input.css. Props and refs go to the input. */
export function Input({ class: classAttribute, className, ...props }) {
  return h('input', { ...props, className: cls('input', classAttribute, className) });
}
