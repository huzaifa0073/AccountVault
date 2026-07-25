export function filterAccounts({
  accounts,
  search = '',
  activeCategory = 'All',
  activePlatform = 'All',
  activeLibraryView = 'all',
  sortMode = 'recent'
}) {
  return accounts
    .filter((account) => activeLibraryView !== 'favorites' || account.favorite)
    .filter((account) => activeCategory === 'All' || account.category === activeCategory)
    .filter((account) => activePlatform === 'All' || account.gameName === activePlatform)
    .filter((account) => {
      const linkedText = (account.linkedAccounts ?? [])
        .map((linked) => `${linked.type} ${linked.label} ${linked.value}`)
        .join(' ');
      const linkText = (account.links ?? []).map((link) => `${link.label} ${link.url}`).join(' ');
      const haystack =
        `${account.gameName} ${account.service} ${account.username} ${account.loginEmail} ${account.email} ${account.category} ${account.notes} ${linkedText} ${linkText}`.toLowerCase();
      return haystack.includes(search.toLowerCase());
    })
    .sort((a, b) =>
      sortMode === 'alphabetical'
        ? (a.service || a.gameName).localeCompare(b.service || b.gameName)
        : new Date(b.updatedAt) - new Date(a.updatedAt)
    );
}

export function libraryTitleFor({ activeLibraryView, activePlatform, activeCategory }) {
  if (activeLibraryView === 'favorites') return 'Favorites';
  if (activePlatform !== 'All') return activePlatform;
  if (activeCategory !== 'All') return activeCategory;
  return 'All accounts';
}

export function accountCountForCategory(accounts, category) {
  return category === 'All'
    ? accounts.length
    : accounts.filter((account) => account.category === category).length;
}

export function accountCountForPlatform(accounts, platform) {
  return platform === 'All'
    ? accounts.length
    : accounts.filter((account) => account.gameName === platform).length;
}
