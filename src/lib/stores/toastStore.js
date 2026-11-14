import { writable } from "svelte/store"

function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}

export function toastName(name) {
  return `<strong>${escapeHtml(name)}</strong>`
}

const MAX_TOASTS = 3

function createToastStore() {
  const { subscribe, update } = writable([])

  let idCounter = 0
  const timers = new Map() // id -> { timeoutId, remaining, startedAt }

  function startTimer(id, duration) {
    if (duration <= 0) return
    const timeoutId = setTimeout(() => {
      timers.delete(id)
      dismiss(id)
    }, duration)
    timers.set(id, { timeoutId, remaining: duration, startedAt: Date.now() })
  }

  // options.key: a new toast with the same key replaces the old one in place
  // (e.g. one toast per game for favoriting/unfavoriting), restarting its timer
  function show(message, options = {}) {
    const toast = {
      message,
      key: options.key ?? null,
      type: options.type || "info", // "info", "success", "warning", "error"
      duration: options.duration ?? 5000,
      action: options.action || null, // { label: "Undo", onClick: () => {} }
      actions: options.actions || null, // [{ label: "Undo", onClick: () => {} }, ...]
    }

    let replacedId = null
    if (toast.key) {
      update((toasts) => {
        const i = toasts.findIndex((t) => t.key === toast.key)
        if (i === -1) return toasts
        replacedId = toasts[i].id
        const next = [...toasts]
        next[i] = { ...toast, id: replacedId }
        return next
      })
    }
    if (replacedId !== null) {
      clearTimeout(timers.get(replacedId)?.timeoutId)
      timers.delete(replacedId)
      startTimer(replacedId, toast.duration)
      return replacedId
    }

    const id = ++idCounter
    toast.id = id
    let dropped = []
    update((toasts) => {
      const next = [...toasts, toast]
      dropped = next.slice(0, Math.max(0, next.length - MAX_TOASTS))
      return next.slice(-MAX_TOASTS)
    })
    for (const old of dropped) {
      clearTimeout(timers.get(old.id)?.timeoutId)
      timers.delete(old.id)
    }
    startTimer(id, toast.duration)

    return id
  }

  function pause(id) {
    const timer = timers.get(id)
    if (!timer) return
    clearTimeout(timer.timeoutId)
    timer.remaining -= Date.now() - timer.startedAt
    timer.timeoutId = null
  }

  function resume(id) {
    const timer = timers.get(id)
    if (!timer || timer.timeoutId) return
    startTimer(id, timer.remaining)
  }

  function dismiss(id) {
    const timer = timers.get(id)
    if (timer) {
      clearTimeout(timer.timeoutId)
      timers.delete(id)
    }
    update((toasts) => toasts.filter((t) => t.id !== id))
  }

  function clear() {
    timers.forEach((timer) => clearTimeout(timer.timeoutId))
    timers.clear()
    update(() => [])
  }

  return {
    subscribe,
    show,
    pause,
    resume,
    dismiss,
    clear,
  }
}

export const toasts = createToastStore()
