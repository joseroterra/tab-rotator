// Read the real per-window alarm; never schedule rotations from the popup.
export async function readWindowTiming(api, windowId) {
  if (!Number.isInteger(windowId) || windowId < 0) throw new Error('Invalid window.');
  const key = 'rotation:' + windowId;
  const config = (await api.storage.session.get(key))[key] ?? null;
  const alarm = config?.enabled ? await api.alarms.get(key) : null;
  return { config, scheduledTime: alarm?.scheduledTime ?? null };
}

export function formatCountdown(scheduledTime, now = Date.now()) {
  if (!Number.isFinite(scheduledTime) || !Number.isFinite(now)) return '--:--';
  const seconds = Math.max(0, Math.ceil((scheduledTime - now) / 1000));
  const pad = value => String(value).padStart(2, '0');
  const minutes = pad(Math.floor(seconds / 60) % 60);
  const remainder = pad(seconds % 60);
  return seconds >= 3600
    ? pad(Math.floor(seconds / 3600)) + ':' + minutes + ':' + remainder
    : minutes + ':' + remainder;
}
