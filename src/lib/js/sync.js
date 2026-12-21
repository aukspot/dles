import { get, writable } from "svelte/store"
import { isCustomId } from "./trackedIds.js"
import {
  favoriteIds,
  hiddenDleIds,
  playedDleIds,
  autoMarkPlayed,
  autoResetPlayed,
  searchShowHidden,
  showStreaks,
  categoryRanks,
  completelyHiddenSections,
  randomHiddenCategories,
  pollResponses,
} from "$lib/stores"
import { randomSettings } from "$lib/js/random"
import {
  resetOverrides,
  sendResetSuggestions,
} from "$lib/stores/resetOverrides.js"
import { mergeWithDefaults } from "$lib/js/categoryRanks"
import { getSupabase } from "$lib/js/supabase.js"
import {
  playedAt,
  setPlayedAt,
  cleanPlayedAt,
  applyGameResets,
} from "$lib/js/playedResets.js"
import {
  streaks,
  setStreaks,
  cleanStreaks,
  mergeStreaks,
  playTimes,
  setPlayTimes,
  cleanPlayTimes,
  mergePlayTimes,
} from "$lib/js/streaks.js"
import {
  customLinks,
  removedCustomLinks,
  loadCustomLinks,
  readCustomLinksState,
  writeCustomLinksState,
  cleanCustomLinksState,
  mergeCustomLinksState,
  pullCustomLinksState,
} from "$lib/composables/useCustomLinks.js"

const TABLE = "user_state"
const PUSH_DELAY = 1000
const FOCUS_CHECK_INTERVAL = 5 * 60 * 1000


export function syncLabel(status, syncedAt, now) {
  if (status === "error") return "Couldn't sync - retrying"
  if (status === "syncing") return "Syncing..."
  if (!syncedAt) return "Not synced yet"
  const minutes = Math.floor((now - syncedAt.getTime()) / 60000)
  if (minutes < 1) return "Last synced just now"
  if (minutes < 60) return `Last synced ${minutes} min ago`
  return `Last synced ${Math.floor(minutes / 60)} h ago`
}

export const syncStatus = writable("idle") // "idle" | "syncing" | "error"
export const lastSyncedAt = writable(null)
export const accountChoice = writable(null)

function writeLS(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch { }
}

function readRaw(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeRaw(key, value) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch { }
}

const idList = (value) =>
  Array.isArray(value) ? value.filter((id) => Number.isInteger(id)) : []
const playedIdList = (value) =>
  Array.isArray(value)
    ? value.filter((id) => Number.isInteger(id) || isCustomId(id))
    : []
const plainObject = (value) =>
  value && typeof value === "object" && !Array.isArray(value) ? value : {}
const union = (first, second) => [
  ...first,
  ...second.filter((id) => !first.includes(id)),
]
const today = () => new Date().toDateString()

const ITEMS = {
  favorites: {
    read: () => get(favoriteIds),
    write: (ids) => {
      favoriteIds.set(ids)
      writeLS("favorites", ids)
    },
    clean: idList,
    merge: (local, remote) => union(remote, local),
    pull: (_local, remote) => remote,
  },
  hidden: {
    read: () => get(hiddenDleIds),
    write: (ids) => {
      hiddenDleIds.set(ids)
      writeLS("hiddenDles", ids)
    },
    clean: idList,
    merge: (local, remote) => union(remote, local),
    pull: (_local, remote) => remote,
  },
  played: {
    read: () => ({
      ids: get(playedDleIds),
      lastReset: readRaw("playedDlesLastReset"),
      at: get(playedAt),
    }),
    write: ({ ids, lastReset, at }) => {
      setPlayedAt(at ?? {})
      playedDleIds.set(ids)
      writeLS("playedDles", ids)
      writeRaw("playedDlesLastReset", lastReset)
    },
    clean: (value) => {
      const played = plainObject(value)
      return {
        ids: playedIdList(played.ids),
        lastReset:
          typeof played.lastReset === "string" ? played.lastReset : null,
        at: cleanPlayedAt(played.at),
      }
    },
    merge: (local, remote) => resolvePlayed(local, remote, true),
    pull: (local, remote) => resolvePlayed(local, remote, false),
  },
  options: {
    read: () => {
      const { panel, ...random } = get(randomSettings)
      return {
        autoMarkPlayed: get(autoMarkPlayed),
        autoResetPlayed: get(autoResetPlayed),
        randomSettings: random,
        randomHiddenCategories: get(randomHiddenCategories),
        searchShowHidden: get(searchShowHidden),
        showStreaks: get(showStreaks),
        resetTimes: get(resetOverrides),
        sendResetSuggestions: get(sendResetSuggestions),
      }
    },
    write: (options) => {
      if (typeof options.autoMarkPlayed === "boolean") {
        autoMarkPlayed.set(options.autoMarkPlayed)
        writeRaw("autoMarkPlayed", String(options.autoMarkPlayed))
      }
      if (typeof options.autoResetPlayed === "boolean") {
        autoResetPlayed.set(options.autoResetPlayed)
        writeRaw("autoResetPlayed", String(options.autoResetPlayed))
      }
      if (options.randomSettings) {
        randomSettings.update((current) => ({
          ...current,
          ...plainObject(options.randomSettings),
          panel: current.panel,
        }))
      }
      if (options.randomHiddenCategories) {
        randomHiddenCategories.replace(
          plainObject(options.randomHiddenCategories),
        )
      }
      if (typeof options.searchShowHidden === "boolean") {
        searchShowHidden.set(options.searchShowHidden)
      }
      if (typeof options.showStreaks === "boolean") {
        showStreaks.set(options.showStreaks)
      }
      if (options.resetTimes) resetOverrides.replace(options.resetTimes)
      if (typeof options.sendResetSuggestions === "boolean") {
        sendResetSuggestions.set(options.sendResetSuggestions)
      }
    },
    clean: plainObject,
    merge: (local, remote) => ({
      ...local,
      ...remote,
      resetTimes: {
        ...plainObject(local.resetTimes),
        ...plainObject(remote.resetTimes),
      },
    }),
    pull: (local, remote) => ({ ...local, ...remote }),
  },
  layout: {
    read: () => ({
      categoryRanks: get(categoryRanks),
      completelyHiddenSections: get(completelyHiddenSections),
    }),
    write: (layout) => {
      if (layout.categoryRanks) {
        categoryRanks.bulkSetRanks(
          mergeWithDefaults(plainObject(layout.categoryRanks)),
        )
      }
      if (layout.completelyHiddenSections) {
        completelyHiddenSections.replace(
          plainObject(layout.completelyHiddenSections),
        )
      }
    },
    clean: plainObject,
    merge: (local, remote) => ({ ...local, ...remote }),
    pull: (local, remote) => ({ ...local, ...remote }),
  },
  streaks: {
    read: () => get(streaks),
    write: setStreaks,
    clean: cleanStreaks,
    merge: (local, remote) => mergeStreaks(remote, local),
    pull: (local, remote) => mergeStreaks(remote, local),
  },
  play_times: {
    read: () => get(playTimes),
    write: setPlayTimes,
    clean: cleanPlayTimes,
    merge: (local, remote) => mergePlayTimes(remote, local),
    pull: (local, remote) => mergePlayTimes(remote, local),
  },
  custom_links: {
    read: readCustomLinksState,
    write: writeCustomLinksState,
    clean: cleanCustomLinksState,
    merge: mergeCustomLinksState,
    pull: pullCustomLinksState,
  },
  polls: {
    read: () => get(pollResponses),
    write: (responses) => pollResponses.replace(responses),
    clean: plainObject,
    merge: (local, remote) => ({ ...local, ...remote }),
    pull: (local, remote) => ({ ...local, ...remote }),
  },
}

function resolvePlayed(local, remote, sameDayUnion) {
  const localTime = Date.parse(local.lastReset ?? "") || 0
  const remoteTime = Date.parse(remote.lastReset ?? "") || 0
  if (localTime > remoteTime) return local
  if (remoteTime > localTime) return remote
  return sameDayUnion
    ? {
      ids: union(remote.ids, local.ids),
      lastReset: remote.lastReset,
      at: { ...local.at, ...remote.at },
    }
    : remote
}

function stable(value) {
  if (Array.isArray(value)) return value.map(stable)
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, stable(value[key])]),
    )
  }
  return value
}
const same = (a, b) => JSON.stringify(stable(a)) === JSON.stringify(stable(b))

let supabase = null
let userId = null
let unsubscribers = []
let dirty = new Set()
let applying = false
let pushTimer = null
let lastCheck = 0
let queue = Promise.resolve()

function enqueue(task) {
  queue = queue.then(task).catch((error) => {
    console.error("Sync failed:", error)
    syncStatus.set("error")
  })
  return queue
}

function apply(item, value) {
  applying = true
  try {
    ITEMS[item].write(value)
  } finally {
    applying = false
  }
}

function applyDailyReset() {
  if (applyGameResets()) markDirty("played")
}

function markSynced(updatedAt) {
  if (updatedAt) writeRaw("syncedAt", updatedAt)
  lastSyncedAt.set(new Date())
  syncStatus.set("idle")
}

function markDirty(item) {
  dirty.add(item)
  clearTimeout(pushTimer)
  pushTimer = setTimeout(() => enqueue(push), PUSH_DELAY)
}

async function push() {
  if (!userId || dirty.size === 0) return
  const items = [...dirty]
  dirty.clear()
  if (items.length === 0) return

  const row = { user_id: userId }
  for (const item of items) row[item] = ITEMS[item].read()

  syncStatus.set("syncing")
  const { data, error } = await supabase
    .from(TABLE)
    .upsert(row, { onConflict: "user_id" })
    .select("updated_at")
    .single()
  if (error) {
    items.forEach((item) => dirty.add(item))
    throw error
  }
  markSynced(data.updated_at)
}

async function fetchRow(columns) {
  const { data, error } = await supabase
    .from(TABLE)
    .select(columns.join(","))
    .eq("user_id", userId)
    .maybeSingle()
  if (error) throw error
  return data
}

async function pull({ force = false } = {}) {
  lastCheck = Date.now()
  syncStatus.set("syncing")
  if (!force) {
    const meta = await fetchRow(["updated_at"])
    if (!meta) return firstSync()
    const syncedAt = Date.parse(readRaw("syncedAt") ?? "") || 0
    if (Date.parse(meta.updated_at) <= syncedAt) {
      await push()
      return markSynced()
    }
  }

  const items = Object.keys(ITEMS)
  const row = await fetchRow([...items, "updated_at"])
  if (!row) return firstSync()

  for (const item of items) {
    if (dirty.has(item)) continue
    const local = ITEMS[item].read()
    const remote = ITEMS[item].clean(row[item])
    const next = ITEMS[item].pull(local, remote)
    if (!same(next, local)) apply(item, next)
    if (!same(next, remote)) dirty.add(item)
  }
  applyDailyReset()
  markSynced(row.updated_at)
  await push()
}

async function firstSync() {
  syncStatus.set("syncing")
  const items = Object.keys(ITEMS)
  const row = (await fetchRow([...items, "updated_at"])) ?? {}

  const previous = readRaw("lastSyncedUserId")
  const addLocal =
    previous && previous !== userId ? await askAboutLocalData() : true
  if (!userId) return

  for (const item of items) {
    const local = ITEMS[item].read()
    const remote = ITEMS[item].clean(row[item])
    const next = addLocal ? ITEMS[item].merge(local, remote) : remote
    if (!same(next, local)) apply(item, next)
    if (!row.updated_at || !same(next, remote)) dirty.add(item)
  }
  applyDailyReset()
  writeRaw("syncedUserId", userId)
  writeRaw("lastSyncedUserId", null)
  if (row.updated_at) markSynced(row.updated_at)
  await push()
}

function askAboutLocalData() {
  return new Promise((resolve) => {
    accountChoice.set({
      resolve: (addLocal) => {
        accountChoice.set(null)
        resolve(addLocal)
      },
    })
  })
}

function watchStores() {
  const watched = {
    favorites: [favoriteIds],
    hidden: [hiddenDleIds],
    played: [playedDleIds, playedAt],
    options: [
      autoMarkPlayed,
      autoResetPlayed,
      randomSettings,
      randomHiddenCategories,
      searchShowHidden,
      showStreaks,
      resetOverrides,
      sendResetSuggestions,
    ],
    layout: [categoryRanks, completelyHiddenSections],
    polls: [pollResponses],
    streaks: [streaks],
    play_times: [playTimes],
    custom_links: [customLinks, removedCustomLinks],
  }
  for (const [item, stores] of Object.entries(watched)) {
    for (const store of stores) {
      let initial = true
      unsubscribers.push(
        store.subscribe(() => {
          if (initial) return (initial = false)
          if (applying) return
          markDirty(item)
        }),
      )
    }
  }
}

function onVisibilityChange() {
  if (!userId) return
  if (document.visibilityState === "hidden") {
    clearTimeout(pushTimer)
    enqueue(push)
  } else if (Date.now() - lastCheck > FOCUS_CHECK_INTERVAL) {
    enqueue(() => pull())
  } else if (dirty.size > 0) {
    enqueue(push)
  }
}

export async function startSync(id) {
  if (userId === id) return
  stopSync()
  userId = id
  supabase = await getSupabase()
  if (!supabase || userId !== id) return
  loadCustomLinks()
  watchStores()
  document.addEventListener("visibilitychange", onVisibilityChange)
  enqueue(() => (readRaw("syncedUserId") === id ? pull() : firstSync()))
}

export function stopSync({ signedOut = false, removeLocal = false } = {}) {
  if (!userId) return
  clearTimeout(pushTimer)
  unsubscribers.forEach((unsubscribe) => unsubscribe())
  unsubscribers = []
  document.removeEventListener("visibilitychange", onVisibilityChange)
  accountChoice.update((choice) => {
    choice?.resolve(false)
    return null
  })
  if (signedOut) {
    writeRaw("lastSyncedUserId", removeLocal ? null : userId)
    writeRaw("syncedUserId", null)
    writeRaw("syncedAt", null)
    if (removeLocal) clearSyncedData()
  }
  userId = null
  dirty = new Set()
  syncStatus.set("idle")
  lastSyncedAt.set(null)
}

export function forgetSyncState() {
  ;["syncedUserId", "syncedAt", "lastSyncedUserId"].forEach((key) =>
    writeRaw(key, null),
  )
}

export function flushSync() {
  clearTimeout(pushTimer)
  return enqueue(push)
}

export function clearSyncedData() {
  applying = true
  try {
    ITEMS.favorites.write([])
    ITEMS.hidden.write([])
    ITEMS.played.write({ ids: [], lastReset: today(), at: {} })
    ITEMS.polls.write({})
    ITEMS.streaks.write({})
    ITEMS.play_times.write({})
    ITEMS.custom_links.write({ links: [], removed: {} })
    ITEMS.options.write({
      autoMarkPlayed: true,
      autoResetPlayed: true,
      searchShowHidden: false,
      showStreaks: false,
      resetTimes: {},
      sendResetSuggestions: true,
    })
    randomHiddenCategories.reset()
    categoryRanks.reset()
    completelyHiddenSections.reset()
  } finally {
    applying = false
  }
}
