import { derived, get, writable } from "svelte/store"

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

export function currentStreak(runs, today = dayNumber()) {
  const last = runs?.[runs.length - 1]
  if (!last || last[1] < today - 1) return 0
  return last[1] - last[0] + 1
}

export function bestStreak(runs) {
  return (runs ?? []).reduce(
    (best, [start, end]) => Math.max(best, end - start + 1),
    0,
  )
}

export function cleanStreaks(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  const clean = {}
  for (const [id, runs] of Object.entries(value)) {
    if (!/^\d+$/.test(id) || !Array.isArray(runs)) continue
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

export function recordPlayToday(id) {
  const today = dayNumber()
  const runs = get(streaks)[id]
  if (runs?.some(([start, end]) => start <= today && today <= end)) return
  updateRuns(id, (runs) => addDay(runs, today))
}

export function removePlayToday(id) {
  updateRuns(id, (runs) => removeDay(runs, dayNumber()))
}

export const streakInfo = derived(streaks, ($streaks) => {
  const today = dayNumber()
  return (id) => {
    const runs = $streaks[id]
    return {
      current: currentStreak(runs, today),
      best: bestStreak(runs),
      playedToday: (runs?.[runs.length - 1]?.[1] ?? 0) >= today,
    }
  }
})
