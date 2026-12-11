import { get, writable } from "svelte/store"
import { isTrackedKey } from "./trackedIds.js"
import { dles, playedDleIds, autoResetPlayed } from "$lib/stores"
import { resetOverrides } from "$lib/stores/resetOverrides.js"
import { DEFAULT_RESET, secondsToReset } from "$lib/js/reset.js"

const AT_KEY = "playedDlesAt"

export const playedAt = writable({})

export function cleanPlayedAt(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  return Object.fromEntries(
    Object.entries(value).filter(
      ([id, ms]) => isTrackedKey(id) && Number.isFinite(ms) && ms > 0,
    ),
  )
}

export function setPlayedAt(value) {
  const clean = cleanPlayedAt(value)
  playedAt.set(clean)
  try {
    localStorage.setItem(AT_KEY, JSON.stringify(clean))
  } catch { }
}

export function loadPlayedAt() {
  try {
    playedAt.set(cleanPlayedAt(JSON.parse(localStorage.getItem(AT_KEY) || "{}")))
  } catch {
    playedAt.set({})
  }
}

export function stampPlayed(id, ms = Date.now()) {
  if (get(playedAt)[id]) return
  setPlayedAt({ ...get(playedAt), [id]: ms })
}

export function unstampPlayed(ids) {
  const next = { ...get(playedAt) }
  for (const id of ids) delete next[id]
  setPlayedAt(next)
}

function legacyPlayedAt(now) {
  try {
    return Date.parse(localStorage.getItem("playedDlesLastReset") ?? "") || now
  } catch {
    return now
  }
}

export function applyGameResets(now = Date.now()) {
  if (!get(autoResetPlayed)) return false
  const ids = get(playedDleIds)
  if (!ids.length) return false

  let at = get(playedAt)
  const unstamped = ids.filter((id) => !at[id])
  if (unstamped.length) {
    const fallback = legacyPlayedAt(now)
    at = { ...at, ...Object.fromEntries(unstamped.map((id) => [id, fallback])) }
    setPlayedAt(at)
  }

  const overrides = get(resetOverrides)
  const byId = new Map(get(dles).map((dle) => [dle.id, dle]))

  const expired = ids.filter((id) => {
    const dle = byId.get(id)
    const reset = overrides[id] ?? dle?.reset ?? DEFAULT_RESET
    return at[id] + secondsToReset(reset, at[id], dle?.schedule) * 1000 <= now
  })
  if (!expired.length) return false

  const remaining = ids.filter((id) => !expired.includes(id))
  playedDleIds.set(remaining)
  try {
    localStorage.setItem("playedDles", JSON.stringify(remaining))
  } catch { }
  unstampPlayed(expired)
  return true
}
