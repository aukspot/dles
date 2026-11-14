<script>
  import IconCheckBold from "../Icons/IconCheckBold.svelte"
  import {
    poppedUpDle,
    newDles,
    favoriteIds,
    hiddenDleIdsSet,
    playedDleIdsSet,
  } from "$lib/stores"
  import { openInNewTab, isLocalStorageAvailable } from "$lib/js/utilities"
  import { usePlayedDles } from "$lib/composables/usePlayedDles.js"
  import { countClick, slugifySection } from "$lib/js/counter.js"
  import DlePopUp from "./DlePopUp.svelte"
  import GameIcon from "./GameIcon.svelte"
  import IconNew from "../Icons/IconNew.svelte"
  import FavoriteButton from "../Buttons/FavoriteButton.svelte"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import IconDragHandle from "../Icons/IconDragHandle.svelte"
  import { touchDragHandle } from "$lib/js/touchDragHandle"
  import { dndzone } from "svelte-dnd-action"
  import { preventDragScroll } from "$lib/js/dndTransform.js"
  import { flip } from "svelte/animate"

  export let dleGroup
  export let section = "regular"
  export let reorderable = false
  export let editMode = false
  export let showCategoryIcon = false
  export let showGameIcons = false

  const playedDles = usePlayedDles()

  let items = []
  let referenceElements = {}

  $: items = dleGroup
    .filter((dle) => !$hiddenDleIdsSet.has(dle.id))
    .map((dle, idx) => ({ ...dle, id: dle.id || dle.name }))

  function isNewDle(dle) {
    return $newDles.filter((d) => d.url === dle.url).length === 1
  }

  function handleClickOutside(event) {
    const originalEvent = event.detail?.originalEvent
    const target = originalEvent?.target

    // Don't close if clicking inside the popup
    if (target && target.closest(".dlePopUp")) {
      return
    }

    $poppedUpDle = ""
  }

  let touchOffHandle = false

  function handleDndConsider(e) {
    items = e.detail.items
  }

  function handleDndFinalize(e) {
    if (!reorderable || !editMode) return

    items = e.detail.items

    // Update favoriteIds based on new order
    const newFavoriteIds = items.map((item) => item.id)
    $favoriteIds = newFavoriteIds

    if (isLocalStorageAvailable()) {
      localStorage.favorites = JSON.stringify($favoriteIds)
    }
  }

  function handleOpen(dle) {
    countClick(
      dle.id,
      section === "regular" ? slugifySection(dle.category) : section,
    )
    playedDles.markAsPlayed(dle)
    openInNewTab(dle.url)
  }
</script>

<div>
  <ol
    class="dleList"
    use:dndzone={{
      items,
      dragDisabled: !(reorderable && editMode) || touchOffHandle,
      dropTargetStyle: {},
      transformDraggedElement: preventDragScroll,
    }}
    use:touchDragHandle={{ onChange: (v) => (touchOffHandle = v) }}
    on:consider={handleDndConsider}
    on:finalize={handleDndFinalize}
  >
    {#each items as dle, j (dle.id || dle.name)}
      <li class="dleContainer">
        <div class="dleTop" class:draggable-row={reorderable && editMode}>
          <div class="dleLeft">
            {#if showGameIcons}<GameIcon {dle} placeholder />{/if}
            <div class="dle-name-container">
              <!-- svelte-ignore a11y-click-events-have-key-events -->
              <span
                class="dleName"
                class:with-drag-handle={reorderable && editMode}
                role="button"
                tabindex="0"
                bind:this={referenceElements[`${section}-${dle.name}`]}
                on:click={(e) => {
                  if (reorderable && editMode) return

                  if (e.ctrlKey || e.metaKey) {
                    handleOpen(dle)
                    return
                  }

                  const popupKey = `${section}-${dle.name}`
                  $poppedUpDle === popupKey
                    ? ($poppedUpDle = "")
                    : ($poppedUpDle = popupKey)
                }}
                on:auxclick={() => handleOpen(dle)}
              >
                {dle.name}
              </span>
              {#if $playedDleIdsSet.has(dle.id)}<span
                  class="played-check"
                  role="img"
                  aria-label="Played"
                  title="Played"><IconCheckBold /></span
                >{:else}
                {#if showCategoryIcon && dle.category && categoryIcons[dle.category]}
                  <span class="category-icon">
                    <svelte:component this={categoryIcons[dle.category]} />
                  </span>
                {/if}
                {#if section !== "new" && isNewDle(dle)}
                  <IconNew />
                {/if}
              {/if}
            </div>
          </div>
          {#if reorderable && editMode}
            <div class="drag-handle">
              <span class="drag-grip"><IconDragHandle /></span>
            </div>
          {:else}
            <div
              class="hover-favorite"
              class:favorited={$favoriteIds.includes(dle.id)}
            >
              <FavoriteButton {dle} {section} position={j} size="small" />
            </div>
          {/if}
        </div>
        {#if $poppedUpDle === `${section}-${dle.name}` && !(reorderable && editMode)}
          <DlePopUp
            {dle}
            {handleClickOutside}
            {section}
            position={j}
            referenceEl={referenceElements[`${section}-${dle.name}`]}
          />
        {/if}
      </li>
    {/each}
  </ol>
</div>

<style lang="postcss">
  .dleContainer {
    @apply [&:nth-child(odd)]:bg-colorCardC [&:nth-child(even)]:bg-colorCardB;
    /* Specific transitions to avoid flash during theme toggle */
    transition:
      opacity 200ms ease,
      transform 200ms ease,
      border-color 200ms ease;
  }

  .played-check {
    @apply ml-1 inline-block text-green-700 dark:text-green-400;
  }

  .played-check :global(svg) {
    width: 0.8rem;
    height: 0.8rem;
    vertical-align: baseline;
  }

  :global(.dark) .dleContainer:nth-child(odd) {
    @apply bg-colorCardB;
  }

  :global(.dark) .dleContainer:nth-child(even) {
    @apply bg-colorCardA;
  }

  .dleTop {
    @apply p-1 px-2 flex items-center justify-between;
  }

  .dleTop.draggable-row {
    cursor: grab !important;
  }

  .dleTop.draggable-row:active {
    cursor: grabbing !important;
  }

  .dleTop.draggable-row *,
  .dleTop.draggable-row *:hover {
    cursor: grab !important;
  }

  .dleTop.draggable-row:active *,
  .dleTop.draggable-row:active *:hover {
    cursor: grabbing !important;
  }

  .dleLeft {
    @apply flex items-center gap-1;
    min-width: 0;
    flex: 1;
    overflow: hidden;
  }

  .dleLeft > :global(.game-icon) {
    @apply mr-1;
  }

  .dle-name-container {
    min-width: 0;
    display: inline;
  }

  .dle-name-container :global(svg) {
    display: inline-block;
    vertical-align: middle;
    margin-left: 0.1rem;
  }

  .category-icon {
    display: inline-block;
    vertical-align: top;
    margin-right: 0.25rem;
    opacity: 0.25;
  }

  .category-icon :global(svg) {
    width: 1.2rem;
    height: 1.2rem;
  }

  /* Touch drags start only here (see touchDragHandle), so the hit area
     reaches past the icon */
  .drag-handle {
    @apply text-colorTextSofter transition-colors flex items-center flex-shrink-0
           -my-1 mr-1 self-stretch px-2;
    touch-action: none;
  }

  .dleName {
    @apply text-left text-base text-colorText underline decoration-colorTextSoftest cursor-pointer hover:text-colorTextSoft hover:decoration-colorTextSoft hover:transition-colors hover:duration-300;
    text-decoration-thickness: 2px;
    padding: 0;
    border: none;
    background: none;
    display: inline;
  }

  .dleName.with-drag-handle {
    @apply cursor-move;
  }

  /* Different hover color in edit mode */
  .dleName.with-drag-handle:hover {
    @apply text-blue-600 decoration-blue-400;
  }

  /* Subtle background highlight when hovering in edit mode */
  .dleContainer:has(.dleName.with-drag-handle):hover {
    @apply bg-blue-50;
  }

  :global(.dark) .dleContainer:has(.dleName.with-drag-handle):hover {
    @apply bg-blue-900/20;
  }

  .hover-favorite {
    @apply opacity-0 transition-opacity duration-200 flex items-center flex-shrink-0;
  }

  .hover-favorite.favorited {
    @apply opacity-100;
  }

  .dleContainer:hover .hover-favorite {
    @apply opacity-100;
  }

  @media (max-width: 48em) {
    .hover-favorite {
      @apply opacity-100;
    }
  }
</style>
