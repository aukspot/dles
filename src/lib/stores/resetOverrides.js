import { writable } from "svelte/store"
import { browser } from "$app/environment"

const KEY = "resetOverrides"

export function cleanResetOverrides(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  return Object.fromEntries(
    Object.entries(value).filter(
      ([id, reset]) =>
        /^\d+$/.test(id) &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(reset?.time ?? "") &&
        typeof reset.timezone === "string" &&
        reset.timezone.length > 0,
    ),
  )
}

function load() {
  if (!browser) return {}
  try {
    return cleanResetOverrides(JSON.parse(localStorage.getItem(KEY) ?? "{}"))
  } catch {
    return {}
  }
}

function createResetOverrides() {
  const { subscribe, update } = writable(load())

  const save = (fn) =>
    update((all) => {
      const next = fn({ ...all })
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch { }
      return next
    })

  return {
    subscribe,
    replace: (all) => save(() => cleanResetOverrides(all)),
    set: (id, reset) => save((all) => ({ ...all, [id]: reset })),
    clear: (id) =>
      save((all) => {
        delete all[id]
        return all
      }),
  }
}

export const resetOverrides = createResetOverrides()

const SUGGEST_KEY = "sendResetSuggestions"

function createSendSuggestions() {
  let initial = true
  if (browser) {
    try {
      initial = localStorage.getItem(SUGGEST_KEY) !== "false"
    } catch { }
  }
  const { subscribe, set } = writable(initial)
  return {
    subscribe,
    set: (value) => {
      set(value)
      try {
        localStorage.setItem(SUGGEST_KEY, String(value))
      } catch { }
    },
  }
}

export const sendResetSuggestions = createSendSuggestions()
