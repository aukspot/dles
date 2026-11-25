<script>
  import { archivedDles, pageScope } from "$lib/stores"
  import { onDestroy } from "svelte"
  import PageIntro from "$lib/components/PageIntro.svelte"
  import SortableDleList from "$lib/components/Dles/SortableDleList.svelte"
  import ListFilter from "$lib/components/Dles/ListFilter.svelte"

  const FALLBACK_CATEGORY = "Miscellaneous"

  let sort = "name"
  let forward = true
  let category = ""

  export const snapshot = {
    capture: () => ({ sort, forward, category }),
    restore: (value) => ({ sort, forward, category } = value),
  }

  $: archived = $archivedDles.map((dle) => ({
    ...dle,
    category: dle.category ?? FALLBACK_CATEGORY,
    added:
      dle.added ?? dle.history?.find((e) => e.event === "added")?.date ?? null,
  }))

  $: categoryOptions = [...new Set(archived.map((dle) => dle.category))]
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({
      value: name,
      label: `${name} (${archived.filter((dle) => dle.category === name).length})`,
    }))
  $: shown = category
    ? archived.filter((dle) => dle.category === category)
    : archived

  $: $pageScope = {
    label: "archived games",
    dlesLabel: "archived dles",
    dles: $archivedDles,
    random: false,
  }
  onDestroy(() => ($pageScope = null))
</script>

<svelte:head>
  <title>Archived games - The Dles</title>
  <meta
    name="description"
    content="Dles that no longer update daily, but can still be played."
  />
</svelte:head>

<div class="archived-page w-full mx-auto">
  <PageIntro title="Archived" hideToolbarOnMobile>
    <span class="count" slot="actions">{archived.length} total</span>
    <p class="intro-sub">
      These dles no longer update daily, but can still be played
    </p>
  </PageIntro>

  <SortableDleList dles={shown} bind:sort bind:forward>
    <ListFilter
      slot="controls"
      id="category-select"
      label="Category"
      bind:value={category}
      allLabel="All categories ({archived.length})"
      resetLabel="Show all categories"
      groups={[{ label: "Categories", options: categoryOptions }]}
    />
  </SortableDleList>
</div>

<style lang="postcss">
  .archived-page :global(.title-line) {
    align-items: baseline;
  }

  .count {
    @apply text-sm text-colorTextSoft;
  }
</style>
