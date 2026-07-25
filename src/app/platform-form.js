import {
  platformOptions,
  automaticLogoRules,
  defaultGameIcon,
  normalizeLogoText,
  formatGameSuggestionName,
  scoreCustomGameSuggestion,
  matchCustomGameSuggestions,
  normalizeIconUrl
} from './catalog.js';

export function platformSuggestionDescription(suggestion, { platformQuery = '', accounts = [] } = {}) {
  const query = normalizeLogoText(platformQuery);
  const name = normalizeLogoText(suggestion?.name);
  const aliases = suggestion?.aliases ?? [];

  if (query && query !== name && aliases.includes(query)) {
    return `Matched alias “${platformQuery.trim()}”`;
  }

  if (query && query !== name) {
    const score = scoreCustomGameSuggestion(query, suggestion);
    if (score >= 50 && score < 70) return 'Possible spelling correction';
  }

  if (accounts.some((account) => normalizeLogoText(account.gameName) === name)) {
    return 'Already used in your vault';
  }

  if (platformOptions.some((platform) => normalizeLogoText(platform.name) === name)) {
    return 'Popular platform';
  }

  if (suggestion?.logoUrl) return 'Logo added automatically';

  if (automaticLogoRules.some((rule) => normalizeLogoText(rule.label) === name)) {
    return 'Recognized service';
  }

  return 'Suggested game or platform';
}

export function applyPlatformSelection(form, platform) {
  return {
    form: {
      ...form,
      gameChoice: platform.name,
      iconUrl: platform.logoUrl,
      category: 'Gaming',
      customGameName: platform.name === 'Other / Custom' ? form.customGameName : ''
    },
    platformQuery: platform.name === 'Other / Custom' ? form.customGameName || '' : platform.name,
    platformFieldError: ''
  };
}

export function applyPlatformSuggestion(form, suggestion) {
  if (!suggestion?.name) return null;

  const builtIn = platformOptions.find(
    (platform) =>
      platform.name !== 'Other / Custom' && platform.name.toLowerCase() === suggestion.name.toLowerCase()
  );

  if (builtIn) {
    return { kind: 'builtin', platform: builtIn };
  }

  return {
    kind: 'custom',
    form: {
      ...form,
      gameChoice: 'Other / Custom',
      customGameName: suggestion.name,
      iconUrl: suggestion.logoUrl || defaultGameIcon(suggestion.name),
      category: 'Gaming'
    },
    platformQuery: suggestion.name,
    platformFieldError: ''
  };
}

export function commitPlatformQuery(form, platformQuery, customGameCatalog) {
  const query = platformQuery.trim();
  if (!query) {
    return { kind: 'clear' };
  }

  const builtIn = platformOptions.find(
    (platform) => platform.name !== 'Other / Custom' && platform.name.toLowerCase() === query.toLowerCase()
  );
  if (builtIn) {
    return { kind: 'builtin', platform: builtIn };
  }

  const ranked = matchCustomGameSuggestions(query, customGameCatalog, 1);
  const best = ranked[0];
  if (best && scoreCustomGameSuggestion(query, best) >= 70) {
    return { kind: 'suggestion', suggestion: best };
  }

  return {
    kind: 'suggestion',
    suggestion: {
      name: formatGameSuggestionName(query),
      logoUrl: defaultGameIcon(query)
    }
  };
}

export function clearPlatformSelectionForm(form) {
  return {
    form: {
      ...form,
      gameChoice: '',
      customGameName: '',
      iconUrl: ''
    },
    platformQuery: '',
    platformFieldError: '',
    platformSuggestIndex: 0
  };
}

export function editorPlatformOptions(account, customGameCatalog) {
  const choices = customGameCatalog
    .filter((item) => item.name && item.name !== 'Other / Custom')
    .map((item) => ({
      value: item.name,
      label: item.name,
      iconUrl: item.logoUrl || defaultGameIcon(item.name)
    }));
  const currentName = account?.gameName?.trim();
  if (currentName && !choices.some((item) => item.value.toLowerCase() === currentName.toLowerCase())) {
    choices.unshift({
      value: currentName,
      label: currentName,
      iconUrl: normalizeIconUrl(account?.iconUrl) || defaultGameIcon(currentName)
    });
  }
  return choices;
}

export function platformInitial(value) {
  return value?.slice(0, 1) || '?';
}

export function buildEditorPlatformPatch(accounts, customGameCatalog, id, gameName) {
  const option = editorPlatformOptions(
    accounts.find((account) => account.id === id),
    customGameCatalog
  ).find((item) => item.value.toLowerCase() === String(gameName).toLowerCase());

  return {
    gameName,
    iconUrl: option?.iconUrl || defaultGameIcon(gameName)
  };
}
