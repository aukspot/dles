<script>
  import {
    dles,
    favoriteIds,
    pageScope,
    searchAllGames,
    searchShowHidden,
    hiddenDleIdsSet,
    categoryColors,
    poppedUpDle,
  } from "$lib/stores"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import { onDestroy } from "svelte"
  import { browser } from "$app/environment"
  import { base } from "$app/paths"
  import { searchEntry, searchDles, dleSlug } from "$lib/js/utilities.js"
  import IconFavoriteFilled from "./Icons/IconFavoriteFilled.svelte"
  import DlePopUp from "./Dles/DlePopUp.svelte"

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

  const SECTION = "search"
  const keyFor = (dle) => `${SECTION}-${dle.id}`
  let nameEls = {}

  function togglePopup(dle) {
    const key = keyFor(dle)
    $poppedUpDle = $poppedUpDle === key ? "" : key
  }

  function handleClickOutside(event) {
    const target = event.detail?.originalEvent?.target
    if (target?.closest(".dlePopUp") || target?.closest(".name-hit")) return
    $poppedUpDle = ""
  }

  function closePopup() {
    if ($poppedUpDle.startsWith?.(`${SECTION}-`)) $poppedUpDle = ""
  }

  $: popupIndex = filteredDles.findIndex((dle) => $poppedUpDle === keyFor(dle))

  onDestroy(() => {
    if (searchRaf) cancelAnimationFrame(searchRaf)
    closePopup()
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
        {scoped ? $pageScope.label.replace(/^your /, "") : "dles"}
      {/if}
    </div>
  {/if}

  <div
    class="results-container"
    bind:this={resultsContainer}
    on:scroll={closePopup}
  >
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
    {:else if filteredDles.length > 0}
      <div class="results">
        {#each filteredDles as dle, index (dle.id)}
          {@const isFavorited = favoriteIdsSet.has(dle.id)}
          <div
            class="result-row"
            class:even-row={index % 2 === 0}
            class:odd-row={index % 2 !== 0}
          >
            <a
              href="{base}/games/{dleSlug(dle.name)}/"
              class="result-item"
              aria-label={dle.name}
            ></a>
            <div class="dle-info">
              <div
                class="category-icon"
                style="background-color: {$categoryColors[dle.category]};"
              >
                <svelte:component this={categoryIcons[dle.category]} />
              </div>
              <div class="dle-details">
                <span
                  class="dle-name name-hit"
                  role="button"
                  tabindex="0"
                  aria-label="{dle.name} - show details"
                  bind:this={nameEls[dle.id]}
                  on:click={() => togglePopup(dle)}
                  on:keydown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault()
                      togglePopup(dle)
                    }
                  }}>{dle.name}</span
                >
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
          </div>
        {/each}
      </div>
    {/if}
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
  </div>
</div>

{#if popupIndex !== -1}
  {@const dle = filteredDles[popupIndex]}
  {#key dle.id}
    <DlePopUp
      {dle}
      {handleClickOutside}
      section={SECTION}
      position={popupIndex}
      referenceEl={nameEls[dle.id]}
    />
  {/key}
{/if}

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

  .result-row {
    @apply relative flex w-full items-center justify-between p-1 pr-2;
    transition: background-color 0.15s ease;
  }

  .result-row.even-row {
    @apply bg-colorCardB;
  }

  .result-row.odd-row {
    @apply bg-colorCardA;
  }

  .result-row:hover {
    @apply bg-hover;
  }

  .result-item {
    @apply absolute inset-0 cursor-pointer;
  }

  .result-row > :not(.result-item) {
    @apply pointer-events-none relative;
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
    @apply flex min-w-0 flex-1;
  }

  .dle-name {
    @apply pointer-events-auto min-w-0 cursor-pointer truncate text-sm font-medium leading-tight text-colorText
           underline decoration-colorTextSoftest underline-offset-2;
    text-decoration-thickness: 1.5px;
  }

  .dle-name:hover {
    @apply decoration-colorText;
  }

  .dle-name:focus-visible {
    @apply rounded-sm outline outline-2 outline-offset-1 outline-blue-500;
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
