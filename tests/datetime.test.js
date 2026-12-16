import assert from 'node:assert/strict';
import test from 'node:test';
import { formatLocalTime, parseUTC } from '../datetime/time.js';
import { dateParts, difference, formatDate, formatDuration, formatTime, formatRelativeTime, parseDate } from '../datetime/format.js';

test('date formatting uses explicit IANA time zones and stable tokens', () => {
  const value = '2026-08-24T12:34:56.789Z';
  assert.equal(formatDate(value, '{datetime}', { timeZone: 'UTC' }), '2026-08-24 12:34:56');
  assert.equal(formatDate(value, '{yyyy}/{MM}/{dd} {HH}:{mm}', {
    timeZone: 'Asia/Shanghai',
  }), '2026/08/24 20:34');
  assert.deepEqual(dateParts(value, { timeZone: 'UTC' }), {
    day: 24, hour: 12, millisecond: 789, minute: 34,
    month: 8, second: 56, year: 2026,
  });
  assert.throws(() => parseDate('not a date'), RangeError);
});

test('duration differences retain direction and format predictably', () => {
  const duration = difference('2026-08-23T10:00:00Z', '2026-08-24T12:03:04Z');
  assert.equal(duration.sign, -1);
  assert.equal(duration.totalMilliseconds, -93_784_000);
  assert.equal(formatDuration(duration), '-1d2h3m4s');
  assert.equal(formatDuration(duration, { separator: ':' }), '-1:02:03:04');
});

test('elapsed time formats whole seconds as an unbounded minute clock', () => {
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(65.9), '01:05');
  assert.equal(formatTime(3_600), '60:00');
  assert.equal(formatTime(-1), '00:00');
  assert.throws(() => formatTime(Number.NaN), TypeError);
});

test('relative time uses localized largest units and preserves direction', () => {
  const reference = '2026-12-10T12:00:00Z';
  const options = { reference, locale: 'en', numeric: 'always' };
  assert.equal(formatRelativeTime('2026-12-10T11:57:00Z', options), '3 minutes ago');
  assert.equal(formatRelativeTime('2026-12-10T14:00:00Z', options), 'in 2 hours');
  assert.equal(formatRelativeTime(reference, { reference, locale: 'en' }), 'now');
  assert.equal(formatRelativeTime('2026-12-08T12:00:00Z', { ...options, locale: 'zh-CN' }), '2天前');
});

test('parseUTC interprets zone-less ISO and SQL timestamps as UTC without overriding explicit offsets', () => {
  const expected = '2026-12-16T14:05:00.000Z';
  for (const value of ['2026-12-16 14:05:00', '2026-12-16T14:05', expected, '2026-12-16T22:05:00+08:00']) {
    assert.equal(parseUTC(value).toISOString(), expected);
  }
  assert.equal(parseUTC('2026-12-16 14:05:00.7').toISOString(), '2026-12-16T14:05:00.700Z');
  assert.equal(parseUTC(Date.parse(expected)).toISOString(), expected);
  assert.ok(Number.isNaN(parseUTC('invalid').getTime()));
});

test('formatLocalTime formats an instant in the host time zone and accepts display options', () => {
  const date = parseUTC('2026-12-16 14:05:06');
  const opts = { hour: '2-digit', minute: '2-digit' };
  assert.equal(formatLocalTime(date), date.toLocaleTimeString(undefined, opts));
  assert.equal(formatLocalTime(date, { locale: 'en-GB' }), date.toLocaleTimeString('en-GB', opts));
  assert.equal(formatLocalTime(date, { locale: 'en-GB', timeStyle: 'medium' }),
    date.toLocaleTimeString('en-GB', { timeStyle: 'medium' }));
  assert.equal(formatLocalTime(new Date(NaN)), '');
  assert.equal(formatLocalTime(null), '');
  assert.equal(formatLocalTime(0), new Date(0).toLocaleTimeString(undefined, opts));
});
