<script>
  import { persisted } from "$lib/js/persisted.js"
  import { base } from "$app/paths"
  import {
    categoryColors,
    dles,
    favorites,
    hiddenDleIdsSet,
    playedDleIds,
    poppedUpDle,
  } from "$lib/stores"
  import { streaks } from "$lib/js/streaks.js"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import { dleSlug, clickPoint } from "$lib/js/utilities"
  import { recommendFromFavorites, categoryBreakdown } from "$lib/js/recommend"
  import FavoriteButton from "../Buttons/FavoriteButton.svelte"
  import HeaderIcon from "../Header/HeaderIcon.svelte"
  import Popover from "../Popover.svelte"
  import GameIcon from "./GameIcon.svelte"
  import PlayedMarks from "./PlayedMarks.svelte"
  import DlePopUp from "./DlePopUp.svelte"

  const collapsed = persisted(
    "favoritesInsightsCollapsed",
    { categories: false, tryNext: false },
    { clean: (saved) => ({ categories: false, tryNext: false, ...saved }) },
  )

  function toggleCollapsed(section) {
    $collapsed = { ...$collapsed, [section]: !$collapsed[section] }
    if (section === "categories" && $collapsed.categories) {
      open = null
      showAll = false
    }
  }

  let showAll = false
  $: grouped = categoryBreakdown($favorites)
  $: canExpand = grouped.some((r) => r.other)
  $: breakdown =
    showAll && canExpand
      ? categoryBreakdown($favorites, { maxRows: Infinity })
      : grouped
  $: slices = barSegments(breakdown, $favorites.length, $categoryColors)
  $: categoryCount = new Set($favorites.map((d) => d.category)).size

  const TRY_NEXT_COUNT = 3
  const TRY_NEXT_PAGES = 10
  const TRY_NEXT_KEY = "tryNextSuggestions"
  const NOT_INTERESTED_KEY = "tryNextNotInterested"
  let pages = []
  let page = 0
  let triedRestore = false

  let notInterestedIds = new Set()
  try {
    const saved = JSON.parse(localStorage.getItem(NOT_INTERESTED_KEY) || "[]")
    notInterestedIds = new Set(saved.filter(Number.isInteger))
  } catch {}

  let pendingIds = new Set()

  const excludedIds = () => new Set([...$hiddenDleIdsSet, ...notInterestedIds])

  const visible = (picks) =>
    (picks ?? []).filter(
      ({ dle }) =>
        !$hiddenDleIdsSet.has(dle.id) &&
        (!notInterestedIds.has(dle.id) || pendingIds.has(dle.id)),
    )

  function saveNotInterested() {
    try {
      localStorage.setItem(
        NOT_INTERESTED_KEY,
        JSON.stringify([...notInterestedIds]),
      )
    } catch {}
  }

  function savePages() {
    try {
      localStorage.setItem(
        TRY_NEXT_KEY,
        JSON.stringify({
          page,
          pages: pages.map((picks) =>
            picks.map((r) => [r.dle.id, r.because?.id ?? null]),
          ),
        }),
      )
    } catch {}
  }

  function restorePages() {
    try {
      const saved = JSON.parse(localStorage.getItem(TRY_NEXT_KEY) || "null")
      if (!saved?.pages?.length) return false
      const byId = new Map($dles.map((dle) => [dle.id, dle]))
      const favById = new Map($favorites.map((dle) => [dle.id, dle]))
      const restored = saved.pages.map((picks) =>
        picks.map(([id, becauseId]) => ({
          dle: byId.get(id),
          because: becauseId == null ? null : favById.get(becauseId),
        })),
      )
      const valid = restored.every((picks) =>
        picks.every((r) => r.dle && r.because !== undefined),
      )
      if (!valid) return false
      pages = restored
      page = Math.min(Math.max(saved.page ?? 0, 0), pages.length - 1)
      return true
    } catch {
      return false
    }
  }

  function suggest(excludePages, limit, seed) {
    const shown = new Set(
      excludePages.flatMap((picks) => picks.map((r) => r.dle.id)),
    )
    return recommendFromFavorites($favorites, $dles, {
      hiddenIds: excludedIds(),
      playedIds: new Set([
        ...$playedDleIds,
        ...Object.keys($streaks).map(Number),
      ]),
      excludeIds: shown,
      limit,
      seed,
    })
  }

  const computePage = (index) =>
    suggest(
      pages.slice(0, index),
      TRY_NEXT_COUNT,
      $favorites.length + index * 7919,
    )

  function markNotInterested(dle) {
    notInterestedIds = new Set([...notInterestedIds, dle.id])
    pendingIds = new Set([...pendingIds, dle.id])
    saveNotInterested()
  }

  function undoNotInterested(dle) {
    notInterestedIds.delete(dle.id)
    notInterestedIds = notInterestedIds
    pendingIds.delete(dle.id)
    pendingIds = pendingIds
    saveNotInterested()
  }

  function showAnother(dle) {
    pendingIds.delete(dle.id)
    pendingIds = pendingIds
    replaceNotInterested()
    prepareNextPage()
    savePages()
  }

  function replaceNotInterested() {
    let changed = false
    for (const picks of pages) {
      for (let i = picks.length - 1; i >= 0; i--) {
        const id = picks[i].dle.id
        if (!notInterestedIds.has(id) || pendingIds.has(id)) continue
        const [replacement] = suggest(pages, 1, $favorites.length + id * 104729)
        if (replacement) picks[i] = replacement
        else picks.splice(i, 1)
        changed = true
      }
    }
    if (changed) pages = pages
  }

  function prepareNextPage() {
    pages = pages.slice(0, page + 1)
    if (page + 1 >= TRY_NEXT_PAGES) return
    const next = computePage(page + 1)
    if (next.length) pages = [...pages, next]
  }

  function syncPages() {
    if (!$favorites.length) {
      pages = []
      page = 0
      return
    }
    if (!pages.length && !triedRestore) {
      triedRestore = true
      restorePages()
    }
    replaceNotInterested()
    if (!visible(pages[page]).length) {
      pages = [...pages.slice(0, page), computePage(page)]
    }
    prepareNextPage()
    savePages()
  }

  $: $favorites, $hiddenDleIdsSet, notInterestedIds, syncPages()

  function goToPage(index) {
    page = index
    if (!pages[page + 1]) prepareNextPage()
    savePages()
  }

  $: visibleRecommendations =
    (notInterestedIds, pendingIds, visible(pages[page]))

  let open = null
  let openPoint = null
  let barEls = {}
  $: openGames = open ? $favorites.filter((dle) => dle.category === open) : []

  function pick(event, slice) {
    if (slice.other) {
      showAll = true
      open = null
    } else {
      openPoint = clickPoint(event)
      open = open === slice.category ? null : slice.category
    }
  }

  function handleClickOutside(event) {
    const target = event.detail?.originalEvent?.target
    if (target?.closest?.(".bar, .dlePopUp")) return
    open = null
  }

  const SECTION = "insights"
  const gameKey = (dle) => `${SECTION}-${dle.id}`
  let gameAnchors = {}

  function openGame(event, dle) {
    if (event.ctrlKey || event.metaKey) return
    event.preventDefault()
    const key = gameKey(dle)
    $poppedUpDle = $poppedUpDle === key ? "" : key
  }

  $: openDle = openGames.find((dle) => $poppedUpDle === gameKey(dle))
  $: if (!open && $poppedUpDle.startsWith?.(`${SECTION}-`)) $poppedUpDle = ""

  function handleGameClickOutside(event) {
    const target = event.detail?.originalEvent?.target
    if (target?.closest?.(".dlePopUp")) return
    $poppedUpDle = ""
  }

  function barSegments(rows, total, colors) {
    const most = Math.max(...rows.map((row) => row.count))
    return rows.map((row) => {
      const share = row.count / total
      return {
        ...row,
        fill: (row.count / most) * 100,
        color: (!row.other && colors[row.category]) || "var(--slice-other)",
        icon: row.other ? null : categoryIcons[row.category],
        name: row.other ? `Other (${row.rest.length})` : row.category,
        percent: Math.round(share * 100),
        title: `${row.category}: ${row.count} of ${total} favorites (${Math.round(share * 100)}%)`,
      }
    })
  }
</script>

<div class="insights">
  <section
    class="group-card"
    class:collapsed={$collapsed.categories}
    aria-labelledby="fav-categories"
  >
    <div class="group-card-head">
      <span class="group-card-title-group">
        <h2 id="fav-categories" class="group-card-title">
          Favorites by category
        </h2>
        <button
          type="button"
          class="group-card-toggle"
          aria-expanded={!$collapsed.categories}
          aria-controls="fav-categories-body"
          on:click={() => toggleCollapsed("categories")}
          >{$collapsed.categories ? "Show" : "Hide"}</button
        >
      </span>
      <span class="group-card-meta">
        {categoryCount}
        {categoryCount === 1 ? "category" : "categories"}
      </span>
    </div>
    <div
      class="breakdown"
      id="fav-categories-body"
      hidden={$collapsed.categories}
    >
      <ul class="bars">
        {#each slices as slice (slice.category)}
          <li>
            <button
              type="button"
              class="bar"
              class:active={open === slice.category}
              aria-expanded={slice.other ? false : open === slice.category}
              aria-haspopup={slice.other ? undefined : "dialog"}
              aria-label={slice.other
                ? `${slice.title}, show all categories`
                : slice.title}
              title={slice.title}
              bind:this={barEls[slice.category]}
              on:click={(event) => pick(event, slice)}
            >
              <span
                class="bar-fill"
                style="width: {slice.fill}%; background-image: linear-gradient({slice.color}, {slice.color})"
              ></span>
              {#if slice.icon}
                <span class="bar-icon" aria-hidden="true"
                  ><svelte:component this={slice.icon} /></span
                >
              {/if}
              <span class="bar-name" aria-hidden="true">{slice.name}</span>
              <span class="bar-percent" aria-hidden="true"
                >{slice.percent}%</span
              >
              <span class="bar-count" aria-hidden="true">{slice.count}</span>
            </button>
          </li>
        {/each}
      </ul>
    </div>
  </section>

  {#if open && openGames.length}
    {#key open}
      <Popover
        label="{open} favorites"
        referenceEl={barEls[open]}
        point={openPoint}
        pointAbove
        placement="top"
        gap={6}
        width="16rem"
        closeOnEscape
        onClose={() => (open = null)}
        onClickOutside={handleClickOutside}
      >
        <svelte:fragment slot="header">
          <div class="popover-heading">
            <h2 class="popover-title">{open}</h2>
            <span class="popover-subtitle"
              >{openGames.length}
              {openGames.length === 1 ? "favorite" : "favorites"}</span
            >
          </div>
        </svelte:fragment>
        <ul class="category-games">
          {#each openGames as dle (dle.id)}
            <li>
              <GameIcon {dle} size={18} />
              <a
                href="{base}/games/{dleSlug(dle.name)}/"
                aria-expanded={$poppedUpDle === gameKey(dle)}
                bind:this={gameAnchors[dle.id]}
                on:click={(e) => openGame(e, dle)}>{dle.name}</a
              >
              <PlayedMarks {dle} streak={false} />
            </li>
          {/each}
        </ul>
      </Popover>
    {/key}
  {/if}

  {#if openDle}
    {#key openDle.id}
      <DlePopUp
        dle={openDle}
        section={SECTION}
        referenceEl={gameAnchors[openDle.id]}
        handleClickOutside={handleGameClickOutside}
      />
    {/key}
  {/if}

  {#if visibleRecommendations.length}
    <section
      class="group-card"
      class:collapsed={$collapsed.tryNext}
      aria-labelledby="fav-try-next"
    >
      <div class="group-card-head">
        <span class="group-card-title-group">
          <h2 id="fav-try-next" class="group-card-title">Try next</h2>
          <button
            type="button"
            class="group-card-toggle"
            aria-expanded={!$collapsed.tryNext}
            aria-controls="fav-try-next-body"
            on:click={() => toggleCollapsed("tryNext")}
            >{$collapsed.tryNext ? "Show" : "Hide"}</button
          >
        </span>
        <span class="group-card-meta">
          {#if !$collapsed.tryNext && pages.length > 1}
            <nav class="pager" aria-label="Suggestion pages">
              <button
                type="button"
                class="pager-button"
                aria-label="Previous suggestions"
                title="Previous"
                disabled={page === 0}
                on:click={() => goToPage(page - 1)}
                ><HeaderIcon name="chevronLeft" size={14} /></button
              >
              <span class="pager-count" aria-live="polite"
                ><span class="sr-only">Page </span>{page + 1}</span
              >
              <button
                type="button"
                class="pager-button"
                aria-label="Next suggestions"
                title="Next"
                disabled={page + 1 >= pages.length}
                on:click={() => goToPage(page + 1)}
                ><HeaderIcon name="chevronRight" size={14} /></button
              >
            </nav>
          {/if}
        </span>
      </div>
      <ul
        class="group-card-rows"
        id="fav-try-next-body"
        hidden={$collapsed.tryNext}
      >
        {#each visibleRecommendations as { dle, because } (dle.id)}
          {#if pendingIds.has(dle.id)}
            <li class="rec rec-dismissed">
              <p class="dismissed-text">
                We won't suggest <strong>{dle.name}</strong> again.
              </p>
              <div class="dismissed-actions">
                <button
                  type="button"
                  class="dismissed-button"
                  on:click={() => undoNotInterested(dle)}>Undo</button
                >
                <button
                  type="button"
                  class="dismissed-button"
                  on:click={() => showAnother(dle)}>Show another</button
                >
              </div>
            </li>
          {:else}
            <li class="rec">
              <div class="rec-text">
                <div class="rec-title">
                  <a href="{base}/games/{dleSlug(dle.name)}/">{dle.name}</a>
                  {#if because}
                    <span
                      class="rec-because"
                      title="Because you like {because.name}"
                      ><span class="sr-only">Because you like</span><span
                        class="rec-because-icon"
                        aria-hidden="true"
                        ><svg
                          viewBox="0 0 16 16"
                          width="11"
                          height="11"
                          fill="currentColor"
                          ><path
                            d="M3.06,9.64A4.68,4.68,0,1,1,9.64,3.06L10,3a7.83,7.83,0,0,1,1.29.12,6,6,0,1,0-8.13,8.13A7.83,7.83,0,0,1,3,10C3,9.88,3.05,9.76,3.06,9.64Zm8.68-5.38A5.74,5.74,0,0,0,10.24,4H10a6,6,0,0,0-6,6c0,.08,0,.16,0,.24a5.74,5.74,0,0,0,.25,1.5,6,6,0,1,0,7.48-7.48ZM10,14.7A4.7,4.7,0,0,1,5.76,12H6a6,6,0,0,0,6-6c0-.08,0-.16,0-.24a4.69,4.69,0,0,1-2,8.94Z"
                          /></svg
                        ></span
                      >{because.name}</span
                    >
                  {/if}
                </div>
                {#if dle.description}
                  <p class="rec-description">{dle.description}</p>
                {/if}
              </div>
              <div class="rec-actions">
                <FavoriteButton {dle} size="small" />
                <button
                  type="button"
                  class="not-interested"
                  aria-label="Not interested in {dle.name}"
                  on:click={() => markNotInterested(dle)}>Not interested</button
                >
              </div>
            </li>
          {/if}
        {/each}
      </ul>
    </section>
  {/if}
</div>

<style lang="postcss">
  .insights {
    @apply flex flex-col gap-3;
    --slice-other: hsl(0 0% 60% / 0.35);
  }

  @media (min-width: 48em) and (max-width: 63.99em) {
    .insights {
      @apply grid items-start;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  .breakdown[hidden],
  .group-card-rows[hidden] {
    display: none;
  }

  .breakdown {
    @apply px-3 py-3;
  }

  .bars {
    @apply m-0 flex list-none flex-col p-0;
    gap: 2px;
  }

  .bar {
    @apply relative flex h-7 w-full cursor-pointer items-center gap-1.5 overflow-hidden rounded
           border-none bg-transparent px-2 text-left text-xs text-colorText hover:bg-hover;
    font-family: inherit;
    transition: opacity 0.15s ease;
  }

  .bar.active {
    @apply bg-hover;
  }

  .bar:focus-visible {
    @apply outline outline-2 -outline-offset-2 outline-blue-500;
  }

  .bar-fill {
    @apply absolute inset-y-0 left-0 rounded bg-colorCardB;
  }

  .bar-icon,
  .bar-name,
  .bar-count {
    @apply relative;
  }

  .bar-icon {
    @apply flex h-4 w-4 flex-shrink-0;
  }

  .bar-icon :global(svg) {
    @apply h-full w-full;
  }

  .bar-name {
    @apply min-w-0 truncate font-medium;
  }

  .bar-percent {
    @apply relative flex-shrink-0 tabular-nums text-colorTextSoft;
  }

  .category-games {
    @apply m-0 list-none overflow-y-auto bg-colorCardC p-0 dark:bg-colorCardA;
    max-height: 18rem;
  }

  .category-games li {
    @apply flex items-center gap-2 px-3.5 py-1.5 text-sm;
  }

  .category-games li:nth-child(even) {
    background: rgb(128 128 128 / 0.08);
  }

  .category-games a {
    @apply min-w-0 truncate font-medium text-colorText underline decoration-colorTextSoft
           underline-offset-2 hover:decoration-colorText;
  }

  .category-games :global(.played-check) {
    @apply ml-0 flex-shrink-0;
  }

  .bar-count {
    @apply ml-auto flex-shrink-0 pl-2 tabular-nums text-colorTextSoft;
  }

  .pager {
    @apply -my-1 flex items-center gap-0.5;
  }

  .pager-button {
    @apply flex cursor-pointer rounded border-none bg-transparent p-1
           text-colorTextSoft hover:bg-hover hover:text-colorText;
  }

  .pager-button:disabled {
    @apply cursor-default opacity-40 hover:bg-transparent hover:text-colorTextSoft;
  }

  .pager-button:focus-visible {
    @apply outline outline-2 outline-offset-1 outline-blue-500;
  }

  .pager-count {
    @apply min-w-[1.25em] text-center tabular-nums;
  }

  .rec {
    @apply flex justify-between gap-2 px-3 py-2;
  }

  .rec-actions {
    @apply flex flex-shrink-0 flex-col items-end justify-between gap-6;
  }

  .not-interested {
    @apply -mb-0.5 cursor-pointer whitespace-nowrap border-none bg-transparent p-0
           text-[0.6875rem] text-colorTextSoft/80 underline decoration-dotted
           underline-offset-2 hover:text-colorText;
    font-family: inherit;
  }

  .rec-dismissed {
    @apply flex-col justify-center gap-1;
  }

  .dismissed-text {
    @apply m-0 text-xs text-colorTextSoft;
  }

  .dismissed-text strong {
    @apply font-medium text-colorText;
  }

  .dismissed-actions {
    @apply flex gap-3;
  }

  .dismissed-button {
    @apply cursor-pointer border-none bg-transparent p-0 text-xs text-colorText
           underline decoration-dotted underline-offset-2 hover:decoration-solid;
    font-family: inherit;
  }

  .dismissed-button:focus-visible,
  .not-interested:focus-visible {
    @apply rounded-sm outline outline-2 outline-offset-2 outline-blue-500;
  }

  .rec-text {
    @apply flex min-w-0 flex-col gap-0.5;
  }

  .rec-text a {
    @apply text-sm font-medium underline underline-offset-2;
  }

  .rec-title {
    @apply flex min-w-0 flex-wrap items-baseline gap-x-1.5;
  }

  .rec-title a {
    @apply flex-shrink-0;
  }

  .rec-because {
    @apply min-w-0 text-[0.6875rem] text-colorTextSoft/80;
  }

  .rec-because-icon {
    @apply mr-1 inline-flex;
    vertical-align: -1px;
  }

  .rec-description {
    @apply m-0 text-xs text-colorTextSoft/85;
  }
</style>
