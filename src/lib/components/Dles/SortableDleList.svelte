<script>
  import DleNameText from "./DleNameText.svelte"
  import PlayedMarks from "./PlayedMarks.svelte"
  import StreakBadge from "./StreakBadge.svelte"
  import { newDles, playedDleIdsSet, favoriteIds } from "$lib/stores"
  import { streaks } from "$lib/js/streaks.js"
  import ListFilter from "./ListFilter.svelte"
  import { onMount, tick } from "svelte"
  import { base } from "$app/paths"
  import { dleSlug } from "$lib/js/utilities.js"
  import GameIcon from "$lib/components/Dles/GameIcon.svelte"
  import AppIcon from "$lib/components/Dles/AppIcon.svelte"
  import IconNew from "$lib/components/Icons/IconNew.svelte"
  import IconFavoriteFilled from "$lib/components/Icons/IconFavoriteFilled.svelte"
  import HeaderIcon from "$lib/components/Header/HeaderIcon.svelte"

  export let dles = []
  export let sort = "name"
  export let forward = true

  // "Forward" is A-Z for names, newest first for dates and most recent first for plays
  const SORTS = [
    { value: "name", label: "Name (A-Z)", sort: "name", forward: true },
    {
      value: "name-reverse",
      label: "Name (Z-A)",
      sort: "name",
      forward: false,
    },
    { value: "date", label: "Newest added", sort: "date", forward: true },
    {
      value: "date-reverse",
      label: "Oldest added",
      sort: "date",
      forward: false,
    },
    {
      value: "played",
      label: "Recently played",
      sort: "played",
      forward: true,
    },
  ]
  const sortValue = (sort, forward) =>
    SORTS.find((s) => s.sort === sort && s.forward === forward)?.value ??
    SORTS[0].value

  let sortKey = sortValue(sort, forward)
  $: syncSortKey(sort, forward)
  function syncSortKey(sort, forward) {
    sortKey = sortValue(sort, forward)
  }
  $: chooseSort(sortKey)
  function chooseSort(value) {
    const option = SORTS.find((s) => s.value === value)
    if (!option || (option.sort === sort && option.forward === forward)) return
    withSpinner("sort", () => ([sort, forward] = [option.sort, option.forward]))
  }

  const VIEWS = [
    { id: "list", label: "List view", icon: "list" },
    { id: "grid", label: "Screenshot grid", icon: "grid" },
    { id: "apps", label: "App icons", icon: "apps" },
  ]
  const VIEW_KEY = "dleListView"
  let view = "apps"

  onMount(() => {
    try {
      const saved = localStorage.getItem(VIEW_KEY)
      if (VIEWS.some((v) => v.id === saved)) view = saved
    } catch {}
  })

  let pending = null
  let scrollY = 0
  $: scrolled = scrollY > 600

  // Re-rendering every row takes a moment, so let the spinner paint first
  async function withSpinner(id, change) {
    if (pending) return
    pending = id
    await new Promise((resolve) =>
      requestAnimationFrame(() => setTimeout(resolve)),
    )
    change()
    await tick()
    pending = null
  }

  const chooseView = (id) =>
    id !== view &&
    withSpinner(id, () => {
      view = id
      try {
        localStorage.setItem(VIEW_KEY, id)
      } catch {}
    })

  $: lastPlayed = new Map(
    Object.entries($streaks).map(([id, runs]) => [
      Number(id),
      Math.max(...runs.map(([, end]) => end)),
    ]),
  )

  const smallShot = (path) =>
    path.replace("/screenshots/", "/screenshots/small/")

  const byName = (a, b) => a.name.localeCompare(b.name)
  $: compare =
    sort === "name"
      ? byName
      : sort === "played"
        ? (a, b) =>
            (lastPlayed.get(b.id) ?? -Infinity) -
              (lastPlayed.get(a.id) ?? -Infinity) || byName(a, b)
        : (a, b) => (b.added ?? "").localeCompare(a.added ?? "") || b.id - a.id
  $: sorted = [...dles].sort(forward ? compare : (a, b) => compare(b, a))
  $: newUrls = new Set($newDles.map((d) => d.url))
  $: favorited = new Set($favoriteIds)
</script>

<div class="sortable-list px-2">
  <div class="list-bar">
    <div class="sort-group" aria-busy={pending === "sort"}>
      <ListFilter
        id="sort-select"
        label="Sort by"
        bind:value={sortKey}
        groups={[{ label: "Sort", options: SORTS }]}
      />
      {#if pending === "sort"}<span class="load-spinner" aria-hidden="true"
        ></span>{/if}
    </div>
    <slot name="controls" />
    <div class="view-group" role="group" aria-label="View">
      {#each VIEWS as option (option.id)}
        <button
          type="button"
          class="view-option"
          aria-pressed={view === option.id}
          aria-busy={pending === option.id}
          title={option.label}
          aria-label={option.label}
          on:click={() => chooseView(option.id)}
          >{#if pending === option.id}<span
              class="load-spinner"
              aria-hidden="true"
            ></span>{:else}<HeaderIcon
              name={option.icon}
              size={16}
              strokeWidth={2.25}
            />{/if}</button
        >
      {/each}
    </div>
  </div>
  <slot name="above-list" />

  {#if view === "apps"}
    <ul class="app-grid">
      {#each sorted as dle (dle.id)}
        <li>
          <AppIcon
            {dle}
            href="{base}/games/{dleSlug(dle.name)}/"
            played={$playedDleIdsSet.has(dle.id)}
            favorite={favorited.has(dle.id)}
          />
          {#if $$slots["row-actions"]}
            <div class="app-actions">
              <slot name="row-actions" {dle} />
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  {:else if view === "grid"}
    <ul class="dle-grid">
      {#each sorted as dle (dle.id)}
        <li>
          <a class="grid-shot" href="{base}/games/{dleSlug(dle.name)}/">
            <span class="grid-media">
              <span class="grid-frame">
                {#if dle.screenshot}
                  <img
                    src={smallShot(dle.screenshot)}
                    alt=""
                    width="400"
                    height="300"
                    loading="lazy"
                    decoding="async"
                  />
                {:else}
                  <span class="grid-placeholder"
                    ><GameIcon {dle} size={40} /></span
                  >
                {/if}
              </span>
              {#if favorited.has(dle.id)}<span
                  class="grid-favorite"
                  role="img"
                  aria-label="Favorite"
                  title="In your favorites"><IconFavoriteFilled /></span
                >{/if}
              <StreakBadge {dle} tile />
            </span>
            <span class="grid-caption" style="--len: {dle.name.length}">
              <GameIcon {dle} size={16} />
              <span class="grid-name">{dle.name}</span>
              <span class="grid-marks"
                ><PlayedMarks {dle} streak={false} /></span
              >
            </span>
          </a>
          {#if $$slots["row-actions"]}
            <div class="grid-actions">
              <slot name="row-actions" {dle} />
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  {:else}
    <ul class="dle-rows">
      {#each sorted as dle (dle.id)}
        <li>
          {#if dle.screenshot}
            <a
              class="row-shot"
              href="{base}/games/{dleSlug(dle.name)}/"
              tabindex="-1"
              aria-hidden="true"
            >
              <img
                src={smallShot(dle.screenshot)}
                alt=""
                width="400"
                height="300"
                loading="lazy"
                decoding="async"
              />
            </a>
          {:else}
            <span class="row-shot" aria-hidden="true"></span>
          {/if}
          <div class="row-main">
            <div class="row-title">
              <GameIcon {dle} size={22} />
              <a class="row-name" href="{base}/games/{dleSlug(dle.name)}/"
                ><DleNameText name={dle.name}
                  >{#if favorited.has(dle.id)}<span
                      class="favorite-mark"
                      role="img"
                      aria-label="Favorite"
                      title="In your favorites"><IconFavoriteFilled /></span
                    >{/if}<PlayedMarks
                    {dle}
                  />{#if !$playedDleIdsSet.has(dle.id) && newUrls.has(dle.url)}<span
                      class="row-new"><IconNew /></span
                    >{/if}</DleNameText
                ></a
              >
            </div>
            {#if dle.description}
              <p class="row-desc">{dle.description}</p>
            {/if}
            {#if $$slots["row-actions"]}
              <div class="row-foot">
                <slot name="row-actions" {dle} />
              </div>
            {/if}
            <slot name="row-extra" {dle} />
          </div>
        </li>
      {/each}
    </ul>
  {/if}

  <div class="to-top">
    <button
      type="button"
      class:shown={scrolled}
      tabindex={scrolled ? null : -1}
      title="Back to top"
      aria-label="Back to top"
      on:click={() => scrollTo({ top: 0, behavior: "smooth" })}
      ><HeaderIcon name="arrowUp" size={20} strokeWidth={2.25} /></button
    >
  </div>
</div>

<svelte:window bind:scrollY />

<style lang="postcss">
  .list-bar {
    @apply mb-3 flex flex-wrap items-center gap-x-4 gap-y-2;
  }

  .sort-group {
    @apply flex min-w-0 items-center gap-1.5;
  }

  .list-bar :global(.bar-label) {
    @apply mr-1 text-sm font-semibold text-colorTextSoft;
  }

  @media (max-width: 47.99em) {
    .list-bar {
      @apply flex-nowrap gap-x-2;
    }

    .list-bar :global(.bar-label) {
      @apply sr-only;
    }
  }

  .view-group {
    @apply flex shrink-0 overflow-hidden rounded-md border-[1.5px] border-colorBorder;
  }

  .view-option {
    @apply flex h-6 w-6 md:h-7 md:w-7 cursor-pointer items-center justify-center border-0 bg-colorCardB p-0
           text-colorText hover:bg-hover active:bg-pressed;
  }

  .view-option + .view-option {
    @apply border-l-[1.5px] border-colorBorder;
  }

  .view-option[aria-pressed="true"] {
    @apply bg-colorText text-colorBackground;
  }

  .view-option:focus-visible {
    @apply outline outline-2 -outline-offset-2 outline-blue-500;
  }

  .dle-grid {
    @apply m-0 mb-5 grid list-none gap-x-5 gap-y-6 p-1;
    grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
  }

  @media (max-width: 47.99em) {
    .dle-grid {
      @apply gap-x-2 gap-y-3;
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  .dle-grid > li {
    @apply -m-2 flex min-w-0 flex-col gap-1.5 p-2;
    content-visibility: auto;
    contain-intrinsic-size: auto 12rem;
  }

  @media (max-width: 47.99em) {
    .dle-grid > li {
      contain-intrinsic-size: auto 8rem;
    }
  }

  .grid-shot {
    @apply flex flex-1 flex-col rounded-lg text-colorText no-underline shadow-md
           ring-1 ring-black/5 dark:ring-white/10;
    container-type: inline-size;
  }

  .grid-shot:focus-visible {
    @apply rounded-lg outline outline-2 outline-offset-2 outline-blue-500;
  }

  .grid-frame {
    @apply block overflow-hidden rounded-t-lg bg-colorCardB;
    aspect-ratio: 4 / 3;
  }

  .grid-shot:hover .grid-frame {
    @apply brightness-110;
  }

  .grid-shot:hover .grid-caption {
    @apply bg-hover;
  }

  .grid-shot:hover .grid-name {
    @apply underline;
  }

  .grid-frame img,
  .row-shot img {
    @apply block h-full w-full object-cover object-top;
    transform: scale(1.1);
    transform-origin: top center;
  }

  .grid-placeholder {
    @apply flex h-full w-full items-center justify-center;
  }

  .grid-placeholder :global(.game-icon) {
    @apply m-0;
  }

  .grid-caption {
    @apply flex flex-1 items-center gap-1 rounded-b-lg bg-colorNeutralSofter px-1.5 py-1 font-semibold leading-tight;
    font-size: clamp(
      0.7rem,
      calc((100cqi - 2.25rem) / (var(--len) * 0.55)),
      0.9rem
    );
  }

  .grid-caption :global(.game-icon) {
    @apply m-0;
  }

  .grid-name {
    @apply min-w-0;
    overflow-wrap: anywhere;
  }

  .grid-media {
    @apply relative block;
  }

  .grid-media :global(.streak.tile) {
    @apply -right-1.5 left-auto;
  }

  .grid-favorite {
    @apply absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full
           border-2 border-colorBackground bg-rose-500 text-white;
  }

  .grid-favorite :global(svg) {
    width: 1rem;
    height: 1rem;
  }

  @media (max-width: 47.99em) {
    .grid-favorite {
      @apply -right-1.5 -top-1.5 h-6 w-6;
    }

    .grid-favorite :global(svg) {
      width: 0.875rem;
      height: 0.875rem;
    }
  }

  .grid-marks {
    @apply shrink-0 whitespace-nowrap;
    margin-left: -0.375rem;
  }

  .grid-actions {
    @apply flex flex-wrap gap-2;
  }

  .app-grid {
    @apply m-0 mb-5 grid list-none gap-x-2 gap-y-5 p-0 pt-1;
    grid-template-columns: repeat(auto-fill, minmax(5.5rem, 1fr));
  }

  @media (max-width: 29.99em) {
    .app-grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }

  .app-grid > li {
    @apply flex min-w-0 flex-col items-center gap-1;
  }

  .app-actions {
    @apply flex flex-wrap justify-center gap-1;
  }

  .to-top {
    @apply pointer-events-none sticky mb-4 flex justify-end;
    bottom: calc(3rem + var(--bottom-ad-offset, 0px));
  }

  .to-top button {
    @apply pointer-events-none flex h-11 w-11 cursor-pointer items-center justify-center rounded-full
           border-[1.5px] border-colorBorder bg-colorCardB text-colorText opacity-0 shadow-md
           transition-opacity hover:bg-colorCardA;
  }

  .to-top button.shown {
    @apply pointer-events-auto opacity-100;
  }

  .to-top button:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .dle-rows {
    @apply m-0 mb-5 list-none p-0;
  }

  .dle-rows > li {
    @apply flex items-start gap-3 bg-colorCardC p-3;
  }

  .dle-rows > li:nth-child(even) {
    @apply bg-colorCardB;
  }

  .row-main {
    @apply flex min-w-0 flex-1 flex-col self-stretch;
  }

  .dle-rows :global(.game-icon) {
    @apply mr-1.5;
    vertical-align: -0.2em;
  }

  .row-name {
    @apply font-semibold text-colorLink underline text-lg;
  }

  .row-new :global(svg) {
    @apply ml-1;
    vertical-align: -0.15em;
  }

  .favorite-mark {
    @apply ml-1 inline-block text-colorTextSofter;
    --size: 1.15rem;
    vertical-align: calc(var(--size) * -3.5 / 24);
  }

  .favorite-mark :global(svg) {
    width: var(--size);
    height: var(--size);
  }

  .row-desc {
    @apply m-0 mt-0.5 text-sm text-colorTextSoft;
  }

  .row-foot {
    @apply mt-auto flex flex-wrap items-center gap-2 pt-2;
  }

  .row-shot {
    @apply block w-24 shrink-0 overflow-hidden rounded border border-colorTextSoftest;
    aspect-ratio: 4 / 3;
  }
</style>
