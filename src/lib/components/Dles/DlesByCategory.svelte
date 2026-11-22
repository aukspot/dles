<script>
  import {
    categories,
    categoryColors,
    categorizedDles,
    poppedUpDle,
    dlesOfTheWeek,
    favorites,
    favoritesShown,
    searchQuery,
    sponsors,
    categoryRanks,
    completelyHiddenSections,
    hiddenDleIds,
    feedbackDle,
  } from "$lib/stores"

  import SectionHeader from "../SectionHeader.svelte"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import { categorySlug } from "$lib/js/categoryPages"
  import { base } from "$app/paths"
  import { accent } from "$lib/js/accent"
  import IconCalendarHeart from "../Icons/IconCalendarHeart.svelte"
  import IconFavoriteFilled from "../Icons/IconFavoriteFilled.svelte"
  import IconPlus from "../Icons/IconPlus.svelte"
  import IconEdit from "../Icons/IconEdit.svelte"
  import IconUpload from "../Icons/IconUpload.svelte"
  import HeaderIcon from "../Header/HeaderIcon.svelte"
  import DleGroup from "./DleGroup.svelte"
  import DleGrid from "./DleGrid.svelte"
  import SearchModal from "./SearchModal.svelte"
  import FavoritesTransferModal from "./FavoritesTransferModal.svelte"
  import Sponsors from "../Sponsors.svelte"
  import NewDles from "../NewDles.svelte"
  import IconDragHandle from "../Icons/IconDragHandle.svelte"

  let allCards = []
  let favoriteCardIndex = -1
  let showSearchModal = false
  let addAnchor = null
  let addCard = null
  let showTransferModal = false
  let editMode = false
  let lastWindowWidth = 0
  let lastWindowHeight = 0

  function handleResize() {
    // Only close popup if width changed (actual window resize)
    // Don't close if only height changed (likely keyboard opening/closing on mobile)
    const currentWidth = window.innerWidth
    const currentHeight = window.innerHeight

    if (lastWindowWidth !== 0 && currentWidth !== lastWindowWidth) {
      // Width changed - this is a real resize, close the popup
      $poppedUpDle = ""
    }

    lastWindowWidth = currentWidth
    lastWindowHeight = currentHeight
  }

  function handleKeyUp(event) {
    if (event.key == "Escape") {
      if (!$feedbackDle) $poppedUpDle = ""
      if (showSearchModal) {
        showSearchModal = false
      }
      if (showTransferModal) {
        showTransferModal = false
      }
    }
  }

  function openSearchModal(event) {
    addAnchor = event.currentTarget
    addCard = addAnchor.closest(".dle-card")
    showSearchModal = true
  }

  function closeSearchModal() {
    showSearchModal = false
  }

  function toggleEditMode() {
    editMode = !editMode
  }

  function buildCards() {
    const cards = []
    let currentIndex = 0

    if (
      $dlesOfTheWeek.length !== 0 &&
      !completelyHiddenSections.isCompletelyHidden(
        "dlesOfTheWeek",
        $completelyHiddenSections,
      )
    ) {
      cards.push({
        id: "dlesOfTheWeek",
        type: "dlesOfTheWeek",
        data: $dlesOfTheWeek,
      })
      currentIndex++
    }

    // Add Favorites (unless completely hidden)
    if (
      !completelyHiddenSections.isCompletelyHidden(
        "favorites",
        $completelyHiddenSections,
      )
    ) {
      favoriteCardIndex = currentIndex
      cards.push({
        id: "favorites",
        type: "favorites",
        data: $favoritesShown,
      })
      currentIndex++
    }

    // Sort categories by rank before building cards
    const sortedCategories = [...$categories].sort((a, b) => {
      const rankA = $categoryRanks[a] ?? 999
      const rankB = $categoryRanks[b] ?? 999
      return rankA - rankB
    })

    // Add category cards in ranked order (unless completely hidden)
    for (const category of sortedCategories) {
      const categoryDles = $categorizedDles[category] || []
      if (
        categoryDles.length !== 0 &&
        !completelyHiddenSections.isCompletelyHidden(
          category,
          $completelyHiddenSections,
        )
      ) {
        cards.push({
          id: category,
          type: "category",
          data: categoryDles,
          category,
        })
        currentIndex++
      }
    }

    cards.push({
      id: "sponsors",
      type: "sponsors",
      data: null,
    })
    currentIndex++

    // Add NEW section (unless completely hidden)
    if (
      !completelyHiddenSections.isCompletelyHidden(
        "new",
        $completelyHiddenSections,
      )
    ) {
      cards.push({
        id: "new",
        type: "new",
        data: null,
      })
      currentIndex++
    }

    allCards = cards
  }

  $: {
    $dlesOfTheWeek
    $favorites
    $favoritesShown
    $categorizedDles
    $categories
    $categoryRanks
    $completelyHiddenSections
    buildCards()
  }
</script>

<svelte:window on:resize={handleResize} />
<svelte:document on:keyup={(e) => handleKeyUp(e)} />
<div class="w-full mx-auto">
  <DleGrid
    cards={allCards}
    {favoriteCardIndex}
    cardsVersion={allCards.length}
    let:card
  >
    {#if card.type === "dlesOfTheWeek"}
      {@const visibleDlesOfWeek = card.data.filter(
        (d) => !$hiddenDleIds.includes(d.id),
      )}
      {#if visibleDlesOfWeek.length > 0}
        <div class="dle-card">
          <SectionHeader
            title="DLES of the Week"
            icon={IconCalendarHeart}
            rainbow={true}
          />
          <DleGroup dleGroup={visibleDlesOfWeek} section="dles-of-the-week" />
        </div>
      {/if}
    {:else if card.type === "favorites"}
      <div class="dle-card">
        <SectionHeader
          title="Favorites"
          icon={IconFavoriteFilled}
          color={accent(320, 90, 50)}
        >
          <a
            href="{base}/favorites/"
            class="header-arrow"
            data-sveltekit-reload
            aria-label="Go to the favorites page"
            title="Go to the favorites page"
            ><HeaderIcon name="arrowRight" size={18} strokeWidth={1.75} /></a
          >
        </SectionHeader>
        <div class="dle-card-bar favorites-bar" class:edit-mode={editMode}>
          <span class="favorites-status">
            {#if editMode}
              <span class="edit-mode-text"
                >Drag <span class="drag-grip"><IconDragHandle /></span> to reorder</span
              >
            {:else if card.data.length === 0}
              No favorites
            {:else}
              {$favorites.length} favorite{$favorites.length !== 1 ? "s" : ""}
            {/if}
          </span>
          <div class="favorites-buttons">
            {#if !editMode}
              <button
                class="card-btn icon-btn"
                on:click={openSearchModal}
                aria-label="Add a game to favorites"
                title="Add a game to favorites"
              >
                <IconPlus />
              </button>
            {/if}
            {#if card.data.length > 0}
              <button
                class="card-btn icon-btn"
                class:active={editMode}
                on:click={toggleEditMode}
                aria-label={editMode
                  ? "Done rearranging"
                  : "Rearrange favorites"}
                title={editMode ? "Done rearranging" : "Rearrange favorites"}
              >
                {#if editMode}
                  <span class="px-1 font-bold">Done</span>
                {:else}
                  <IconEdit />
                {/if}
              </button>
            {/if}
          </div>
        </div>
        {#if card.data.length > 0}
          <DleGroup
            dleGroup={card.data}
            section="favorites"
            reorderable={true}
            {editMode}
          />
        {/if}
        <div class="dle-card-bar">
          <button
            class="card-btn"
            on:click={() => (showTransferModal = true)}
            title="Import or export favorites"
          >
            <IconUpload />
            <span>Import/Export</span>
          </button>
        </div>
      </div>
    {:else if card.type === "sponsors"}
      <Sponsors />
    {:else if card.type === "new"}
      <NewDles />
    {:else if card.type === "category"}
      {@const visibleDles = card.data.filter(
        (d) => !$hiddenDleIds.includes(d.id),
      )}
      {#if visibleDles.length > 0}
        <div class="dle-card">
          <SectionHeader
            title={card.category}
            icon={categoryIcons[card.category]}
            color={$categoryColors[card.category]}
          >
            <a
              href="{base}/categories/{categorySlug(card.category)}/"
              class="header-arrow"
              aria-label="Go to the {card.category} page"
              title="Go to the {card.category} page"
              ><HeaderIcon name="arrowRight" size={18} strokeWidth={1.75} /></a
            >
          </SectionHeader>
          <DleGroup dleGroup={visibleDles} />
        </div>
      {/if}
    {/if}
  </DleGrid>
</div>

{#if showSearchModal}
  <SearchModal
    onClose={closeSearchModal}
    anchorEl={addAnchor}
    centerOn={addCard}
  />
{/if}

{#if showTransferModal}
  <FavoritesTransferModal onClose={() => (showTransferModal = false)} />
{/if}

<style lang="postcss">
  /* Everything in the bar is sized off --u, which shrinks with the card's
     width so the row stays on one line instead of wrapping */
  .favorites-bar {
    @apply flex-nowrap justify-between border-t-0 py-1 pl-2.5 pr-1;
    container-type: inline-size;
    --u: min(1rem, calc((100cqi - 12px) / 10.3));
  }

  .favorites-bar {
    @apply bg-white;
  }

  :global(.dark) .favorites-bar {
    @apply bg-colorCardC;
  }

  .favorites-bar.edit-mode {
    @apply bg-blue-50 dark:bg-blue-900/30;
  }

  .favorites-status {
    @apply whitespace-nowrap;
    font-size: calc(var(--u) * 0.75);
    padding-right: calc(var(--u) * 0.25);
  }

  .edit-mode-text {
    @apply font-medium text-blue-700 dark:text-blue-300;
  }

  .favorites-buttons {
    @apply ml-auto flex items-center;
    gap: calc(var(--u) * 0.375);
  }

  .icon-btn {
    @apply border-transparent bg-transparent py-1 stroke-colorTextSoft;
    padding-inline: calc(var(--u) * 0.125);
    min-width: calc(var(--u) * 1.5);
    font-size: calc(var(--u) * 0.75);
  }

  .icon-btn:hover:not(:disabled) {
    @apply border-transparent;
  }

  .favorites-bar .icon-btn :global(svg) {
    width: calc(var(--u) * 1.25);
    height: calc(var(--u) * 1.25);
  }

  .card-btn.active {
    @apply border-blue-500 bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300;
  }

  .dle-card-bar :global(.card-btn svg) {
    @apply h-4 w-4 stroke-colorTextSoft;
  }

  .header-arrow {
    @apply -my-1 -mr-2 flex flex-shrink-0 rounded-md p-1 text-colorTextSoft transition-colors;
  }

  .header-arrow:hover {
    @apply bg-black/10 text-colorText;
  }

  .header-arrow:focus-visible {
    @apply outline outline-2 outline-blue-500;
  }
</style>
