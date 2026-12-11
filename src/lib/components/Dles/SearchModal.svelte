<script>
  import { clickWord } from "$lib/js/clickWord"
  import {
    dles,
    favoriteIds,
    hiddenDleIdsSet,
    searchShowHidden,
  } from "$lib/stores"
  import { useFavorites } from "$lib/composables/useFavorites.js"
  import { onMount } from "svelte"
  import ModalPanel from "../ModalPanel.svelte"
  import DropdownPanel from "../DropdownPanel.svelte"
  import SearchInput from "../SearchInput.svelte"
  import { searchEntry, searchDles } from "$lib/js/utilities.js"
  import IconPlus from "../Icons/IconPlus.svelte"
  import DleResultRows from "./DleResultRows.svelte"

  export let onClose
  export let zIndex = 100
  export let anchorEl = null
  export let centerOn = null
  export let alignEl = null

  const dropdown =
    Boolean(anchorEl) &&
    typeof window !== "undefined" &&
    window.matchMedia("(min-width: 48em)").matches

  $: panelProps = dropdown
    ? { title: "Add favorites", onClose, zIndex, anchorEl, centerOn, alignEl }
    : {
        title: "Add favorites",
        onClose,
        zIndex,
        maxWidth: "24rem",
        align: "top",
        fullscreenMobile: true,
      }

  const favorites = useFavorites()

  let searchQuery = ""
  let filteredDles = []
  let isTouchDevice = false
  let dlesCache = new Map()
  let allCandidates = []
  let favoriteIdsSet = new Set()
  let prevFavoriteIds = []
  let searchRaf = null
  let resultsList
  let prevSearchQuery = ""

  let revealHidden = false
  $: includeHidden = $searchShowHidden || revealHidden
  let hiddenMatchCount = 0

  // Rows the user has acted on this session. Their only job is to keep a row
  // on screen after it is favorited, so the action stays undoable — it must NOT
  // feed into `isFavorited`, or a row stays stuck reading "Click to remove"
  // after being removed again.
  let stickyIds = new Set()

  function buildCache() {
    const newCache = new Map()
    for (const dle of $dles) {
      if (dle?.id && dle?.name) {
        newCache.set(dle.id, searchEntry(dle))
      }
    }
    dlesCache = newCache
  }

  // Update favoriteIdsSet only when $favoriteIds actually changes
  $: {
    if ($favoriteIds !== prevFavoriteIds) {
      favoriteIdsSet = new Set($favoriteIds)
      prevFavoriteIds = $favoriteIds
    }
  }

  // Everything that can still be added, plus whatever the user just touched.
  $: {
    favoriteIdsSet
    stickyIds
    allCandidates = [...dlesCache.values()]
      .map(({ dle }) => dle)
      .filter((dle) => !favoriteIdsSet.has(dle.id) || stickyIds.has(dle.id))
      .sort((a, b) => a.name.localeCompare(b.name))
  }

  function performSearch(query) {
    // Same matching and ranking as the main search
    const matches = query.trim()
      ? searchDles(
          allCandidates.map((dle) => dlesCache.get(dle.id) ?? searchEntry(dle)),
          query,
        )
      : allCandidates
    filteredDles = includeHidden
      ? matches
      : matches.filter(
          (dle) => !$hiddenDleIdsSet.has(dle.id) || stickyIds.has(dle.id),
        )
    hiddenMatchCount = matches.length - filteredDles.length
  }

  // Use RAF to batch search updates and prevent UI freezing
  $: {
    allCandidates
    includeHidden
    $hiddenDleIdsSet
    if (searchRaf) cancelAnimationFrame(searchRaf)
    const queryChanged = searchQuery !== prevSearchQuery
    searchRaf = requestAnimationFrame(() => {
      performSearch(searchQuery)
      if (queryChanged && resultsList) {
        resultsList.scrollToTop()
        prevSearchQuery = searchQuery
      }
      searchRaf = null
    })
  }

  function toggleFavorite(dle) {
    const result = favorites.toggleFavorite(dle)
    if (!result.success) return
    // Reassign so Svelte picks the change up
    stickyIds = new Set(stickyIds).add(dle.id)
  }

  onMount(() => {
    isTouchDevice = "ontouchstart" in window || navigator.maxTouchPoints > 0
    buildCache()
    return () => {
      if (searchRaf) cancelAnimationFrame(searchRaf)
    }
  })
</script>

<svelte:component this={dropdown ? DropdownPanel : ModalPanel} {...panelProps}>
  <div class="search-content" class:dropdown>
    <p class="hint">{$clickWord} on dles you want to add to your favorites.</p>
    <div class="search-header">
      <SearchInput bind:value={searchQuery} icon autoFocus />
    </div>

    {#if filteredDles.length > 0}
      <div class="results-count">
        {#if searchQuery.trim()}
          Found <strong>{filteredDles.length}</strong>
          {filteredDles.length === 1 ? "dle" : "dles"}
        {:else}
          Showing <strong>{filteredDles.length}</strong> dles
        {/if}
      </div>
    {/if}

    <DleResultRows
      bind:this={resultsList}
      dles={filteredDles}
      section="add-favorites"
      variant="search"
      actionLabel={(dle) =>
        favoriteIdsSet.has(dle.id)
          ? `Remove ${dle.name} from favorites`
          : `Add ${dle.name} to favorites`}
      rowClass={(dle) => (favoriteIdsSet.has(dle.id) ? "favorited" : "")}
      on:action={(e) => toggleFavorite(e.detail)}
      let:dle
    >
      <svelte:fragment slot="empty">
        {#if filteredDles.length === 0}
          <div class="no-results">
            {searchQuery.trim()
              ? "No dles found."
              : "Everything is already in your favorites!"}
          </div>
        {/if}
      </svelte:fragment>
      {#if $hiddenDleIdsSet.has(dle.id)}
        <span class="hidden-tag">Hidden</span>
      {/if}
      {#if favoriteIdsSet.has(dle.id)}
        <span class="favorite-message">
          <span class="favorite-text">Added!</span>
          <span class="favorite-subtext">{$clickWord} to remove</span>
        </span>
      {:else}
        <span class="plus-icon" class:touch={isTouchDevice}><IconPlus /></span>
      {/if}
      <svelte:fragment slot="footer">
        {#if hiddenMatchCount > 0}
          <p class="hidden-note">
            {hiddenMatchCount} hidden {hiddenMatchCount === 1 ? "dle" : "dles"}
            {searchQuery.trim()
              ? hiddenMatchCount === 1
                ? "matches"
                : "match"
              : "not listed"}
            -
            <button type="button" on:click={() => (revealHidden = true)}
              >Show</button
            >
          </p>
        {/if}
      </svelte:fragment>
    </DleResultRows>
  </div>
</svelte:component>

<style lang="postcss">
  .search-content {
    @apply flex flex-col items-center w-full;
    max-width: 300px;
    margin: 0 auto;
  }

  .hidden-tag {
    @apply flex-shrink-0 rounded border border-colorNeutralSoft px-1.5 py-px text-[0.6875rem]
           font-semibold text-colorTextSoft;
  }

  .hidden-note {
    @apply m-0 px-3 py-2.5 text-center text-xs text-colorTextSoft;
  }

  .hidden-note button {
    @apply cursor-pointer border-none bg-transparent p-0 text-xs font-semibold text-colorLink
           underline;
  }

  .hint {
    @apply m-0 mb-2 w-full text-center text-sm text-colorTextSoft;
  }

  .search-header {
    @apply w-full mb-3;
  }

  .results-count {
    @apply text-xs text-center text-colorTextSoft mb-2;
  }

  .search-content :global(.results-container) {
    max-height: 300px;
  }

  @media (min-width: 768px) {
    .search-content :global(.results-container) {
      max-height: calc(8 * 49.5px + 2px);
    }
  }

  @media (max-width: 767.98px) {
    .search-content {
      @apply flex-1;
      max-width: none;
      min-height: 0;
    }

    .search-content :global(.results-container) {
      @apply flex-1;
      max-height: none;
      min-height: 0;
    }
  }

  .search-content.dropdown {
    @apply min-h-0 flex-1;
    max-width: none;
  }

  .dropdown .search-header {
    @apply mb-2;
  }

  .dropdown .hint {
    @apply text-xs;
  }

  .dropdown :global(.results-container) {
    @apply min-h-0 flex-1;
    max-height: none;
  }

  .no-results {
    @apply py-4 text-center text-sm text-colorTextSoft;
  }

  .search-content :global(.rows > .row.favorited:nth-child(n)) {
    @apply bg-green-200;
  }

  .search-content :global(.rows > .row.favorited:nth-child(n):hover) {
    @apply bg-green-300;
  }

  :global(.dark) .search-content :global(.rows > .row.favorited:nth-child(n)) {
    @apply bg-green-900/40;
  }

  :global(.dark)
    .search-content
    :global(.rows > .row.favorited:nth-child(n):hover) {
    @apply bg-green-800/50;
  }

  .favorite-message {
    @apply flex flex-col text-right text-xs leading-tight;
  }

  .favorite-text {
    @apply font-bold text-green-900 dark:text-green-200;
  }

  .favorite-subtext {
    @apply text-green-800 dark:text-green-100;
  }

  .plus-icon {
    @apply flex text-colorTextSofter opacity-0 transition-opacity;
  }

  .plus-icon.touch,
  :global(.row:hover) .plus-icon {
    @apply opacity-50;
  }
</style>
