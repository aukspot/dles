<script>
  import {
    filteredDles,
    hiddenDleIds,
    pageScope,
    categoryColors,
  } from "$lib/stores"
  import { onDestroy } from "svelte"
  import PageIntro from "$lib/components/PageIntro.svelte"
  import {
    groupByTheme,
    groupByTagged,
    mechanicThemes,
    themeLayouts,
  } from "$lib/js/themes"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import SortableDleList from "$lib/components/Dles/SortableDleList.svelte"
  import CategoryMenu from "$lib/components/CategoryMenu.svelte"
  import ListFilter from "$lib/components/Dles/ListFilter.svelte"

  export let data

  $: icon = categoryIcons[data.category]

  $: inCategory = $filteredDles.filter(
    (dle) => dle.category === data.category && !$hiddenDleIds.includes(dle.id),
  )

  let sort = "name"
  let forward = true
  let theme = ""

  export const snapshot = {
    capture: () => ({ sort, forward, theme }),
    restore: (value) => ({ sort, forward, theme } = value),
  }

  let themeSlug
  $: if (data.slug !== themeSlug) {
    themeSlug = data.slug
    theme = ""
  }

  $: layout = themeLayouts[data.category] ?? { show: "split" }
  $: themeGroups = data.themes
    ? groupByTheme(inCategory, data.themes).map((group) => ({
        ...group,
        other: Boolean(group.untyped),
      }))
    : groupByTagged(inCategory, {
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

  $: selectedGroup = theme && themeGroups.find((g) => g.theme === theme)
  $: shown = selectedGroup ? selectedGroup.dles : inCategory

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
  $: $pageScope = {
    label: gamesLabel,
    dlesLabel: gamesLabel.replace(/games$/, "dles"),
    dles: inCategory,
  }
  onDestroy(() => ($pageScope = null))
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
  </PageIntro>

  <SortableDleList dles={shown} bind:sort bind:forward>
    <svelte:fragment slot="controls">
      {#if themeGroups.length}
        <ListFilter
          id="theme-select"
          label="Theme"
          bind:value={theme}
          allLabel="All themes ({inCategory.length})"
          resetLabel="Show all themes"
          groups={themeRows.map((row) => ({
            label: row.label,
            options: row.groups.map((group) => ({
              value: group.theme,
              label: `${group.theme} (${group.dles.length})`,
            })),
          }))}
        />
      {/if}
    </svelte:fragment>
    <svelte:fragment slot="above-list">
      {#if selectedGroup?.description}
        <p class="theme-desc">{selectedGroup.description}</p>
      {/if}
    </svelte:fragment>
  </SortableDleList>
</div>

<style lang="postcss">
  .theme-desc {
    @apply m-0 mb-3 text-sm text-colorTextSoft;
  }
</style>
