<script>
  import {
    filteredDles,
    hiddenDleIds,
    showHiddenDlesModal,
    categories,
  } from "$lib/stores"
  import PageIntro from "$lib/components/PageIntro.svelte"
  import SortableDleList from "$lib/components/Dles/SortableDleList.svelte"
  import ListFilter from "$lib/components/Dles/ListFilter.svelte"

  let sort = "name"
  let forward = true
  let category = ""

  export const snapshot = {
    capture: () => ({ sort, forward, category }),
    restore: (value) => ({ sort, forward, category } = value),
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
  $: shown = category
    ? visible.filter((dle) => dle.category === category)
    : visible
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
  </PageIntro>

  <SortableDleList dles={shown} bind:sort bind:forward>
    <ListFilter
      slot="controls"
      id="category-select"
      label="Category"
      bind:value={category}
      allLabel="All categories ({visible.length})"
      resetLabel="Show all categories"
      groups={[{ label: "Categories", options: categoryOptions }]}
    />
  </SortableDleList>
</div>

<style lang="postcss">
  .all-dles-page :global(.title-line) {
    align-items: baseline;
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
