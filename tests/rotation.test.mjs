import test from 'node:test';
import assert from 'node:assert/strict';
import { eligibleTabs, initialTab, nextTab } from '../rotation.js';

const selected = { allTabs: false, tabIds: [1, 3] };
const all = { allTabs: true, tabIds: [] };
const tabs = [
  { id: 3, index: 2, active: false },
  { id: 1, index: 0, active: true },
  { id: 2, index: 1, active: false },
];

test('filters selected tabs and sorts by tab-strip order', () => {
  assert.deepEqual(eligibleTabs(tabs, selected).map(tab => tab.id), [1, 3]);
  assert.equal(tabs[0].id, 3);
});
test('all-tabs mode includes new tabs', () => {
  assert.deepEqual(eligibleTabs([...tabs, { id: 4, index: 3 }], all).map(tab => tab.id), [1, 2, 3, 4]);
});
test('invalid identifiers and missing selected tabs are ignored', () => {
  assert.deepEqual(eligibleTabs([...tabs, { id: '5', index: 3 }], { allTabs: false, tabIds: [1, 99, '5'] }).map(tab => tab.id), [1]);
});
test('advances to the next selected tab', () => {
  assert.equal(nextTab(tabs, selected), 3);
});
test('wraps to the first selected tab', () => {
  assert.equal(nextTab(tabs.map(tab => ({ ...tab, active: tab.id === 3 })), selected), 1);
});
test('advances from an unselected active tab', () => {
  assert.equal(nextTab(tabs.map(tab => ({ ...tab, active: tab.id === 2 })), selected), 3);
});
test('starts at the first eligible tab when no tab is active', () => {
  assert.equal(nextTab(tabs.map(tab => ({ ...tab, active: false })), selected), 1);
});
test('skips rotation when fewer than two eligible tabs remain', () => {
  assert.equal(nextTab(tabs, { allTabs: false, tabIds: [1, 99] }), null);
  assert.equal(nextTab([], all), null);
});

const four = [
  {id: 4, index: 3, active: true},
  {id: 2, index: 1, active: false},
  {id: 1, index: 0, active: false},
  {id: 3, index: 2, active: false}
];
const firstThree = {allTabs: false, tabIds: [3, 1, 2]};
test('fresh start activates the leftmost selected tab from an unselected tab', () => {
  assert.equal(initialTab(four, firstThree), 1);
});
test('fresh start uses leftmost selected tab even when another selected tab is active', () => {
  const current = four.map(tab => ({...tab, active: tab.id === 3}));
  assert.equal(initialTab(current, firstThree), 1);
});
test('apply and resume preserve the active selected tab', () => {
  const current = four.map(tab => ({...tab, active: tab.id === 2}));
  assert.equal(initialTab(current, firstThree, true), 2);
});
test('apply and resume fall back to the first eligible tab if current tab is excluded', () => {
  assert.equal(initialTab(four, firstThree, true), 1);
});
test('all-tabs starts at the leftmost tab and preserves active on updates', () => {
  assert.equal(initialTab(four, all), 1);
  assert.equal(initialTab(four, all, true), 4);
});
test('initial activation requires at least two eligible tabs', () => {
  assert.equal(initialTab(four, {allTabs: false, tabIds: [1, 99]}), null);
  assert.equal(initialTab([], all, true), null);
});
