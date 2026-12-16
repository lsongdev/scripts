import assert from 'node:assert/strict';
import test from 'node:test';
import diff from '../array/key-diff.js';

test('key diff reports updates, moves, insertions, and removals', () => {
  const effects = [];
  const a = { key: 'a' };
  const updated = { key: 'a', value: 1 };
  const b = { key: 'b' };
  const c = { key: 'c' };
  const d = { key: 'd' };

  diff([a, b, c], [b, updated, d], (...effect) => effects.push(effect));

  assert.deepEqual(effects, [
    [diff.MOVE, b, b, 0],
    [diff.MOVE, a, updated, 1],
    [diff.CREATE, null, d, 2],
    [diff.REMOVE, c],
  ]);

  effects.length = 0;
  diff([a], [updated], (...effect) => effects.push(effect));
  assert.deepEqual(effects, [[diff.UPDATE, a, updated]]);
});
