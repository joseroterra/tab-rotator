import { applyTheme } from './theme.js';
import { getToggleShortcut, openShortcutSettings } from './shortcut.js';
import { notificationPermission } from './notifications.js';
const $ = id => document.getElementById(id);
$('version').textContent = `v${chrome.runtime.getManifest().version}`;
let windowId, tabs = [], config = null;
const form = $('settings');
const checkboxes = () => [...$('tabs').querySelectorAll('input')];
function setBusy(busy) {
  $('start').disabled = busy;
  $('pause').disabled = busy || !config?.enabled;
}
function syncSelection() {
  for (const box of checkboxes()) box.disabled = $('all').checked;
  $('toggle').disabled = $('all').checked;
  $('toggle').textContent = checkboxes().every(box => box.checked) ? 'Deselect all' : 'Select all';
}
function renderStatus() {
  $('status').textContent = config?.enabled ? 'Running' : config ? 'Paused' : 'Stopped';
  $('status').classList.toggle('running', Boolean(config?.enabled));
  $('status').classList.toggle('paused', Boolean(config && !config.enabled));
  $('start').textContent = config?.enabled ? 'Apply changes' : config ? 'Resume rotation' : 'Start rotation';
  setBusy(false);
}
async function send(type, extra = {}) {
  const result = await chrome.runtime.sendMessage({ type, windowId, ...extra });
  if (!result?.ok) throw new Error(result?.error || 'Unable to contact Tab Rotator.');
  return result.config;
}
async function initializeTheme() {
  try {
    const { theme } = await chrome.storage.local.get({ theme: 'system' });
    $('theme').value = applyTheme(document.documentElement, theme);
    $('theme').disabled = false;
  } catch { $('theme-notice').textContent = 'Theme preference is unavailable.'; }
}
$('theme').addEventListener('change', async () => {
  const select = $('theme');
  const previous = document.documentElement.dataset.theme;
  const theme = applyTheme(document.documentElement, select.value);
  select.disabled = true;
  $('theme-notice').textContent = '';
  try { await chrome.storage.local.set({ theme }); }
  catch {
    select.value = applyTheme(document.documentElement, previous);
    $('theme-notice').textContent = 'Unable to save theme preference.';
  } finally { select.disabled = false; }
});
initializeTheme();
async function initialize() {
  setBusy(true);
  const current = await chrome.windows.getCurrent();
  windowId = current.id;
  $('change-shortcut').disabled = false;
  try { $('shortcut').textContent = (await getToggleShortcut(chrome.commands)) || 'Not assigned'; }
  catch { $('shortcut').textContent = 'Unavailable'; }
  tabs = (await chrome.tabs.query({ windowId })).sort((a,b) => a.index - b.index);
  config = await send('get');
  const preferences = await chrome.storage.local.get({ seconds: 300, allTabs: false });
  const seconds = config?.seconds ?? preferences.seconds;
  $('unit').value = seconds % 60 === 0 ? '60' : '1';
  $('interval').value = seconds / Number($('unit').value);
  $('interval').min = 30 / Number($('unit').value);
  $('interval').max = 86400 / Number($('unit').value);
  $('all').checked = config?.allTabs ?? preferences.allTabs;
  for (const tab of tabs) {
    const row = document.createElement('label'); row.className = 'tab';
    const box = document.createElement('input'); box.type = 'checkbox'; box.value = tab.id;
    box.checked = !config || config.allTabs || config.tabIds.includes(tab.id);
    box.addEventListener('change', syncSelection);
    const title = document.createElement('span');
    title.textContent = `${tab.index + 1}. ${tab.title || 'Untitled tab'}`;
    title.title = title.textContent;
    row.append(box, title); $('tabs').append(row);
  }
  syncSelection(); renderStatus();
  try {
    $('notifications').checked = await chrome.permissions.contains(notificationPermission);
    $('notifications').disabled = false;
  } catch { $('notifications-notice').textContent = 'Notifications are unavailable.'; }
}
$('unit').addEventListener('change', () => {
  const unit = Number($('unit').value);
  $('interval').min = 30 / unit; $('interval').max = 86400 / unit;
});
$('all').addEventListener('change', syncSelection);
$('toggle').addEventListener('click', () => {
  const select = !checkboxes().every(box => box.checked);
  for (const box of checkboxes()) box.checked = select;
  syncSelection();
});
form.addEventListener('submit', async event => {
  event.preventDefault(); $('notice').textContent = ''; setBusy(true);
  try {
    const raw = Number($('interval').value) * Number($('unit').value);
    const seconds = Math.round(raw);
    if (Math.abs(raw - seconds) > 0.00001) throw new Error('Use a whole number of seconds.');
    config = await send('start', { seconds, allTabs: $('all').checked,
      tabIds: checkboxes().filter(box => box.checked).map(box => Number(box.value)) });
  } catch (error) { $('notice').textContent = error.message; }
  finally { renderStatus(); }
});
$('pause').addEventListener('click', async () => {
  $('notice').textContent = ''; setBusy(true);
  try { config = await send('pause'); }
  catch (error) { $('notice').textContent = error.message; }
  finally { renderStatus(); }
});
$('change-shortcut').addEventListener('click', async () => {
  $('shortcut-notice').textContent = '';
  $('change-shortcut').disabled = true;
  try { await openShortcutSettings(chrome.tabs, windowId); }
  catch { $('shortcut-notice').textContent = 'Open your browser extension shortcut settings manually.'; }
  finally { $('change-shortcut').disabled = false; }
});
$('notifications').addEventListener('change', async () => {
  const checkbox = $('notifications');
  const enable = checkbox.checked;
  checkbox.disabled = true;
  $('notifications-notice').textContent = '';
  try {
    // Request directly within the user gesture, before awaiting anything else.
    if (enable) await chrome.permissions.request(notificationPermission);
    else await chrome.permissions.remove(notificationPermission);
    checkbox.checked = await chrome.permissions.contains(notificationPermission);
    if (enable && !checkbox.checked) $('notifications-notice').textContent = 'Notification permission was not granted.';
  } catch {
    checkbox.checked = await chrome.permissions.contains(notificationPermission).catch(() => false);
    $('notifications-notice').textContent = 'Unable to change notification permission.';
  } finally { checkbox.disabled = false; }
});
initialize().catch(error => { $('status').textContent = 'Unavailable'; $('notice').textContent = error.message; setBusy(true); });
