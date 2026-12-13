export function normalizeTheme(value) {
  return ['system', 'dark', 'light'].includes(value) ? value : 'system';
}

export function applyTheme(root, value) {
  const theme = normalizeTheme(value);
  root.dataset.theme = theme;
  return theme;
}
