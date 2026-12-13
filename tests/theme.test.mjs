import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTheme, applyTheme } from '../theme.js';

test('accepts only supported appearance modes', () => {
  for (const value of ['system', 'dark', 'light']) assert.equal(normalizeTheme(value), value);
  for (const value of [undefined, null, '', 'other', {}, 1]) assert.equal(normalizeTheme(value), 'system');
});
test('applies an explicit appearance and falls back to system', () => {
  const root = { dataset: {} };
  assert.equal(applyTheme(root, 'dark'), 'dark');
  assert.equal(root.dataset.theme, 'dark');
  assert.equal(applyTheme(root, 'light'), 'light');
  assert.equal(root.dataset.theme, 'light');
  assert.equal(applyTheme(root, 'bad'), 'system');
  assert.equal(root.dataset.theme, 'system');
});
