export function clickOutside(node) {
  let pressedInside = false

  const handlePointerDown = (event) => {
    pressedInside = node.contains(event.target)
  }

  const handleClick = (event) => {
    if (pressedInside) {
      pressedInside = false
      return
    }
    if (node && !node.contains(event.target) && !event.defaultPrevented) {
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
