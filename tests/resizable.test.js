import assert from 'node:assert/strict';
import test from 'node:test';
import { bindResizable } from '../dom/resizable.js';

class Handle extends EventTarget {
  style = {};
  capture;
  rect = { width: 100, height: 60, left: 0, top: 0 };
  getBoundingClientRect() { return this.rect; }
  setPointerCapture(id) { this.capture = id; }
  hasPointerCapture(id) { return this.capture === id; }
  releasePointerCapture(id) { if (this.capture === id) this.capture = undefined; }
}
function pointer(target, type, x = 0, y = 0, pointerId = 1) {
  const event = new Event(type, { cancelable: true });
  Object.assign(event, { pointerId, button: 0, clientX: x, clientY: y });
  target.dispatchEvent(event);
}
globalThis.getComputedStyle = () => ({ boxSizing: 'border-box' });

test('controlled resizing applies fresh limits without writing inline width', () => {
  const handle = new Handle();
  let maxWidth = 150;
  const dispose = bindResizable(handle, {
    axes: 'horizontal', getLimits: () => ({ maxWidth }),
    apply: ({ width }) => { handle.rect.width = width; },
  });
  pointer(handle, 'pointerdown');
  pointer(handle, 'pointermove', 100, 100);
  assert.equal(handle.rect.width, 150);
  maxWidth = 130;
  pointer(handle, 'pointermove', 100, 100);
  assert.equal(handle.rect.width, 130);
  assert.equal(handle.style.width, undefined);
  assert.equal(handle.rect.height, 60);
  pointer(handle, 'pointerup');
  dispose();
});

test('inactive pointer is ignored and boundary checks only constrain the active axis', () => {
  const handle = new Handle();
  const boundary = { getBoundingClientRect: () => ({ right: 140, bottom: 0 }) };
  const dispose = bindResizable(handle, { axes: 'horizontal', boundary, minHeight: 100 });
  pointer(handle, 'pointerdown');
  pointer(handle, 'pointermove', 90, 0, 2);
  assert.equal(handle.style.width, undefined);
  pointer(handle, 'pointermove', 90, 0);
  assert.equal(handle.style.width, '140px');
  assert.equal(handle.style.height, undefined);
  dispose();
});

for (const ending of ['pointercancel', 'lostpointercapture', 'abort', 'dispose']) {
  test(`${ending} releases capture, ends once and permits deterministic cleanup`, () => {
    const handle = new Handle();
    const controller = new AbortController();
    const endings = [];
    handle.addEventListener('resizeend', event => endings.push(event.detail));
    const dispose = bindResizable(handle, { signal: controller.signal });
    pointer(handle, 'pointerdown');
    if (ending === 'abort') controller.abort();
    else if (ending === 'dispose') dispose();
    else pointer(handle, ending);
    assert.equal(handle.capture, undefined);
    assert.equal(endings.length, 1);
    assert.equal(endings[0].cancelled, true);
    pointer(handle, 'pointerup');
    dispose();
    dispose();
    assert.equal(endings.length, 1);
    assert.equal(handle.style.touchAction, undefined);
  });
}

test('normal pointer completion ends once without cancellation', () => {
  const handle = new Handle();
  const endings = [];
  handle.addEventListener('resizeend', event => endings.push(event.detail.cancelled));
  const dispose = bindResizable(handle);
  pointer(handle, 'pointerdown');
  pointer(handle, 'pointerup');
  pointer(handle, 'lostpointercapture');
  assert.deepEqual(endings, [false]);
  dispose();
});
