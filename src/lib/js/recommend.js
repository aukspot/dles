const THEME_WEIGHT = 3
const CATEGORY_WEIGHT = 1
const MAX_PER_FAVORITE = 2

function stableKey(id, seed) {
  let h = Math.imul(id ^ seed, 0x9e3779b1)
  h = Math.imul(h ^ (h >>> 15), 0x85ebca77)
  return (h ^ (h >>> 13)) >>> 0
}

export function recommendFromFavorites(
  favorites,
  allDles,
  { hiddenIds = new Set(), limit = 6 } = {},
) {
  if (!favorites.length) return []
  const favoriteIds = new Set(favorites.map((d) => d.id))
  const seed = favorites.length

  return allDles
    .filter((dle) => !favoriteIds.has(dle.id) && !hiddenIds.has(dle.id))
    .map((dle) => {
      let score = 0
      let because = null
      let becauseScore = 0
      for (const fav of favorites) {
        const shared = (fav.themes ?? []).filter((t) =>
          dle.themes?.includes(t),
        ).length
        const s =
          shared * THEME_WEIGHT +
          (fav.category === dle.category ? CATEGORY_WEIGHT : 0)
        score += s
        if (s > becauseScore) {
          becauseScore = s
          because = fav
        }
      }
      return { dle, score, because, key: stableKey(dle.id, seed) }
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.key - b.key)
    .reduce((picked, r) => {
      if (picked.length >= limit) return picked
      const sameReason = picked.filter((p) => p.because?.id === r.because?.id)
      if (sameReason.length < MAX_PER_FAVORITE) picked.push(r)
      return picked
    }, [])
}

export function categoryBreakdown(favorites, { maxRows = 6 } = {}) {
  const counts = new Map()
  for (const dle of favorites)
    counts.set(dle.category, (counts.get(dle.category) ?? 0) + 1)
  const rows = [...counts]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category))
  if (rows.length <= maxRows) return rows
  const top = rows.slice(0, maxRows - 1)
  const rest = rows.slice(maxRows - 1)
  return [
    ...top,
    {
      category: `Other (${rest.length} categories)`,
      count: rest.reduce((n, r) => n + r.count, 0),
      other: true,
      rest: rest.map((r) => r.category),
    },
  ]
}
