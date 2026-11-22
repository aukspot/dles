export function isLocalStorageAvailable() {
  let test = "test"
  try {
    localStorage.setItem(test, test)
    localStorage.removeItem(test)
    return true
  } catch (e) {
    return false
  }
}

export function openInNewTab(href) {
  Object.assign(document.createElement("a"), {
    target: "_blank",
    rel: "noopener",
    href: href,
  }).click()
}

export function playRandom(options, section, onChosen = null) {
  if (options.length != 0) {
    const choice = options[Math.floor(Math.random() * options.length)]

    import("$lib/js/counter.js").then(({ countClick }) => countClick(choice.id, section))
    openInNewTab(choice.url)
    if (onChosen) onChosen(choice)
  }
}

export function getCurrentDlesOfTheWeek(dlesOfWeek) {
  const now = new Date();
  const estTime = new Date(now.toLocaleString("en-US", { timeZone: "America/New_York" }));

  for (const entry of dlesOfWeek) {
    const entryDate = new Date(entry.date);
    if (entryDate < estTime) {
      return entry;
    }
  }

  return dlesOfWeek[dlesOfWeek.length - 1];
}

export function enhancedSearch(dles, query, searchByDescription = false, searchByUrl = false) {
  if (!query.trim()) return dles;

  const searchTerms = query.toLowerCase().trim().split(/\s+/);

  return dles.filter((dle) => {
    const searchableText = [
      dle.name,
      ...(searchByDescription ? [dle.description] : []),
      ...(searchByUrl ? [dle.url] : [])
    ].join(' ').toLowerCase();

    return searchTerms.every(term => searchableText.includes(term));
  });
}

/**
 * Lowercased names a dle can be searched by: its name plus any aliases
 * (colloquial names like "Connections" for "NYT Connections").
 */
export function searchNames(dle) {
  return [dle.name, ...(dle.aliases ?? [])].map((n) => n.toLowerCase())
}

/**
 * How well a dle matches a lowercased query, or null for no match.
 * `tier` (lower is better):
 *   0  a name or alias is exactly the query
 *   1  a name or alias starts with the query
 *   2  a word inside a name or alias starts with the query ("NYT Connections")
 *   3  a name or alias contains the query
 *   4  only the description contains the query
 * `length` is the length of the best-matching name, so within a tier a name the
 * query covers more of ranks first ("conn" -> "Connections" before
 * "Connections Game").
 */
export function searchMatch(names, descLower, queryLower) {
  let best = null
  for (const name of names) {
    let tier = null
    if (name === queryLower) tier = 0
    else if (name.startsWith(queryLower)) tier = 1
    else if (name.includes(" " + queryLower) || name.includes("-" + queryLower)) tier = 2
    else if (name.includes(queryLower)) tier = 3
    if (
      tier !== null &&
      (best === null || tier < best.tier || (tier === best.tier && name.length < best.length))
    ) {
      best = { tier, length: name.length }
    }
  }
  if (best === null && descLower.includes(queryLower)) best = { tier: 4, length: 0 }
  return best
}

/** Sort comparator for `{ match, name }` search results. */
export function compareSearchResults(a, b) {
  return (
    a.match.tier - b.match.tier ||
    a.match.length - b.match.length ||
    a.name.localeCompare(b.name)
  )
}

/** What search needs from a dle, worked out once per dle and cached. */
export function searchEntry(dle) {
  return {
    dle,
    names: searchNames(dle),
    descLower: dle.description?.toLowerCase() || "",
  }
}

/**
 * Dles from `entries` (made by searchEntry) matching `query`, best first.
 * Every search box uses this, so they all find and rank the same way.
 */
export function searchDles(entries, query) {
  const queryLower = query.toLowerCase().trim()
  const results = []
  for (const { dle, names, descLower } of entries) {
    const match = searchMatch(names, descLower, queryLower)
    if (match) results.push({ dle, match, name: dle.name })
  }
  results.sort(compareSearchResults)
  return results.map((r) => r.dle)
}

export function dleSlug(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export function clickPoint(event) {
  return event?.detail ? { x: event.clientX, y: event.clientY } : null
}
