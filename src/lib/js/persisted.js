import { writable } from "svelte/store"
import { browser } from "$app/environment"

export function persisted(key, initial, { clean = (value) => value } = {}) {
  let start = initial
  if (browser) {
    try {
      const raw = localStorage.getItem(key)
      if (raw !== null) start = clean(JSON.parse(raw))
    } catch { }
  }
  const store = writable(start)
  if (browser) {
    let first = true
    store.subscribe((value) => {
      if (first) return (first = false)
      try {
        localStorage.setItem(key, JSON.stringify(value))
      } catch { }
    })
  }
  return store
}
