function size(value, name, fallback) {
  const result = value ?? fallback;
  if (!Number.isFinite(result) || result < 0) throw new RangeError(`${name} must be finite and non-negative`);
  return result;
}
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

/** One pointer resize gesture. Sizes and limits use border-box CSS pixels.
 * getLimits is evaluated per movement; apply replaces the default style writes.
 * Returns an idempotent disposer; cancellation emits resizeend with cancelled=true.
 */
export function bindResizable(handle, {
  target = handle, boundary, axes = 'both',
  minWidth = 0, maxWidth = Number.MAX_SAFE_INTEGER,
  minHeight = 0, maxHeight = Number.MAX_SAFE_INTEGER,
  getLimits = () => ({}), getSize = () => target.getBoundingClientRect(),
  apply, enabled = () => true, signal,
} = {}) {
  if (!['both', 'horizontal', 'vertical'].includes(axes)) throw new TypeError('axes must be both, horizontal, or vertical');
  const horizontal = axes !== 'vertical';
  const vertical = axes !== 'horizontal';
  const defaults = { minWidth, maxWidth, minHeight, maxHeight };
  function limits() {
    const values = { ...defaults, ...getLimits() };
    for (const key of Object.keys(defaults)) values[key] = size(values[key], key, defaults[key]);
    if ((horizontal && values.minWidth > values.maxWidth) || (vertical && values.minHeight > values.maxHeight)) {
      throw new RangeError('minimum size cannot exceed maximum size');
    }
    return values;
  }
  limits();
  signal?.throwIfAborted();
  const touchAction = handle.style.touchAction;
  handle.style.touchAction = 'none';
  let active;
  let disposed = false;
  const emit = (type, sourceEvent, cancelled = false) => {
    const { width, height } = getSize();
    handle.dispatchEvent(new CustomEvent(type, {
      bubbles: true, composed: true, detail: { width, height, target, sourceEvent, cancelled },
    }));
  };
  const end = (event, cancelled = false) => {
    if (!active || (event && event.pointerId !== active.pointerId)) return;
    const { pointerId } = active;
    active = undefined;
    if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
    emit('resizeend', event, cancelled);
  };
  const start = event => {
    if (disposed || active || event.button !== 0 || !enabled()) return;
    const { width, height } = getSize();
    const computed = getComputedStyle(target);
    const extra = properties => computed.boxSizing === 'border-box' ? 0
      : properties.reduce((sum, property) => sum + (Number.parseFloat(computed[property]) || 0), 0);
    handle.setPointerCapture(event.pointerId);
    active = {
      pointerId: event.pointerId, x: event.clientX, y: event.clientY, width, height,
      widthExtra: extra(['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth']),
      heightExtra: extra(['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth']),
    };
    emit('resizestart', event);
    event.preventDefault();
  };
  const move = event => {
    if (!active || event.pointerId !== active.pointerId) return;
    if (!enabled()) { end(event, true); return; }
    try {
      const values = limits();
      const rect = target.getBoundingClientRect();
      const boundaryRect = boundary?.getBoundingClientRect();
      if (boundaryRect) {
        if (horizontal) values.maxWidth = Math.min(values.maxWidth, boundaryRect.right - rect.left);
        if (vertical) values.maxHeight = Math.min(values.maxHeight, boundaryRect.bottom - rect.top);
      }
      if ((horizontal && values.maxWidth < values.minWidth) || (vertical && values.maxHeight < values.minHeight)) {
        throw new RangeError('boundary is smaller than the configured minimum size');
      }
      const current = getSize();
      const width = horizontal ? clamp(active.width + event.clientX - active.x, values.minWidth, values.maxWidth) : current.width;
      const height = vertical ? clamp(active.height + event.clientY - active.y, values.minHeight, values.maxHeight) : current.height;
      if (apply) apply({ width, height, target, sourceEvent: event });
      else {
        if (horizontal) target.style.width = `${Math.max(0, width - active.widthExtra)}px`;
        if (vertical) target.style.height = `${Math.max(0, height - active.heightExtra)}px`;
      }
      emit('resize', event);
      event.preventDefault();
    } catch (error) { end(event, true); throw error; }
  };
  const up = event => end(event);
  const cancel = event => end(event, true);
  const listeners = { pointerdown: start, pointermove: move, pointerup: up, pointercancel: cancel, lostpointercapture: cancel };
  for (const [type, listener] of Object.entries(listeners)) handle.addEventListener(type, listener);
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    end(undefined, true);
    for (const [type, listener] of Object.entries(listeners)) handle.removeEventListener(type, listener);
    handle.style.touchAction = touchAction;
    signal?.removeEventListener('abort', dispose);
  };
  signal?.addEventListener('abort', dispose, { once: true });
  return dispose;
}

/** Split two adjacent flex panels. The parent must use row/column flex layout.
 * The flex container contains before, handle, after in this order.
 * Owns pointer/keyboard input, proportional layout, optional persistence, and ARIA.
 * When minimum sizes cannot fit, they shrink proportionally. Disabled media restores
 * the panels' original inline sizing. Double-click resets the initial proportion.
 */
export function bindSplitter(handle, {
  before = handle.previousElementSibling, after = handle.nextElementSibling,
  axis = 'horizontal', minBefore = 0, minAfter = 0,
  initialRatio, storageKey, media, step = 10, signal,
} = {}) {
  if (!['horizontal', 'vertical'].includes(axis)) throw new TypeError('axis must be horizontal or vertical');
  if (!before || !after || before.parentElement !== handle.parentElement || after.parentElement !== handle.parentElement) {
    throw new TypeError('split panels and handle must share a parent');
  }
  minBefore = size(minBefore, 'minBefore', 0);
  minAfter = size(minAfter, 'minAfter', 0);
  step = size(step, 'step', 10);
  if (initialRatio !== undefined && (!Number.isFinite(initialRatio) || initialRatio < 0 || initialRatio > 1)) throw new RangeError('initialRatio must be between 0 and 1');
  signal?.throwIfAborted();
  const parent = handle.parentElement;
  const dimension = axis === 'horizontal' ? 'width' : 'height';
  const query = media ? matchMedia(media) : null;
  const enabled = () => !query || query.matches;
  const panels = [before, after];
  const properties = ['flex', dimension];
  const original = panels.map(panel => properties.map(property => [property, panel.style.getPropertyValue(property), panel.style.getPropertyPriority(property)]));
  const attributes = ['role', 'tabindex', 'aria-orientation', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-disabled'];
  const originalAttributes = attributes.map(name => [name, handle.getAttribute(name)]);
  const restore = () => panels.forEach((panel, index) => original[index].forEach(([property, value, priority]) => {
    if (value) panel.style.setProperty(property, value, priority);
    else panel.style.removeProperty(property);
  }));
  const measure = element => element.getBoundingClientRect()[dimension];
  let ratio = initialRatio;
  let defaultRatio;
  try {
    const saved = storageKey ? localStorage.getItem(storageKey) : null;
    const value = saved === null ? NaN : Number(saved);
    if (Number.isFinite(value) && value >= 0 && value <= 1) ratio = value;
  } catch { /* Storage is optional. */ }
  const save = () => { try { if (storageKey) localStorage.setItem(storageKey, String(ratio)); } catch { /* Storage is optional. */ } };
  const bounds = () => {
    const css = getComputedStyle(parent);
    const padding = axis === 'horizontal' ? ['paddingLeft', 'paddingRight'] : ['paddingTop', 'paddingBottom'];
    const margins = axis === 'horizontal' ? ['marginLeft', 'marginRight'] : ['marginTop', 'marginBottom'];
    const gap = parseFloat(axis === 'horizontal' ? css.columnGap : css.rowGap) || 0;
    const total = Math.max(0, (axis === 'horizontal' ? parent.clientWidth : parent.clientHeight)
      - padding.reduce((sum, key) => sum + (parseFloat(css[key]) || 0), 0)
      - measure(handle) - gap * 2
      - [before, handle, after].reduce((sum, element) => {
        const style = getComputedStyle(element);
        return sum + margins.reduce((value, key) => value + (parseFloat(style[key]) || 0), 0);
      }, 0));
    const scale = Math.min(1, total / (minBefore + minAfter || 1));
    return { total, min: minBefore * scale, max: total - minAfter * scale };
  };
  function apply(value, remember = true) {
    const { total, min, max } = bounds();
    if (!enabled() || total <= 0) return;
    value = clamp(value, min, max);
    before.style.flex = '0 0 auto';
    before.style[dimension] = `${Math.max(0, value - boxExtra(before))}px`;
    after.style.flex = '1 1 0px';
    after.style[dimension] = 'auto';
    if (remember) ratio = value / total;
    handle.setAttribute('aria-valuemin', String(Math.round(min / total * 100)));
    handle.setAttribute('aria-valuemax', String(Math.round(max / total * 100)));
    handle.setAttribute('aria-valuenow', String(Math.round(value / total * 100)));
  }
  function boxExtra(element) {
    const css = getComputedStyle(element);
    if (css.boxSizing === 'border-box') return 0;
    const properties = axis === 'horizontal' ? ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth']
      : ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth'];
    return properties.reduce((sum, property) => sum + (parseFloat(css[property]) || 0), 0);
  }
  const layout = () => {
    handle.setAttribute('aria-disabled', String(!enabled()));
    handle.tabIndex = enabled() ? 0 : -1;
    if (!enabled()) { restore(); return; }
    const { total } = bounds();
    if (total <= 0) return;
    defaultRatio ??= initialRatio ?? measure(before) / total;
    ratio ??= defaultRatio;
    apply(total * ratio, false);
  };
  handle.setAttribute('role', 'separator');
  handle.setAttribute('aria-orientation', axis === 'horizontal' ? 'vertical' : 'horizontal');
  const disposeResize = bindResizable(handle, {
    target: before, axes: axis, enabled,
    getLimits: () => {
      const { min, max } = bounds();
      return axis === 'horizontal' ? { minWidth: min, maxWidth: max } : { minHeight: min, maxHeight: max };
    },
    apply: value => apply(value[dimension]),
  });
  const keyboard = event => {
    if (!enabled()) return;
    const { min, max } = bounds();
    const negative = axis === 'horizontal' ? 'ArrowLeft' : 'ArrowUp';
    const positive = axis === 'horizontal' ? 'ArrowRight' : 'ArrowDown';
    let value = measure(before);
    if (event.key === negative) value -= step * (event.shiftKey ? 5 : 1);
    else if (event.key === positive) value += step * (event.shiftKey ? 5 : 1);
    else if (event.key === 'Home') value = min;
    else if (event.key === 'End') value = max;
    else return;
    event.preventDefault();
    apply(value);
    save();
  };
  const reset = () => { if (enabled() && defaultRatio !== undefined) { ratio = defaultRatio; layout(); save(); } };
  handle.addEventListener('keydown', keyboard);
  handle.addEventListener('dblclick', reset);
  handle.addEventListener('resizeend', save);
  const observer = new ResizeObserver(layout);
  observer.observe(parent);
  query?.addEventListener('change', layout);
  layout();
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    disposeResize();
    observer.disconnect();
    query?.removeEventListener('change', layout);
    handle.removeEventListener('keydown', keyboard);
    handle.removeEventListener('dblclick', reset);
    handle.removeEventListener('resizeend', save);
    restore();
    for (const [name, value] of originalAttributes) {
      if (value === null) handle.removeAttribute(name); else handle.setAttribute(name, value);
    }
    signal?.removeEventListener('abort', dispose);
  };
  signal?.addEventListener('abort', dispose, { once: true });
  return dispose;
}
