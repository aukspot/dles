import dlePages from "$lib/data/dle_pages.json"
import changelog from "$lib/data/changelog.json"

export const prerender = true

export function load() {
  const pageById = new Map(dlePages.dles.map((dle) => [dle.id, dle]))
  const slugs = {}
  const categories = {}
  for (const log of changelog) {
    for (const key of ["dles added", "dles removed", "dles archived"]) {
      for (const dle of log[key] ?? []) {
        const page = pageById.get(dle.id)
        if (!page) continue
        slugs[dle.id] = page.slug
        if (page.category) categories[dle.id] = page.category
      }
    }
  }
  return { slugs, categories }
}
