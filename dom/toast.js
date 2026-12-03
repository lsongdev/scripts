/**
 * Bind a replaceable, non-modal notification to existing markup.
 * Duration 0 persists until explicitly cleared. Updating text does not restart
 * the timer. Never changes keyboard focus or opens a modal dialog.
 */
export function createToast({
  element, message, dismiss, onClose,
  schedule = setTimeout, cancel = clearTimeout,
}) {
  let timer, visible = false, disposed = false;
  function stopTimer() {
    if (timer !== undefined) cancel(timer);
    timer = undefined;
  }
  function clear() {
    stopTimer();
    if (!visible) return;
    visible = false;
    element.hidden = true;
    message.textContent = '';
    onClose?.();
  }
  function update(text) {
    if (visible && !disposed) message.textContent = String(text);
  }
  function show(text, { duration = 3000, variant = 'info' } = {}) {
    if (disposed) return;
    if (!Number.isFinite(duration) || duration < 0) throw new RangeError('Invalid toast duration');
    if (!['info', 'success', 'danger'].includes(variant)) throw new RangeError('Invalid toast variant');
    stopTimer();
    visible = true;
    element.classList.toggle('toast-danger', variant === 'danger');
    element.classList.toggle('toast-success', variant === 'success');
    element.hidden = false;
    update(text);
    if (duration > 0) timer = schedule(clear, duration);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    dismiss?.removeEventListener('click', clear);
    clear();
  }
  element.hidden = true;
  dismiss?.addEventListener('click', clear);
  return { show, update, clear, dispose, get visible() { return visible; } };
}

const stacks = new WeakMap();

// A manual popover participates in the browser's top layer without making
// the rest of the page inert. Older browsers retain the ordinary CSS stack.
function showStack(container) {
  if (typeof container.showPopover !== 'function') return;
  container.setAttribute('popover', 'manual');
  if (container.matches(':popover-open')) {
    // Raise above a modal opened since the previous toast, but do not hide a
    // popover while a user is interacting with its dismiss control.
    if (container.contains(container.ownerDocument.activeElement)) return;
    container.hidePopover();
  }
  container.showPopover();
}

function releaseStack(container, document) {
  if (container.children.length) return;
  if (typeof container.hidePopover === 'function' && container.matches(':popover-open')) {
    container.hidePopover();
  }
  if (stacks.get(document) === container) {
    container.remove();
    stacks.delete(document);
  }
}

/** Show a standalone text toast; returns a handle for update or dismissal. */
export function toast(text, {
  container, duration = 3000, variant = 'info', closeLabel = 'Close', signal,
} = {}) {
  signal?.throwIfAborted();
  const document = container?.ownerDocument ?? globalThis.document;
  if (!container) {
    container = stacks.get(document);
    if (!container?.isConnected) {
      container = document.createElement('div');
      container.className = 'toasts';
      document.body.append(container);
      stacks.set(document, container);
    }
  }
  const element = document.createElement('div');
  element.className = 'toast';
  const message = document.createElement('span');
  message.setAttribute('role', 'status');
  message.setAttribute('aria-atomic', 'true');
  const dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.className = 'toast-dismiss';
  dismiss.setAttribute('aria-label', closeLabel);
  dismiss.textContent = '×';
  element.append(message, dismiss);
  container.append(element);
  const handle = createToast({ element, message, dismiss, onClose() {
    signal?.removeEventListener('abort', abort);
    handle.dispose();
    element.remove();
    releaseStack(container, document);
  } });
  const abort = () => handle.clear();
  try {
    handle.show(text, { duration, variant });
    showStack(container);
    signal?.addEventListener('abort', abort, { once: true });
  } catch (error) {
    handle.dispose();
    element.remove();
    releaseStack(container, document);
    throw error;
  }
  return { update: handle.update, clear: handle.clear };
}
