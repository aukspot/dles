import { writable } from "svelte/store"
import { browser } from "$app/environment"

const STORAGE_KEY = "categoryRanks"

export const defaultRanks = {
  Arcade: 1,
  "Card/Board Games": 2,
  Colors: 3,
  Estimation: 4,
  Food: 5,
  Geography: 6,
  History: 7,
  Logic: 8,
  Math: 9,
  "Movies/TV": 10,
  Music: 11,
  Novelty: 12,
  "Science/Nature": 13,
  "Shapes/Patterns": 14,
  Sports: 15,
  Trivia: 16,
  Vehicles: 17,
  "Video Games": 18,
  Miscellaneous: 19,
  Words: 20,
}

function migrateRanks(storedRanks) {
  if (!("Math/Logic" in storedRanks)) return storedRanks
  const { "Math/Logic": rank, ...rest } = storedRanks
  return { ...rest, Logic: rank, Math: rank + 0.5 }
}

export function mergeWithDefaults(storedRanks) {
  storedRanks = migrateRanks(storedRanks)
  const defaultOrder = Object.keys(defaultRanks).sort(
    (a, b) => defaultRanks[a] - defaultRanks[b],
  )
  const order = Object.keys(storedRanks)
    .filter((category) => category in defaultRanks)
    .sort((a, b) => storedRanks[a] - storedRanks[b])

  defaultOrder.forEach((category, i) => {
    if (order.includes(category)) return
    const previous = defaultOrder.slice(0, i).reverse().find((c) => order.includes(c))
    order.splice(previous ? order.indexOf(previous) + 1 : 0, 0, category)
  })

  return Object.fromEntries(order.map((category, i) => [category, i + 1]))
}

function loadRanks() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (stored && typeof stored === "object") {
      const merged = mergeWithDefaults(stored)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged))
      return merged
    }
  } catch { }
  return defaultRanks
}

function createCategoryRanksStore() {
  const initialValue = browser ? loadRanks() : defaultRanks

  const { subscribe, set, update } = writable(initialValue)

  return {
    subscribe,
    setRank: (categoryName, rankNumber) => {
      update((ranks) => {
        const newRanks = { ...ranks, [categoryName]: rankNumber }
        if (browser) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(newRanks))
        }
        return newRanks
      })
    },
    bulkSetRanks: (newRanks) => {
      set(newRanks)
      if (browser) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(newRanks))
      }
    },
    reset: () => {
      set(defaultRanks)
      if (browser) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultRanks))
      }
    },
  }
}

export const categoryRanks = createCategoryRanksStore()
