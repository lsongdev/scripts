function assertDialog(value) {
  const DialogElement = value?.ownerDocument?.defaultView?.HTMLDialogElement;
  if (!DialogElement || !(value instanceof DialogElement)) {
    throw new TypeError('Expected an HTMLDialogElement');
  }
  return value;
}

/** Create a dialog from safe text or an existing Node. */
export function createDialog(content = '') {
  const dialog = document.createElement('dialog');
  if (content instanceof Node) dialog.append(content);
  else dialog.textContent = String(content);
  return dialog;
}

/**
 * Create a dialog from trusted HTML without sanitization.
 * Never pass untrusted input.
 */
export function createDialogFromHTMLUnsafe(html) {
  const dialog = document.createElement('dialog');
  dialog.innerHTML = html;
  return dialog;
}

/**
 * Bind explicit close controls and optional backdrop dismissal. A backdrop
 * click closes only when the press also started on the backdrop, so a text
 * selection dragged out of the dialog does not dismiss it.
 */
export function bindDialog(dialog, {
  closeOnBackdrop = true,
  signal,
} = {}) {
  assertDialog(dialog);
  signal?.throwIfAborted();

  const outside = event => {
    const bounds = dialog.getBoundingClientRect();
    return event.clientX < bounds.left || event.clientX > bounds.right
      || event.clientY < bounds.top || event.clientY > bounds.bottom;
  };
  let pressedOutside = false;
  const pointerdown = event => {
    pressedOutside = event.target === dialog && outside(event);
  };

  const click = event => {
    const target = event.target instanceof dialog.ownerDocument.defaultView.Element ? event.target : null;
    const button = target?.closest('[data-dialog-close]');
    if (button && dialog.contains(button)) {
      event.preventDefault();
      dialog.close(button.value || button.dataset.dialogValue || '');
      return;
    }

    if (!closeOnBackdrop || event.target !== dialog || !pressedOutside) return;
    pressedOutside = false;
    if (outside(event)) dialog.close('cancel');
  };

  dialog.addEventListener('pointerdown', pointerdown, { signal });
  dialog.addEventListener('click', click, { signal });
  return () => {
    dialog.removeEventListener('pointerdown', pointerdown);
    dialog.removeEventListener('click', click);
  };
}

/** Show a dialog and restore focus after it closes. */
export function showDialog(dialog, {
  initialFocus,
  modal = true,
  signal,
} = {}) {
  assertDialog(dialog);
  signal?.throwIfAborted();
  const document = dialog.ownerDocument;
  if (!dialog.isConnected) document.body.append(dialog);

  const previousFocus = document.activeElement instanceof document.defaultView.HTMLElement
    ? document.activeElement
    : null;
  const abort = () => {
    if (dialog.open) dialog.close('abort');
  };
  dialog.addEventListener('close', () => {
    signal?.removeEventListener('abort', abort);
    if (previousFocus?.isConnected) previousFocus.focus();
  }, { once: true });
  signal?.addEventListener('abort', abort, { once: true });

  if (!dialog.open) modal ? dialog.showModal() : dialog.show();
  const focusTarget = typeof initialFocus === 'string'
    ? dialog.querySelector(initialFocus)
    : initialFocus;
  focusTarget?.focus();
  return dialog;
}

/** Create a semantic form-method=dialog with safe text/Node content. */
export function createSimpleDialog(title, content, buttons = []) {
  const dialog = document.createElement('dialog');
  dialog.className = 'dialog';

  const heading = document.createElement('h3');
  heading.textContent = title;
  dialog.setAttribute('aria-label', String(title));
  const header = document.createElement('header');
  header.className = 'dialog-header';
  header.append(heading);

  const body = document.createElement('div');
  body.className = 'dialog-body';
  if (content instanceof Node) body.append(content);
  else {
    const message = document.createElement('p');
    message.className = 'dialog-message';
    message.style.whiteSpace = 'pre-wrap';
    message.textContent = String(content);
    body.append(message);
  }

  const footer = document.createElement('footer');
  footer.className = 'dialog-footer';
  for (const { text, value, className = '' } of buttons) {
    const button = document.createElement('button');
    button.type = 'submit';
    button.value = value;
    button.className = className;
    button.textContent = text;
    footer.append(button);
  }

  const form = document.createElement('form');
  form.method = 'dialog';
  form.append(header, body, footer);
  dialog.append(form);
  return dialog;
}

// Shared lifetime for the three browser-style shortcuts.
async function runSimpleDialog(dialog, { initialFocus, closeOnBackdrop = true, signal } = {}) {
  signal?.throwIfAborted();
  const bindings = new AbortController();
  try {
    bindDialog(dialog, { closeOnBackdrop, signal: bindings.signal });
    return await new Promise((resolve, reject) => {
      const finish = () => {
        signal?.removeEventListener('abort', abort);
        resolve(dialog.returnValue);
      };
      const abort = () => {
        dialog.removeEventListener('close', finish);
        if (dialog.open) dialog.close('abort');
        reject(signal.reason);
      };
      dialog.addEventListener('close', finish, { once: true });
      signal?.addEventListener('abort', abort, { once: true });
      try {
        showDialog(dialog, { initialFocus });
      } catch (error) {
        signal?.removeEventListener('abort', abort);
        dialog.removeEventListener('close', finish);
        reject(error);
      }
    });
  } finally {
    bindings.abort();
    if (dialog.open) dialog.close();
    dialog.remove();
  }
}

/** Show a message and resolve when dismissed. */
export async function alertDialog(message, {
  title = 'Alert',
  confirmText = 'OK',
  confirmClass = 'button button-primary',
  closeOnBackdrop = true,
  signal,
} = {}) {
  const dialog = createSimpleDialog(title, message, [
    { text: confirmText, value: 'confirm', className: confirmClass },
  ]);
  await runSimpleDialog(dialog, { initialFocus: '[value="confirm"]', closeOnBackdrop, signal });
}

/** Resolve true only on explicit confirmation; cancellation resolves false. */
export async function confirmDialog(message, {
  title = 'Confirm',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  confirmClass = 'button button-primary',
  cancelClass = 'button button-secondary',
  closeOnBackdrop = true,
  signal,
} = {}) {
  const dialog = createSimpleDialog(title, message, [
    { text: cancelText, value: 'cancel', className: cancelClass },
    { text: confirmText, value: 'confirm', className: confirmClass },
  ]);
  return await runSimpleDialog(dialog, { initialFocus: '[value="cancel"]', closeOnBackdrop, signal }) === 'confirm';
}

/** Resolve the entered string (including empty strings), or null on dismissal. */
export async function promptDialog(message, {
  title = 'Prompt',
  value = '',
  placeholder = '',
  confirmText = 'OK',
  cancelText = 'Cancel',
  confirmClass = 'button button-primary',
  cancelClass = 'button button-secondary',
  inputClass = 'input',
  closeOnBackdrop = true,
  signal,
} = {}) {
  const label = document.createElement('label');
  label.className = 'dialog-field';
  label.append(message instanceof Node ? message : String(message));
  const input = document.createElement('input');
  input.type = 'text';
  input.className = inputClass;
  input.value = value;
  input.placeholder = placeholder;
  label.append(input);
  const dialog = createSimpleDialog(title, label, [
    { text: cancelText, value: 'cancel', className: cancelClass },
    { text: confirmText, value: 'confirm', className: confirmClass },
  ]);
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      dialog.close('confirm');
    }
  });
  const pending = runSimpleDialog(dialog, { initialFocus: input, closeOnBackdrop, signal });
  if (dialog.open) input.select();
  return await pending === 'confirm' ? input.value : null;
}
