<script>
  import {
    categories,
    categoryColors,
    categorizedDles,
    poppedUpDle,
    dlesOfTheWeek,
    favorites,
    searchQuery,
    sponsors,
    categoryRanks,
    completelyHiddenSections,
    hiddenDleIds,
    showFavoritesSettingsModal,
  } from "$lib/stores"

  import SectionHeader from "../SectionHeader.svelte"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import { themesByCategory } from "$lib/js/themes"
  import { base } from "$app/paths"
  import IconCalendarHeart from "../Icons/IconCalendarHeart.svelte"
  import IconFavoriteFilled from "../Icons/IconFavoriteFilled.svelte"
  import IconPlus from "../Icons/IconPlus.svelte"
  import IconGear from "../Icons/IconGear.svelte"
  import IconEdit from "../Icons/IconEdit.svelte"
  import IconDownload from "../Icons/IconDownload.svelte"
  import IconUpload from "../Icons/IconUpload.svelte"
  import DleGroup from "./DleGroup.svelte"
  import DleGrid from "./DleGrid.svelte"
  import SearchModal from "./SearchModal.svelte"
  import FavoritesImportExportModal from "./FavoritesImportExportModal.svelte"
  import Sponsors from "../Sponsors.svelte"
  import NewDles from "../NewDles.svelte"

  let allCards = []
  let favoriteCardIndex = -1
  let showSearchModal = false
  let showImportExportModal = false
  let importExportMode = "export" // "export" or "import"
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
      $poppedUpDle = ""
      if (showSearchModal) {
        showSearchModal = false
      }
      if (showImportExportModal) {
        showImportExportModal = false
      }
      if ($showFavoritesSettingsModal) {
        $showFavoritesSettingsModal = false
      }
    }
  }

  function openSearchModal(event) {
    showSearchModal = true
  }

  function closeSearchModal() {
    showSearchModal = false
  }

  function openFavoritesSettingsModal() {
    $showFavoritesSettingsModal = true
  }

  function toggleEditMode() {
    editMode = !editMode
  }

  function openExportModal() {
    importExportMode = "export"
    showImportExportModal = true
  }

  function openImportModal() {
    importExportMode = "import"
    showImportExportModal = true
  }

  function closeImportExportModal() {
    showImportExportModal = false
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
        data: $favorites,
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
          color="hsl(320, 90%, 50%, 45%)"
        />
        <div class="dle-card-bar favorites-bar" class:edit-mode={editMode}>
          <span class="favorites-status">
            {#if editMode}
              <span class="edit-mode-text">Drag to reorder!</span>
            {:else if card.data.length === 0}
              No favorites
            {:else}
              <a
                href="{base}/favorites/"
                class="favorites-page-link"
                data-sveltekit-reload
                title="Go to the favorites page"
              >
                {card.data.length} favorite{card.data.length !== 1 ? "s" : ""}
              </a>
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
            {#if !editMode && card.data.length > 0}
              <button
                class="card-btn icon-btn"
                on:click={openFavoritesSettingsModal}
                aria-label="Manage favorites"
                title="Manage favorites"
              >
                <IconGear />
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
            on:click={openImportModal}
            title="Import favorites from file"
          >
            <IconUpload />
            <span>Import</span>
          </button>
          <button
            class="card-btn"
            on:click={openExportModal}
            title="Export favorites to file"
            disabled={card.data.length === 0}
          >
            <IconDownload />
            <span>Export</span>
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
          />
          {#if themesByCategory[card.category]}
            <a
              class="dle-card-bar browse-themes"
              href="{base}/categories/{card.category.toLowerCase()}/"
            >
              Browse subcategories &rarr;
            </a>
          {/if}
          <DleGroup dleGroup={visibleDles} />
        </div>
      {/if}
    {/if}
  </DleGrid>
</div>

{#if showSearchModal}
  <SearchModal onClose={closeSearchModal} />
{/if}

{#if showImportExportModal}
  <FavoritesImportExportModal
    mode={importExportMode}
    onClose={closeImportExportModal}
  />
{/if}

<style lang="postcss">
  .browse-themes {
    @apply border-t-0 border-b border-colorNeutralSofter text-sm font-medium
           text-colorLink underline underline-offset-2;
  }

  .browse-themes:hover {
    @apply bg-colorCardB text-colorLinkHover;
  }

  .favorites-bar {
    @apply justify-between border-t-0 py-1 pl-3 pr-1.5;
  }

  .favorites-bar.edit-mode {
    @apply bg-blue-50 dark:bg-blue-900/30;
  }

  .favorites-status {
    @apply whitespace-nowrap text-sm;
  }

  .edit-mode-text {
    @apply font-medium text-blue-700 dark:text-blue-300;
  }

  .favorites-buttons {
    @apply flex items-center gap-1;
  }

  .icon-btn {
    @apply p-1 stroke-colorTextSoft;
  }

  .icon-btn :global(svg) {
    @apply h-5 w-5;
  }

  /* IconGear is drawn with fill rather than stroke */
  .icon-btn :global(svg[fill="currentColor"]) {
    @apply fill-colorTextSoft;
  }

  .card-btn.active {
    @apply border-blue-500 bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300;
  }

  .dle-card-bar :global(.card-btn svg) {
    @apply h-4 w-4 stroke-colorTextSoft;
  }

  .favorites-page-link {
    @apply font-medium underline underline-offset-2;
  }
</style>
