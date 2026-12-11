import { derived, get, writable } from "svelte/store"
import { isTrackedKey } from "./trackedIds.js"
import { puzzleDays } from "$lib/js/reset.js"

const DAY = 86400000
const KEY = "streaks"

export function dayNumber(date = new Date()) {
  return (
    Math.round(
      Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY,
    ) + devDayOffset()
  )
}

function devDayOffset() {
  if (!import.meta.env.DEV) return 0
  try {
    return Number(localStorage.getItem("devDayOffset")) || 0
  } catch {
    return 0
  }
}

export function normalizeRuns(runs) {
  const sorted = runs
    .filter(
      (run) =>
        Array.isArray(run) &&
        Number.isInteger(run[0]) &&
        Number.isInteger(run[1]) &&
        run[0] <= run[1],
    )
    .map(([start, end]) => [start, end])
    .sort((a, b) => a[0] - b[0])
  const merged = []
  for (const run of sorted) {
    const last = merged[merged.length - 1]
    if (last && run[0] <= last[1] + 1) last[1] = Math.max(last[1], run[1])
    else merged.push(run)
  }
  return merged
}

export function addDay(runs, day) {
  return normalizeRuns([...runs, [day, day]])
}

export function removeDay(runs, day) {
  return runs.flatMap(([start, end]) => {
    if (day < start || day > end) return [[start, end]]
    return [
      ...(start < day ? [[start, day - 1]] : []),
      ...(day < end ? [[day + 1, end]] : []),
    ]
  })
}

const weekday = (day) => (((day + 4) % 7) + 7) % 7
const offDay = (day, indexes) =>
  Boolean(indexes) && !indexes.includes(weekday(day))

function onlyOffDaysBetween(from, to, indexes) {
  for (let day = from + 1; day < to; day++) {
    if (!offDay(day, indexes)) return false
  }
  return true
}

function puzzleDayCount(start, end, indexes) {
  if (!indexes) return end - start + 1
  let count = 0
  for (let day = start; day <= end; day++) if (!offDay(day, indexes)) count++
  return count
}

function chains(runs, indexes) {
  const result = []
  for (const [start, end] of runs ?? []) {
    const last = result[result.length - 1]
    const count = puzzleDayCount(start, end, indexes)
    if (last && onlyOffDaysBetween(last.end, start, indexes)) {
      last.end = end
      last.count += count
    } else {
      result.push({ end, count })
    }
  }
  return result
}

export function currentStreak(runs, today = dayNumber(), schedule = null) {
  const indexes = puzzleDays(schedule)
  const last = chains(runs, indexes).at(-1)
  if (!last) return 0
  if (last.end < today && !onlyOffDaysBetween(last.end, today, indexes)) return 0
  return last.count
}

export function bestStreak(runs, schedule = null) {
  return chains(runs, puzzleDays(schedule)).reduce(
    (best, chain) => Math.max(best, chain.count),
    0,
  )
}

export function cleanStreaks(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  const clean = {}
  for (const [id, runs] of Object.entries(value)) {
    if (!isTrackedKey(id) || !Array.isArray(runs)) continue
    const normalized = normalizeRuns(runs)
    if (normalized.length) clean[id] = normalized
  }
  return clean
}

export function mergeStreaks(first, second) {
  const merged = { ...first }
  for (const [id, runs] of Object.entries(second)) {
    merged[id] = normalizeRuns([...(merged[id] ?? []), ...runs])
  }
  return merged
}

export const streaks = writable({})

function save(value) {
  try {
    localStorage.setItem(KEY, JSON.stringify(value))
  } catch { }
}

export function loadStreaks() {
  try {
    streaks.set(cleanStreaks(JSON.parse(localStorage.getItem(KEY) || "{}")))
  } catch {
    streaks.set({})
  }
}

export function setStreaks(value) {
  streaks.set(value)
  save(value)
}

function updateRuns(id, change) {
  const all = get(streaks)
  const runs = change(all[id] ?? [])
  const next = { ...all }
  if (runs.length) next[id] = runs
  else delete next[id]
  setStreaks(next)
}

const TIMES_KEY = "playTimes"
const KEPT_DAYS = 2

export const playTimes = writable({})

export function cleanPlayTimes(value, today = dayNumber()) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  const clean = {}
  for (const [day, times] of Object.entries(value)) {
    if (!/^\d+$/.test(day) || today - Number(day) >= KEPT_DAYS) continue
    if (!times || typeof times !== "object") continue
    const valid = Object.entries(times).filter(
      ([id, ms]) => isTrackedKey(id) && Number.isFinite(ms) && ms > 0,
    )
    if (valid.length) clean[day] = Object.fromEntries(valid)
  }
  return clean
}

export function setPlayTimes(value) {
  const clean = cleanPlayTimes(value)
  playTimes.set(clean)
  try {
    localStorage.setItem(TIMES_KEY, JSON.stringify(clean))
  } catch { }
}

export function mergePlayTimes(first, second) {
  const merged = { ...first }
  for (const [day, times] of Object.entries(second)) {
    const next = { ...merged[day] }
    for (const [id, ms] of Object.entries(times)) {
      next[id] = Math.min(next[id] ?? Infinity, ms)
    }
    merged[day] = next
  }
  return cleanPlayTimes(merged)
}

export function loadPlayTimes() {
  try {
    playTimes.set(cleanPlayTimes(JSON.parse(localStorage.getItem(TIMES_KEY) || "{}")))
  } catch {
    playTimes.set({})
  }
}

export function recordPlayToday(id) {
  const today = dayNumber()
  const times = get(playTimes)
  if (!times[today]?.[id]) {
    setPlayTimes({ ...times, [today]: { ...times[today], [id]: Date.now() } })
  }
  const runs = get(streaks)[id]
  if (runs?.some(([start, end]) => start <= today && today <= end)) return
  updateRuns(id, (runs) => addDay(runs, today))
}

export function removePlayToday(id) {
  const today = dayNumber()
  const times = get(playTimes)
  if (times[today]?.[id]) {
    const { [id]: _, ...rest } = times[today]
    setPlayTimes({ ...times, [today]: rest })
  }
  updateRuns(id, (runs) => removeDay(runs, today))
}

export const streakInfo = derived(streaks, ($streaks) => {
  const today = dayNumber()
  return (id, schedule = null) => {
    const runs = $streaks[id]
    const current = currentStreak(runs, today, schedule)
    return {
      current,
      best: bestStreak(runs, schedule),
      playedToday:
        (runs?.[runs.length - 1]?.[1] ?? 0) >= today ||
        (current > 0 && offDay(today, puzzleDays(schedule))),
    }
  }
})
