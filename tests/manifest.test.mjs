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
  assert.deepEqual(manifest.optional_permissions, ['notifications', 'scripting']);
  assert.deepEqual(manifest.optional_host_permissions, ['http://*/*', 'https://*/*']);
  assert.equal(manifest.incognito, 'not_allowed');
  for (const field of ['host_permissions', 'content_scripts', 'externally_connectable']) {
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

test('all declared icons exist and use local PNG files', () => {
  for (const [icons, prefix, sizes] of [
    [manifest.icons, 'icon', ['16', '32', '48', '128']],
    [manifest.action.default_icon, 'toolbar', ['16', '24', '32', '48']]
  ]) {
    assert.deepEqual(Object.keys(icons), sizes);
    for (const [size, icon] of Object.entries(icons)) {
      assert.equal(icon, 'icons/' + prefix + '-' + size + '.png');
      const png = readFileSync(new URL('../' + icon, import.meta.url));
      assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      assert.equal(png.readUInt32BE(16), Number(size));
      assert.equal(png.readUInt32BE(20), Number(size));
    }
  }
});
