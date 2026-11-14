import dles from "$lib/data/dles.json"

export const categorySlug = (category) =>
  category
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

// Every category's /categories/<slug>/ page, by slug
export const CATEGORY_PAGES = Object.fromEntries(
  [...new Set(dles.map((dle) => dle.category))].map((category) => [
    categorySlug(category),
    category,
  ]),
)
