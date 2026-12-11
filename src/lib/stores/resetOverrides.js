import { persisted } from "$lib/js/persisted.js"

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

function createResetOverrides() {
  const { subscribe, update } = persisted(KEY, {}, { clean: cleanResetOverrides })
  const save = (fn) => update((all) => fn({ ...all }))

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

export const sendResetSuggestions = persisted(SUGGEST_KEY, true, {
  clean: (value) => value !== false,
})
