<script>
  import {
    filteredDles,
    hiddenDleIds,
    pageScope,
    categoryColors,
  } from "$lib/stores"
  import { onDestroy, tick } from "svelte"
  import { base } from "$app/paths"
  import { dleSlug } from "$lib/js/utilities.js"
  import { slugifySection } from "$lib/js/counter.js"
  import PageIntro from "$lib/components/PageIntro.svelte"
  import { groupByTheme, groupByTagged } from "$lib/js/themes"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import DleGrid from "$lib/components/Dles/DleGrid.svelte"
  import ThemeCard from "$lib/components/Dles/ThemeCard.svelte"
  import DleGroup from "$lib/components/Dles/DleGroup.svelte"
  import GameIcon from "$lib/components/Dles/GameIcon.svelte"
  import BackToTopButton from "$lib/components/Buttons/BackToTopButton.svelte"

  export let data

  $: icon = categoryIcons[data.category]

  $: inCategory = $filteredDles.filter(
    (dle) => dle.category === data.category && !$hiddenDleIds.includes(dle.id),
  )

  $: groups = data.themes ? groupByTheme(inCategory, data.themes) : []
  $: alphabetical = [...inCategory].sort((a, b) => a.name.localeCompare(b.name))
  const themeCardLayout = false
  const COLLAPSED_COUNT = 6
  const SHADES = ["100%", "72%", "50%"]
  const shade = (i) => `--shade: ${SHADES[i % SHADES.length]}`
  let expandedThemes = new Set()
  function toggleTheme(theme) {
    expandedThemes.has(theme)
      ? expandedThemes.delete(theme)
      : expandedThemes.add(theme)
    expandedThemes = expandedThemes
  }
  // SvelteKit restores snapshots after it restores scroll, when the groups
  // were still collapsed, so the scroll position is reapplied here
  export const snapshot = {
    capture: () => ({ expanded: [...expandedThemes], y: scrollY }),
    restore: async ({ expanded, y }) => {
      if (!expanded.length) return
      expandedThemes = new Set(expanded)
      await tick()
      scrollTo(0, y)
    },
  }
  // Collapsing to hide only one or two games saves too little to be worth a click
  const collapsible = (group) => group.dles.length > COLLAPSED_COUNT + 2
  $: useThemeCards = themeCardLayout && data.themes
  $: themeGroups = data.themes
    ? groups.map((group) => ({ ...group, other: Boolean(group.untyped) }))
    : groupByTagged(alphabetical)

  const SCOPE_LABELS = {
    Words: "word games",
    Colors: "color games",
    "Movies/TV": "movie/TV games",
    "Shapes/Patterns": "shape/pattern games",
    Vehicles: "vehicle games",
    // "Video games games" reads oddly, so these name the dles instead
    "Video Games": "video game dles",
    "Card/Board Games": "card/board game dles",
  }
  $: gamesLabel =
    SCOPE_LABELS[data.category] ??
    `${data.category.toLowerCase().replace(/ games$/, "")} games`
  $: gameLabel = gamesLabel.replace(/(game|dle)s$/, "$1")
  $: GamesLabel = gamesLabel[0].toUpperCase() + gamesLabel.slice(1)
  $: $pageScope = { label: gamesLabel, dles: inCategory }
  onDestroy(() => ($pageScope = null))

  $: cards = groups.map((group, i) => ({
    id: group.theme,
    type: "theme",
    rank: i,
    data: group.dles,
    description: group.description,
    untyped: Boolean(group.untyped),
    estimatedHeight: group.dles.length * 40 + 80,
  }))
</script>

<svelte:head>
  <title>{data.category} - The Dles</title>
  <meta
    name="description"
    content="Browse {inCategory.length} free daily games about {data.category.toLowerCase()}."
  />
  <link
    rel="canonical"
    href="https://dles.aukspot.com/categories/{data.slug}/"
  />
</svelte:head>

<div class="w-full mx-auto">
  <PageIntro
    title={data.category}
    titleColor={$categoryColors[data.category]}
    count="{inCategory.length} games"
    crumbs={[
      { label: "Home", href: "/" },
      { label: "Categories", href: "/categories/" },
    ]}
    crumbsCurrent={{
      label: data.category,
      href: `/categories/${data.slug}/`,
    }}
  >
    <svelte:fragment slot="icon">
      {#if icon}
        <span class="title-icon" aria-hidden="true"
          ><svelte:component this={icon} /></span
        >
      {/if}
    </svelte:fragment>
    {#if useThemeCards}
      <p class="intro-sub">
        {groups.length} subcategories, some games are in more than one
      </p>
    {/if}
  </PageIntro>

  {#if !useThemeCards}
    <div class="px-2">
      <nav
        class="toc"
        aria-label="On this page"
        style="--category-color: {$categoryColors[data.category]}"
      >
        <ul class="toc-sections">
          {#if themeGroups.length}<li><a href="#by-theme">By theme</a></li>{/if}
          <li><a href="#all-games">All games</a></li>
          <li><a href="#about-games">About each game</a></li>
        </ul>
        {#if themeGroups.length}
          <ul class="toc-themes">
            {#each themeGroups as group, i (group.theme)}
              <li>
                <a
                  href="#theme-{slugifySection(group.theme)}"
                  class:other={group.other}
                  style={shade(i)}
                  >{group.theme} <span class="toc-count">{group.dles.length}</span></a
                >
              </li>
            {/each}
          </ul>
        {/if}
      </nav>

      {#if themeGroups.length}
        <section
          class="by-theme"
          aria-labelledby="by-theme"
          style="--category-color: {$categoryColors[data.category]}"
        >
          <h2 id="by-theme" class="about-title">{GamesLabel} by theme</h2>
          <div class="theme-columns">
            {#each themeGroups as group, i (group.theme)}
              <section
                class="theme-group"
                class:other={group.other}
                id="theme-{slugifySection(group.theme)}"
                style={shade(i)}
              >
                <h3 class="theme-head">
                  <span>{group.theme}</span>
                  <span class="theme-count">{group.dles.length}</span>
                </h3>
                <ul class="theme-games">
                  {#each collapsible(group) && !expandedThemes.has(group.theme) ? group.dles.slice(0, COLLAPSED_COUNT) : group.dles as dle (dle.id)}
                    <li>
                      <GameIcon {dle} placeholder />
                      <a href="{base}/games/{dleSlug(dle.name)}/">{dle.name}</a>
                    </li>
                  {/each}
                </ul>
                {#if collapsible(group)}
                  <button
                    type="button"
                    class="theme-toggle"
                    aria-expanded={expandedThemes.has(group.theme)}
                    on:click={() => toggleTheme(group.theme)}
                  >
                    {expandedThemes.has(group.theme)
                      ? "Show fewer"
                      : `Show all ${group.dles.length}`}
                  </button>
                {/if}
              </section>
            {/each}
          </div>
        </section>
      {/if}

      <section aria-labelledby="all-games">
        <h2 id="all-games" class="about-title">All {gamesLabel}</h2>
        <div class="column-list dle-card">
          <DleGroup
            dleGroup={alphabetical}
            section="category-{data.slug}"
            showGameIcons
          />
        </div>
      </section>

      <section class="about" aria-labelledby="about-games">
        <h2 id="about-games" class="about-title">About each {gameLabel}</h2>
        <ul class="about-list">
          {#each alphabetical as dle (dle.id)}
            <li>
              <GameIcon {dle} size={18} />
              <a class="about-name" href="{base}/games/{dleSlug(dle.name)}/"
                >{dle.name}</a
              >
              {#if dle.description}
                <p class="about-desc">{dle.description}</p>
              {/if}
            </li>
          {/each}
        </ul>
      </section>
    </div>
  {:else}
    <div class="px-1">
      <DleGrid {cards} cardsVersion={cards.length} let:card>
        <ThemeCard
          theme={card.id}
          dles={card.data}
          description={card.description}
          untyped={card.untyped}
          themes={data.themes}
          category={data.category}
        />
      </DleGrid>
    </div>
  {/if}
</div>

{#if useThemeCards}
  <noscript>
    <div class="gridContainer dle-columns px-1">
      {#each groups as group (group.theme)}
        <ThemeCard
          theme={group.theme}
          dles={group.dles}
          description={group.description}
          untyped={Boolean(group.untyped)}
          themes={data.themes}
          category={data.category}
        />
      {/each}
    </div>
  </noscript>
{/if}

<BackToTopButton />

<style lang="postcss">
  .column-list :global(.dleList) {
    @apply m-0 p-0;
    columns: 15rem;
    column-gap: 0;
    margin-left: -1px;
  }

  /* Zebra stripes don't line up across columns, so rule the rows instead */
  .column-list :global(.dleList > li.dleContainer) {
    @apply border-b border-l border-colorNeutralSofter bg-colorCardC;
    break-inside: avoid;
  }

  .about {
    @apply mt-6 mb-5;
  }

  .about-title {
    @apply m-0 mb-2 text-lg font-bold text-colorText;
  }

  .about-list {
    @apply m-0 grid list-none gap-x-6 gap-y-3 p-0;
    grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr));
  }

  .about-list :global(.game-icon) {
    @apply mr-1.5;
    vertical-align: -0.2em;
  }

  .about-name {
    @apply font-semibold text-colorLink underline;
  }

  .about-desc {
    @apply m-0 mt-0.5 text-sm text-colorTextSoft;
  }

  .toc,
  .by-theme {
    --shade-toward: white;
  }

  :global(.dark) .toc,
  :global(.dark) .by-theme {
    --shade-toward: black;
  }

  .toc-themes a,
  .theme-group {
    --shaded: color-mix(
      in srgb,
      var(--category-color) var(--shade),
      var(--shade-toward)
    );
  }

  .toc {
    @apply mb-5 flex flex-col gap-2.5;
  }

  .toc-sections {
    @apply m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-sm font-semibold;
  }

  .toc-sections a {
    @apply text-colorLink underline underline-offset-2;
  }

  .toc-themes {
    @apply m-0 flex list-none flex-wrap gap-1.5 p-0;
  }

  .toc-themes a {
    @apply flex items-baseline gap-1.5 rounded-full border-[1.5px] border-colorBorder px-2.5 py-1
           text-sm font-semibold text-colorText no-underline;
    background-color: var(--shaded);
  }

  .toc-themes a.other {
    @apply bg-colorCardB;
  }

  .toc-themes a:hover {
    box-shadow: inset 0 0 0 999px rgb(255 255 255 / 0.3);
  }

  :global(.dark) .toc-themes a:hover {
    box-shadow: inset 0 0 0 999px rgb(255 255 255 / 0.1);
  }

  .toc a:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .toc-count {
    @apply text-xs opacity-75;
  }

  .theme-group,
  .about-title {
    scroll-margin-top: 0.75rem;
  }

  .theme-group:target {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .by-theme {
    @apply mb-3;
  }

  .theme-columns {
    columns: 14rem;
    column-gap: 0.75rem;
  }

  .theme-group {
    @apply mb-3 overflow-hidden rounded-md border-[1.5px] border-colorBorder bg-colorCardC;
    break-inside: avoid;
  }

  .theme-head {
    @apply m-0 flex items-baseline justify-between gap-2 border-b-[1.5px] border-colorBorder
           px-3 py-2 text-lg font-bold leading-tight text-colorText;
    background-color: var(--shaded);
  }

  .theme-group.other .theme-head {
    @apply bg-colorCardB;
  }

  .theme-count {
    @apply text-sm font-semibold opacity-75;
  }

  .theme-games {
    @apply m-0 list-none p-0 py-1.5;
  }

  .theme-games li {
    @apply flex items-center gap-2 py-0.5 px-3;
  }

  .theme-toggle {
    @apply w-full cursor-pointer border-0 border-t border-colorNeutralSofter bg-transparent
           px-3 py-2 text-left text-sm font-semibold text-colorLink hover:bg-colorCardB;
  }

  .theme-toggle:focus-visible {
    @apply outline outline-2 -outline-offset-2 outline-blue-500;
  }

  .theme-games a {
    @apply text-base text-colorText underline decoration-colorTextSoftest underline-offset-2
           hover:decoration-colorText;
  }

  .gridContainer {
    @apply pb-3 mt-1 mb-2;
  }
</style>
