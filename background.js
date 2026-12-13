import { normalizeScrollSpeed, scrollAuthorization, refreshWindowScroll, stopWindowScroll } from './auto-scroll.js';
import { initialTab, nextTab } from './rotation.js';
import { createNotifier } from './notifications.js';
const notify = createNotifier(chrome);
const prefix = 'rotation:';
const key = id => `${prefix}${id}`;
let pending = Promise.resolve();
function serial(task) {
  const result = pending.then(task);
  pending = result.catch(error => console.error('Tab Rotator:', error));
  return result;
}
async function read(id) {
  return (await chrome.storage.session.get(key(id)))[key(id)] || null;
}
async function write(id, config) {
  await chrome.storage.session.set({ [key(id)]: config });
}
async function remove(id) {
  await chrome.alarms.clear(key(id));
  await chrome.storage.session.remove(key(id));
}
async function schedule(id, seconds) {
  await chrome.alarms.create(key(id), { delayInMinutes: seconds / 60, periodInMinutes: seconds / 60 });
}
async function handle(message) {
  const id = message.windowId;
  if (!Number.isInteger(id) || id < 0) throw new Error('Invalid window.');
  const window = await chrome.windows.get(id);
  if (window.type !== 'normal' || window.incognito) throw new Error('Unsupported window.');
  if (message.type === 'get') return await read(id);
  if (message.type === 'pause') {
    const config = await read(id);
    if (config) await write(id, { ...config, enabled: false });
    await chrome.alarms.clear(key(id));
    if (config?.autoScroll) await stopWindowScroll(chrome, id);
    if (config?.enabled) await notify(id, 'paused');
    return await read(id);
  }
  if (message.type !== 'start') throw new Error('Unknown command.');
  const seconds = Number(message.seconds);
  if (!Number.isInteger(seconds) || seconds < 30 || seconds > 86400) {
    throw new Error('Use an interval from 30 seconds to 24 hours.');
  }
  const tabs = await chrome.tabs.query({ windowId: id });
  const requested = new Set(Array.isArray(message.tabIds) ? message.tabIds : []);
  const config = { enabled: true, seconds, allTabs: message.allTabs === true,
    tabIds: tabs.filter(tab => requested.has(tab.id)).map(tab => tab.id),
    autoScroll: message.autoScroll === true, scrollSpeed: normalizeScrollSpeed(message.scrollSpeed) };
  const previous = await read(id);
  const first = initialTab(tabs, config, Boolean(previous));
  if (first === null) throw new Error('Select at least two tabs.');
  // Stop the old scroller before activating the chosen tab. Do not change
  // the window focus or start a new countdown until activation succeeds.
  if (previous?.autoScroll) await stopWindowScroll(chrome, id);
  let written = false;
  try {
    const target = await chrome.tabs.get(first);
    if (target.windowId !== id) throw new Error('The selected tab moved to another window.');
    if (!target.active) await chrome.tabs.update(first, { active: true });
    await write(id, config);
    written = true;
    await schedule(id, seconds);
  } catch (error) {
    if (written) {
      if (previous) await write(id, previous); else await remove(id);
    }
    if (previous?.enabled && previous.autoScroll) await refreshWindowScroll(chrome, id, read);
    throw error;
  }
  await chrome.storage.local.set({ seconds, allTabs: config.allTabs }).catch(error => console.error('Tab Rotator preferences:', error));
  if (config.autoScroll) await refreshWindowScroll(chrome, id, read);
  await notify(id, previous?.enabled ? 'updated' : previous ? 'resumed' : 'started', seconds);
  return config;
}
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || !message) return false;
  if (message.type === 'scroll-check') {
    scrollAuthorization(chrome, sender, message.windowId, read).then(speed => respond({ speed }), () => respond({ speed: null }));
    return true;
  }
  if (sender.tab || !['get','start','pause'].includes(message.type)) return false;
  serial(() => handle(message)).then(config => respond({ ok: true, config }),
    error => respond({ ok: false, error: error.message || String(error) }));
  return true;
});
// Commands are browser-scoped, not global OS shortcuts. Use the tab supplied
// with the event rather than whichever window happens to be focused later.
chrome.commands.onCommand.addListener((command, tab) => {
  if (command !== 'toggle-rotation' || !Number.isInteger(tab?.windowId) || tab.windowId < 0) return;
  const id = tab.windowId;
  serial(async () => {
    const window = await chrome.windows.get(id);
    if (window.type !== 'normal' || window.incognito) return;
    const config = await read(id);
    if (config?.enabled) {
      await handle({ type: 'pause', windowId: id });
      return;
    }
    if (config) {
      await handle({ type: 'start', windowId: id, seconds: config.seconds,
        allTabs: config.allTabs, tabIds: config.tabIds, autoScroll: config.autoScroll, scrollSpeed: config.scrollSpeed });
      return;
    }
    // First use mirrors the popup's initial selection: all current tabs.
    const preferences = await chrome.storage.local.get({ seconds: 300, allTabs: false });
    const tabs = await chrome.tabs.query({ windowId: id });
    await handle({ type: 'start', windowId: id, seconds: preferences.seconds,
      allTabs: preferences.allTabs, tabIds: tabs.map(tab => tab.id) });
  }).catch(() => notify(id, 'failed'));
});
chrome.alarms.onAlarm.addListener(alarm => {
  if (!alarm.name.startsWith(prefix)) return;
  serial(async () => {
    const id = Number(alarm.name.slice(prefix.length));
    const config = await read(id);
    if (!config?.enabled) { await chrome.alarms.clear(alarm.name); return; }
    try { await chrome.windows.get(id); }
    catch { await remove(id); return; }
    const tabs = await chrome.tabs.query({ windowId: id });
    const next = nextTab(tabs, config);
    if (next !== null) {
      // Activating a tab does not focus its parent window.
      // Verify again that a moved tab still belongs to the chosen window.
      const target = await chrome.tabs.get(next).catch(() => null);
      if (target?.windowId === id) {
        if (config.autoScroll) await stopWindowScroll(chrome, id);
        await chrome.tabs.update(next, { active: true });
      }
    }
  });
});
// React to manual tab changes and navigations, not only alarm rotations.
chrome.tabs.onActivated.addListener(({ windowId }) => {
  serial(() => refreshWindowScroll(chrome, windowId, read));
});
chrome.tabs.onUpdated.addListener((_id, change, tab) => {
  if (change.status === 'complete' && tab.active) serial(() => refreshWindowScroll(chrome, tab.windowId, read));
});
chrome.tabs.onAttached.addListener((_id, { newWindowId }) => {
  serial(() => refreshWindowScroll(chrome, newWindowId, read));
});
chrome.windows.onFocusChanged.addListener(id => {
  if (id >= 0) serial(() => refreshWindowScroll(chrome, id, read));
});
chrome.permissions.onAdded.addListener(() => {
  serial(async () => {
    const stored = await chrome.storage.session.get(null);
    for (const [name, config] of Object.entries(stored)) {
      if (name.startsWith(prefix) && config.enabled && config.autoScroll) {
        await refreshWindowScroll(chrome, Number(name.slice(prefix.length)), read);
      }
    }
  });
});
chrome.windows.onRemoved.addListener(id => { serial(() => remove(id)); });
// Reconcile timers when the service worker is restarted; session IDs must not
// be reused across browser restarts. Session storage is cleared on restart.
serial(async () => {
  const stored = await chrome.storage.session.get(null);
  const alarms = await chrome.alarms.getAll();
  for (const alarm of alarms) {
    if (alarm.name.startsWith(prefix) && !stored[alarm.name]?.enabled) await chrome.alarms.clear(alarm.name);
  }
  for (const [name, config] of Object.entries(stored)) {
    if (!name.startsWith(prefix) || !config.enabled) continue;
    const id = Number(name.slice(prefix.length));
    try { await chrome.windows.get(id); } catch { await remove(id); continue; }
    if (!alarms.some(alarm => alarm.name === name)) await schedule(id, config.seconds);
    if (config.autoScroll) await refreshWindowScroll(chrome, id, read);
  }
});
