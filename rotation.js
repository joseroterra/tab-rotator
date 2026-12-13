export function eligibleTabs(tabs, config) {
  return tabs.filter(tab => Number.isInteger(tab.id) &&
    (config.allTabs || config.tabIds.includes(tab.id)))
    .sort((a, b) => a.index - b.index);
}

export function nextTab(tabs, config) {
  const eligible = eligibleTabs(tabs, config);
  if (eligible.length < 2) return null;
  const active = tabs.find(tab => tab.active);
  return (eligible.find(tab => tab.index > (active?.index ?? -1)) || eligible[0]).id;
}
