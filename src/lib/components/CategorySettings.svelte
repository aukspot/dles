<script>
  import { categoryRanks, completelyHiddenSections } from "$lib/stores"
  import { dragHandleZone, dragHandle } from "svelte-dnd-action"
  import { preventDragScroll } from "$lib/js/dndTransform.js"
  import IconDragHandle from "./Icons/IconDragHandle.svelte"
  import HeaderIcon from "./Header/HeaderIcon.svelte"

  export let collapsible = false
  export let idPrefix = "categories"
  export let hiddenStore = completelyHiddenSections
  export let reorderable = true
  export let note =
    "Uncheck the categories you want to hide from the homepage."

  let expanded = false
  let reordering = false
  let reorderItems = []

  $: open = !collapsible || expanded

  $: orderedCategories = Object.keys($categoryRanks).sort((a, b) =>
    reorderable ? $categoryRanks[a] - $categoryRanks[b] : a.localeCompare(b),
  )

  $: hiddenCategoryCount = orderedCategories.filter(
    (c) => $hiddenStore[c],
  ).length

  function toggleExpanded() {
    expanded = !expanded
    if (!expanded) reordering = false
  }

  function startReorder() {
    reorderItems = orderedCategories.map((id) => ({ id }))
    reordering = true
  }

  function saveOrder(items) {
    reorderItems = items
    categoryRanks.bulkSetRanks(
      Object.fromEntries(items.map((item, i) => [item.id, i + 1])),
    )
  }

  function moveTo(index, target) {
    const items = [...reorderItems]
    const [item] = items.splice(index, 1)
    items.splice(target, 0, item)
    saveOrder(items)
  }

  function resetOrder() {
    categoryRanks.reset()
    reorderItems = Object.keys($categoryRanks)
      .sort((a, b) => $categoryRanks[a] - $categoryRanks[b])
      .map((id) => ({ id }))
  }

  function toggleCategory(category) {
    if ($hiddenStore[category]) hiddenStore.show(category)
    else hiddenStore.completelyHide(category)
  }
</script>

<div class="card-container">
  <section
    class="group-card"
    aria-labelledby={collapsible ? `${idPrefix}-title` : undefined}
    aria-label={collapsible ? undefined : "Categories"}
  >
    {#if collapsible}
      <div class="group-card-head">
        <h3 id="{idPrefix}-title" class="group-card-title">
          <button
            type="button"
            class="collapse-btn"
            aria-expanded={expanded}
            aria-controls="{idPrefix}-body"
            on:click={toggleExpanded}
          >
            <span class="chevron" class:open={expanded}>
              <HeaderIcon name="chevronRight" size={16} />
            </span>
            Categories
            {#if hiddenCategoryCount}<span class="head-count"
                >{hiddenCategoryCount} hidden</span
              >{/if}
          </button>
        </h3>
      </div>
    {/if}
    {#if open}
      <div id="{idPrefix}-body">
        <div class="group-card-note note-row">
          <p>
            {reordering
              ? "Drag the handles or use the arrows to set the order. Move your favorite categories to the top."
              : note}
          </p>
          {#if reorderable}
            <div class="note-actions">
              {#if reordering}
                <button type="button" class="text-button" on:click={resetOrder}>
                  Reset
                </button>
                <button
                  type="button"
                  class="head-btn"
                  on:click={() => (reordering = false)}
                >
                  Done
                </button>
              {:else}
                <button type="button" class="head-btn" on:click={startReorder}>
                  Reorder
                </button>
              {/if}
            </div>
          {/if}
        </div>
        {#if reordering}
          <ol
            class="group-card-rows"
            use:dragHandleZone={{
              items: reorderItems,
              flipDurationMs: 150,
              dropTargetStyle: {},
              type: `categories-${idPrefix}`,
              transformDraggedElement: preventDragScroll,
            }}
            on:consider={(e) => (reorderItems = e.detail.items)}
            on:finalize={(e) => saveOrder(e.detail.items)}
          >
            {#each reorderItems as item, i (item.id)}
              <li
                class="reorder-row"
                class:dimmed={$hiddenStore[item.id]}
              >
                <span
                  class="handle"
                  use:dragHandle
                  aria-label="Drag {item.id} to reorder"
                >
                  <IconDragHandle />
                </span>
                <span class="rank">{i + 1}</span>
                <span class="row-label">{item.id}</span>
                <span class="move-btns">
                  <button
                    type="button"
                    class="move-btn"
                    disabled={i === 0}
                    title="Move to top"
                    aria-label="Move {item.id} to top"
                    on:click={() => moveTo(i, 0)}
                  >
                    <span class="flip"
                      ><HeaderIcon name="chevronsDown" size={16} /></span
                    >
                  </button>
                  <button
                    type="button"
                    class="move-btn"
                    disabled={i === reorderItems.length - 1}
                    title="Move to bottom"
                    aria-label="Move {item.id} to bottom"
                    on:click={() => moveTo(i, reorderItems.length - 1)}
                  >
                    <HeaderIcon name="chevronsDown" size={16} />
                  </button>
                </span>
              </li>
            {/each}
          </ol>
        {:else}
          <ul class="group-card-rows group-card-cells wide-3">
            {#each orderedCategories as category (category)}
              <li>
                <label class="check-row">
                  <input
                    type="checkbox"
                    checked={!$hiddenStore[category]}
                    on:change={() => toggleCategory(category)}
                  />
                  <span class="row-label">{category}</span>
                </label>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    {/if}
  </section>
</div>

<style lang="postcss">
  /* Fills the whole header row so anywhere on it toggles */
  .collapse-btn {
    @apply -mx-3 -my-1.5 flex cursor-pointer items-center gap-1.5 border-none bg-transparent px-3 py-1.5
           text-left text-sm font-bold text-colorText hover:bg-hover active:bg-pressed;
    width: calc(100% + 1.5rem);
    min-height: 2.25rem;
  }

  .group-card-title {
    @apply flex-1;
  }

  .chevron {
    @apply flex text-colorTextSoft transition-transform;
  }

  .chevron.open {
    @apply rotate-90;
  }

  .head-count {
    @apply ml-auto text-xs font-normal text-colorTextSoft;
  }

  .note-row {
    @apply flex items-center justify-between gap-3;
  }

  .note-row p {
    @apply m-0;
  }

  .note-actions {
    @apply flex flex-shrink-0 items-center gap-2;
  }

  .head-btn {
    @apply cursor-pointer rounded-md border-[1.5px] border-colorTextSofter bg-colorCardC px-2.5 py-0.5
           text-xs font-medium text-colorText hover:border-colorText;
  }

  .text-button {
    @apply cursor-pointer border-none bg-transparent p-0 text-xs font-medium text-colorLink underline;
  }

  .row-label {
    @apply min-w-0 flex-1 text-left text-sm font-normal;
  }

  .reorder-row {
    @apply flex items-center gap-2 py-1 pl-1.5 pr-1.5 text-sm text-colorText;
    min-height: 2.25rem;
  }

  /* Same stripes as the game lists */
  .reorder-row:nth-child(odd) {
    @apply bg-colorCardC;
  }

  .reorder-row:nth-child(even) {
    @apply bg-colorCardB;
  }

  :global(.dark) .reorder-row:nth-child(odd) {
    @apply bg-colorCardB;
  }

  :global(.dark) .reorder-row:nth-child(even) {
    @apply bg-colorCardA;
  }

  .group-card-rows > .reorder-row + .reorder-row {
    @apply border-t-0;
  }

  .reorder-row .row-label {
    @apply truncate;
  }

  .reorder-row.dimmed .row-label,
  .reorder-row.dimmed .rank {
    @apply opacity-40;
  }

  .handle {
    @apply flex cursor-grab items-center rounded px-1 py-1.5 text-colorTextSofter hover:text-colorText;
    touch-action: none;
  }

  .handle :global(svg) {
    @apply h-3.5 w-3.5;
  }

  .rank {
    @apply w-5 text-right font-mono text-xs text-colorTextSoft;
  }

  .move-btns {
    @apply flex items-center gap-2;
  }

  .move-btn {
    @apply flex h-7 w-7 cursor-pointer items-center justify-center rounded border-none bg-transparent
           p-0 text-colorTextSoft hover:bg-hover active:bg-pressed hover:text-colorText;
  }

  .move-btn:disabled {
    @apply cursor-default opacity-30 hover:bg-transparent;
  }

  .flip {
    @apply flex rotate-180;
  }

  .card-container :is(button, input):focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }
</style>
