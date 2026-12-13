import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const manifest = JSON.parse(readFileSync(new URL('../manifest.json', import.meta.url), 'utf8'));

test('uses Manifest V3 and a semantic version', () => {
  assert.equal(manifest.manifest_version, 3);
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
});
test('keeps permissions at the documented baseline', () => {
  assert.deepEqual([...manifest.permissions].sort(), ['alarms', 'storage', 'tabs']);
  assert.deepEqual(manifest.optional_permissions, ['notifications']);
  assert.equal(manifest.incognito, 'not_allowed');
  for (const field of ['host_permissions', 'optional_host_permissions', 'content_scripts', 'externally_connectable']) {
    assert.equal(manifest[field], undefined, field);
  }
});
test('declared runtime entry points exist and shortcut is browser-scoped', () => {
  for (const file of [manifest.background.service_worker, manifest.action.default_popup]) {
    assert.ok(existsSync(new URL('../' + file, import.meta.url)));
  }
  assert.equal(manifest.commands['toggle-rotation'].suggested_key.default, 'Ctrl+Shift+Y');
  assert.notEqual(manifest.commands['toggle-rotation'].global, true);
});
