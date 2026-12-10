import test from 'node:test';
import assert from 'node:assert/strict';
import { observeInfiniteScroll } from '../dom/infinite-scroll.js';

test('observes intersections and disconnects with AbortSignal', () => {
  const controller = new AbortController();
  const target = {};
  let callback, disconnected = 0, reached = 0;
  class Observer {
    constructor(fn, options) { callback = fn; assert.equal(options.rootMargin, '0px 0px 200px 0px'); }
    observe(value) { assert.equal(value, target); }
    disconnect() { disconnected++; }
  }
  const dispose = observeInfiniteScroll(target, () => reached++, { Observer, signal: controller.signal });
  callback([{ target, isIntersecting: false }]);
  callback([{ target, isIntersecting: true }]);
  controller.abort();
  callback([{ target, isIntersecting: true }]);
  dispose();
  assert.equal(reached, 1);
  assert.equal(disconnected, 1);
});

test('unsupported observers leave manual controls available', () => {
  const dispose = observeInfiniteScroll({}, () => assert.fail(), { Observer: null });
  dispose();
});
