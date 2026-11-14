import { derived, get, writable } from "svelte/store"
import { browser } from "$app/environment"
import {
  dles,
  completelyHiddenSections,
  hiddenDleIdsSet,
  playedDleIdsSet,
  pageScope,
  randomAllGames,
} from "$lib/stores"

const STORAGE_KEY = "randomSettings"

function defaultSettings() {
  const reducedMotion =
    browser && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  let skipHidden = true
  if (browser && localStorage.randomExcludeHidden !== undefined) {
    skipHidden = JSON.parse(localStorage.randomExcludeHidden)
  }
  return {
    animation: !reducedMotion,
    openRightAway: false,
    showDescription: true,
    skipHidden,
    skipPlayed: true,
    panel: "",
  }
}

function createRandomSettings() {
  let initial = defaultSettings()
  if (browser) {
    try {
      const saved = JSON.parse(localStorage[STORAGE_KEY] || "{}")
      if (saved.panel === undefined && saved.showOptions) saved.panel = "settings"
      delete saved.showOptions
      initial = { ...initial, ...saved }
    } catch { }
  }
  const store = writable(initial)
  if (browser) {
    store.subscribe((value) => {
      localStorage[STORAGE_KEY] = JSON.stringify(value)
    })
  }
  return {
    ...store,
    toggle: (key) => store.update((s) => ({ ...s, [key]: !s[key] })),
    togglePanel: (panel) =>
      store.update((s) => ({ ...s, panel: s.panel === panel ? "" : panel })),
  }
}

export const randomSettings = createRandomSettings()

export const showRandomModal = writable(false)

export const randomScope = derived(pageScope, ($scope) =>
  $scope && $scope.random !== false ? $scope : null,
)

export const randomPool = derived(
  [
    dles,
    randomScope,
    randomAllGames,
    completelyHiddenSections,
    hiddenDleIdsSet,
    playedDleIdsSet,
    randomSettings,
  ],
  ([$dles, $scope, $all, $hiddenSections, $hidden, $played, $settings]) => {
    const scoped = $scope && !$all
    return (scoped ? $scope.dles : $dles).filter(
      (dle) =>
        (scoped || !$hiddenSections[dle.category]) &&
        !($settings.skipHidden && $hidden.has(dle.id)) &&
        !($settings.skipPlayed && $played.has(dle.id)),
    )
  },
)

export const rollHistory = writable([])

const LOG_KEY = "randomRollLog"
const LOG_SIZE = 50

function createRollLog() {
  let initial = []
  if (browser) {
    try {
      initial = JSON.parse(localStorage[LOG_KEY] || "[]")
    } catch { }
  }
  const store = writable(initial)
  if (browser) {
    store.subscribe((value) => {
      try {
        localStorage[LOG_KEY] = JSON.stringify(value)
      } catch { }
    })
  }
  return {
    subscribe: store.subscribe,
    set: store.set,
    add: (dle) =>
      store.update((log) =>
        [{ id: dle.id, at: Date.now(), opened: false }, ...log].slice(0, LOG_SIZE),
      ),
    // Marks the newest entry for this game as opened
    markOpened: (dle) =>
      store.update((log) => {
        const i = log.findIndex((e) => e.id === dle.id)
        if (i === -1 || log[i].opened) return log
        const next = [...log]
        next[i] = { ...next[i], opened: true }
        return next
      }),
  }
}

export const rollLog = createRollLog()

export function pickRandom(pool) {
  if (!pool.length) return null
  const lastId = get(rollHistory)[0]?.id
  const candidates = pool.length > 1 ? pool.filter((d) => d.id !== lastId) : pool
  const dle = candidates[Math.floor(Math.random() * candidates.length)]
  rollHistory.update((h) => [dle, ...h.filter((d) => d.id !== dle.id)].slice(0, 5))
  return dle
}

export function recordPlay(dle, markAsPlayed) {
  rollLog.markOpened(dle)
  import("$lib/js/counter.js").then(({ countClick }) =>
    countClick(dle.id, "random-menu"),
  )
  markAsPlayed?.(dle)
}
