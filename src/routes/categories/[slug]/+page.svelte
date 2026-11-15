<script>
  import {
    filteredDles,
    hiddenDleIds,
    pageScope,
    categoryColors,
    newDles,
    playedDleIdsSet,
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
  import DleNameLink from "$lib/components/Dles/DleNameLink.svelte"
  import BackToTopButton from "$lib/components/Buttons/BackToTopButton.svelte"
  import IconNew from "$lib/components/Icons/IconNew.svelte"
  import IconCheckBold from "$lib/components/Icons/IconCheckBold.svelte"
  import HeaderIcon from "$lib/components/Header/HeaderIcon.svelte"

  export let data

  $: icon = categoryIcons[data.category]

  $: inCategory = $filteredDles.filter(
    (dle) => dle.category === data.category && !$hiddenDleIds.includes(dle.id),
  )

  $: groups = data.themes ? groupByTheme(inCategory, data.themes) : []
  $: alphabetical = [...inCategory].sort((a, b) => a.name.localeCompare(b.name))
  $: newUrls = new Set($newDles.map((d) => d.url))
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
    capture: () => ({
      expanded: [...expandedThemes],
      collapsed: [...collapsedSections],
      y: scrollY,
    }),
    restore: async ({ expanded, collapsed = [], y }) => {
      if (!expanded.length && !collapsed.length) return
      expandedThemes = new Set(expanded)
      collapsedSections = new Set(collapsed)
      await tick()
      scrollTo(0, y)
    },
  }
  // Every visit starts expanded; the snapshot below keeps collapses across back/forward
  let collapsedSections = new Set()
  function setSection(id, collapsed) {
    collapsed ? collapsedSections.add(id) : collapsedSections.delete(id)
    collapsedSections = collapsedSections
  }
  const toggleSection = (id) => setSection(id, !collapsedSections.has(id))
  // SvelteKit reuses this component between categories, so start each one fresh
  let sectionsSlug
  $: if (data.slug !== sectionsSlug) {
    sectionsSlug = data.slug
    collapsedSections = new Set()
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
          {#if themeGroups.length}<li>
              <a href="#by-theme" on:click={() => setSection("by-theme", false)}
                >By theme</a
              >
            </li>{/if}
          <li>
            <a href="#by-name" on:click={() => setSection("by-name", false)}
              >By name</a
            >
          </li>
          <li>
            <a
              href="#about-games"
              on:click={() => setSection("about-games", false)}
              >About each game</a
            >
          </li>
        </ul>
        {#if themeGroups.length}
          <ul class="toc-themes">
            {#each themeGroups as group, i (group.theme)}
              <li>
                <a
                  href="#theme-{slugifySection(group.theme)}"
                  on:click={() => setSection("by-theme", false)}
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
          <h2 id="by-theme" class="about-title">
            <button
              type="button"
              class="section-toggle"
              aria-expanded={!collapsedSections.has("by-theme")}
              on:click={() => toggleSection("by-theme")}
            >
              {GamesLabel} by theme
              <span
                class="chevron"
                class:collapsed={collapsedSections.has("by-theme")}
                aria-hidden="true"
                ><HeaderIcon name="chevronDown" size={16} /></span
              >
            </button>
          </h2>
          {#if !collapsedSections.has("by-theme")}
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
                        <DleNameLink
                          {dle}
                          section="category-{data.slug}"
                        />
                        {#if $playedDleIdsSet.has(dle.id)}<span
                            class="played-check"
                            role="img"
                            aria-label="Played"
                            title="Played"><IconCheckBold /></span
                          >{:else if newUrls.has(dle.url)}<IconNew />{/if}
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
          {/if}
        </section>
      {/if}

      <section aria-labelledby="by-name">
        <h2 id="by-name" class="about-title">
          <button
            type="button"
            class="section-toggle"
            aria-expanded={!collapsedSections.has("by-name")}
            on:click={() => toggleSection("by-name")}
          >
            {GamesLabel} by name
            <span
              class="chevron"
              class:collapsed={collapsedSections.has("by-name")}
              aria-hidden="true"
              ><HeaderIcon name="chevronDown" size={16} /></span
            >
          </button>
        </h2>
        {#if !collapsedSections.has("by-name")}
          <div class="column-list dle-card">
            <DleGroup
              dleGroup={alphabetical}
              section="category-{data.slug}"
              showGameIcons
            />
          </div>
        {/if}
      </section>

      <section class="about" aria-labelledby="about-games">
        <h2 id="about-games" class="about-title">
          <button
            type="button"
            class="section-toggle"
            aria-expanded={!collapsedSections.has("about-games")}
            on:click={() => toggleSection("about-games")}
          >
            About each {gameLabel}
            <span
              class="chevron"
              class:collapsed={collapsedSections.has("about-games")}
              aria-hidden="true"
              ><HeaderIcon name="chevronDown" size={16} /></span
            >
          </button>
        </h2>
        {#if !collapsedSections.has("about-games")}
          <ul class="about-list">
            {#each alphabetical as dle (dle.id)}
              <li>
                <GameIcon {dle} size={18} />
                <a class="about-name" href="{base}/games/{dleSlug(dle.name)}/"
                  >{dle.name}</a
                >
                {#if $playedDleIdsSet.has(dle.id)}<span
                    class="played-check"
                    role="img"
                    aria-label="Played"
                    title="Played"><IconCheckBold /></span
                  >{:else if newUrls.has(dle.url)}<span class="about-new"
                    ><IconNew /></span
                  >{/if}
                {#if dle.description}
                  <p class="about-desc">{dle.description}</p>
                {/if}
              </li>
            {/each}
          </ul>
        {/if}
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

  .section-toggle {
    @apply -mx-1 flex cursor-pointer items-center gap-1.5 rounded border-0 bg-transparent px-1
           text-left font-bold text-colorText;
    font-size: inherit;
  }

  .section-toggle:focus-visible {
    @apply outline outline-2 outline-blue-500;
  }

  .section-toggle .chevron {
    @apply flex text-colorTextSoft transition-transform;
  }

  .section-toggle:hover .chevron {
    @apply text-colorText;
  }

  .chevron.collapsed {
    transform: rotate(-90deg);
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

  .about-new :global(svg) {
    @apply ml-1;
    vertical-align: -0.15em;
  }

  .played-check {
    @apply ml-1 inline-block text-green-700 dark:text-green-400;
  }

  .played-check :global(svg) {
    width: 0.8rem;
    height: 0.8rem;
    vertical-align: baseline;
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

  .theme-games :global(.name-link) {
    @apply text-base text-colorText underline decoration-colorTextSoftest underline-offset-2
           hover:decoration-colorText;
  }

  .gridContainer {
    @apply pb-3 mt-1 mb-2;
  }
</style>
