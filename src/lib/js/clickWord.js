import { readable } from "svelte/store"

export const clickWord = readable("Click", (set) => {
  if (typeof window === "undefined") return
  const query = window.matchMedia("(hover: none) and (pointer: coarse)")
  const update = () => set(query.matches ? "Tap" : "Click")
  update()
  query.addEventListener("change", update)
  return () => query.removeEventListener("change", update)
})
