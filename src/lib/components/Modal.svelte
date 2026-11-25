<script>
  import { clickOutside } from "$lib/js/clickOutside"
  import { trapFocus } from "$lib/js/trapFocus"
  import { onMount } from "svelte"

  export let onClose
  export let overlay = false
  export let closeOnEscape = true
  export let closeOnClickOutside = true
  export let zIndex = 100
  export let lockScroll = true
  // "top" pins the dialog near the top of the viewport so that content which
  // grows and shrinks (e.g. a filtering result list) only moves its bottom edge.
  // "bottom" docks it to the bottom edge, as a sheet.
  export let align = "center"
  export let fullscreenMobile = false
  // On phones, dock to the bottom edge as a sheet (centered on desktop)
  export let sheetMobile = false

  onMount(() => {
    if (lockScroll) {
      const html = document.documentElement
      const originalOverflow = html.style.overflow
      const originalScrollbarGutter = html.style.scrollbarGutter

      html.style.overflow = "hidden"
      html.style.scrollbarGutter = "stable"

      return () => {
        html.style.overflow = originalOverflow
        html.style.scrollbarGutter = originalScrollbarGutter
      }
    }
  })

  function handleKeydown(event) {
    if (closeOnEscape && event.key === "Escape") {
      onClose()
    }
  }

  function handleClickOutside() {
    if (closeOnClickOutside) {
      onClose()
    }
  }
</script>

<svelte:window on:keydown={handleKeydown} />

{#if overlay}
  <div
    class="modal-overlay"
    class:align-top={align === "top"}
    class:align-bottom={align === "bottom"}
    class:fullscreen-mobile={fullscreenMobile}
    class:sheet-mobile={sheetMobile}
    style="z-index: {zIndex}"
  >
    <div
      class="modal-overlay-content"
      tabindex="-1"
      use:trapFocus
      use:clickOutside
      on:click_outside={handleClickOutside}
    >
      <slot />
    </div>
  </div>
{:else}
  <div use:clickOutside on:click_outside={handleClickOutside}>
    <slot />
  </div>
{/if}

<style lang="postcss">
  .modal-overlay {
    @apply fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center;
    padding-bottom: var(--bottom-ad-offset, 0px);
  }

  .modal-overlay.align-top {
    @apply items-start;
    padding-top: 8vh;
  }

  .modal-overlay.align-bottom {
    @apply items-end;
  }

  .modal-overlay.align-bottom > .modal-overlay-content {
    @apply w-full;
  }

  @media (min-width: 768px) {
    .modal-overlay:not(.align-top):not(.align-bottom) {
      @apply flex-col;
    }

    .modal-overlay:not(.align-top):not(.align-bottom)::before,
    .modal-overlay:not(.align-top):not(.align-bottom)::after {
      content: "";
      flex: 1 1 0;
    }

    .modal-overlay:not(.align-top):not(.align-bottom)::after {
      flex-grow: 2;
    }
  }

  /* Focus lands here only when the dialog has nothing focusable inside */
  .modal-overlay-content:focus {
    outline: none;
  }

  @media (max-width: 767.98px) {
    .modal-overlay.fullscreen-mobile {
      padding-top: 0;
    }

    .modal-overlay.fullscreen-mobile > .modal-overlay-content {
      width: 100%;
      height: 100%;
    }

    .modal-overlay.sheet-mobile {
      @apply items-end;
      padding-top: 0;
    }

    .modal-overlay.sheet-mobile > .modal-overlay-content {
      @apply flex w-full justify-center;
    }
  }
</style>
