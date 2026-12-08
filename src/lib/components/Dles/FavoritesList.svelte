<script>
  import DleNameText from "./DleNameText.svelte"
  import PlayedMarks from "./PlayedMarks.svelte"
  import GameIcon from "./GameIcon.svelte"
  import AppIcon from "./AppIcon.svelte"
  import { onDestroy, onMount, tick } from "svelte"
  import {
    favorites,
    favoritesShown,
    favoriteIds,
    categoryColors,
    poppedUpDle,
    playedDleIdsSet,
    favoritesZen,
  } from "$lib/stores"
  import { showRandomModal } from "$lib/js/random"
  import IconDice from "../Icons/IconDice.svelte"
  import { openInNewTab } from "$lib/js/utilities"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import HeaderIcon from "../Header/HeaderIcon.svelte"
  import IconDragHandle from "../Icons/IconDragHandle.svelte"
  import IconPlus from "../Icons/IconPlus.svelte"
  import DlePopUp from "./DlePopUp.svelte"
  import SearchModal from "./SearchModal.svelte"
  import FavoritesTransferModal from "./FavoritesTransferModal.svelte"
  import IconUpload from "../Icons/IconUpload.svelte"
  import { usePlayedDles } from "$lib/composables/usePlayedDles"
  import { countClick } from "$lib/js/counter.js"
  import { dndzone } from "svelte-dnd-action"
  import { touchDragHandle } from "$lib/js/touchDragHandle"
  import { preventDragScroll } from "$lib/js/dndTransform.js"
  import { getLocalStorage, setLocalStorage } from "$lib/js/localStorage.js"
  import { clickOutside } from "$lib/js/clickOutside"
  import { clickWord } from "$lib/js/clickWord"

  export let section = "favorites"
  export let showCategory = false
  export let showGameIcons = false
  export let searchModalZIndex = 1100
  export let viewMode = "row"
  /** Set of category names to emphasise; the rest of the rows fade back */

  export let dragEnabled = false
  let items = []
  let referenceElements = {}
  let undoStack = []
  let showSearchModal = false
  let addAnchor = null
  const MAX_UNDO_HISTORY = 10
  let touchOffHandle = false

  $: items = $favoritesShown.map((fav) => ({ ...fav, id: fav.id }))
  $: canUndo = undoStack.length > 0
  // Until someone picks a number, "auto" fits as many columns as there's room for
  const COLUMN_CHOICES = [1, 2, 3]
  let columnChoice = "auto"
  let iconsHidden = false
  let layout = "apps"
  onMount(() => {
    const saved = Number(getLocalStorage("favoritesColumns"))
    if (COLUMN_CHOICES.includes(saved)) columnChoice = String(saved)
    iconsHidden = getLocalStorage("favoritesHideIcons") === "true"
    if (getLocalStorage("favoritesLayout") === "list") layout = "list"
  })
  function chooseLayout(choice) {
    layout = choice
    setLocalStorage("favoritesLayout", choice)
  }
  function chooseColumns(count) {
    columnChoice = String(count)
    setLocalStorage("favoritesColumns", columnChoice)
  }
  $: zenAvailable = section === "favorites-page"
  function setZen(on) {
    $favoritesZen = on
    setLocalStorage("favoritesZen", String(on))
  }
  function setIconsHidden(hidden) {
    iconsHidden = hidden
    setLocalStorage("favoritesHideIcons", String(hidden))
  }
  $: showIcons = showGameIcons && !iconsHidden
  $: hasViewMenu = showGameIcons || viewMode === "grid"
  $: appsView = viewMode === "grid" && layout === "apps"

  // Dragging across multiple columns is awkward, so reorder in one column
  $: columns = viewMode === "grid" && !dragEnabled && columnChoice !== "1"
  $: columnMin =
    columnChoice === "auto"
      ? "16rem"
      : `max(var(--col-floor), calc(100% / ${columnChoice} - 1px))`

  let listEl
  let columnCount = 1
  let maxColumns = 1
  function measureColumns() {
    if (!listEl) return
    columnCount = columns
      ? getComputedStyle(listEl).gridTemplateColumns.split(" ").filter(Boolean)
          .length || 1
      : 1
    // Matches --col-floor in the styles below
    const desktop = matchMedia("(min-width: 48em)").matches
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
    const floor = (desktop ? 12 : 6) * rem
    maxColumns = Math.min(
      COLUMN_CHOICES.length,
      Math.max(1, Math.floor((listEl.clientWidth + 1) / floor)),
    )
  }
  let resizeObserver
  $: columns, columnChoice, listEl, tick().then(measureColumns)
  $: if (listEl && typeof ResizeObserver !== "undefined") {
    resizeObserver?.disconnect()
    resizeObserver = new ResizeObserver(measureColumns)
    resizeObserver.observe(listEl)
  }
  onDestroy(() => resizeObserver?.disconnect())

  /** "view" | "options" | null */
  let openMenu = null
  let showTransferModal = false

  function toggleMenu(name) {
    openMenu = openMenu === name ? null : name
  }

  function openTransfer() {
    openMenu = null
    showTransferModal = true
  }

  function saveToHistory() {
    undoStack = [...undoStack, [...$favoriteIds]].slice(-MAX_UNDO_HISTORY)
  }

  function undo() {
    if (undoStack.length === 0) return
    const previousState = undoStack[undoStack.length - 1]
    undoStack = undoStack.slice(0, -1)
    $favoriteIds = previousState
    localStorage.favorites = JSON.stringify($favoriteIds)
  }

  function toggleDragMode() {
    openMenu = null
    dragEnabled = !dragEnabled
  }

  function handleDndConsider(e) {
    items = e.detail.items
  }

  function handleDndFinalize(e) {
    items = e.detail.items
    $favoriteIds = items.map((item) => item.id)
    localStorage.favorites = JSON.stringify($favoriteIds)
  }

  function removeFavorite(favorite) {
    saveToHistory()
    $favoriteIds = $favoriteIds.filter((id) => id !== favorite.id)
    localStorage.favorites = JSON.stringify($favoriteIds)
    if ($favoriteIds.length === 0) dragEnabled = false
  }

  function moveToTop(index) {
    if (index === 0) return
    saveToHistory()
    const item = items[index]
    items = [item, ...items.slice(0, index), ...items.slice(index + 1)]
    $favoriteIds = items.map((item) => item.id)
    localStorage.favorites = JSON.stringify($favoriteIds)
  }

  function moveToBottom(index) {
    if (index === items.length - 1) return
    saveToHistory()
    const item = items[index]
    items = [...items.slice(0, index), ...items.slice(index + 1), item]
    $favoriteIds = items.map((item) => item.id)
    localStorage.favorites = JSON.stringify($favoriteIds)
  }

  function arraysEqual(a, b) {
    if (a.length !== b.length) return false
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return false
    }
    return true
  }

  function sortByCategory() {
    openMenu = null
    const previousIds = items.map((item) => item.id)
    const sortedItems = [...items].sort((a, b) => {
      return a.category.toLowerCase().localeCompare(b.category.toLowerCase())
    })
    const newIds = sortedItems.map((item) => item.id)
    if (arraysEqual(previousIds, newIds)) return
    saveToHistory()
    items = sortedItems
    $favoriteIds = newIds
    localStorage.favorites = JSON.stringify($favoriteIds)
  }

  function sortAlphabetically() {
    openMenu = null
    const previousIds = items.map((item) => item.id)
    const sortedItems = [...items].sort((a, b) => {
      return a.name.toLowerCase().localeCompare(b.name.toLowerCase())
    })
    const newIds = sortedItems.map((item) => item.id)
    if (arraysEqual(previousIds, newIds)) return
    saveToHistory()
    items = sortedItems
    $favoriteIds = newIds
    localStorage.favorites = JSON.stringify($favoriteIds)
  }

  const playedDles = usePlayedDles()

  function recordOpen(favorite) {
    countClick(favorite.id, section)
    playedDles.markAsPlayed(favorite)
  }

  function handleOpen(favorite) {
    recordOpen(favorite)
    openInNewTab(favorite.url)
  }

  let dismissTap = false
  function notePopupOpen() {
    dismissTap = Boolean($poppedUpDle)
  }
  function consumeDismissTap() {
    const was = dismissTap
    dismissTap = false
    return was
  }

  function handleNameClick(e, favorite) {
    if (e.ctrlKey || e.metaKey) {
      handleOpen(favorite)
      return
    }
    const popupKey = `${section}-${favorite.id}`
    $poppedUpDle === popupKey ? ($poppedUpDle = "") : ($poppedUpDle = popupKey)
  }

  function handleClickOutside(event) {
    const originalEvent = event.detail?.originalEvent
    const target = originalEvent?.target
    if (target && target.closest(".dlePopUp")) {
      return
    }
    $poppedUpDle = ""
  }

  function openSearchModal(event) {
    addAnchor = event.currentTarget
    showSearchModal = true
  }

  function toggleSearchModal(event) {
    if (showSearchModal) closeSearchModal()
    else openSearchModal(event)
  }

  function closeSearchModal() {
    showSearchModal = false
  }

  export function clearPoppedUp() {
    $poppedUpDle = ""
  }
</script>

<div class="favorites-list-container">
  {#if $favorites.length === 0}
    <div class="dle-card empty-state">
      <p class="empty-message">No favorites yet.</p>
      <div class="empty-actions">
        {#if section !== "favorites-page"}
          <button class="card-btn" on:click={openSearchModal}>
            <IconPlus /> Add a favorite
          </button>
        {/if}
        <button class="card-btn" on:click={openTransfer}>
          <IconUpload /> Import
        </button>
      </div>
    </div>
  {:else}
    <div class="dle-card fav-card">
      <div
        class="slim-bar"
        class:edit-mode={dragEnabled}
        class:zen={zenAvailable && $favoritesZen}
      >
        <span class="slim-status">
          {#if dragEnabled}
            <span class="edit-mode-text"
              >{#if appsView}Drag icons to reorder, tap <span class="drag-grip"
                  ><HeaderIcon name="close" size={14} strokeWidth={2.5} /></span
                > to remove{:else}Drag <span class="drag-grip"
                  ><IconDragHandle /></span
                > to reorder{/if}</span
            >
          {:else}
            <span class="slim-hint"
              >{$favorites.length === 1
                ? "1 favorite"
                : `${$favorites.length} favorites`}<span class="hint-rest"
                >, {$clickWord.toLowerCase()}
                {appsView ? "an icon" : columnCount === 1 ? "a line" : "a cell"}
                to play</span
              ></span
            >
          {/if}
        </span>
        <div class="slim-actions">
          {#if canUndo}
            <button type="button" class="ghost-btn" on:click={undo}>Undo</button
            >
          {/if}
          {#if dragEnabled}
            <button
              type="button"
              class="ghost-btn done-btn"
              on:click={toggleDragMode}>Done</button
            >
          {:else}
            {#if zenAvailable && $favoritesZen}
              <div class="zen-actions">
                <button
                  type="button"
                  class="zen-btn"
                  title="Add a game to favorites"
                  aria-expanded={showSearchModal}
                  on:click={toggleSearchModal}><IconPlus /> Add</button
                >
                <button
                  type="button"
                  class="zen-btn dice-btn"
                  aria-haspopup="dialog"
                  title="Random"
                  aria-label="Random"
                  on:click={() => ($showRandomModal = true)}
                  ><IconDice /><span class="dice-label">Random</span></button
                >
              </div>
            {/if}
            {#if hasViewMenu}
              <div
                class="menu-anchor"
                use:clickOutside
                on:click_outside={() =>
                  openMenu === "view" && (openMenu = null)}
              >
                <button
                  type="button"
                  class="ghost-btn"
                  aria-expanded={openMenu === "view"}
                  aria-haspopup="menu"
                  on:click={() => toggleMenu("view")}
                >
                  View
                  <span class="chevron"
                    ><HeaderIcon name="chevronDown" size={14} /></span
                  >
                </button>
                {#if openMenu === "view"}
                  <div class="slim-menu">
                    {#if viewMode === "grid"}
                      <div class="menu-row">
                        <span class="menu-label">Layout</span>
                        <div
                          class="menu-columns"
                          role="group"
                          aria-label="Layout"
                        >
                          <button
                            type="button"
                            aria-pressed={layout === "list"}
                            on:click={() => chooseLayout("list")}>List</button
                          >
                          <button
                            type="button"
                            aria-pressed={layout === "apps"}
                            on:click={() => chooseLayout("apps")}>Apps</button
                          >
                        </div>
                      </div>
                    {/if}
                    {#if showGameIcons && !appsView}
                      <div class="menu-row">
                        <span class="menu-label">Icons</span>
                        <div
                          class="menu-columns"
                          role="group"
                          aria-label="Icons"
                        >
                          <button
                            type="button"
                            aria-pressed={!iconsHidden}
                            on:click={() => setIconsHidden(false)}>Show</button
                          >
                          <button
                            type="button"
                            aria-pressed={iconsHidden}
                            on:click={() => setIconsHidden(true)}>Hide</button
                          >
                        </div>
                      </div>
                    {/if}
                    {#if viewMode === "grid" && !appsView}
                      <div class="menu-row">
                        <span class="menu-label">Columns</span>
                        <div
                          class="menu-columns"
                          role="group"
                          aria-label="Columns"
                        >
                          {#each COLUMN_CHOICES as count}
                            <button
                              type="button"
                              aria-pressed={columnCount === count}
                              aria-label="{count} column{count === 1
                                ? ''
                                : 's'}"
                              disabled={count > maxColumns}
                              title={count > maxColumns
                                ? "Not enough room"
                                : undefined}
                              on:click={() => chooseColumns(count)}
                              >{count}</button
                            >
                          {/each}
                        </div>
                      </div>
                    {/if}
                    {#if zenAvailable}
                      <div class="menu-row">
                        <span class="menu-label">Zen mode</span>
                        <div
                          class="menu-columns"
                          role="group"
                          aria-label="Zen mode"
                        >
                          <button
                            type="button"
                            aria-pressed={!$favoritesZen}
                            on:click={() => setZen(false)}>Off</button
                          >
                          <button
                            type="button"
                            aria-pressed={$favoritesZen}
                            on:click={() => setZen(true)}>On</button
                          >
                        </div>
                      </div>
                    {/if}
                  </div>
                {/if}
              </div>
            {/if}
            <div
              class="menu-anchor"
              use:clickOutside
              on:click_outside={() =>
                openMenu === "options" && (openMenu = null)}
            >
              <button
                type="button"
                class="ghost-btn"
                aria-expanded={openMenu === "options"}
                aria-haspopup="menu"
                on:click={() => toggleMenu("options")}
              >
                Options
                <span class="chevron"
                  ><HeaderIcon name="chevronDown" size={14} /></span
                >
              </button>
              {#if openMenu === "options"}
                <div class="slim-menu">
                  <button type="button" on:click={toggleDragMode}
                    >Reorder / remove</button
                  >
                  <button type="button" on:click={sortAlphabetically}
                    >Sort A-Z by name</button
                  >
                  <button type="button" on:click={sortByCategory}
                    >Sort A-Z by category</button
                  >
                  <button type="button" on:click={openTransfer}
                    >Import/Export...</button
                  >
                </div>
              {/if}
            </div>
          {/if}
        </div>
      </div>

      {#if appsView}
        <ol
          class="fav-apps"
          class:editing={dragEnabled}
          use:dndzone={{
            items,
            dragDisabled: !dragEnabled || touchOffHandle,
            dropTargetStyle: {},
            type: section,
            flipDurationMs: 150,
            transformDraggedElement: (el) => {
              preventDragScroll(el)
              el.style.willChange = "transform"
            },
          }}
          use:touchDragHandle={{
            handle: ".app-tile",
            onChange: (v) => (touchOffHandle = v),
          }}
          on:consider={handleDndConsider}
          on:finalize={handleDndFinalize}
        >
          {#each items as favorite (favorite.id)}
            <li>
              {#if dragEnabled}
                <button
                  type="button"
                  class="app-remove"
                  title="Remove from favorites"
                  aria-label="Remove {favorite.name} from favorites"
                  on:click={() => removeFavorite(favorite)}
                  ><HeaderIcon name="close" size={14} strokeWidth={3} /></button
                >
                <AppIcon dle={favorite} />
              {:else}
                <AppIcon
                  dle={favorite}
                  href={favorite.url}
                  external
                  played={$playedDleIdsSet.has(favorite.id)}
                  onPlay={() => recordOpen(favorite)}
                  onContextMenu={() => playedDles.markAsPlayed(favorite)}
                  onName={(el) => {
                    referenceElements[`${section}-${favorite.id}`] = el
                    handleNameClick({}, favorite)
                  }}
                />
              {/if}
            </li>
          {/each}
        </ol>
      {:else}
        <ol
          class="fav-rows"
          bind:this={listEl}
          class:columns
          class:multi={columns && columnCount >= 2}
          class:three={columns && columnCount >= 3}
          style="--col-min: {columnMin}"
          class:reorder-mode={dragEnabled}
          use:dndzone={{
            items,
            dragDisabled: !dragEnabled || touchOffHandle,
            dropTargetStyle: {},
            type: section,
            transformDraggedElement: (el) => {
              preventDragScroll(el)
              el.style.willChange = "transform"
              el.style.boxShadow = "0 4px 12px rgba(0,0,0,0.15)"
              el.style.opacity = "0.95"
            },
          }}
          use:touchDragHandle={{ onChange: (v) => (touchOffHandle = v) }}
          on:consider={handleDndConsider}
          on:finalize={handleDndFinalize}
        >
          {#each items as favorite, index (favorite.id)}
            {@const popupKey = `${section}-${favorite.id}`}
            <li
              class="fav-row"
              class:alt={Math.floor(index / columnCount) % 2 === 0}
              class:short-row-end={columns &&
                index === items.length - 1 &&
                items.length % columnCount !== 0}
              class:drag-enabled={dragEnabled}
            >
              {#if dragEnabled}
                <span class="position">{index + 1}</span>
                {#if showIcons}<GameIcon dle={favorite} placeholder />{/if}
                <span class="name-line">
                  <span
                    class="name drag-mode"
                    bind:this={referenceElements[popupKey]}
                    >{favorite.name}</span
                  >{#if showCategory && categoryIcons[favorite.category]}<span
                      class="category-icon"
                      title={favorite.category}
                      ><svelte:component
                        this={categoryIcons[favorite.category]}
                      /></span
                    >{/if}
                </span>
                <button
                  class="move-btn remove-btn"
                  on:click={() => removeFavorite(favorite)}
                  title="Remove from favorites"
                  aria-label="Remove {favorite.name} from favorites"
                >
                  <HeaderIcon name="close" size={16} strokeWidth={2.5} />
                </button>
                <span class="row-end">
                  <button
                    class="move-btn"
                    on:click={() => moveToTop(index)}
                    disabled={index === 0}
                    title="Move to top"
                    aria-label="Move {favorite.name} to top"
                  >
                    <span class="rotate-180 flex"
                      ><HeaderIcon name="chevronDown" size={18} /></span
                    >
                  </button>
                  <button
                    class="move-btn"
                    on:click={() => moveToBottom(index)}
                    disabled={index === items.length - 1}
                    title="Move to bottom"
                    aria-label="Move {favorite.name} to bottom"
                  >
                    <HeaderIcon name="chevronDown" size={18} />
                  </button>
                  <span class="drag-handle"
                    ><span class="drag-grip"><IconDragHandle /></span></span
                  >
                </span>
              {:else}
                <a
                  class="row-link"
                  href={favorite.url}
                  target="_blank"
                  rel="noopener"
                  aria-label="Play {favorite.name} (opens in a new tab)"
                  on:pointerdown={notePopupOpen}
                  on:click={(e) => {
                    if (consumeDismissTap()) e.preventDefault()
                    else recordOpen(favorite)
                  }}
                  on:auxclick={() => recordOpen(favorite)}
                  on:contextmenu={() => playedDles.markAsPlayed(favorite)}
                ></a>
                {#if showIcons}<GameIcon
                    size="22"
                    dle={favorite}
                    placeholder
                  />{/if}
                <span
                  class="name-line hit"
                  role="button"
                  tabindex="0"
                  aria-label="{favorite.name} - show details"
                  bind:this={referenceElements[popupKey]}
                  on:click={(e) => handleNameClick(e, favorite)}
                  on:auxclick={() => handleOpen(favorite)}
                  on:keydown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault()
                      handleNameClick(e, favorite)
                    }
                  }}
                >
                  <span class="name-text"
                    ><span class="name"
                      ><DleNameText name={favorite.name}
                        ><PlayedMarks
                          dle={favorite}
                          streak={false}
                        />{#if !$playedDleIdsSet.has(favorite.id) && showCategory && categoryIcons[favorite.category]}<span
                            class="category-icon"
                            title={favorite.category}
                            ><svelte:component
                              this={categoryIcons[favorite.category]}
                            /></span
                          >{/if}</DleNameText
                      ></span
                    ></span
                  >
                </span>
                <span class="open-hint" aria-hidden="true"
                  ><HeaderIcon name="external" size={16} /></span
                >
              {/if}
            </li>
          {/each}
        </ol>
      {/if}
    </div>

    {#each items as favorite (favorite.id)}
      {@const popupKey = `${section}-${favorite.id}`}
      {#if $poppedUpDle === popupKey}
        <DlePopUp
          dle={favorite}
          {handleClickOutside}
          {section}
          position={items.findIndex((f) => f.id === favorite.id)}
          referenceEl={referenceElements[popupKey]}
        />
      {/if}
    {/each}
  {/if}
</div>

{#if showTransferModal}
  <FavoritesTransferModal onClose={() => (showTransferModal = false)} />
{/if}

{#if showSearchModal}
  <SearchModal
    onClose={closeSearchModal}
    zIndex={searchModalZIndex}
    anchorEl={addAnchor}
  />
{/if}

<style lang="postcss">
  .favorites-list-container {
    @apply flex flex-col;
    flex: 1;
    min-height: 0;
  }

  .fav-card {
    @apply flex flex-col;
    min-height: 0;
  }

  /* The card clips its corners, which would cut off an open menu */
  .fav-card:has(.slim-menu) {
    overflow: visible;
  }

  .slim-bar {
    @apply flex items-center justify-between gap-2 border-b border-colorNeutralSofter bg-colorCardB py-0.5 pl-3 pr-1;
    container: favbar / inline-size;
    --btn-h: 1.75rem;
  }

  @media (pointer: coarse) {
    .slim-bar {
      --btn-h: 40px;
    }
  }

  .slim-bar.edit-mode {
    @apply bg-blue-50 dark:bg-blue-900/30;
  }

  .slim-status {
    @apply flex min-w-0 items-baseline whitespace-nowrap text-xs text-colorTextSoft;
  }

  .slim-hint {
    @apply min-w-0 overflow-hidden text-ellipsis;
  }

  .slim-actions {
    @apply flex items-center gap-0.5;
  }

  .menu-anchor {
    @apply relative;
  }

  .ghost-btn {
    @apply flex cursor-pointer items-center gap-1 rounded-md border-none bg-transparent px-2
           text-xs font-medium text-colorTextSoft hover:bg-hover hover:text-colorText active:bg-pressed;
    height: var(--btn-h);
  }

  .zen-actions {
    @apply mr-2 flex items-center gap-2 p-1;
  }

  .zen-btn {
    @apply flex cursor-pointer items-center gap-1 rounded-md border border-colorNeutralSoft
           bg-transparent text-xs font-medium text-colorTextSoft hover:border-colorTextSofter
           hover:bg-hover hover:text-colorText active:bg-pressed;
    height: var(--zen-h, var(--btn-h));
    padding-inline: var(--zen-px, 0.625rem);
  }

  @media (min-width: 48em) and (pointer: fine) {
    .zen-actions {
      --zen-h: 2.25rem;
      --zen-px: 0.75rem;
    }

    .zen-btn {
      @apply gap-1.5;
    }
  }

  @media (max-width: 47.99em) {
    .slim-bar.zen .hint-rest {
      display: none;
    }
  }

  .zen-btn :global(svg) {
    @apply h-6 w-6 shrink-0;
  }

  .dice-btn {
    @apply justify-center;
    width: var(--zen-h, var(--btn-h));
    padding-inline: 0;
  }

  .dice-btn :global(svg) {
    @apply h-6 w-6;
  }

  .dice-label {
    display: none;
  }

  @container favbar (min-width: 26rem) {
    .dice-btn {
      @apply w-auto;
      padding-inline: var(--zen-px, 0.625rem);
    }

    .dice-label {
      display: inline;
    }
  }

  .ghost-btn[aria-expanded="true"] {
    @apply bg-hover text-colorText;
  }

  .ghost-btn.done-btn {
    @apply font-bold text-blue-700 dark:text-blue-300;
  }

  .ghost-btn:focus-visible,
  .slim-menu button:focus-visible {
    @apply outline outline-2 -outline-offset-2 outline-blue-500;
  }

  .slim-menu {
    @apply absolute right-0 top-full z-20 mt-1 flex min-w-max flex-col overflow-hidden rounded-md
           border-[1.5px] border-colorBorder bg-colorCardC py-1 shadow-lg;
  }

  .slim-menu > button {
    @apply block w-full cursor-pointer border-none bg-transparent px-3 py-2 text-left text-sm
           text-colorText hover:bg-hover active:bg-pressed;
  }

  .menu-row {
    @apply flex items-center justify-between gap-3 px-3 py-1;
  }

  .menu-row + .menu-row {
    @apply border-t border-colorNeutralSofter pt-2;
  }

  .menu-label {
    @apply text-xs font-medium text-colorTextSoft;
  }

  .menu-columns {
    @apply flex overflow-hidden rounded-md border-[1.5px] border-colorTextSofter;
  }

  .menu-columns button {
    @apply flex h-8 min-w-[2.25rem] flex-1 px-2 cursor-pointer items-center justify-center border-0
           bg-colorCardC text-xs tabular-nums text-colorTextSoft;
  }

  .menu-columns button + button {
    @apply border-l border-colorTextSofter;
  }

  .menu-columns button:hover:not(:disabled):not([aria-pressed="true"]) {
    @apply bg-hover text-colorText;
  }

  .menu-columns button[aria-pressed="true"] {
    @apply bg-colorText font-bold text-colorBackground;
  }

  .menu-columns button:disabled {
    @apply cursor-default opacity-30;
  }

  .empty-state {
    @apply flex flex-col items-center gap-3 py-6;
  }

  .empty-actions {
    @apply flex flex-wrap justify-center gap-2;
  }

  .empty-message {
    @apply m-0 text-center text-sm text-colorTextSoft;
  }

  .empty-state :global(svg) {
    @apply h-4 w-4;
  }

  .fav-rows {
    @apply m-0 list-none overflow-y-auto p-0;
    min-height: 0;
  }

  .fav-apps {
    @apply m-0 grid list-none gap-x-2 gap-y-5 px-2 pb-4 pt-3;
    grid-template-columns: repeat(auto-fill, minmax(5.5rem, 1fr));
  }

  @media (max-width: 29.99em) {
    .fav-apps {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }

  .fav-apps > li {
    @apply flex min-w-0 justify-center transition-opacity;
  }

  .fav-apps > li {
    @apply relative;
  }

  .fav-apps.editing :global(.app-tile) {
    animation: wiggle 0.3s ease-in-out infinite alternate;
    cursor: grab;
    touch-action: none;
  }

  .fav-apps.editing :global(.app-tile:active) {
    cursor: grabbing;
  }

  .fav-apps.editing > li {
    user-select: none;
    -webkit-user-select: none;
  }

  .fav-apps.editing > li:nth-child(even) :global(.app-tile) {
    animation-delay: -0.15s;
  }

  @keyframes wiggle {
    from {
      transform: rotate(-1.5deg);
    }
    to {
      transform: rotate(1.5deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .fav-apps.editing :global(.app-tile) {
      animation: none;
    }
  }

  .app-remove {
    @apply absolute z-10 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full
           border-2 border-colorBackground bg-colorText p-0 text-colorBackground shadow
           hover:bg-red-600 hover:text-white;
    top: -0.5rem;
    left: calc(50% - 2rem - 0.5rem);
  }

  .app-remove:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  /* Fills rows left to right, so the top favorites stay on the first line
     however many columns fit. The negative margins tuck the outer divider
     lines under the card's edge. */
  .fav-rows.columns {
    @apply -mb-px -ml-px grid overflow-hidden;
    grid-template-columns: repeat(auto-fill, minmax(var(--col-min), 1fr));
    /* Narrowest a chosen column may get before the grid drops one */
    --col-floor: 6rem;
  }

  @media (min-width: 48em) {
    .fav-rows.columns {
      --col-floor: 12rem;
    }
  }

  .fav-rows.reorder-mode {
    @apply bg-blue-50 dark:bg-blue-900/20;
  }

  .fav-row {
    @apply relative flex items-center gap-1.5 bg-colorCardC px-2 py-1;
    min-height: 2.25rem;
    break-inside: avoid;
    transition:
      background-color 0.15s ease,
      opacity 0.15s ease;
  }

  .fav-row.alt {
    @apply bg-colorCardB;
  }

  :global(.dark) .fav-row {
    @apply bg-colorCardB;
  }

  :global(.dark) .fav-row.alt {
    @apply bg-colorCardA;
  }

  .columns .fav-row {
    @apply border-b border-l border-colorNeutralSofter;
  }

  .columns .fav-row.short-row-end::after {
    @apply pointer-events-none absolute bg-colorNeutralSofter;
    content: "";
    top: 0;
    bottom: -1px;
    right: -1px;
    width: 1px;
  }

  .fav-row:not(.drag-enabled):hover {
    @apply bg-hover;
  }

  :global(.dark) .fav-row:not(.drag-enabled):hover {
    @apply bg-hover;
  }

  .row-link {
    @apply absolute inset-0;
  }

  .row-link:focus-visible {
    @apply outline outline-2 -outline-offset-2 outline-blue-500;
  }

  /* Hovering the name opens the details popup instead, so the hint hides there */
  .open-hint {
    @apply pointer-events-none order-last ml-auto flex shrink-0 pl-1 text-colorTextSoft opacity-0;
    transition: opacity 0.15s ease;
  }

  @media (hover: hover) {
    .fav-row:hover:not(:has(.name-line.hit:hover)) .open-hint {
      @apply opacity-100;
    }
  }

  .fav-row:has(.row-link:focus-visible) .open-hint {
    @apply opacity-100;
  }

  /* Three columns on a phone: smaller names so they fit */
  @media (max-width: 47.99em) {
    .three .fav-row:not(.drag-enabled) {
      @apply px-1.5;
    }

    .three .name {
      @apply text-sm;
      overflow-wrap: break-word;
    }

    .three .category-icon :global(svg) {
      width: 1rem;
      height: 1rem;
    }
  }

  /* Inline so the category icon wraps along with the name's last word;
     only the name itself takes clicks, the rest falls through to the row */
  .name-line {
    @apply pointer-events-none relative z-[1] min-w-0 leading-snug;
  }

  /* The popup target spans the row's full height (and a little past the
     text), so clicks just above or below the name don't open the game */
  .name-line.hit {
    @apply pointer-events-auto -mx-1 -my-1 flex cursor-pointer items-center self-stretch px-1 py-1;
  }

  .name {
    @apply text-left text-lg text-colorText underline decoration-colorTextSoftest;
    text-decoration-thickness: 2px;
    overflow-wrap: anywhere;
  }

  .name-line.hit:hover .name {
    @apply text-colorTextSoft decoration-colorTextSoft;
  }

  .name-line.hit:focus-visible {
    @apply rounded-sm outline outline-2 -outline-offset-2 outline-blue-500;
  }

  .name.drag-mode {
    @apply no-underline;
  }

  .category-icon {
    @apply ml-1 inline-block align-middle opacity-25;
  }

  .category-icon :global(svg) {
    @apply inline-block align-[-0.2em];
    width: 1.2rem;
    height: 1.2rem;
  }

  .position {
    @apply w-6 shrink-0 text-right font-mono text-xs text-colorTextSoft;
  }

  .row-end {
    @apply order-last ml-auto flex shrink-0 items-center gap-0.5;
  }

  .move-btn {
    @apply flex cursor-pointer border-none bg-transparent p-1 text-colorTextSofter hover:text-colorText;
  }

  .remove-btn {
    @apply shrink-0 hover:text-red-600 dark:hover:text-red-400;
  }

  .move-btn:disabled {
    @apply cursor-default opacity-30;
  }

  /* Touch drags start only here (see touchDragHandle), so the hit area
     reaches past the icon */
  .drag-handle {
    @apply -my-1 ml-1 mr-1 flex items-center self-stretch px-2 text-sm text-colorTextSofter;
    touch-action: none;
  }

  .fav-row.drag-enabled {
    user-select: none;
  }

  .fav-row.drag-enabled,
  .fav-row.drag-enabled *:not(.move-btn):not(.move-btn *) {
    cursor: grab !important;
  }

  .fav-row.drag-enabled:active,
  .fav-row.drag-enabled *:not(.move-btn):not(.move-btn *):active {
    cursor: grabbing !important;
  }
</style>
