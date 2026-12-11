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

const SCOPE_LABELS = {
  Words: "word games",
  Colors: "color games",
  "Movies/TV": "movie/TV games",
  "Shapes/Patterns": "shape/pattern games",
  Vehicles: "vehicle games",
  "Video Games": "video game dles",
  "Card/Board Games": "card/board game dles",
}

export function categoryScopeLabels(category, themeGroup = null) {
  const label =
    SCOPE_LABELS[category] ??
    `${category.toLowerCase().replace(/ games$/, "")} games`
  if (themeGroup) {
    const dlesLabel = themeGroup.other
      ? `other ${label.replace(/games$/, "dles")}`
      : themeGroup.theme
    return {
      label: themeGroup.other ? `other ${label}` : themeGroup.theme,
      dlesLabel,
      name: themeGroup.other ? `${category} > Other` : themeGroup.theme,
      countLabel: `dles from ${category} > ${themeGroup.theme}`,
    }
  }
  return {
    label,
    dlesLabel: label.replace(/games$/, "dles"),
    name: category,
    countLabel: `dles from ${category}`,
  }
}
