<script>
  import {
    filteredDles,
    hiddenDleIds,
    showHiddenDlesModal,
    categories,
    pageScope,
  } from "$lib/stores"
  import { onDestroy } from "svelte"
  import PageIntro from "$lib/components/PageIntro.svelte"
  import SortableDleList from "$lib/components/Dles/SortableDleList.svelte"
  import ListFilter from "$lib/components/Dles/ListFilter.svelte"
  import ThemeFilter from "$lib/components/Dles/ThemeFilter.svelte"
  import { buildThemeGroups } from "$lib/js/themes"
  import { categoryScopeLabels } from "$lib/js/categoryPages"

  let sort = "name"
  let forward = true
  let category = ""
  let theme = ""

  export const snapshot = {
    capture: () => ({ sort, forward, category, theme }),
    restore: (value) => ({ sort, forward, category, theme = "" } = value),
  }

  $: visible = $filteredDles.filter((dle) => !$hiddenDleIds.includes(dle.id))
  $: hiddenCount = $filteredDles.length - visible.length
  $: categoryOptions = [...$categories]
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({
      name,
      count: visible.filter((dle) => dle.category === name).length,
    }))
    .filter(({ count }) => count)
    .map(({ name, count }) => ({ value: name, label: `${name} (${count})` }))
  $: inCategory = category
    ? visible.filter((dle) => dle.category === category)
    : visible
  $: themeGroups = category ? buildThemeGroups(inCategory, category) : null
  $: if (!category) theme = ""
  $: selectedGroup = theme && themeGroups?.groups.find((g) => g.theme === theme)
  $: shown = selectedGroup ? selectedGroup.dles : inCategory

  $: $pageScope = category
    ? {
        ...categoryScopeLabels(category, selectedGroup || null),
        dles: shown,
        memoryKey: "browse",
      }
    : null
  onDestroy(() => ($pageScope = null))
</script>

<svelte:head>
  <title>All dles - The Dles</title>
  <meta
    name="description"
    content="Browse 800+ free daily games with screenshots, descriptions, filters, and more."
  />
  <link rel="canonical" href="https://dles.aukspot.com/all-dles/" />
</svelte:head>

<div class="all-dles-page w-full mx-auto">
  <PageIntro title="All dles">
    <span class="count" slot="actions">
      <span class="visible-count">{visible.length} total</span>{#if hiddenCount}
        (<button
          type="button"
          class="hidden-link"
          title="View hidden games"
          aria-haspopup="dialog"
          on:click={() => ($showHiddenDlesModal = true)}
          >{hiddenCount} hidden</button
        >){/if}</span
    >
    <p class="intro-sub">
      Browse all daily games! You can sort and filter them by category and
      theme.
    </p>
  </PageIntro>

  <SortableDleList dles={shown} bind:sort bind:forward>
    <div slot="controls" class="filters" class:stacked={Boolean(category)}>
      <ListFilter
        id="category-select"
        label="Category"
        bind:value={category}
        allLabel="All categories ({visible.length})"
        resetLabel="Show all categories"
        groups={[{ label: "Categories", options: categoryOptions }]}
      />
      {#if themeGroups}
        <ThemeFilter
          {themeGroups}
          total={inCategory.length}
          bind:theme
          reserveReset
        />
      {/if}
    </div>
    <svelte:fragment slot="above-list">
      {#if selectedGroup?.description}
        <p class="theme-desc">{selectedGroup.description}</p>
      {/if}
    </svelte:fragment>
  </SortableDleList>
</div>

<style lang="postcss">
  .all-dles-page :global(.title-line) {
    align-items: baseline;
  }

  .theme-desc {
    @apply m-0 mb-3 text-sm text-colorTextSoft;
  }

  .filters {
    display: contents;
  }

  @media (max-width: 47.99em) {
    .filters {
      @apply flex min-w-0;
    }

    .filters.stacked {
      @apply flex-col items-end gap-y-2;
    }

    .all-dles-page :global(.list-bar:has(.filters.stacked)) {
      align-items: flex-start;
    }
  }

  .count {
    @apply text-sm text-colorTextSoft;
  }

  .visible-count {
    @apply mr-1;
  }

  .hidden-link {
    @apply cursor-pointer border-none bg-transparent p-0 text-colorLink underline;
    font-size: inherit;
  }

  .hidden-link:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }
</style>
