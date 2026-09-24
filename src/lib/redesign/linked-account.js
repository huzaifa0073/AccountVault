/** Find a saved vault account for a link without guessing between duplicate identities. */
export function resolveLinkedAccount(linked, accounts = [], currentId = '') {
  if (!linked || !Array.isArray(accounts)) return null;
  if (linked.accountId) {
    return accounts.find((account) => account.id === linked.accountId && account.id !== currentId) || null;
  }

  const type = String(linked.type || '').trim().toLowerCase();
  const value = String(linked.value || '').trim().toLowerCase();
  if (!type || !value) return null;
  const matches = accounts.filter((account) =>
    account.id !== currentId &&
    String(account.platform || account.gameName || '').trim().toLowerCase() === type &&
    [account.email, account.loginEmail, account.username, account.displayName]
      .some((identifier) => String(identifier || '').trim().toLowerCase() === value)
  );
  return matches.length === 1 ? matches[0] : null;
}
