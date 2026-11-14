<script>
  import {
    dles,
    favoriteIds,
    pageScope,
    searchAllGames,
    searchShowHidden,
    hiddenDleIdsSet,
    categoryColors,
  } from "$lib/stores"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import { onDestroy } from "svelte"
  import { browser } from "$app/environment"
  import { base } from "$app/paths"
  import { searchEntry, searchDles, dleSlug } from "$lib/js/utilities.js"
  import IconFavoriteFilled from "./Icons/IconFavoriteFilled.svelte"

  export let query = ""

  let filteredDles = []
  let dlesCache = new Map()
  let allDlesSorted = []
  let searchRaf = null
  let resultsContainer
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
      if (queryChanged && resultsContainer) {
        resultsContainer.scrollTop = 0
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
        {filteredDles.length === 1 ? "game" : "games"}
      {:else}
        Showing all <strong>{filteredDles.length}</strong>
        {scoped ? $pageScope.label.replace(/^your /, "") : "games"}
      {/if}
    </div>
  {/if}

  <div class="results-container" bind:this={resultsContainer}>
    {#if query.trim() && filteredDles.length === 0}
      <div class="no-results">
        No games found.
        {#if scoped}
          <button
            class="search-all-link"
            on:click={() => ($searchAllGames = true)}
          >
            Search all games
          </button>
        {/if}
      </div>
    {:else if filteredDles.length > 0}
      <div class="results">
        {#each filteredDles as dle, index (dle.id)}
          {@const isFavorited = favoriteIdsSet.has(dle.id)}
          <a
            href="{base}/games/{dleSlug(dle.name)}/"
            class="result-item"
            class:even-row={index % 2 === 0}
            class:odd-row={index % 2 !== 0}
          >
            <div class="dle-info">
              <div
                class="category-icon"
                style="background-color: {$categoryColors[dle.category]};"
              >
                <svelte:component this={categoryIcons[dle.category]} />
              </div>
              <div class="dle-details">
                <div class="dle-name">{dle.name}</div>
                <div class="dle-category">{dle.category}</div>
              </div>
            </div>
            {#if $hiddenDleIdsSet.has(dle.id)}
              <span class="hidden-tag">Hidden</span>
            {/if}
            {#if isFavorited}
              <div class="favorite-badge">
                <IconFavoriteFilled />
              </div>
            {/if}
          </a>
        {/each}
      </div>
    {/if}
    {#if hiddenMatchCount > 0}
      <p class="hidden-note">
        {hiddenMatchCount} hidden {hiddenMatchCount === 1 ? "game" : "games"}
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
  </div>
</div>

<style lang="postcss">
  .search-results {
    @apply flex w-full min-h-0 flex-1 flex-col;
  }

  .results-container {
    @apply w-full min-h-0 flex-1 overflow-y-auto rounded-lg border border-colorNeutralSoft bg-colorCardC;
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

  .results {
    @apply flex flex-col;
  }

  .result-item {
    @apply flex w-full cursor-pointer items-center justify-between border-none p-2 pr-3 text-left
           text-colorText no-underline hover:text-colorText;
    transition: background-color 0.15s ease;
  }

  .result-item.even-row {
    @apply bg-colorCardB;
  }

  .result-item.odd-row {
    @apply bg-colorCardA;
  }

  .result-item:hover {
    @apply bg-hover;
  }

  .result-item:focus-visible {
    @apply outline outline-2 -outline-offset-2 outline-blue-500;
  }

  .dle-info {
    @apply flex min-w-0 flex-1 items-center gap-2;
  }

  .category-icon {
    @apply flex h-6 w-6 flex-shrink-0 items-center justify-center rounded p-1 text-colorText;
  }

  .dle-details {
    @apply min-w-0 flex-1;
  }

  .dle-name {
    @apply truncate text-sm font-medium leading-tight text-colorText;
  }

  .dle-category {
    @apply truncate text-xs text-colorTextSoft;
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
    @apply flex-shrink-0 pr-2 text-colorTextSofter;
  }

  .favorite-badge :global(svg) {
    @apply h-full w-full;
  }
</style>
