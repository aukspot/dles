<script>
  import { clickWord } from "$lib/js/clickWord"
  import { dles, hiddenDleIds, hiddenDleIdsSet, categories } from "$lib/stores"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import { categoryColors } from "$lib/stores"
  import { useHiddenDles } from "$lib/composables/useHiddenDles.js"
  import Modal from "../Modal.svelte"
  import ModalHeader from "../ModalHeader.svelte"
  import SearchInput from "../SearchInput.svelte"
  import Button from "../Button.svelte"
  import DleResultRows from "./DleResultRows.svelte"
  import ListFilter from "./ListFilter.svelte"

  export let onClose

  // Set false when a parent modal already holds the scroll lock.
  export let lockScroll = true
  const hiddenDlesComposable = useHiddenDles()

  let undoData = null

  let searchQuery = ""
  let hiddenQuery = ""
  const SEARCH_THRESHOLD = 10

  function matches(dle, query) {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      dle.name.toLowerCase().includes(q) ||
      dle.description?.toLowerCase().includes(q)
    )
  }
  let category = ""
  let activeTab = "hidden" // "hidden" or "all"

  $: hiddenDlesList = $dles
    .filter((dle) => $hiddenDleIdsSet.has(dle.id))
    .sort((a, b) => a.name.localeCompare(b.name))

  $: shownCount = $dles.length - hiddenDlesList.length

  let justUnhidden = new Set()
  let justHidden = new Set()

  $: allHiddenRows = $dles
    .filter((dle) => $hiddenDleIdsSet.has(dle.id) || justUnhidden.has(dle.id))
    .sort((a, b) => a.name.localeCompare(b.name))

  $: showHiddenSearch = allHiddenRows.length >= SEARCH_THRESHOLD
  $: hiddenRows = showHiddenSearch
    ? allHiddenRows.filter((dle) => matches(dle, hiddenQuery))
    : allHiddenRows

  $: shownDles = $dles.filter(
    (dle) => !$hiddenDleIdsSet.has(dle.id) || justHidden.has(dle.id),
  )

  $: categoryOptions = [...$categories]
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({
      name,
      count: shownDles.filter((dle) => dle.category === name).length,
    }))
    .filter(({ count }) => count)
    .map(({ name, count }) => ({ value: name, label: `${name} (${count})` }))

  $: visibleDles = shownDles
    .filter((dle) => !category || dle.category === category)
    .filter((dle) => matches(dle, searchQuery))
    .sort((a, b) => a.name.localeCompare(b.name))

  $: visibleCount = visibleDles.filter(
    (dle) => !$hiddenDleIdsSet.has(dle.id),
  ).length

  function toggleHidden(dle, stickySet) {
    if ($hiddenDleIdsSet.has(dle.id)) hiddenDlesComposable.unhideDle(dle)
    else hiddenDlesComposable.hideDle(dle)
    stickySet.add(dle.id)
    justUnhidden = justUnhidden
    justHidden = justHidden
  }

  function handleUnhideAll() {
    const previousHiddenDles = hiddenDlesComposable.resetHiddenDles()
    justUnhidden = new Set()
    const count = previousHiddenDles.length

    if (count > 0) {
      undoData = { ids: previousHiddenDles, count }
    }
  }

  function handleUndo() {
    if (undoData) {
      hiddenDlesComposable.restoreHiddenDles(undoData.ids)
      undoData = null
    }
  }
</script>

<Modal {onClose} overlay={true} zIndex={1000} {lockScroll} fullscreenMobile>
  <div class="modal-container modal-frame">
    <ModalHeader title="Manage hidden dles" {onClose} variant="section" />

    <div class="modal-content">
      <!-- Tabs -->
      <div class="tabs">
        <button
          class="tab"
          class:active={activeTab === "hidden"}
          on:click={() => (activeTab = "hidden")}
        >
          Hidden ({hiddenDlesList.length})
        </button>
        <button
          class="tab"
          class:active={activeTab === "all"}
          on:click={() => (activeTab = "all")}
        >
          Shown ({shownCount})
        </button>
      </div>

      {#if activeTab === "hidden"}
        <!-- Hidden Dles List -->
        <div class="list-section">
          {#if allHiddenRows.length === 0 && !undoData}
            <div class="empty-state">
              No dles hidden yet. Hide dles from the other tab or their popup.
            </div>
          {:else}
            {#if showHiddenSearch}
              <SearchInput bind:value={hiddenQuery} size="sm" />
            {/if}
            <div class="list-header">
              {#if undoData}
                <span class="undo-message"
                  >Unhid {undoData.count}
                  {undoData.count === 1 ? "dle" : "dles"}</span
                >
                <button class="undo-btn" on:click={handleUndo}>Undo</button>
              {:else}
                <span class="list-count"
                  >{hiddenDlesList.length} hidden {hiddenDlesList.length === 1
                    ? "dle"
                    : "dles"}</span
                >
                <button class="unhide-all-btn" on:click={handleUnhideAll}>
                  Unhide all
                </button>
              {/if}
            </div>
            <DleResultRows
              dles={hiddenRows}
              section="hidden-modal"
              actionLabel={(dle) =>
                `${$hiddenDleIdsSet.has(dle.id) ? "Unhide" : "Hide"} ${dle.name}`}
              rowClass={(dle) =>
                $hiddenDleIdsSet.has(dle.id) ? "" : "changed now-shown"}
              on:action={(e) => toggleHidden(e.detail, justUnhidden)}
              let:dle
            >
              <svelte:fragment slot="empty">
                {#if hiddenRows.length === 0}
                  <div class="empty-state">No hidden dles match your search.</div>
                {/if}
              </svelte:fragment>
              {#if $hiddenDleIdsSet.has(dle.id)}
                <span class="action-text show-text">Unhide</span>
              {:else}
                <span class="changed-message">
                  <span class="changed-text">Unhidden!</span>
                  <span>{$clickWord} to undo</span>
                </span>
              {/if}
            </DleResultRows>
          {/if}
        </div>
      {:else}
        <!-- All Dles List -->
        <div class="list-section">
          <SearchInput bind:value={searchQuery} size="sm" />
          <div class="list-header">
            <span class="list-count">
              {visibleCount}
              {visibleCount === 1 ? "dle" : "dles"}
            </span>
            <ListFilter
              id="hidden-modal-category"
              label="Category"
              hideLabel
              bind:value={category}
              allLabel="All categories ({shownDles.length})"
              resetLabel="Show all categories"
              groups={[{ label: "Categories", options: categoryOptions }]}
            />
          </div>
          <DleResultRows
            dles={visibleDles}
            section="hidden-modal"
            actionLabel={(dle) =>
              `${$hiddenDleIdsSet.has(dle.id) ? "Unhide" : "Hide"} ${dle.name}`}
            rowClass={(dle) =>
              $hiddenDleIdsSet.has(dle.id) ? "changed now-hidden" : ""}
            on:action={(e) => toggleHidden(e.detail, justHidden)}
            let:dle
          >
            {#if $hiddenDleIdsSet.has(dle.id)}
              <span class="changed-message">
                <span class="changed-text">Hidden!</span>
                <span>{$clickWord} to undo</span>
              </span>
            {:else}
              <span class="action-text hide-text">Hide</span>
            {/if}
          </DleResultRows>
        </div>
      {/if}
    </div>
    <div class="mobile-close">
      <Button
        variant="secondary"
        size="md"
        fullWidth
        uppercase
        on:click={onClose}
      >
        Close
      </Button>
    </div>
  </div>
</Modal>

<style lang="postcss">
  .modal-container {
    width: min(400px, 90vw);
    max-height: 80vh;
    display: flex;
    flex-direction: column;
  }

  .modal-content {
    @apply p-3 flex flex-col gap-3 overflow-hidden;
    flex: 1;
    min-height: 0;
  }

  .undo-message {
    @apply text-xs text-colorTextSoft;
  }

  .undo-btn {
    @apply px-2.5 py-1 text-xs font-medium rounded-md bg-colorCardC text-colorText border-[1.5px] border-colorTextSofter hover:border-colorText hover:bg-hover active:bg-pressed transition-colors;
  }

  .tabs {
    @apply flex overflow-hidden rounded-md border-[1.5px] border-colorTextSofter;
  }

  .tab {
    @apply flex-1 bg-colorCardC px-3 py-2 text-sm font-medium text-colorText transition-colors hover:bg-hover active:bg-pressed;
  }

  .tab + .tab {
    @apply border-l border-colorTextSofter;
  }

  .tab.active {
    @apply bg-colorText text-colorBackground hover:bg-colorText;
  }

  .list-section {
    @apply flex flex-col gap-2 overflow-hidden;
    flex: 1;
    min-height: 0;
  }

  .list-header {
    @apply flex justify-between items-center;
  }

  .list-count {
    @apply text-xs text-colorTextSoft font-bold;
  }

  .unhide-all-btn {
    @apply px-2.5 py-1 text-xs font-medium rounded-md bg-colorCardC text-colorText border-[1.5px] border-colorTextSofter hover:border-colorText hover:bg-hover active:bg-pressed transition-colors;
  }

  .empty-state {
    @apply text-center text-colorTextSoft py-8 text-sm;
  }

  .list-section :global(.results-container) {
    @apply flex-1;
    min-height: 200px;
    max-height: 350px;
  }

  @media (min-width: 768px) {
    .list-section :global(.results-container) {
      max-height: calc(8 * 49.5px + 2px);
    }
  }

  .mobile-close {
    @apply hidden;
  }

  @media (max-width: 767.98px) {
    .modal-container {
      width: 100%;
      height: 100%;
      max-height: none;
    }

    .list-section :global(.results-container) {
      max-height: none;
    }

    .mobile-close {
      @apply block px-3 pt-1 flex-shrink-0;
      padding-bottom: calc(0.75rem + env(safe-area-inset-bottom));
    }
  }

  .action-text {
    @apply text-xs font-semibold text-colorTextSofter transition-colors;
  }

  :global(.row:hover) .show-text {
    @apply text-blue-700;
  }

  :global(.row:hover) .hide-text {
    @apply text-orange-700;
  }

  :global(.dark .row:hover) .show-text {
    @apply text-blue-300;
  }

  :global(.dark .row:hover) .hide-text {
    @apply text-orange-300;
  }

  .changed-message {
    @apply flex flex-col text-right text-xs leading-tight text-colorText;
  }

  .changed-text {
    @apply font-bold;
  }

  .list-section :global(.rows > .row.now-shown) {
    @apply bg-blue-100;
  }

  .list-section :global(.rows > .row.now-shown:hover) {
    @apply bg-blue-200;
  }

  .list-section :global(.rows > .row.now-hidden) {
    @apply bg-orange-100;
  }

  .list-section :global(.rows > .row.now-hidden:hover) {
    @apply bg-orange-200;
  }

  :global(.dark) .list-section :global(.rows > .row.now-shown) {
    @apply bg-blue-900/40;
  }

  :global(.dark) .list-section :global(.rows > .row.now-shown:hover) {
    @apply bg-blue-800/50;
  }

  :global(.dark) .list-section :global(.rows > .row.now-hidden) {
    @apply bg-orange-900/40;
  }

  :global(.dark) .list-section :global(.rows > .row.now-hidden:hover) {
    @apply bg-orange-800/50;
  }
</style>
