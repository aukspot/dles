import { get } from "svelte/store"
import { dles, favoriteIds } from "$lib/stores"
import { dayNumber, setStreaks, streaks } from "$lib/js/streaks.js"

export function getDayOffset() {
  try {
    return Number(localStorage.getItem("devDayOffset")) || 0
  } catch {
    return 0
  }
}

export function setDayOffset(offset) {
  try {
    if (offset) localStorage.setItem("devDayOffset", String(offset))
    else localStorage.removeItem("devDayOffset")
  } catch { }
  setStreaks({ ...get(streaks) })
}

export function setStreak(id, current, best = current, playedToday = true) {
  const today = dayNumber()
  const end = playedToday ? today : today - 1
  const runs = []
  if (best > current) runs.push([end - current - 10 - best, end - current - 11])
  if (current > 0) runs.push([end - current + 1, end])
  const next = { ...get(streaks) }
  if (runs.length) next[id] = runs
  else delete next[id]
  setStreaks(next)
}

const pick = (max) => Math.floor(Math.random() * max)

export function seedStreaks({ count = 25 } = {}) {
  const ids = new Set(get(favoriteIds))
  const all = get(dles)
  while (ids.size < count + get(favoriteIds).length && ids.size < all.length) {
    ids.add(all[pick(all.length)].id)
  }
  for (const id of ids) {
    const roll = Math.random()
    if (roll < 0.15) setStreak(id, 0, 2 + pick(20))
    else setStreak(id, 1 + pick(roll < 0.5 ? 7 : 60), 0, roll < 0.75)
  }
}

export function clearStreaks() {
  setStreaks({})
}

if (import.meta.env.DEV && typeof window !== "undefined") {
  window.devStreaks = {
    set: setStreak,
    seed: seedStreaks,
    clear: clearStreaks,
    shiftDays: (days) => setDayOffset(getDayOffset() + days),
    resetDay: () => setDayOffset(0),
    dump: () => get(streaks),
  }
}
