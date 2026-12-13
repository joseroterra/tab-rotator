import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCountdown, readWindowTiming } from '../countdown.js';

test('counts down against an absolute deadline and rounds partial seconds up', () => {
  assert.equal(formatCountdown(30000, 0), '00:30');
  assert.equal(formatCountdown(30000, 1000), '00:29');
  assert.equal(formatCountdown(30000, 1501), '00:29');
  assert.equal(formatCountdown(30000, 2000), '00:28');
});
test('formats minutes and hours without wrapping at 24 hours', () => {
  assert.equal(formatCountdown(300000, 0), '05:00');
  assert.equal(formatCountdown(3661000, 0), '01:01:01');
  assert.equal(formatCountdown(86400000, 0), '24:00:00');
});
test('does not invent a new deadline when the alarm is delayed', () => {
  assert.equal(formatCountdown(30000, 30000), '00:00');
  assert.equal(formatCountdown(30000, 31000), '00:00');
  assert.equal(formatCountdown(60000, 31000), '00:29');
});
test('handles a missing or invalid scheduled time', () => {
  for (const value of [null, undefined, NaN, Infinity, '30000']) {
    assert.equal(formatCountdown(value, 0), '--:--');
  }
});
test('reads only the matching window alarm and picks up its next deadline', async () => {
  let deadline = 30000;
  const calls = [];
  const api = {
    storage: { session: { get: async key => ({ [key]: { enabled: true } }) } },
    alarms: { get: async key => { calls.push(key); return { scheduledTime: deadline }; } }
  };
  assert.equal((await readWindowTiming(api, 42)).scheduledTime, 30000);
  deadline = 60000;
  assert.equal((await readWindowTiming(api, 42)).scheduledTime, 60000);
  await readWindowTiming(api, 7);
  assert.deepEqual(calls, ['rotation:42', 'rotation:42', 'rotation:7']);
});
test('paused and stopped windows have no countdown and do not query alarms', async () => {
  const api = {
    storage: { session: { get: async key => key === 'rotation:1' ? { [key]: { enabled: false } } : {} } },
    alarms: { get: async () => assert.fail('Unexpected alarm lookup') }
  };
  assert.deepEqual(await readWindowTiming(api, 1), { config: { enabled: false }, scheduledTime: null });
  assert.deepEqual(await readWindowTiming(api, 2), { config: null, scheduledTime: null });
});
test('running without an alarm displays an unknown deadline, and invalid IDs are rejected', async () => {
  const api = {
    storage: { session: { get: async key => ({ [key]: { enabled: true } }) } },
    alarms: { get: async () => undefined }
  };
  assert.equal((await readWindowTiming(api, 1)).scheduledTime, null);
  await assert.rejects(readWindowTiming(api, -1), /Invalid window/);
});
