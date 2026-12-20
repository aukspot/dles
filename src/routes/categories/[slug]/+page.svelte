<script>
  import {
    filteredDles,
    hiddenDleIds,
    pageScope,
    categoryColors,
  } from "$lib/stores"
  import { onDestroy } from "svelte"
  import PageIntro from "$lib/components/PageIntro.svelte"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import SortableDleList from "$lib/components/Dles/SortableDleList.svelte"
  import CategoryMenu from "$lib/components/CategoryMenu.svelte"
  import ThemeFilter from "$lib/components/Dles/ThemeFilter.svelte"
  import { buildThemeGroups } from "$lib/js/themes"
  import { categoryScopeLabels } from "$lib/js/categoryPages"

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

  $: themeGroups = buildThemeGroups(inCategory, data.category)
  $: selectedGroup = theme && themeGroups.groups.find((g) => g.theme === theme)
  $: shown = selectedGroup ? selectedGroup.dles : inCategory

  $: $pageScope = {
    ...categoryScopeLabels(data.category, selectedGroup || null),
    dles: shown,
    memoryKey: "browse",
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
    <p class="intro-sub">
      Browse all daily games in the {data.category} category! Try filtering by theme.
    </p>
  </PageIntro>

  <SortableDleList dles={shown} bind:sort bind:forward>
    <svelte:fragment slot="controls">
      <ThemeFilter {themeGroups} total={inCategory.length} bind:theme />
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
