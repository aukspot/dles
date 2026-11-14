import { error } from "@sveltejs/kit"
import { themesByCategory } from "$lib/js/themes"
import { CATEGORY_PAGES } from "$lib/js/categoryPages"

export const prerender = true

export function entries() {
  return Object.keys(CATEGORY_PAGES).map((slug) => ({ slug }))
}

export function load({ params }) {
  const category = CATEGORY_PAGES[params.slug]
  if (!category) throw error(404, "Not found")
  return {
    category,
    slug: params.slug,
    themes: themesByCategory[category] ?? null,
  }
}
