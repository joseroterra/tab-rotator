export const SHORTCUT_SETTINGS_URL = 'chrome://extensions/shortcuts';

export async function getToggleShortcut(commandsApi) {
  const commands = await commandsApi.getAll();
  return commands.find(command => command.name === 'toggle-rotation')?.shortcut || '';
}

export async function openShortcutSettings(tabsApi, windowId) {
  if (!Number.isInteger(windowId) || windowId < 0) {
    throw new Error('Browser window is unavailable.');
  }
  return tabsApi.create({ windowId, url: SHORTCUT_SETTINGS_URL, active: true });
}
