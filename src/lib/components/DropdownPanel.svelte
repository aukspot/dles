<script>
  import { onMount, onDestroy } from "svelte"
  import {
    computePosition,
    autoUpdate,
    offset,
    flip,
    shift,
    size,
  } from "svelte-floating-ui/dom"
  import { clickOutside } from "$lib/js/clickOutside"

  export let anchorEl
  export let centerOn = null
  // Drops below anchorEl but starts at this element's left edge
  export let alignEl = null
  export let title
  export let onClose
  export let zIndex = 100
  export let width = "24rem"
  export let maxHeight = 480

  let el

  onMount(() => {
    const html = document.documentElement
    const { overflow, scrollbarGutter } = html.style
    html.style.overflow = "hidden"
    html.style.scrollbarGutter = "stable"

    const aligned = alignEl && !centerOn
    const reference = centerOn ?? (aligned ? alignedReference() : anchorEl)
    const middleware = centerOn
      ? [
          offset(({ rects }) => -rects.reference.height),
          shift({ padding: 8, crossAxis: true }),
        ]
      : [
          offset(6),
          flip({ fallbackPlacements: ["bottom-start", "top-end"] }),
          shift({ padding: 8 }),
        ]

    const stop = autoUpdate(reference, el, () => {
      computePosition(reference, el, {
        strategy: "fixed",
        placement: centerOn ? "bottom" : aligned ? "bottom-start" : "bottom-end",
        middleware: [
          ...middleware,
          size({
            padding: 8,
            apply({ availableHeight }) {
              el.style.maxHeight = `${Math.max(220, Math.min(availableHeight, maxHeight))}px`
            },
          }),
        ],
      }).then(({ x, y }) => {
        Object.assign(el.style, { left: `${x}px`, top: `${y}px` })
      })
    })

    return () => {
      stop()
      html.style.overflow = overflow
      html.style.scrollbarGutter = scrollbarGutter
    }
  })

  function alignedReference() {
    return {
      contextElement: anchorEl,
      getBoundingClientRect() {
        const a = anchorEl.getBoundingClientRect()
        const left = alignEl.getBoundingClientRect().left
        const right = Math.max(a.right, left)
        return {
          x: left,
          y: a.top,
          left,
          top: a.top,
          right,
          bottom: a.bottom,
          width: right - left,
          height: a.height,
        }
      },
    }
  }

  onDestroy(() => {
    if (anchorEl?.isConnected && el?.contains(document.activeElement)) {
      anchorEl.focus()
    }
  })

  function handleClickOutside(event) {
    // Clicking the opener again shouldn't close and instantly reopen the panel
    if (anchorEl?.contains(event.detail.originalEvent.target)) return
    onClose()
  }

  function handleKeydown(event) {
    if (event.key === "Escape") onClose()
  }
</script>

<svelte:window on:keydown={handleKeydown} />

<div
  class="dropdown-panel"
  role="dialog"
  aria-label={title}
  style:width="min({width}, calc(100vw - 16px))"
  style:z-index={zIndex}
  bind:this={el}
  use:clickOutside
  on:click_outside={handleClickOutside}
>
  <slot />
</div>

<style lang="postcss">
  .dropdown-panel {
    @apply fixed left-0 top-0 flex min-h-0 flex-col rounded-lg border-2 border-colorBorder
           bg-colorBackground p-2 text-left shadow-lg;
  }
</style>
