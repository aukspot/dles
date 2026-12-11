<script>
  import {
    dles,
    favoriteIds,
    pageScope,
    searchAllGames,
    searchShowHidden,
    hiddenDleIdsSet,
  } from "$lib/stores"
  import { onDestroy } from "svelte"
  import { browser } from "$app/environment"
  import { base } from "$app/paths"
  import { searchEntry, searchDles, dleSlug } from "$lib/js/utilities.js"
  import IconFavoriteFilled from "./Icons/IconFavoriteFilled.svelte"
  import DleResultRows from "./Dles/DleResultRows.svelte"

  export let query = ""

  let filteredDles = []
  let dlesCache = new Map()
  let allDlesSorted = []
  let searchRaf = null
  let rowsList
  let prevQuery = ""

  $: scoped = Boolean($pageScope) && !$searchAllGames
  $: sourceDles = scoped ? $pageScope.dles : $dles
  $: if (browser) buildCache(sourceDles)
  $: favoriteIdsSet = new Set($favoriteIds)

  let revealHidden = false
  $: includeHidden = $searchShowHidden || revealHidden
  let hiddenMatchCount = 0

  function buildCache(source) {
    const newCache = new Map()
    const sortedDles = []
    for (const dle of source) {
      if (dle?.id && dle?.name) {
        newCache.set(dle.id, searchEntry(dle))
        sortedDles.push(dle)
      }
    }
    sortedDles.sort((a, b) => a.name.localeCompare(b.name))
    allDlesSorted = sortedDles
    dlesCache = newCache
  }

  function performSearch(q) {
    let matches
    if (!q.trim()) {
      matches = allDlesSorted
    } else {
      matches = searchDles(dlesCache.values(), q)
    }
    if (includeHidden) {
      filteredDles = matches
      hiddenMatchCount = 0
    } else {
      filteredDles = matches.filter((dle) => !$hiddenDleIdsSet.has(dle.id))
      hiddenMatchCount = matches.length - filteredDles.length
    }
  }

  $: if (
    browser &&
    dlesCache &&
    $hiddenDleIdsSet &&
    includeHidden !== undefined
  ) {
    if (searchRaf) cancelAnimationFrame(searchRaf)
    const queryChanged = query !== prevQuery
    searchRaf = requestAnimationFrame(() => {
      performSearch(query)
      if (queryChanged && rowsList) {
        rowsList.scrollToTop()
        prevQuery = query
      }
      searchRaf = null
    })
  }

  onDestroy(() => {
    if (searchRaf) cancelAnimationFrame(searchRaf)
  })
</script>

<div class="search-results">
  {#if filteredDles.length > 0}
    <div class="results-count" aria-live="polite">
      {#if query.trim()}
        Found <strong>{filteredDles.length}</strong>
        {filteredDles.length === 1 ? "dle" : "dles"}
      {:else}
        Showing <strong>{filteredDles.length}</strong>
        {scoped
          ? (
              $pageScope.countLabel ??
              $pageScope.dlesLabel ??
              $pageScope.label
            ).replace(/^your /, "")
          : "dles"}
      {/if}
    </div>
  {/if}

  <DleResultRows
    bind:this={rowsList}
    dles={filteredDles}
    section="search"
    variant="search"
    href={(dle) => `${base}/games/${dleSlug(dle.name)}/`}
    let:dle
  >
    <svelte:fragment slot="empty">
      {#if query.trim() && filteredDles.length === 0}
        <div class="no-results">
          No dles found.
          {#if scoped}
            <button
              class="search-all-link"
              on:click={() => ($searchAllGames = true)}
            >
              Search all dles
            </button>
          {/if}
        </div>
      {/if}
    </svelte:fragment>
    {#if $hiddenDleIdsSet.has(dle.id)}
      <span class="hidden-tag">Hidden</span>
    {/if}
    {#if favoriteIdsSet.has(dle.id)}
      <span class="favorite-badge"><IconFavoriteFilled /></span>
    {/if}
    <svelte:fragment slot="footer">
      {#if hiddenMatchCount > 0}
        <p class="hidden-note">
          {hiddenMatchCount} hidden {hiddenMatchCount === 1 ? "dle" : "dles"}
          {query.trim()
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

<style lang="postcss">
  .search-results {
    @apply flex w-full min-h-0 flex-1 flex-col;
  }

  .search-results :global(.results-container) {
    @apply min-h-0 flex-1;
    max-height: var(--results-max-height, none);
  }

  .results-count {
    @apply mb-2 text-center text-xs text-colorTextSoft;
  }

  .no-results {
    @apply py-4 text-center text-sm text-colorTextSoft;
  }

  .search-all-link {
    @apply mt-1 block w-full border-none bg-transparent p-0 text-sm text-colorLink underline;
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

  .favorite-badge {
    @apply flex h-7 w-7 flex-shrink-0 text-colorTextSofter;
  }

  .favorite-badge :global(svg) {
    @apply h-full w-full;
  }
</style>
