import { writable, get } from "svelte/store"
import { getLocalStorageJSON, setLocalStorageJSON } from "$lib/js/localStorage.js"
import { accent } from "$lib/js/accent"
import { isCustomId } from "$lib/js/trackedIds.js"

const STORAGE_KEY = "customLinks"
const REMOVED_KEY = "customLinksRemoved"
export const MAX_CUSTOM_LINKS = 50
export const MAX_URL_LENGTH = 2000
export const MAX_NAME_LENGTH = 40

export const customLinks = writable([])
export const removedCustomLinks = writable({})

export function sanitizeUrl(input) {
  let raw = String(input ?? "").trim()
  if (!raw || raw.length > MAX_URL_LENGTH) return null
  if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = `https://${raw}`
  try {
    const url = new URL(raw)
    if (url.protocol !== "https:" && url.protocol !== "http:") return null
    if (url.username || url.password) return null
    if (!url.hostname.includes(".")) return null
    return url.href
  } catch {
    return null
  }
}

export function hostnameOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "")
  } catch {
    return ""
  }
}

function parseKey(url) {
  try {
    const u = new URL(url)
    const path = (u.hostname.replace(/^www\./, "") + u.pathname).replace(/\/+$/, "").toLowerCase()
    return { path, search: u.search }
  } catch {
    return null
  }
}

export function urlKey(url) {
  const key = parseKey(url)
  return key ? key.path + key.search : ""
}

export function isSameGameUrl(url, directoryUrl) {
  const a = parseKey(url)
  const b = parseKey(directoryUrl)
  if (!a || !b || a.path !== b.path) return false
  return !a.search || a.search === b.search
}

export function toDisplayLink(link) {
  let hue = 0
  for (const ch of link.id) hue = (hue * 31 + ch.charCodeAt(0)) % 360
  return { ...link, color: accent(hue, 90, 50) }
}

function cleanName(name, url) {
  const trimmed = String(name ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_NAME_LENGTH)
  return trimmed || hostnameOf(url)
}

function isValidStored(link) {
  return (
    link &&
    isCustomId(link.id) &&
    typeof link.name === "string" &&
    sanitizeUrl(link.url) === link.url
  )
}

function persist(links) {
  customLinks.set(links)
  setLocalStorageJSON(STORAGE_KEY, links)
}

let loaded = false

export function loadCustomLinks() {
  if (loaded) return
  loaded = true
  const removed = getLocalStorageJSON(REMOVED_KEY, {})
  removedCustomLinks.set(
    removed && typeof removed === "object" && !Array.isArray(removed)
      ? Object.fromEntries(
        Object.entries(removed).filter(
          ([id, name]) => isCustomId(id) && typeof name === "string",
        ),
      )
      : {},
  )
  const stored = getLocalStorageJSON(STORAGE_KEY, [])
  const links = Array.isArray(stored)
    ? stored.filter(isValidStored).slice(0, MAX_CUSTOM_LINKS)
    : []
  customLinks.set(links)
}

function newId() {
  return `custom-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

/** @returns {{ok: true, link} | {ok: false, reason: "invalid" | "duplicate" | "limit", link?}} */
export function addCustomLink({ url, name }) {
  const clean = sanitizeUrl(url)
  if (!clean) return { ok: false, reason: "invalid" }
  const links = get(customLinks)
  const existing = links.find((l) => urlKey(l.url) === urlKey(clean))
  if (existing) return { ok: false, reason: "duplicate", link: existing }
  if (links.length >= MAX_CUSTOM_LINKS) return { ok: false, reason: "limit" }
  const link = { id: newId(), name: cleanName(name, clean), url: clean }
  persist([...links, link])
  return { ok: true, link }
}

export function updateCustomLink(id, { url, name }) {
  const clean = sanitizeUrl(url)
  if (!clean) return { ok: false, reason: "invalid" }
  const links = get(customLinks)
  const index = links.findIndex((l) => l.id === id)
  if (index === -1) return { ok: false, reason: "missing" }
  const existing = links.find(
    (l) => l.id !== id && urlKey(l.url) === urlKey(clean),
  )
  if (existing) return { ok: false, reason: "duplicate", link: existing }
  const link = { id, name: cleanName(name, clean), url: clean }
  persist(links.map((l, i) => (i === index ? link : l)))
  return { ok: true, link }
}

export function removeCustomLink(id) {
  const links = get(customLinks)
  const index = links.findIndex((l) => l.id === id)
  if (index === -1) return null
  persist(links.filter((l) => l.id !== id))
  setRemoved({ ...get(removedCustomLinks), [id]: links[index].name })
  return { link: links[index], index }
}

function setRemoved(removed) {
  removedCustomLinks.set(removed)
  setLocalStorageJSON(REMOVED_KEY, removed)
}

export function restoreCustomLink(link, index) {
  const { [link.id]: _, ...removed } = get(removedCustomLinks)
  setRemoved(removed)
  const links = get(customLinks).filter((l) => l.id !== link.id)
  links.splice(Math.min(index, links.length), 0, link)
  persist(links)
}

export function setCustomLinkOrder(links) {
  persist(links.map(({ id, name, url }) => ({ id, name, url })))
}

export function readCustomLinksState() {
  loadCustomLinks()
  return { links: get(customLinks), removed: get(removedCustomLinks) }
}

export function cleanCustomLinksState(value) {
  if (value == null) return null
  const state = typeof value === "object" ? value : {}
  const links = Array.isArray(state.links)
    ? state.links
      .filter(isValidStored)
      .map(({ id, name, url }) => ({ id, name: cleanName(name, url), url }))
      .slice(0, MAX_CUSTOM_LINKS)
    : []
  const removed = {}
  if (state.removed && typeof state.removed === "object") {
    for (const [id, name] of Object.entries(state.removed)) {
      if (isCustomId(id) && typeof name === "string") {
        removed[id] = name.slice(0, MAX_NAME_LENGTH)
      }
    }
  }
  return dropRestored({ links, removed })
}

function dropRestored({ links, removed }) {
  const live = new Set(links.map((l) => l.id))
  return {
    links,
    removed: Object.fromEntries(
      Object.entries(removed).filter(([id]) => !live.has(id)),
    ),
  }
}

export function writeCustomLinksState(state) {
  const { links = [], removed = {} } = state ?? {}
  loaded = true
  persist(links)
  setRemoved(removed)
}

export function mergeCustomLinksState(local, remote) {
  if (!remote) return local
  const ids = new Set(remote.links.map((l) => l.id))
  const keys = new Set(remote.links.map((l) => urlKey(l.url)))
  const extra = local.links.filter(
    (l) => !ids.has(l.id) && !keys.has(urlKey(l.url)),
  )
  return dropRestored({
    links: [...remote.links, ...extra].slice(0, MAX_CUSTOM_LINKS),
    removed: { ...local.removed, ...remote.removed },
  })
}

export function pullCustomLinksState(local, remote) {
  if (!remote) return local
  return dropRestored({
    links: remote.links,
    removed: { ...local.removed, ...remote.removed },
  })
}
