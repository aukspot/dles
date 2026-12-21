import { readable, writable, derived, get } from "svelte/store"
import { persisted } from "$lib/js/persisted.js"

const plainObject = (value) =>
  value && typeof value === "object" && !Array.isArray(value) ? value : {}
import { getFavoritesFromIds } from "$lib/js/favoritesMigration"

export let dles = writable([])
export let newDles = writable([])
export let filteredDles = writable([])
export let dlesOfTheWeek = writable([])
export let changelog = writable([])
export let numColumns = writable(2)
export let toolbarSelection = writable("")
export let settings = writable({})
export let favoriteIds = writable([])
export let favorites = derived(
  [favoriteIds, filteredDles],
  ([$favoriteIds, $filteredDles]) => getFavoritesFromIds($favoriteIds, $filteredDles)
)
export let hiddenDleIds = writable([])
export let hiddenDleIdsSet = derived(
  hiddenDleIds,
  ($hiddenDleIds) => new Set($hiddenDleIds)
)
export let playedDleIds = writable([])
export let playedDleIdsSet = derived(
  playedDleIds,
  ($playedDleIds) => new Set($playedDleIds)
)
export let autoMarkPlayed = writable(true)
export let favoritesZen = writable(false)
export let favoritesLayout = writable("apps")
export let favoritesColumns = writable("auto")
export let favoritesHideIcons = writable(false)
export let autoResetPlayed = writable(true)
export let poppedUpDle = writable("")

export const lingeringFavorite = writable(null)
poppedUpDle.subscribe((key) => {
  lingeringFavorite.update((l) => (l && l.key !== key ? null : l))
})

export const favoritesShown = derived(
  [favorites, lingeringFavorite],
  ([$favorites, $lingering]) => {
    if (!$lingering || $favorites.some((d) => d.id === $lingering.dle.id)) {
      return $favorites
    }
    const shown = [...$favorites]
    shown.splice(Math.min($lingering.index, shown.length), 0, $lingering.dle)
    return shown
  },
)
export let searchQuery = writable("")
export let categorizedDles = writable({})
export let categories = readable([
  "Arcade",
  "Card/Board Games",
  "Colors",
  "Estimation",
  "Food",
  "Geography",
  "History",
  "Logic",
  "Math",
  "Movies/TV",
  "Music",
  "Science/Nature",
  "Shapes/Patterns",
  "Novelty",
  "Sports",
  "Trivia",
  "Vehicles",
  "Video Games",
  "Miscellaneous",
  "Words",
])
import { accent } from "$lib/js/accent"
export let categoryColors = readable({
  Arcade: accent(0, 90, 50),
  "Card/Board Games": accent(12, 90, 50),
  Colors: accent(24, 90, 50),
  Estimation: accent(48, 90, 50),
  Food: accent(72, 90, 50),
  "Geography": accent(96, 90, 50),
  "History": accent(108, 90, 50),
  Logic: accent(120, 90, 50),
  Math: accent(132, 90, 50),
  "Movies/TV": accent(144, 90, 50),
  Music: accent(168, 90, 50),
  New: accent(180, 90, 40),
  Novelty: accent(184, 90, 50),
  "Science/Nature": accent(192, 90, 50),
  "Shapes/Patterns": accent(216, 90, 50),
  Sponsors: accent(226, 90, 50),
  Sports: accent(240, 90, 50),
  Trivia: accent(264, 90, 50),
  Vehicles: accent(288, 90, 50),
  "Video Games": accent(312, 90, 50),
  Words: accent(336, 90, 50),
  Miscellaneous: accent(0, 0, 49),
})

import sponsorIds from "$lib/data/sponsors.json"
export let sponsors = derived(dles, ($dles) => {
  const byId = new Map($dles.map((dle) => [dle.id, dle]))
  return sponsorIds.map((id) => byId.get(id)).filter(Boolean)
})

import archivedDlesData from "$lib/data/archived_dles.json"
export let archivedDles = readable(archivedDlesData)

export { categoryRanks } from "$lib/js/categoryRanks"
export {
  completelyHiddenSections,
  randomHiddenCategories,
} from "$lib/js/completelyHiddenSections"
export let hideDiscord = writable(false)
export { pollResponses, getActivePolls, allPolls } from "$lib/js/polls"


// Modal visibility stores
export let showHiddenDlesModal = writable(false)
export const feedbackDle = writable(null)
export let showMarkedDlesModal = writable(false)

export let showSearchModal = writable(false)

export let pageScope = writable(null)
export let searchAllGames = writable(false)

const scopeTabs = persisted("searchScopeTabs", {}, { clean: plainObject })
let lastScopeKey
pageScope.subscribe((scope) => {
  const key = scope?.memoryKey ?? null
  if (key === lastScopeKey) return
  lastScopeKey = key
  searchAllGames.set(key ? get(scopeTabs)[key] === "all" : false)
})
export function chooseSearchScope(all) {
  searchAllGames.set(all)
  if (lastScopeKey) {
    scopeTabs.update((tabs) => ({ ...tabs, [lastScopeKey]: all ? "all" : "page" }))
  }
}

export const searchShowHidden = persisted("searchShowHidden", false, {
  clean: (value) => value === true,
})
export const showStreaks = persisted("showStreaks", false, {
  clean: (value) => value === true,
})
export let randomAllGames = writable(false)
export let showSettingsModal = writable(false)
export let showCategoriesModal = writable(false)
