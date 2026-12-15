import { h } from '../react.js';
import { cls } from '../../dom/stylesheets.js';

/** A native select styled by input.css, populated by options or native children. */
export function Select({ class: classAttribute, className, options, children, ...props }) {
  return h('select', { ...props, className: cls('input', classAttribute, className) },
    options == null ? children : options.map(renderOption));
}

function renderOption(option) {
  const { value, label = value, disabled, selected } = typeof option === 'object'
    ? option
    : { value: option };
  return h('option', { key: value, value, disabled, defaultSelected: selected }, label);
}
