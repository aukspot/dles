<script>
  import { createEventDispatcher, onDestroy, onMount } from "svelte"
  import { poppedUpDle, categoryColors } from "$lib/stores"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import DlePopUp from "./DlePopUp.svelte"

  export let dles = []
  export let section
  export let href = null
  export let actionLabel = (dle) => dle.name
  export let rowClass = (dle) => ""
  export let variant = "default" // or "search"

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

  function closeOwnPopup() {
    if ($poppedUpDle.startsWith?.(`${section}-`)) $poppedUpDle = ""
  }

  let lastSize = ""
  const measure = () => `${container.clientHeight}x${container.scrollHeight}`

  onMount(() => (lastSize = measure()))

  function handleScroll() {
    const size = measure()
    const resized = size !== lastSize
    lastSize = size
    if (!resized) closeOwnPopup()
  }

  onDestroy(closeOwnPopup)

  export function scrollToTop() {
    if (container) container.scrollTop = 0
  }

  $: popupIndex = dles.findIndex((dle) => $poppedUpDle === keyFor(dle))
</script>

<div
  class="results-container"
  class:search={variant === "search"}
  bind:this={container}
  on:scroll={handleScroll}
>
  <slot name="empty" />
  {#if dles.length}
    <ul class="rows">
      {#each dles as dle (dle.id)}
        <li class="row {rowClass(dle)}">
          {#if href}
            <a
              class="row-action"
              href={href(dle)}
              aria-label={actionLabel(dle)}
              on:pointerdown={() => (dismissTap = Boolean($poppedUpDle))}
              on:click={(e) => {
                if (!dismissTap) return
                dismissTap = false
                e.preventDefault()
              }}><slot {dle} /></a
            >
          {:else}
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
          {/if}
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
                }}><span class="name-text">{dle.name}</span></span
              >
            </div>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
  <slot name="footer" />
</div>

{#if popupIndex !== -1}
  {@const dle = dles[popupIndex]}
  {#key dle.id}
    <DlePopUp
      {dle}
      {handleClickOutside}
      {section}
      position={popupIndex}
      referenceEl={referenceElements[dle.id]}
    />
  {/key}
{/if}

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
    min-height: 2rem;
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
    @apply absolute inset-0 flex cursor-pointer items-center justify-end gap-2 border-none
           bg-transparent p-0 pr-3 text-colorTextSoft no-underline;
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
    @apply pointer-events-auto -mx-2 flex min-w-0 cursor-pointer items-center px-2;
  }

  .name-text {
    @apply min-w-0 text-base font-medium leading-snug text-colorText underline
           decoration-colorTextSoftest underline-offset-2;
    text-decoration-thickness: 1.5px;
  }

  .dle-name:hover .name-text {
    @apply decoration-colorText;
  }

  .dle-name:focus-visible {
    @apply rounded-sm outline outline-2 -outline-offset-2 outline-blue-500;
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
    @apply px-1 py-2 pr-2;
    min-height: 2.25rem;
  }

  .search .row-action {
    @apply pr-2;
  }

  .search .name-text {
    @apply truncate text-base leading-tight;
  }
</style>
