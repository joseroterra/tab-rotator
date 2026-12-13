import test from 'node:test';
import assert from 'node:assert/strict';
import { getToggleShortcut, openShortcutSettings } from '../shortcut.js';

test('displays the actual configured shortcut, not the manifest default', async () => {
  const api = { getAll: async () => [
    { name: 'other-command', shortcut: 'Alt+X' },
    { name: 'toggle-rotation', shortcut: 'Ctrl+Shift+K' }
  ] };
  assert.equal(await getToggleShortcut(api), 'Ctrl+Shift+K');
});

test('reports an unassigned or missing shortcut', async () => {
  assert.equal(await getToggleShortcut({ getAll: async () => [] }), '');
  assert.equal(await getToggleShortcut({ getAll: async () => [
    { name: 'toggle-rotation', shortcut: '' }
  ] }), '');
});

test('opens native shortcut settings in the requested window', async () => {
  const calls = [];
  await openShortcutSettings({ create: async options => calls.push(options) }, 42);
  assert.deepEqual(calls, [{ windowId: 42, url: 'chrome://extensions/shortcuts', active: true }]);
});

test('does not open a tab without a valid window ID', async () => {
  await assert.rejects(openShortcutSettings({ create: () => assert.fail('Unexpected tab creation') }, -1),
    /Browser window is unavailable/);
});
