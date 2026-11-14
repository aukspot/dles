export function touchDragHandle(node, { handle = ".drag-handle", onChange }) {
  let blocked = false

  function set(value) {
    if (value === blocked) return
    blocked = value
    onChange(value)
  }

  function start(event) {
    set(!event.target.closest(handle))
  }

  function end() {
    set(false)
  }

  node.addEventListener("touchstart", start, { capture: true, passive: true })
  window.addEventListener("touchend", end)
  window.addEventListener("touchcancel", end)

  return {
    update(options) {
      onChange = options.onChange
    },
    destroy() {
      node.removeEventListener("touchstart", start, { capture: true })
      window.removeEventListener("touchend", end)
      window.removeEventListener("touchcancel", end)
    },
  }
}
