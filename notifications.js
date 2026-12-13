// Local PNG icon; no remote assets.
const iconUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAABHElEQVR42u2awRHCMAwEbdUCTZBCoERSCDRBegmvfExshyCddBn0hDx2LdunmSSnRp2ujzkFqGkccu2/HBl8i4iwwNfYhAW+xihM8GuswgZfSkgir8y4+s1b6C/Qqdf9wiuwwGtKiNfKa0nABM63p8l2gm4hCwn4IdaW2JQD2jfHN3I0ObAHPpTA3i7TdwA+C62t9F54tyTWgndNYg141yTWgHdLYi34MEkcSgCV2iYCFvM+TMBq3ocIWF2REAFP+J9HCcQ26S2GRIY33ULIbXLoDqifAXRnRPuA0SWxt4RKkHlKqI0SVvM+dJizmPfh4zT8Fmq9RI5e0zjkY7yhYezCwizlD0zwH4eYQaJklN4DkeFTqnytshTD5zZv6c+MFmI4td0AAAAASUVORK5CYII=';
export const notificationPermission = { permissions: ['notifications'] };

export function statusMessage(event, seconds) {
  const interval = seconds % 60 === 0
    ? seconds / 60 + (seconds === 60 ? ' minute' : ' minutes')
    : seconds + (seconds === 1 ? ' second' : ' seconds');
  switch (event) {
    case 'started': return { title: 'Rotation started', message: 'Switching tabs every ' + interval + '.' };
    case 'resumed': return { title: 'Rotation resumed', message: 'Switching tabs every ' + interval + '.' };
    case 'updated': return { title: 'Rotation updated', message: 'Switching tabs every ' + interval + '.' };
    case 'paused': return { title: 'Rotation paused', message: 'Automatic tab switching is paused.' };
    case 'failed': return { title: 'Rotation shortcut failed', message: 'Open Tab Rotator to check the selected tabs and settings.' };
    default: return null;
  }
}

// Notification failures must never change the rotation state.
export function createNotifier(api, { delay = 3000, schedule = setTimeout, cancel = clearTimeout } = {}) {
  const timers = new Map();
  return async function notify(windowId, event, seconds) {
    const message = statusMessage(event, seconds);
    if (!message) return false;
    const id = 'tab-rotator-status:' + windowId;
    try {
      if (!(await api.permissions.contains(notificationPermission)) || !api.notifications) return false;
      if (await api.notifications.getPermissionLevel() !== 'granted') return false;
      if (timers.has(id)) { cancel(timers.get(id)); timers.delete(id); }
      await api.notifications.create(id, {
        type: 'basic', iconUrl, ...message, silent: true, requireInteraction: false
      });
      timers.set(id, schedule(() => {
        timers.delete(id);
        Promise.resolve().then(() => api.notifications?.clear(id)).catch(() => {});
      }, delay));
      return true;
    } catch {
      return false;
    }
  };
}
