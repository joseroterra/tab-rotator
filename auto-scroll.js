import { eligibleTabs } from './rotation.js';

export const scrollSpeeds = Object.freeze({ slow: 30, medium: 60, fast: 120 });
export function normalizeScrollSpeed(value) {
  return Object.hasOwn(scrollSpeeds, value) ? value : 'slow';
}
// Chromium match patterns cover paths and ports for the exact scheme/hostname.
export function sitePattern(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && url.hostname
      ? url.protocol + '//' + url.hostname + '/*' : null;
  } catch { return null; }
}
export function selectedSites(tabs, config) {
  return [...new Set(eligibleTabs(tabs, config).map(tab => sitePattern(tab.url)).filter(Boolean))].sort();
}
export async function permitted(api, tab) {
  const pattern = sitePattern(tab?.url);
  if (!pattern || tab.incognito) return false;
  try { return await api.permissions.contains({ permissions: ['scripting'], origins: [pattern] }); }
  catch { return false; }
}
export async function scrollAuthorization(api, sender, windowId, read) {
  if (sender.id !== api.runtime.id || sender.frameId !== 0 ||
      (sender.documentLifecycle && sender.documentLifecycle !== 'active') ||
      !Number.isInteger(sender.tab?.id) || !Number.isInteger(windowId) || windowId < 0) return null;
  const tab = await api.tabs.get(sender.tab.id).catch(() => null);
  if (!tab?.active || tab.windowId !== windowId || tab.incognito ||
      !sitePattern(sender.url) || sitePattern(sender.url) !== sitePattern(tab.url)) return null;
  const config = await read(windowId);
  if (!config?.enabled || !config.autoScroll || !eligibleTabs([tab], config).length ||
      !await permitted(api, tab)) return null;
  return scrollSpeeds[normalizeScrollSpeed(config.scrollSpeed)];
}

// Self-contained function serialized by executeScript, in the isolated world.
// Only vertical geometry is inspected; no text, forms, credentials or network.
export function installScroller(windowId) {
  const key = '__tabRotatorScroller_v1';
  if (globalThis[key]?.windowId === windowId) return;
  globalThis[key]?.stop();
  let stopped = false, frame = 0, timer = 0, target = null;
  let direction = 1, speed = 0, lease = 0, previous = null, fraction = 0, nextSearch = 0;
  function stop() {
    stopped = true;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', stop);
    try { chrome.runtime.onMessage.removeListener(onMessage); } catch {}
    if (globalThis[key]?.stop === stop) delete globalThis[key];
  }
  function onVisibility() { if (document.hidden) stop(); }
  function onMessage(message, sender) {
    if (sender.id === chrome.runtime.id && message?.type === 'scroll-stop') stop();
  }
  globalThis[key] = { stop, windowId };
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', stop, { once: true });
  chrome.runtime.onMessage.addListener(onMessage);
  function scrollable(element) {
    return element?.isConnected && element.clientHeight > 0 &&
      element.scrollHeight - element.clientHeight > 2;
  }
  function chooseTarget() {
    const root = document.scrollingElement;
    if (scrollable(root)) return root;
    let best = null, area = 0;
    const minWidth = Math.min(240, innerWidth * 0.45);
    const minHeight = Math.min(180, innerHeight * 0.45);
    const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_ELEMENT);
    let element, inspected = 0;
    while ((element = walker.nextNode()) && inspected++ < 12000) {
      if (!scrollable(element) || element.clientWidth < minWidth || element.clientHeight < minHeight ||
          ['TEXTAREA', 'SELECT', 'INPUT'].includes(element.tagName) || element.isContentEditable) continue;
      const style = getComputedStyle(element);
      if (!['auto', 'scroll', 'overlay'].includes(style.overflowY) ||
          style.visibility !== 'visible' || style.display === 'none') continue;
      const rect = element.getBoundingClientRect();
      const width = Math.max(0, Math.min(rect.right, innerWidth) - Math.max(rect.left, 0));
      const height = Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0));
      if (width >= minWidth && height >= minHeight && width * height > area) {
        area = width * height; best = element;
      }
    }
    return best;
  }
  function tick(now) {
    if (stopped || document.hidden || performance.now() >= lease) { stop(); return; }
    if (!scrollable(target) && now >= nextSearch) {
      target = chooseTarget();
      nextSearch = now + 2000;
      direction = 1; fraction = 0;
    }
    const elapsed = previous === null ? 0 : Math.min(100, Math.max(0, now - previous));
    previous = now;
    if (scrollable(target)) {
      const max = target.scrollHeight - target.clientHeight;
      if (target.scrollTop >= max - 1) direction = -1;
      else if (target.scrollTop <= 1) direction = 1;
      fraction += elapsed * speed / 1000;
      const step = Math.floor(fraction);
      if (step > 0) {
        fraction -= step;
        target.scrollTo({ top: Math.max(0, Math.min(max, target.scrollTop + direction * step)), behavior: 'instant' });
      }
    }
    frame = requestAnimationFrame(tick);
  }
  async function renew() {
    try {
      const result = await chrome.runtime.sendMessage({ type: 'scroll-check', windowId });
      if (stopped) return;
      if (!result?.speed || document.hidden) { stop(); return; }
      speed = result.speed;
      lease = performance.now() + 2500;
      if (!frame) frame = requestAnimationFrame(tick);
      timer = setTimeout(renew, 1000);
    } catch { stop(); }
  }
  void renew();
}

export async function refreshWindowScroll(api, windowId, read) {
  try {
    const config = await read(windowId);
    if (!config?.enabled || !config.autoScroll) return;
    const tabs = await api.tabs.query({ windowId, active: true });
    const tab = eligibleTabs(tabs, config)[0];
    if (!tab || !await permitted(api, tab)) return;
    const current = await api.tabs.get(tab.id).catch(() => null);
    if (!current?.active || current.windowId !== windowId ||
        sitePattern(current.url) !== sitePattern(tab.url) || !await permitted(api, current)) return;
    await api.scripting.executeScript({ target: { tabId: tab.id }, world: 'ISOLATED', func: installScroller, args: [windowId] });
  } catch { /* Restricted pages or missing grants never interrupt rotation. */ }
}

export async function stopWindowScroll(api, windowId) {
  try {
    const tabs = await api.tabs.query({ windowId, active: true });
    await Promise.all(tabs.map(tab => api.tabs.sendMessage(tab.id, { type: 'scroll-stop' }, { frameId: 0 }).catch(() => {})));
  } catch { /* The authorization lease also expires on failure. */ }
}
