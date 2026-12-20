<script>
  import { onMount } from "svelte"
  import {
    computePosition,
    offset,
    flip,
    shift,
    autoUpdate,
  } from "svelte-floating-ui/dom"
  import { clickOutside } from "$lib/js/clickOutside"
  import HeaderIcon from "./Header/HeaderIcon.svelte"

  export let referenceEl = null
  export let label
  export let onClose
  export let onClickOutside = onClose
  export let closeOnEscape = false
  export let placement = "top"
  export let gap = -10
  export let width = "22rem"
  export let el = null
  export let point = null
  export let pointTarget = null
  export let pointAbove = false
  let className = ""
  export { className as class }

  const atPoint = Boolean(point && (pointTarget || pointAbove))

  $: anchored = !atPoint && Boolean(referenceEl?.isConnected)

  const PADDING = 10

  function viewportRect() {
    return { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight }
  }

  function clamp(value, size, viewport) {
    return Math.max(PADDING, Math.min(value, viewport - size - PADDING))
  }

  function placeAtPoint() {
    const box = el.getBoundingClientRect()
    const target =
      pointTarget && el.querySelector(pointTarget)?.getBoundingClientRect()
    const dx = target
      ? target.left - box.left + target.width / 2
      : box.width / 2
    const dy = target
      ? target.top - box.top + target.height / 2
      : pointAbove
        ? box.height + 6
        : 0
    Object.assign(el.style, {
      left: `${clamp(point.x - dx, box.width, window.innerWidth)}px`,
      top: `${clamp(point.y - dy, box.height, window.innerHeight)}px`,
    })
  }

  function keepOnScreen() {
    const box = el.getBoundingClientRect()
    Object.assign(el.style, {
      left: `${clamp(box.left, box.width, window.innerWidth)}px`,
      top: `${clamp(box.top, box.height, window.innerHeight)}px`,
    })
  }

  onMount(() => {
    if (!el) return
    if (atPoint) {
      placeAtPoint()
      const observer = new ResizeObserver(keepOnScreen)
      observer.observe(el)
      return () => observer.disconnect()
    }
    if (!anchored) return
    let chosen = null
    return autoUpdate(referenceEl, el, () => {
      const bounds = { boundary: viewportRect(), padding: PADDING }
      computePosition(referenceEl, el, {
        placement: chosen ?? placement,
        middleware: [
          offset(gap),
          ...(chosen ? [] : [flip(bounds)]),
          shift({ ...bounds, crossAxis: true }),
        ],
      }).then((result) => {
        chosen ??= result.placement
        Object.assign(el.style, { left: `${result.x}px`, top: `${result.y}px` })
      })
    })
  })

  function handleKeyup(event) {
    if (closeOnEscape && event.key === "Escape") onClose()
  }
</script>

<svelte:window on:keyup={handleKeyup} />

<div class="contents" use:clickOutside on:click_outside={onClickOutside}>
  <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
  <div
    class="popover {className}"
    class:centered={!anchored && !atPoint}
    class:at-point={atPoint}
    role="dialog"
    aria-label={label}
    style:--popover-width={width}
    bind:this={el}
    data-floating-layer
    on:keydown={(e) => e.key === "Escape" && e.stopPropagation()}
  >
    <div class="strip">
      <slot name="header" />
      <button
        class="close-btn"
        on:click={onClose}
        title="Close"
        aria-label="Close"
      >
        <HeaderIcon name="close" size={18} />
      </button>
    </div>
    <slot />
  </div>
  <slot name="outside" />
</div>

<style lang="postcss">
  .contents {
    display: contents;
  }

  .popover {
    @apply absolute z-[130] flex flex-col overflow-hidden rounded-lg border-2 border-colorBorder
           bg-colorBackground text-left shadow-lg;
    width: min(var(--popover-width), calc(100vw - 20px));
    top: 0;
    left: 0;
  }

  .popover.at-point {
    @apply fixed;
  }

  .popover.centered {
    @apply fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
  }

  .strip {
    @apply flex items-center gap-2 border-b-2 border-colorBorder bg-colorPopupHeader py-1.5 pl-3.5
           pr-1.5;
  }

  .strip :global(.popover-heading) {
    @apply flex min-w-0 flex-1 flex-col gap-px;
  }

  .strip :global(.popover-title) {
    @apply m-0 text-lg font-extrabold leading-tight text-zinc-900;
    overflow-wrap: anywhere;
  }

  .strip :global(.popover-subtitle) {
    @apply font-sans text-xs text-zinc-700;
  }

  :global(.dark) .strip :global(.popover-title) {
    @apply text-white;
  }

  :global(.dark) .strip :global(.popover-subtitle) {
    @apply text-zinc-300;
  }

  .strip :global(.subtitle-name) {
    @apply font-semibold text-zinc-900;
  }

  :global(.dark) .strip :global(.subtitle-name) {
    @apply text-white;
  }

  .popover :global(.popover-form) {
    @apply m-0 flex flex-col gap-3 bg-colorCardC px-3.5 py-3.5 dark:bg-colorCardA;
  }

  .popover :global(.popover-intro) {
    @apply m-0 text-sm leading-snug text-colorText;
  }

  .popover :global(.popover-control) {
    @apply m-0 box-border h-10 w-full min-w-0 rounded-md border border-colorTextSofter bg-colorCardB
           px-2 py-0 text-sm text-colorText;
    font-family: inherit;
  }

  :global(.dark) .popover :global(.popover-control) {
    color-scheme: dark;
  }

  .popover :global(.popover-control:focus-visible) {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  @media (max-width: 47.99em) {
    .popover :global(.popover-control) {
      font-size: 16px;
    }
  }

  .popover :global(.popover-submit) {
    @apply min-h-[2.75rem] w-full text-base;
  }

  .close-btn {
    @apply flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-none bg-transparent p-0
           text-zinc-900 hover:bg-hover active:bg-pressed dark:text-white;
  }
</style>
