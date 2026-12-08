<script>
  import { tick, onMount, onDestroy } from "svelte"
  import { afterNavigate } from "$app/navigation"
  import { clickOutside, isInside } from "$lib/js/clickOutside"
  import HeaderIcon from "./Header/HeaderIcon.svelte"
  import IconX from "./Icons/IconX.svelte"
  import SearchResults from "./SearchResults.svelte"
  import SearchScopeToggle from "./SearchScopeToggle.svelte"

  export let placeholder = "Search dles..."

  const panelId = "inline-search-panel"
  export let open = false
  let query = ""
  let input
  let panel
  let panelMaxHeight = null

  async function openPanel() {
    if (open) return
    open = true
    await tick()
    bringIntoView()
    fitPanel()
  }

  export function close() {
    query = ""
    closePanel()
    input.blur()
  }

  let unlockScroll = null
  $: if (typeof document !== "undefined") setScrollLock(open)

  function setScrollLock(locked) {
    if (locked && !unlockScroll) {
      const html = document.documentElement
      const { overflow, scrollbarGutter } = html.style
      html.style.overflow = "hidden"
      html.style.scrollbarGutter = "stable"
      unlockScroll = () => {
        html.style.overflow = overflow
        html.style.scrollbarGutter = scrollbarGutter
      }
    } else if (!locked && unlockScroll) {
      unlockScroll()
      unlockScroll = null
    }
  }

  onDestroy(() => unlockScroll?.())

  function closePanel() {
    open = false
  }

  function bringIntoView() {
    if (!window.matchMedia("(max-width: 47.99em)").matches) return
    const top = input.getBoundingClientRect().top
    if (top > 80)
      window.scrollTo({ top: window.scrollY + top - 12, behavior: "instant" })
  }

  let isMobile = false

  function fitPanel() {
    if (!open || !panel) return
    isMobile = window.matchMedia("(max-width: 47.99em)").matches
    const vv = window.visualViewport
    const visibleBottom = vv ? vv.offsetTop + vv.height : window.innerHeight
    const available = visibleBottom - panel.getBoundingClientRect().top - 8
    panelMaxHeight = isMobile
      ? Math.max(220, available)
      : Math.max(220, Math.min(available, 480))
  }

  onMount(() => {
    const vv = window.visualViewport
    vv?.addEventListener("resize", fitPanel)
    vv?.addEventListener("scroll", fitPanel)
    return () => {
      vv?.removeEventListener("resize", fitPanel)
      vv?.removeEventListener("scroll", fitPanel)
    }
  })

  function handleKeydown(event) {
    if (event.key === "Escape") {
      closePanel()
      input.blur()
    } else if (event.key === "ArrowDown") {
      const first = panel?.querySelector(".result-item")
      if (first) {
        event.preventDefault()
        first.focus()
      }
    }
  }

  function handlePanelKeydown(event) {
    if (event.key === "Escape") {
      closePanel()
      input.focus()
      return
    }
    const item = event.target.closest?.(".result-item")
    if (!item || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return
    event.preventDefault()
    const items = [...panel.querySelectorAll(".result-item")]
    const next = items.indexOf(item) + (event.key === "ArrowDown" ? 1 : -1)
    if (next < 0) input.focus()
    else items[next]?.focus()
  }

  function handleFocusOut(event) {
    const next = event.relatedTarget
    if (next && !isInside(event.currentTarget, next)) closePanel()
  }

  function clear() {
    query = ""
    input.focus()
  }

  afterNavigate(() => {
    query = ""
    open = false
  })
</script>

<svelte:window on:resize={fitPanel} on:scroll={fitPanel} />

<div
  class="inline-search"
  use:clickOutside
  on:click_outside={closePanel}
  on:focusout={handleFocusOut}
>
  <div class="field">
    <span class="search-icon"><HeaderIcon name="search" size={20} /></span>
    <input
      bind:this={input}
      bind:value={query}
      class="inline-search-input"
      type="search"
      role="combobox"
      aria-label={placeholder}
      aria-expanded={open}
      aria-controls={panelId}
      aria-keyshortcuts="/"
      autocomplete="off"
      spellcheck="false"
      {placeholder}
      on:focus={openPanel}
      on:click={openPanel}
      on:input={openPanel}
      on:keydown={handleKeydown}
    />
    {#if query}
      <button
        type="button"
        class="clear-btn"
        on:click={clear}
        aria-label="Clear search"
        title="Clear search"
      >
        <IconX />
      </button>
    {:else if !open}
      <kbd class="desktop-only" aria-hidden="true">/</kbd>
    {/if}
  </div>

  {#if open}
    <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
    <div
      id={panelId}
      class="panel"
      role="region"
      aria-label="Search results"
      bind:this={panel}
      class:fill={isMobile}
      style:max-height={panelMaxHeight ? `${panelMaxHeight}px` : null}
      style:height={isMobile && panelMaxHeight ? `${panelMaxHeight}px` : null}
      on:keydown={handlePanelKeydown}
    >
      <SearchScopeToggle />
      <SearchResults {query} />
    </div>
  {/if}
</div>

<style lang="postcss">
  .inline-search {
    @apply min-w-0 flex-1;
  }

  .field {
    @apply relative flex items-center;
  }

  .search-icon {
    @apply pointer-events-none absolute left-3 flex text-colorTextSoft;
  }

  .inline-search-input {
    @apply m-0 w-full appearance-none rounded-md border-[1.5px] border-colorTextSofter bg-colorCardC
           pl-10 pr-10 font-sans text-sm text-colorText placeholder-colorTextSoft
           hover:border-colorText focus:border-colorText focus:outline-none focus:ring-2
           focus:ring-blue-500;
    height: 2.75rem;
  }

  .inline-search-input::-webkit-search-cancel-button {
    display: none;
  }

  .clear-btn {
    @apply absolute right-1 flex h-8 w-8 items-center justify-center rounded border-none bg-transparent
           p-0 text-colorTextSoft hover:bg-hover active:bg-pressed hover:text-colorText;
  }

  .clear-btn :global(svg) {
    @apply h-5 w-5;
    stroke-width: 3.5;
  }

  kbd {
    @apply pointer-events-none absolute right-3 rounded border border-colorNeutral px-1.5 font-mono
           text-xs text-colorTextSoft;
  }

  .panel {
    @apply absolute left-0 right-0 z-[120] mt-1.5 flex flex-col gap-2 rounded-lg border-2
           border-colorBorder bg-colorBackground p-2 shadow-lg;
    top: 100%;
    max-width: 32rem;
    min-height: 0;
    --results-max-height: none;
  }

  .panel :global(.results-count) {
    @apply mb-0 py-1.5;
  }

  .panel :global(.results-container) {
    overscroll-behavior: contain;
  }

  .panel :global(.scope-toggle) {
    flex-shrink: 0;
  }

  .panel.fill {
    @apply -mx-2 rounded-none border-x-0;
    max-width: none;
  }

  .desktop-only {
    display: none;
  }

  @media (min-width: 48em) {
    .desktop-only {
      display: revert;
    }
  }

  @media (max-width: 47.99em) {
    .inline-search-input {
      font-size: 16px;
    }
  }
</style>
