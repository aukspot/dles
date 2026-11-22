<script>
  import { createEventDispatcher, onDestroy } from "svelte"
  import { poppedUpDle, categoryColors } from "$lib/stores"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import DlePopUp from "./DlePopUp.svelte"

  export let dles = []
  export let section
  export let actionLabel = (dle) => dle.name
  export let rowClass = (dle) => ""
  export let variant = "default"

  const dispatch = createEventDispatcher()
  let referenceElements = {}
  let container

  const keyFor = (dle) => `${section}-${dle.id}`

  let dismissTap = false

  function togglePopup(dle) {
    const key = keyFor(dle)
    $poppedUpDle = $poppedUpDle === key ? "" : key
  }

  function handleClickOutside(event) {
    const target = event.detail?.originalEvent?.target
    if (target?.closest(".dlePopUp")) return

    if (target?.closest(".name-hit")) return
    $poppedUpDle = ""
  }

  function handleScroll() {
    if ($poppedUpDle.startsWith?.(`${section}-`)) $poppedUpDle = ""
  }

  onDestroy(() => {
    if ($poppedUpDle.startsWith?.(`${section}-`)) $poppedUpDle = ""
  })

  export function scrollToTop() {
    if (container) container.scrollTop = 0
  }
</script>

<div
  class="results-container"
  class:search={variant === "search"}
  bind:this={container} on:scroll={handleScroll}>
  <slot name="empty" />
  <ul class="rows">
    {#each dles as dle (dle.id)}
      <li class="row {rowClass(dle)}">
        <button
          type="button"
          class="row-action"
          aria-label={actionLabel(dle)}
          title={actionLabel(dle)}
          on:pointerdown={() => (dismissTap = Boolean($poppedUpDle))}
          on:click={() => {
            if (dismissTap) dismissTap = false
            else dispatch("action", dle)
          }}
        >
          <slot {dle} />
        </button>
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
              bind:this={referenceElements[dle.id]}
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
      </li>
    {/each}
  </ul>
</div>

<!-- Outside the scrolling list so the popup isn't clipped -->
{#each dles as dle, index (dle.id)}
  {#if $poppedUpDle === keyFor(dle)}
    <DlePopUp
      {dle}
      {handleClickOutside}
      {section}
      position={index}
      referenceEl={referenceElements[dle.id]}
    />
  {/if}
{/each}

<style lang="postcss">
  .results-container {
    @apply w-full overflow-y-auto rounded-lg border border-colorNeutralSoft bg-colorCardC;
  }

  .rows {
    @apply m-0 flex list-none flex-col p-0;
  }

  .row {
    @apply relative flex items-center p-2 pr-3 transition-colors odd:bg-colorCardC
           even:bg-colorCardB;
    min-height: 2.75rem;
  }

  .row:hover {
    @apply bg-hover;
  }

  :global(.dark) .row:nth-child(odd) {
    @apply bg-colorCardB;
  }

  :global(.dark) .row:nth-child(even) {
    @apply bg-colorCardA;
  }

  :global(.dark) .row:hover {
    @apply bg-hover;
  }

  .row-action {
    @apply absolute inset-0 flex cursor-pointer items-center justify-end border-none bg-transparent
           p-0 pr-3 text-colorTextSoft;
  }

  .row-action:focus-visible {
    @apply outline outline-2 -outline-offset-2 outline-blue-500;
  }

  .dle-info {
    @apply pointer-events-none relative z-[1] -my-2 flex min-w-0 flex-1 items-center gap-2
           self-stretch pr-20;
  }

  .category-icon {
    @apply flex h-6 w-6 flex-shrink-0 items-center justify-center rounded p-1 text-colorText;
  }

  .dle-details {
    @apply flex min-w-0 flex-1 self-stretch;
  }

  .dle-name {
    @apply pointer-events-auto -mx-2 flex min-w-0 cursor-pointer items-center px-2 text-base
           font-medium leading-snug text-colorText underline decoration-colorTextSoftest
           underline-offset-2;
    text-decoration-thickness: 1.5px;
  }

  .dle-name:hover {
    @apply decoration-colorText;
  }

  .search .row:nth-child(odd) {
    @apply bg-colorCardB;
  }

  .search .row:nth-child(even) {
    @apply bg-colorCardA;
  }

  .search .row:hover {
    @apply bg-hover;
  }

  .search .row {
    @apply py-1;
    min-height: 2.25rem;
  }

  .search .dle-info {
    @apply -my-1;
  }

  .search .dle-details {
    @apply flex-col justify-center;
  }

  .search .dle-name {
    @apply self-start text-sm leading-tight;
  }

  .dle-name:focus-visible {
    @apply rounded-sm outline outline-2 -outline-offset-2 outline-blue-500;
  }
</style>
