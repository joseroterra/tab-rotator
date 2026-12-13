import test from 'node:test';
import assert from 'node:assert/strict';
import { createNotifier, statusMessage, notificationPermission } from '../notifications.js';

function fixture(granted = true, level = 'granted') {
  const created = [], cleared = [], cancelled = [], scheduled = [];
  const api = {
    runtime: { getURL: path => 'chrome-extension://test/' + path },
    permissions: { contains: async p => { assert.deepEqual(p, notificationPermission); return granted; } },
    notifications: {
      getPermissionLevel: async () => level,
      create: async (id, options) => created.push({ id, options }),
      clear: async id => cleared.push(id)
    }
  };
  const notify = createNotifier(api, {
    schedule: (fn, delay) => { scheduled.push({ fn, delay }); return scheduled.length; },
    cancel: id => cancelled.push(id)
  });
  return { api, notify, created, cleared, cancelled, scheduled };
}

test('formats status messages without browser data', () => {
  assert.deepEqual(statusMessage('started', 300), { title: 'Rotation started', message: 'Switching tabs every 5 minutes.' });
  assert.equal(statusMessage('resumed', 30).message, 'Switching tabs every 30 seconds.');
  assert.equal(statusMessage('updated', 60).message, 'Switching tabs every 1 minute.');
  assert.equal(statusMessage('paused').title, 'Rotation paused');
  assert.equal(statusMessage('failed').title, 'Rotation shortcut failed');
  assert.equal(statusMessage('unknown'), null);
});

test('does not notify without optional permission', async () => {
  const f = fixture(false);
  assert.equal(await f.notify(1, 'started', 300), false);
  assert.equal(f.created.length, 0);
});

test('respects notification permission level', async () => {
  const f = fixture(true, 'denied');
  assert.equal(await f.notify(1, 'started', 300), false);
  assert.equal(f.created.length, 0);
});

test('creates a local silent notification and requests dismissal after three seconds', async () => {
  const f = fixture();
  assert.equal(await f.notify(7, 'started', 300), true);
  const { id, options } = f.created[0];
  assert.equal(id, 'tab-rotator-status:7');
  assert.equal(options.iconUrl, 'chrome-extension://test/icons/icon-128.png');
  assert.equal(options.silent, true);
  assert.equal(options.requireInteraction, false);
  assert.equal(f.scheduled[0].delay, 3000);
  f.scheduled[0].fn();
  await Promise.resolve();
  assert.deepEqual(f.cleared, [id]);
});

test('replaces a previous notification timer only in the same window', async () => {
  const f = fixture();
  await f.notify(1, 'started', 300);
  await f.notify(2, 'started', 300);
  await f.notify(1, 'paused');
  assert.deepEqual(f.cancelled, [1]);
  assert.equal(f.created[0].id, f.created[2].id);
  assert.notEqual(f.created[0].id, f.created[1].id);
});

test('notification API failure or missing API is non-fatal', async () => {
  const f = fixture();
  f.api.notifications.create = async () => { throw Error('unavailable'); };
  assert.equal(await f.notify(1, 'paused'), false);
  delete f.api.notifications;
  assert.equal(await f.notify(1, 'paused'), false);
});
