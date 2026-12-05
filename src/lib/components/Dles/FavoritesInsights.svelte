<script>
  import { base } from "$app/paths"
  import { categoryColors, dles, favorites, hiddenDleIdsSet } from "$lib/stores"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import { dleSlug } from "$lib/js/utilities"
  import { recommendFromFavorites, categoryBreakdown } from "$lib/js/recommend"
  import FavoriteButton from "../Buttons/FavoriteButton.svelte"
  import HeaderIcon from "../Header/HeaderIcon.svelte"

  export let highlightCategories = null

  let showAll = false
  $: grouped = categoryBreakdown($favorites)
  $: canExpand = grouped.some((r) => r.other)
  $: breakdown =
    showAll && canExpand
      ? categoryBreakdown($favorites, { maxRows: Infinity })
      : grouped
  $: slices = pieSlices(breakdown, $favorites.length, $categoryColors)
  $: pieLabel = breakdown.map((r) => `${r.category}: ${r.count}`).join(", ")
  $: categoryCount = new Set($favorites.map((d) => d.category)).size
  $: recommendations = recommendFromFavorites($favorites, $dles, {
    hiddenIds: $hiddenDleIdsSet,
  })

  let selected = null
  function select(slice) {
    selected = slice && slice.category !== selected ? slice.category : null
    highlightCategories = selected
      ? new Set(slice.other ? slice.rest : [slice.category])
      : null
  }

  function toggleShowAll() {
    showAll = !showAll
    select(null)
  }

  // Below this share there's no room for an icon inside the slice
  const MIN_ICON_SWEEP = 0.55

  function pieSlices(rows, total, colors) {
    let angle = -Math.PI / 2
    const point = (a) => `${Math.cos(a).toFixed(4)} ${Math.sin(a).toFixed(4)}`
    return rows.map((row) => {
      const sweep = (row.count / total) * Math.PI * 2
      const start = angle
      angle += sweep
      const large = sweep > Math.PI ? 1 : 0
      const mid = start + sweep / 2
      const iconRadius = rows.length === 1 ? 0 : 0.6
      return {
        ...row,
        full: rows.length === 1,
        d: `M0 0L${point(start)}A1 1 0 ${large} 1 ${point(angle)}Z`,
        color: (!row.other && colors[row.category]) || "var(--slice-other)",
        icon:
          !row.other && sweep >= MIN_ICON_SWEEP
            ? categoryIcons[row.category]
            : null,
        iconX: 50 + Math.cos(mid) * iconRadius * 50,
        iconY: 50 + Math.sin(mid) * iconRadius * 50,
        percent: Math.round((row.count / total) * 100),
        title: `${row.category}: ${row.count} of ${total} favorites (${Math.round(
          (row.count / total) * 100,
        )}%)`,
      }
    })
  }
</script>

<div class="insights">
  <section class="group-card" aria-labelledby="fav-categories">
    <div class="group-card-head">
      <h2 id="fav-categories" class="group-card-title">By category</h2>
      <span class="group-card-meta">
        {categoryCount}
        {categoryCount === 1 ? "category" : "categories"}
      </span>
    </div>
    <div class="pie-wrap">
      <div class="pie">
        <!-- The category colours are translucent, so they sit on the same
             base as the section headers on the homepage -->
        <!-- Slices are a pointer shortcut; the legend buttons are the
             keyboard-accessible way to pick a category -->
        <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
        <svg
          viewBox="-1 -1 2 2"
          role="img"
          aria-label={pieLabel}
          class:has-selection={selected}
        >
          <circle class="pie-base" r="1" on:click={() => select(null)} />
          {#each slices as slice (slice.category)}
            {#if slice.full}
              <circle
                r="1"
                fill={slice.color}
                class:active={selected === slice.category}
                on:click={() => select(slice)}
                ><title>{slice.title}</title></circle
              >
            {:else}
              <path
                d={slice.d}
                fill={slice.color}
                class:active={selected === slice.category}
                on:click={() => select(slice)}
                ><title>{slice.title}</title></path
              >
            {/if}
          {/each}
        </svg>
        {#each slices as slice (slice.category)}
          {#if slice.icon}
            <span
              class="slice-icon"
              style="left: {slice.iconX}%; top: {slice.iconY}%"
              aria-hidden="true"><svelte:component this={slice.icon} /></span
            >
          {/if}
        {/each}
      </div>
      <ul class="legend" class:has-selection={selected}>
        {#each slices as slice (slice.category)}
          <li class="legend-row">
            <button
              type="button"
              class="legend-btn"
              class:active={selected === slice.category}
              aria-pressed={selected === slice.category}
              title={slice.title}
              on:click={() => select(slice)}
            >
              <span
                class="swatch"
                style="background-image: linear-gradient({slice.color}, {slice.color})"
              ></span>
              <span class="legend-name"
                >{slice.other
                  ? `Other (${slice.rest.length})`
                  : slice.category}</span
              >
              <span class="legend-value">{slice.count}</span>
              <span class="legend-percent">{slice.percent}%</span>
            </button>
          </li>
        {/each}
        {#if canExpand}
          <li class="legend-row">
            <button
              type="button"
              class="show-all"
              aria-expanded={showAll}
              on:click={toggleShowAll}
              >{showAll ? "Show fewer" : `Show all ${categoryCount}`}<span
                class="chevron"
                class:up={showAll}
                aria-hidden="true"
                ><HeaderIcon name="chevronDown" size={14} /></span
              ></button
            >
          </li>
        {/if}
      </ul>
    </div>
  </section>

  {#if recommendations.length}
    <section class="group-card" aria-labelledby="fav-try-next">
      <div class="group-card-head">
        <h2 id="fav-try-next" class="group-card-title">Try next</h2>
        <span class="group-card-meta">Based on your favorites</span>
      </div>
      <ul class="group-card-rows">
        {#each recommendations as { dle } (dle.id)}
          <li class="rec">
            <div class="rec-text">
              <div class="rec-title">
                <a href="{base}/games/{dleSlug(dle.name)}/">{dle.name}</a>
              </div>
              {#if dle.description}
                <p class="rec-description">{dle.description}</p>
              {/if}
            </div>
            <FavoriteButton {dle} size="small" />
          </li>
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

  .pie-wrap {
    @apply flex flex-wrap items-center justify-center gap-x-6 gap-y-3 px-3 py-3;
  }

  .pie {
    @apply relative flex-shrink-0;
    width: 9rem;
    height: 9rem;
  }

  .pie svg {
    @apply block h-full w-full;
  }

  .pie-base {
    @apply fill-colorCardB;
    stroke: none !important;
  }

  /* A thin gap in the card colour between slices */
  .pie svg :is(path, circle) {
    @apply stroke-colorCardC;
    stroke-width: 0.03;
    stroke-linejoin: round;
  }

  .pie svg :is(path, circle):not(.pie-base) {
    @apply cursor-pointer;
    transition: opacity 0.15s ease;
  }

  .has-selection :is(path, circle):not(.pie-base, .active),
  .legend.has-selection .legend-btn:not(.active) {
    opacity: 0.4;
  }

  .show-all {
    @apply inline-flex cursor-pointer items-center gap-1 border-none bg-transparent p-0 text-left
           text-xs text-colorTextSoft underline decoration-dotted underline-offset-2
           hover:text-colorText;
    grid-column: 2 / -1;
  }

  .chevron {
    @apply flex text-colorTextSoft;
  }

  .chevron.up {
    transform: rotate(180deg);
  }

  .slice-icon {
    @apply pointer-events-none absolute flex h-5 w-5 text-colorText;
    transform: translate(-50%, -50%);
  }

  .slice-icon :global(svg) {
    @apply h-full w-full;
  }

  /* Columns only as wide as the longest name, so each count stays near its label */
  .legend {
    @apply m-0 grid min-w-0 list-none gap-y-1 p-0;
    grid-template-columns: auto minmax(0, auto) auto auto;
  }

  .legend-row,
  .legend-btn {
    @apply grid items-center;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    column-gap: 0.375rem;
    min-height: 1.5rem;
  }

  .legend-btn {
    @apply -mx-1 cursor-pointer rounded border-none bg-transparent px-1 text-left text-sm
           text-colorText hover:bg-hover;
    transition:
      opacity 0.15s ease,
      background-color 0.15s ease;
  }

  .legend-btn.active {
    @apply bg-hover;
  }

  .swatch {
    @apply h-3 w-3 flex-shrink-0 rounded-sm bg-colorCardB;
  }

  .legend-name {
    @apply min-w-0 truncate;
  }

  .legend-value {
    @apply pl-3 text-right font-medium tabular-nums;
  }

  .legend-percent {
    @apply pl-2 text-right text-xs tabular-nums text-colorTextSoft;
  }

  .rec {
    @apply flex items-center justify-between gap-2 px-3 py-2;
  }

  .rec-text {
    @apply flex min-w-0 flex-col gap-0.5;
  }

  .rec-text a {
    @apply text-sm font-medium underline underline-offset-2;
  }

  .rec-title {
    @apply flex min-w-0 items-baseline gap-1.5;
  }

  .rec-title a {
    @apply flex-shrink-0;
  }

  .rec-description {
    @apply m-0 line-clamp-2 text-xs text-colorTextSoft/85;
  }
</style>
