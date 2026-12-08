export function isInside(node, target) {
  if (node.contains(target)) return true
  const layer = target instanceof Element && target.closest("[data-floating-layer]")
  return Boolean(layer && !layer.contains(node))
}

export function clickOutside(node) {
  let pressedInside = false

  const handlePointerDown = (event) => {
    pressedInside = isInside(node, event.target)
  }

  const handleClick = (event) => {
    if (pressedInside) {
      pressedInside = false
      return
    }
    if (node && !isInside(node, event.target) && !event.defaultPrevented) {
      node.dispatchEvent(new CustomEvent("click_outside", { detail: { originalEvent: event } }))
    }
  }

  document.addEventListener("pointerdown", handlePointerDown, true)
  document.addEventListener("click", handleClick, true)

  return {
    destroy() {
      document.removeEventListener("pointerdown", handlePointerDown, true)
      document.removeEventListener("click", handleClick, true)
    },
  }
}
