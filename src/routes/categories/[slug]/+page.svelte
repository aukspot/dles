<script>
  import {
    filteredDles,
    hiddenDleIds,
    pageScope,
    categoryColors,
    newDles,
    playedDleIdsSet,
    favoriteIds,
  } from "$lib/stores"
  import { onDestroy, tick } from "svelte"
  import { base } from "$app/paths"
  import { dleSlug } from "$lib/js/utilities.js"
  import PageIntro from "$lib/components/PageIntro.svelte"
  import {
    groupByTheme,
    groupByTagged,
    mechanicThemes,
    themeLayouts,
  } from "$lib/js/themes"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import DleGrid from "$lib/components/Dles/DleGrid.svelte"
  import ThemeCard from "$lib/components/Dles/ThemeCard.svelte"
  import DleGroup from "$lib/components/Dles/DleGroup.svelte"
  import ThemeGameList from "$lib/components/Dles/ThemeGameList.svelte"
  import ThemeLabel from "$lib/components/Dles/ThemeLabel.svelte"
  import { themeIcons } from "$lib/js/themeIcons"
  import GameIcon from "$lib/components/Dles/GameIcon.svelte"
  import BackToTopButton from "$lib/components/Buttons/BackToTopButton.svelte"
  import IconNew from "$lib/components/Icons/IconNew.svelte"
  import IconCheckBold from "$lib/components/Icons/IconCheckBold.svelte"
  import IconFavoriteFilled from "$lib/components/Icons/IconFavoriteFilled.svelte"
  import HeaderIcon from "$lib/components/Header/HeaderIcon.svelte"
  import CategoryMenu from "$lib/components/CategoryMenu.svelte"

  export let data

  $: icon = categoryIcons[data.category]

  $: inCategory = $filteredDles.filter(
    (dle) => dle.category === data.category && !$hiddenDleIds.includes(dle.id),
  )

  $: groups = data.themes ? groupByTheme(inCategory, data.themes) : []
  $: alphabetical = [...inCategory].sort((a, b) => a.name.localeCompare(b.name))
  $: newUrls = new Set($newDles.map((d) => d.url))
  $: favorited = new Set($favoriteIds)
  const themeCardLayout = false
  const showByName = false
  const SHADES = ["100%", "72%", "50%"]
  const shade = (i) => `--shade: ${SHADES[i % SHADES.length]}`
  let openTheme = null
  $: section = `category-${data.slug}`

  // Only categories with their own theme icons get them, not just "Other"
  $: hasThemeIcons = themeGroups.some((g) => !g.other && themeIcons[g.theme])
  $: iconFor = (theme) => (hasThemeIcons ? themeIcons[theme] : null)

  const toggleTheme = (theme) =>
    (openTheme = openTheme === theme ? null : theme)
  // SvelteKit restores snapshots after it restores scroll, before the open
  // theme card was back, so the scroll position is reapplied here
  export const snapshot = {
    capture: () => ({
      openTheme,
      collapsed: [...collapsedSections],
      y: scrollY,
    }),
    restore: async ({ openTheme: theme = null, collapsed = [], y }) => {
      if (!theme && !collapsed.length) return
      openTheme = theme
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
    openTheme = null
  }

  $: useThemeCards = themeCardLayout && data.themes
  $: layout = themeLayouts[data.category] ?? { show: "split" }
  $: themeGroups = data.themes
    ? groups.map((group) => ({ ...group, other: Boolean(group.untyped) }))
    : groupByTagged(alphabetical, {
        include:
          layout.show === "topics"
            ? (theme) => !mechanicThemes.has(theme)
            : undefined,
        first: layout.first,
      })

  // "Other" (games with no themes at all) goes at the end of the last row
  $: themeRows = (() => {
    if (layout.show !== "split") {
      return [{ id: "themes", label: "Themes", groups: themeGroups }]
    }
    const tagged = themeGroups.filter((g) => !g.other)
    const rows = [
      {
        id: "topics",
        label: "Topics",
        groups: tagged.filter((g) => !mechanicThemes.has(g.theme)),
      },
      {
        id: "how-you-play",
        label: "How you play",
        groups: tagged.filter((g) => mechanicThemes.has(g.theme)),
      },
    ].filter((row) => row.groups.length)
    const other = themeGroups.find((g) => g.other)
    if (other && rows.length) rows.at(-1).groups.push(other)
    return rows
  })()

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
    <svelte:fragment slot="title">
      <CategoryMenu category={data.category} />
    </svelte:fragment>
    {#if useThemeCards}
      <p class="intro-sub">
        {groups.length} subcategories, some games are in more than one
      </p>
    {/if}
  </PageIntro>

  {#if !useThemeCards}
    <div class="px-2">
      {#if themeGroups.length}
        <div
          class="themes"
          style="--category-color: {$categoryColors[data.category]}"
        >
          {#each themeRows as row (row.id)}
            <h2 id={row.id} class="about-title">{row.label}</h2>
            <ul class="theme-chips" aria-labelledby={row.id}>
              {#each row.groups as group, i (group.theme)}
                <li>
                  <button
                    type="button"
                    class:other={group.other}
                    style={shade(i)}
                    aria-expanded={openTheme === group.theme}
                    aria-controls="theme-card"
                    on:click={() => toggleTheme(group.theme)}
                    ><ThemeLabel
                      theme={group.theme}
                      icon={iconFor(group.theme)}
                    />
                    <span class="chip-count">{group.dles.length}</span></button
                  >
                </li>
              {/each}
            </ul>
            {#each row.groups as group, i (group.theme)}
              {#if openTheme === group.theme}
                <section
                  class="theme-group"
                  class:other={group.other}
                  id="theme-card"
                  aria-label={group.theme}
                  style={shade(i)}
                >
                  <h3 class="theme-head">
                    <ThemeLabel
                      theme={group.theme}
                      icon={iconFor(group.theme)}
                    />
                    <span class="theme-count">{group.dles.length}</span>
                    <button
                      type="button"
                      class="theme-close"
                      title="Close"
                      aria-label="Close {group.theme}"
                      on:click={() => (openTheme = null)}
                      ><HeaderIcon name="close" size={16} /></button
                    >
                  </h3>
                  <ThemeGameList dles={group.dles} {section} {newUrls} />
                </section>
              {/if}
            {/each}
          {/each}
        </div>
      {/if}

      {#if showByName}<section aria-labelledby="by-name">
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
        </section>{/if}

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
                {#if dle.screenshot}
                  <a
                    class="about-shot"
                    href="{base}/games/{dleSlug(dle.name)}/"
                    tabindex="-1"
                    aria-hidden="true"
                  >
                    <img src={dle.screenshot} alt="" loading="lazy" />
                  </a>
                {/if}
                <GameIcon {dle} size={18} />
                <a class="about-name" href="{base}/games/{dleSlug(dle.name)}/"
                  >{dle.name}</a
                >
                {#if favorited.has(dle.id)}<span
                    class="favorite-mark"
                    role="img"
                    aria-label="Favorite"
                    title="In your favorites"><IconFavoriteFilled /></span
                  >{/if}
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

  /* The heart path ends 3.5 units above the bottom of its 24-unit box, so
     drop it by that much to sit the heart itself on the text baseline */
  .favorite-mark {
    @apply ml-1 inline-block text-colorTextSofter;
    --size: 1.15rem;
    vertical-align: calc(var(--size) * -3.5 / 24);
  }

  .favorite-mark :global(svg) {
    width: var(--size);
    height: var(--size);
  }

  .played-check {
    @apply ml-1 inline-block text-green-700 dark:text-green-400;
  }

  .played-check :global(svg) {
    width: 0.8rem;
    height: 0.8rem;
    vertical-align: baseline;
  }

  .about-list > li {
    display: flow-root;
  }

  .about-shot {
    @apply float-right ml-3 mb-1 block w-24 overflow-hidden rounded border border-colorTextSoftest;
    aspect-ratio: 4 / 3;
  }

  .about-shot img {
    @apply block h-full w-full object-cover object-top;
  }

  .about-desc {
    @apply m-0 mt-0.5 text-sm text-colorTextSoft;
  }

  /* Game lists hold popups, so their containers can't clip; inner corners
     are rounded to fit the 1.5px border instead */
  .themes {
    --inner-r: calc(0.375rem - 1.5px);
    --shade-toward: white;
    @apply mb-5 flex flex-col gap-3;
  }

  .themes .about-title {
    @apply -mb-1;
  }

  .themes .about-title:not(:first-child) {
    @apply mt-2;
  }

  :global(.dark) .themes {
    --shade-toward: black;
  }

  .theme-chips button,
  .theme-group {
    --shaded: color-mix(
      in srgb,
      var(--category-color) var(--shade),
      var(--shade-toward)
    );
  }

  .theme-chips {
    @apply m-0 flex list-none flex-wrap gap-1.5 p-0;
  }

  .theme-chips button {
    @apply flex cursor-pointer items-center gap-1.5 rounded-md border-[1.5px] border-colorBorder
           px-2.5 py-1 text-sm font-semibold text-colorText;
    background-color: var(--shaded);
  }

  .theme-chips button.other {
    @apply bg-colorCardB;
  }

  .theme-chips button:hover {
    box-shadow: inset 0 0 0 999px rgb(255 255 255 / 0.3);
  }

  :global(.dark) .theme-chips button:hover {
    box-shadow: inset 0 0 0 999px rgb(255 255 255 / 0.1);
  }

  .theme-chips button[aria-expanded="true"] {
    @apply outline outline-2 outline-offset-1 outline-colorText;
  }

  .theme-chips button:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .chip-count {
    @apply text-xs opacity-75;
  }

  .about-title {
    scroll-margin-top: 0.75rem;
  }

  .theme-group {
    @apply rounded-md border-[1.5px] border-colorBorder bg-colorCardC;
  }

  .theme-head {
    border-radius: var(--inner-r) var(--inner-r) 0 0;
    @apply m-0 flex items-center gap-2 border-b-[1.5px] border-colorBorder py-1 pl-3 pr-1
           text-lg font-bold leading-tight text-colorText;
    background-color: var(--shaded);
  }

  .theme-group.other .theme-head {
    @apply bg-colorCardB;
  }

  .theme-count {
    @apply flex-1 text-sm font-semibold opacity-75;
  }

  .theme-close {
    @apply flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border-0
           bg-transparent p-0 text-colorText hover:bg-hover active:bg-pressed;
  }

  .theme-close:focus-visible {
    @apply outline outline-2 -outline-offset-2 outline-blue-500;
  }

  .gridContainer {
    @apply pb-3 mt-1 mb-2;
  }
</style>
