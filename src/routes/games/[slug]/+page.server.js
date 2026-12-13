import { error, redirect } from "@sveltejs/kit"
import dlePages from "$lib/data/dle_pages.json"

export const prerender = true

const RELATED_LIMIT = 5
const SAME_SITE_LIMIT = 20

const SHARED_HOSTS = [
  "github.io",
  "itch.io",
  "vercel.app",
  "netlify.app",
  "pages.dev",
  "web.app",
  "firebaseapp.com",
  "glitch.me",
  "herokuapp.com",
  "onrender.com",
  "replit.app",
  "surge.sh",
  "neocities.org",
  "blogspot.com",
  "wordpress.com",
  "streamlit.app",
  "fly.dev",
]

const TWO_PART_SUFFIXES = ["co.uk", "org.uk", "ac.uk", "com.au", "co.nz", "co.jp", "com.br"]

function siteOf(url) {
  let host
  try {
    host = new URL(url).hostname.toLowerCase().replace(/^www\./, "")
  } catch {
    return null
  }
  const labels = host.split(".")
  const lastTwo = labels.slice(-2).join(".")
  if (SHARED_HOSTS.includes(lastTwo)) return host
  if (TWO_PART_SUFFIXES.includes(lastTwo)) return labels.slice(-3).join(".")
  return lastTwo
}

const bySlug = new Map(dlePages.dles.map((dle) => [dle.slug, dle]))

const activeBySite = new Map()
for (const dle of dlePages.dles) {
  if (dle.status !== "active") continue
  const site = siteOf(dle.url)
  if (!site) continue
  if (!activeBySite.has(site)) activeBySite.set(site, [])
  activeBySite.get(site).push(dle)
}

const summary = ({
  id,
  slug,
  name,
  description,
  url,
  category,
  reset,
  screenshot,
}) => ({
  id,
  slug,
  name,
  description,
  url,
  category,
  ...(reset && { reset }),
  ...(screenshot && { screenshot }),
})

export function entries() {
  return [...bySlug.keys(), ...Object.keys(dlePages.redirects)].map(
    (slug) => ({ slug }),
  )
}

function sameSiteAs(dle) {
  const site = siteOf(dle.url)
  const games = (site && activeBySite.get(site)) || []
  return {
    site,
    dles: games
      .filter((other) => other.id !== dle.id)
      .slice(0, SAME_SITE_LIMIT)
      .map(summary),
  }
}

function pairHash(a, b) {
  let h = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca77)
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return (h ^ (h >>> 16)) >>> 0
}

const CROSS_CATEGORY_THEMES = new Set(["Riddles/Clues", "Paths", "Optimization", "Partitioning"])

const sameAs = new Map()
for (const dle of dlePages.dles) {
  for (const otherId of dle.same_as ?? []) {
    for (const [from, to] of [[dle.id, otherId], [otherId, dle.id]]) {
      if (!sameAs.has(from)) sameAs.set(from, new Set())
      sameAs.get(from).add(to)
    }
  }
}

function relatedTo(dle, exclude) {
  const themes = dle.themes ?? []
  const pinned = sameAs.get(dle.id) ?? new Set()
  const byGroup = (a, b) =>
    b.pinned - a.pinned ||
    b.sharedCount - a.sharedCount ||
    a.otherCategory - b.otherCategory ||
    a.firstTheme - b.firstTheme

  return dlePages.dles
    .filter(
      (other) =>
        other.id !== dle.id &&
        !exclude.has(other.slug) &&
        other.status === "active",
    )
    .map((other) => {
      const sameCategory = other.category === dle.category
      const shared = themes
        .map((theme, index) =>
          other.themes?.includes(theme) &&
            (sameCategory || CROSS_CATEGORY_THEMES.has(theme))
            ? index
            : -1,
        )
        .filter((index) => index !== -1)
      return {
        other,
        sharedThemes: shared.map((index) => themes[index]),
        sharedCount: shared.length,
        pinned: pinned.has(other.id) ? 1 : 0,
        otherCategory: sameCategory ? 0 : 1,
        firstTheme: shared[0],
        key: pairHash(dle.id, other.id),
      }
    })
    .filter(({ sharedCount, pinned }) => sharedCount > 0 || pinned)
    .sort((a, b) => byGroup(a, b) || a.key - b.key)
    .slice(0, RELATED_LIMIT)
    .sort((a, b) => byGroup(a, b) || a.other.name.localeCompare(b.other.name))
    .map(({ other }) => summary(other))
}

function sameCategoryAs(dle, exclude) {
  return dlePages.dles
    .filter(
      (other) =>
        other.id !== dle.id &&
        !exclude.has(other.slug) &&
        other.status === "active" &&
        other.category === dle.category,
    )
    .map((other) => ({ other, key: pairHash(dle.id, other.id) }))
    .sort((a, b) => a.key - b.key)
    .slice(0, RELATED_LIMIT)
    .map(({ other }) => summary(other))
    .sort((a, b) => a.name.localeCompare(b.name))
}


export function load({ params }) {
  const renamedTo = dlePages.redirects[params.slug]
  if (renamedTo) {
    throw redirect(308, `/games/${renamedTo}/`)
  }

  const dle = bySlug.get(params.slug)
  if (!dle) {
    throw error(404, "Not found")
  }
  const sameSite = sameSiteAs(dle)
  const exclude = new Set(sameSite.dles.map((d) => d.slug))
  const related = relatedTo(dle, exclude)
  return {
    dle,
    sameSite,
    related,
    sameCategory: sameCategoryAs(
      dle,
      new Set([...exclude, ...related.map((d) => d.slug)]),
    ),
    categoryThemes: themesInCategory(dle.category),
  }
}

function themesInCategory(category) {
  const counts = new Map()
  for (const other of dlePages.dles) {
    if (other.category !== category || other.status === "removed") continue
    for (const theme of other.themes ?? []) {
      counts.set(theme, (counts.get(theme) ?? 0) + 1)
    }
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([theme]) => theme)
}
