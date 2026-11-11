// Categories that have their own /categories/<slug>/ page, by slug.
// Add one here once its games have themes (see src/lib/js/themes.js).
export const CATEGORY_PAGES = { words: "Words" }

export const categoryPageSlug = (category) =>
  Object.keys(CATEGORY_PAGES).find((slug) => CATEGORY_PAGES[slug] === category)
