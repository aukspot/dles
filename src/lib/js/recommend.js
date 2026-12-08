const SUPPORT_WEIGHT = 0.25
const CATEGORY_TIEBREAK = 0.1
const CROSS_CATEGORY_FACTOR = 0.15
const SAME_FAVORITE_FACTOR = 0.7
const SAME_THEMES_FACTOR = 0.6
const PLAYED_FACTOR = 0.4
const POOL_SIZE = 30

const themeWeightCache = new WeakMap()

function themeWeights(allDles) {
  let weights = themeWeightCache.get(allDles)
  if (weights) return weights
  const counts = new Map()
  for (const dle of allDles)
    for (const theme of dle.themes ?? [])
      counts.set(theme, (counts.get(theme) ?? 0) + 1)
  weights = new Map()
  for (const [theme, count] of counts)
    weights.set(theme, Math.log(allDles.length / count))
  themeWeightCache.set(allDles, weights)
  return weights
}

function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function scoreCandidate(dle, favorites, weights) {
  const themes = dle.themes ?? []
  let best = 0
  let total = 0
  let because = null
  for (const fav of favorites) {
    let match = 0
    for (const theme of fav.themes ?? [])
      if (themes.includes(theme)) match += weights.get(theme) ?? 0
    if (fav.category !== dle.category) match *= CROSS_CATEGORY_FACTOR
    total += match
    if (match > best) {
      best = match
      because = fav
    }
  }
  const support = Math.min(total - best, best) * SUPPORT_WEIGHT
  const sameCategory = favorites.find((fav) => fav.category === dle.category)
  const score =
    best + support + (sameCategory ? CATEGORY_TIEBREAK : 0)
  return { dle, score, because: because ?? sameCategory ?? null }
}

const signature = (dle) => [...(dle.themes ?? [])].sort().join("|")

function pickVaried(ranked, limit, random) {
  const pool = ranked.map((r) => ({ r, u: random(), sig: signature(r.dle) }))
  const picked = []
  while (picked.length < limit && pool.length) {
    let bestIndex = 0
    let bestKey = -1
    pool.forEach(({ r, u, sig }, i) => {
      let weight = r.score
      if (picked.some((p) => p.r.because?.id === r.because?.id))
        weight *= SAME_FAVORITE_FACTOR
      if (picked.some((p) => p.sig === sig)) weight *= SAME_THEMES_FACTOR
      const key = Math.pow(u, 1 / weight ** 3)
      if (key > bestKey) {
        bestKey = key
        bestIndex = i
      }
    })
    picked.push(pool.splice(bestIndex, 1)[0])
  }
  return picked.map(({ r }) => r)
}

export function recommendFromFavorites(
  favorites,
  allDles,
  {
    hiddenIds = new Set(),
    excludeIds = new Set(),
    playedIds = new Set(),
    limit = 6,
    seed = favorites.length,
  } = {},
) {
  if (!favorites.length) return []
  const favoriteIds = new Set(favorites.map((d) => d.id))
  const weights = themeWeights(allDles)

  const ranked = allDles
    .filter(
      (dle) =>
        !favoriteIds.has(dle.id) &&
        !hiddenIds.has(dle.id) &&
        !excludeIds.has(dle.id),
    )
    .map((dle) => {
      const r = scoreCandidate(dle, favorites, weights)
      if (playedIds.has(dle.id)) r.score *= PLAYED_FACTOR
      return r
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, POOL_SIZE)

  return pickVaried(ranked, limit, mulberry32(seed))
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
