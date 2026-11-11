import { redirect } from "@sveltejs/kit"
import { CATEGORY_PAGES } from "$lib/js/categoryPages"

// Category pages moved to /categories/<slug>/. These prerender as small
// redirect pages so old links and search results keep working.
export const prerender = true

export function entries() {
  return Object.keys(CATEGORY_PAGES).map((category) => ({ category }))
}

export function load({ params }) {
  throw redirect(308, `/categories/${params.category}/`)
}
