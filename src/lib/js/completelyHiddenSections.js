import { writable } from "svelte/store"
import { browser } from "$app/environment"

const HOME_SECTION_IDS = ["dlesOfTheWeek", "favorites", "new"]

function readStorage(key) {
  if (!browser) return null
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? null : JSON.parse(raw)
  } catch {
    return null
  }
}

function createHiddenStore(storageKey, initialValue) {
  const { subscribe, set, update } = writable(initialValue)

  function persist(value) {
    if (!browser) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(value))
    } catch { }
  }

  return {
    subscribe,
    completelyHide: (sectionId) => {
      update((sections) => {
        const newSections = { ...sections, [sectionId]: true }
        persist(newSections)
        return newSections
      })
    },
    show: (sectionId) => {
      update((sections) => {
        const newSections = { ...sections, [sectionId]: false }
        persist(newSections)
        return newSections
      })
    },
    isCompletelyHidden: (sectionId, currentState) => {
      return currentState[sectionId] === true
    },
    reset: () => {
      set({})
      persist({})
    },
    replace: (value) => {
      set(value)
      persist(value)
    },
  }
}

const homeInitial = readStorage("completelyHiddenSections") || {}

export const completelyHiddenSections = createHiddenStore(
  "completelyHiddenSections",
  homeInitial,
)

function randomInitial() {
  const saved = readStorage("randomHiddenCategories")
  if (saved) return saved
  return Object.fromEntries(
    Object.entries(homeInitial).filter(
      ([id, hidden]) => hidden && !HOME_SECTION_IDS.includes(id),
    ),
  )
}

export const randomHiddenCategories = createHiddenStore(
  "randomHiddenCategories",
  randomInitial(),
)
