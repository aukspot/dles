import { redirect } from "@sveltejs/kit"

// Category pages moved to /categories/<slug>/. These prerender as small
// redirect pages so old links and search results keep working.
export const prerender = true

// Words was the only category page under the old path
export function entries() {
  return [{ category: "words" }]
}

export function load({ params }) {
  throw redirect(308, `/categories/${params.category}/`)
}
