import { tick } from "svelte"

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",")

function focusables(node) {
  return [...node.querySelectorAll(FOCUSABLE)].filter(
    (el) => el.getClientRects().length > 0,
  )
}

export function trapFocus(node) {
  const previouslyFocused = document.activeElement

  tick().then(() => {
    if (node.contains(document.activeElement)) return
    const [first] = focusables(node)
      ; (first ?? node).focus({ preventScroll: true })
  })

  function handleKeydown(event) {
    if (event.key !== "Tab") return
    const items = focusables(node)
    if (!items.length) {
      event.preventDefault()
      return
    }
    const first = items[0]
    const last = items[items.length - 1]
    const active = document.activeElement
    if (event.shiftKey && (active === first || !node.contains(active))) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && (active === last || !node.contains(active))) {
      event.preventDefault()
      first.focus()
    }
  }

  node.addEventListener("keydown", handleKeydown)

  return {
    destroy() {
      node.removeEventListener("keydown", handleKeydown)
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus({ preventScroll: true })
      }
    },
  }
}
