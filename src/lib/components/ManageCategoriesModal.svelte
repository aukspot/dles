<script>
  import { clickWord } from "$lib/js/clickWord"
  import {
    categories,
    categoryRanks,
    categoryColors,
    completelyHiddenSections,
  } from "$lib/stores"
  import IconEye from "./Icons/IconEye.svelte"
  import IconEyeSlash from "./Icons/IconEyeSlash.svelte"
  import Modal from "./Modal.svelte"
  import ModalHeader from "./ModalHeader.svelte"
  import Button from "./Button.svelte"
  import { dndzone } from "svelte-dnd-action"
  import { preventDragScroll } from "$lib/js/dndTransform.js"
  import { flip } from "svelte/animate"
  import { onMount } from "svelte"
  import IconDragHandle from "./Icons/IconDragHandle.svelte"

  export let onClose

  // Set false when a parent modal already holds the scroll lock.
  export let lockScroll = true
  let categoryItems = []
  const flipDurationMs = 200
  let isDragging = false
  let reorderMode = false
  let isTouch = false

  onMount(() => {
    const mq = window.matchMedia("(pointer: coarse)")
    const update = () => {
      isTouch = mq.matches
      if (!isTouch) reorderMode = false
    }
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  })

  // Initialize category items once on mount
  onMount(() => {
    initCategoryItems()
  })

  function initCategoryItems() {
    const ranksArray = Object.entries($categoryRanks).sort(
      (a, b) => a[1] - b[1],
    )
    const visible = ranksArray.filter(
      ([cat]) => !$completelyHiddenSections[cat],
    )
    const hidden = ranksArray.filter(([cat]) => $completelyHiddenSections[cat])
    categoryItems = [...visible, ...hidden].map(([category]) => ({
      id: category,
      category: category,
    }))
  }

  function handleDndConsider(e) {
    categoryItems = e.detail.items
    isDragging = true
  }

  function handleDndFinalize(e) {
    categoryItems = e.detail.items
    saveChanges()
    setTimeout(() => {
      isDragging = false
    }, 100)
  }

  function saveChanges() {
    const newRanks = {}
    categoryItems.forEach((item, index) => {
      newRanks[item.category] = index + 1
    })
    categoryRanks.bulkSetRanks(newRanks)
  }

  function resetToDefault() {
    categoryRanks.reset()
    completelyHiddenSections.reset()
    // Reinitialize after a tick to let stores update
    setTimeout(() => initCategoryItems(), 0)
  }

  function toggleCompletelyHidden(sectionId) {
    if ($completelyHiddenSections[sectionId]) {
      completelyHiddenSections.show(sectionId)
    } else {
      completelyHiddenSections.completelyHide(sectionId)
    }
    // Re-sort items: visible first, then hidden
    setTimeout(() => {
      resortCategoryItems()
    }, 0)
  }

  function resortCategoryItems() {
    const visibleItems = categoryItems.filter(
      (item) => !$completelyHiddenSections[item.category],
    )
    const hiddenItems = categoryItems.filter(
      (item) => $completelyHiddenSections[item.category],
    )
    categoryItems = [...visibleItems, ...hiddenItems]
    saveChanges()
  }

  function toggleReorderMode() {
    reorderMode = !reorderMode
  }
</script>

<Modal
  {onClose}
  overlay={true}
  zIndex={1000}
  {lockScroll}
  closeOnClickOutside={false}
  fullscreenMobile
>
  <div class="modal-container modal-frame">
    <ModalHeader title="Manage categories" {onClose} variant="section" />

    <div class="modal-content">
      <section class="section">
        <h3 class="section-subtitle">Special sections</h3>
        <p class="section-hint">{$clickWord} to hide or show a section</p>
        <div class="special-sections-grid">
          <button
            class="special-section-card"
            class:section-hidden={$completelyHiddenSections["dlesOfTheWeek"]}
            on:click={() => toggleCompletelyHidden("dlesOfTheWeek")}
            title={$completelyHiddenSections["dlesOfTheWeek"]
              ? "Show DLES of the Week"
              : "Hide DLES of the Week"}
          >
            <span class="special-section-name">DLES of the Week</span>
            <div class="special-section-toggle">
              {#if $completelyHiddenSections["dlesOfTheWeek"]}
                <IconEyeSlash />
              {:else}
                <IconEye />
              {/if}
            </div>
          </button>

          <button
            class="special-section-card"
            class:section-hidden={$completelyHiddenSections["favorites"]}
            on:click={() => toggleCompletelyHidden("favorites")}
            title={$completelyHiddenSections["favorites"]
              ? "Show Favorites"
              : "Hide Favorites"}
          >
            <span class="special-section-name">Favorites</span>
            <div class="special-section-toggle">
              {#if $completelyHiddenSections["favorites"]}
                <IconEyeSlash />
              {:else}
                <IconEye />
              {/if}
            </div>
          </button>

          <button
            class="special-section-card"
            class:section-hidden={$completelyHiddenSections["new"]}
            on:click={() => toggleCompletelyHidden("new")}
            title={$completelyHiddenSections["new"] ? "Show NEW" : "Hide NEW"}
          >
            <span class="special-section-name">NEW</span>
            <div class="special-section-toggle">
              {#if $completelyHiddenSections["new"]}
                <IconEyeSlash />
              {:else}
                <IconEye />
              {/if}
            </div>
          </button>
        </div>
      </section>

      <section class="section">
        <h3 class="section-subtitle">Categories</h3>
        <div class="categories-header">
          <p class="section-hint">
            {#if !isTouch}
              Drag to reorder, or press the eye to hide a category
            {:else if reorderMode}
              Drag categories into place, then tap Done
            {:else}
              Tap Reorder to enable dragging, or press the eye to hide a
              category
            {/if}
          </p>
          {#if isTouch}
            <button
              class="reorder-toggle-btn"
              class:active={reorderMode}
              on:click={toggleReorderMode}
            >
              {reorderMode ? "Done" : "Reorder"}
            </button>
          {/if}
        </div>
        <div
          class="category-grid"
          class:reorder-mode={reorderMode}
          use:dndzone={{
            items: categoryItems,
            flipDurationMs,
            type: "category",
            dropTargetStyle: {},
            dragDisabled: isTouch && !reorderMode,
            morphDisabled: true,
            dropFromOthersDisabled: true,
            transformDraggedElement: preventDragScroll,
          }}
          on:consider={handleDndConsider}
          on:finalize={handleDndFinalize}
        >
          {#each categoryItems as item, index (item.id)}
            <div
              class="category-box"
              class:grayed-out={$completelyHiddenSections[item.category]}
            >
              {#if !isTouch || reorderMode}
                <span class="drag-handle" aria-hidden="true">
                  <IconDragHandle />
                </span>
              {/if}
              <span
                class="category-rank-badge"
                style="background-color: {$categoryColors[item.category]}"
                >{index + 1}</span
              >
              <div class="category-info">
                <span class="category-name">{item.category}</span>
              </div>
              <button
                class="eye-toggle-btn"
                on:click|stopPropagation={() =>
                  toggleCompletelyHidden(item.category)}
                title={$completelyHiddenSections[item.category]
                  ? "Show category"
                  : "Hide category"}
              >
                {#if $completelyHiddenSections[item.category]}
                  <IconEyeSlash />
                {:else}
                  <IconEye />
                {/if}
              </button>
            </div>
          {/each}
        </div>

        <div class="flex justify-center mt-3">
          <button class="reset-btn" on:click={resetToDefault}>
            Reset to Default
          </button>
        </div>
      </section>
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
    width: min(450px, 90vw);
    max-height: 85vh;
    max-height: calc(85dvh - var(--bottom-ad-offset, 0px));
    display: flex;
    flex-direction: column;
  }

  .modal-content {
    @apply p-3 flex flex-col gap-4 overflow-y-auto;
    flex: 1;
    min-height: 0;
  }

  .section {
    @apply flex flex-col gap-2;
  }

  .section-subtitle {
    @apply m-0 text-left text-sm font-bold normal-case tracking-normal text-colorText;
  }

  .section-hint {
    @apply text-xs text-colorTextSoft;
  }

  .categories-header {
    @apply flex flex-col items-start gap-2;
  }

  .reorder-toggle-btn {
    @apply px-3 py-1.5 text-xs font-medium text-colorText bg-colorCardC border-[1.5px] border-colorTextSofter rounded-md hover:border-colorText hover:bg-hover active:bg-pressed transition-colors;
  }

  .reorder-toggle-btn.active {
    @apply bg-blue-100 border-blue-300 text-blue-700 hover:bg-blue-200 dark:bg-blue-900/40 dark:border-blue-400 dark:text-blue-300 dark:hover:bg-blue-800/50;
  }

  .special-sections-grid {
    @apply grid grid-cols-3 gap-1;
  }

  .special-section-card {
    @apply flex items-center justify-center gap-1.5 rounded-md px-2 py-2 bg-colorCardC border-[1.5px] border-colorTextSofter
           hover:border-colorText hover:bg-hover active:bg-pressed cursor-pointer transition-colors;
  }

  .special-section-card.section-hidden {
    @apply opacity-40 bg-gray-200 border-dashed;
  }

  :global(.dark) .special-section-card.section-hidden {
    @apply bg-gray-800;
  }

  .special-section-name {
    @apply text-center text-xs font-medium text-colorText leading-tight;
  }

  .special-section-toggle {
    @apply flex-shrink-0 flex items-center;
  }

  .special-section-toggle :global(svg) {
    @apply w-3.5 h-3.5 text-colorTextSofter;
  }

  .category-grid {
    @apply flex flex-col overflow-hidden rounded-lg border border-colorNeutralSoft;
    outline: none !important;
  }

  .category-grid.reorder-mode {
    @apply bg-blue-50 dark:bg-blue-900/20 p-2 pr-12 rounded-sm border-2 border-dashed border-blue-300 dark:border-blue-700;
  }

  .category-grid:focus {
    outline: none !important;
  }

  .category-grid > * {
    outline: none !important;
  }

  .category-grid > *:focus {
    outline: none !important;
  }

  .category-box {
    @apply flex items-center gap-2 px-2.5 py-1.5 bg-colorCardC border-b border-colorNeutralSofter relative
           hover:bg-hover active:bg-pressed;
    cursor: grab;
    user-select: none;
    -webkit-user-select: none;
    touch-action: pan-y;
    outline: none !important;
    box-shadow: none !important;
  }

  .category-grid.reorder-mode .category-box {
    touch-action: none;
    cursor: grab;
  }

  .category-box:focus {
    outline: none !important;
    box-shadow: none !important;
  }

  .category-box:focus-visible {
    outline: none !important;
    box-shadow: none !important;
  }

  :global(.category-box[aria-grabbed="true"]) {
    @apply opacity-50 cursor-grabbing;
    outline: none !important;
    box-shadow: none !important;
  }

  :global(.category-box[aria-dropeffect="move"]) {
    @apply border-blue-500 bg-blue-50;
    outline: none !important;
    box-shadow: none !important;
  }

  :global(.dark .category-box[aria-dropeffect="move"]) {
    @apply border-blue-400 bg-blue-900/30;
    outline: none !important;
    box-shadow: none !important;
  }

  .category-box:last-child {
    @apply border-b-0;
  }

  .category-box.grayed-out {
    @apply opacity-40 bg-gray-200;
  }

  .drag-handle {
    @apply flex-shrink-0 flex items-center text-colorTextSofter;
  }

  .drag-handle :global(svg) {
    @apply w-3 h-3;
  }

  :global(.dark) .category-box.grayed-out {
    @apply bg-gray-800;
  }

  .category-rank-badge {
    @apply bg-colorTextSoft text-colorText text-tiny font-bold flex items-center justify-center flex-shrink-0 w-5 h-5 rounded border border-colorBorder;
  }

  .category-info {
    @apply flex-1 flex items-center min-w-0;
  }

  .category-name {
    @apply text-colorText font-medium text-sm leading-tight truncate;
  }

  .eye-toggle-btn {
    @apply p-1.5 hover:bg-hover active:bg-pressed rounded-md text-colorTextSofter hover:text-colorText border-[1.5px] border-transparent hover:border-colorTextSofter flex-shrink-0 flex items-center justify-center self-center;
    cursor: pointer;
    border-style: solid;
  }

  .eye-toggle-btn:hover {
    border-style: dashed;
  }

  .eye-toggle-btn :global(svg) {
    @apply w-4 h-4;
  }

  .reset-btn {
    @apply rounded-md px-4 py-2 text-sm font-medium text-colorText bg-colorCardC border-[1.5px] border-colorTextSofter
           hover:border-colorText hover:bg-hover active:bg-pressed transition-colors cursor-pointer;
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

    .mobile-close {
      @apply block px-3 pt-1 flex-shrink-0;
      padding-bottom: calc(0.75rem + env(safe-area-inset-bottom));
    }
  }
</style>
