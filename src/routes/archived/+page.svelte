<script>
  import { archivedDles, pageScope } from "$lib/stores"
  import { onDestroy } from "svelte"
  import PageIntro from "$lib/components/PageIntro.svelte"
  import SortableDleList from "$lib/components/Dles/SortableDleList.svelte"
  import ListFilter from "$lib/components/Dles/ListFilter.svelte"
  import PuzzlePickerModal from "$lib/components/Dles/PuzzlePickerModal.svelte"
  import { ARCHIVE_PUZZLES } from "$lib/js/archivePuzzles"

  const FALLBACK_CATEGORY = "Miscellaneous"

  let pickerDle = null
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

  const puzzleCount = (picker) =>
    picker.sets
      ? picker.sets.reduce((n, set) => n + set.puzzles.length, 0)
      : picker.puzzles.length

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
    <svelte:fragment slot="row-actions" let:dle>
      {@const picker = ARCHIVE_PUZZLES[dle.id]}
      {#if picker}
        <button class="action" on:click={() => (pickerDle = dle)}>
          Browse {puzzleCount(picker)} puzzles
        </button>
      {:else}
        <a
          class="action"
          href={dle.archive_url ?? dle.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Play the archive
        </a>
      {/if}
    </svelte:fragment>
    <svelte:fragment slot="row-extra" let:dle>
      {#if dle.notes && !ARCHIVE_PUZZLES[dle.id]}
        <p class="notes">{dle.notes}</p>
      {/if}
    </svelte:fragment>
  </SortableDleList>
</div>

{#if pickerDle}
  <PuzzlePickerModal
    dleId={pickerDle.id}
    title={pickerDle.name}
    description={pickerDle.description}
    puzzles={ARCHIVE_PUZZLES[pickerDle.id].puzzles}
    sets={ARCHIVE_PUZZLES[pickerDle.id].sets}
    calendar={ARCHIVE_PUZZLES[pickerDle.id].calendar}
    onClose={() => (pickerDle = null)}
  />
{/if}

<style lang="postcss">
  .archived-page :global(.title-line) {
    align-items: baseline;
  }

  .count {
    @apply text-sm text-colorTextSoft;
  }

  .action {
    @apply inline-block cursor-pointer rounded-md border-[1.5px] border-colorTextSofter
           bg-colorCardC px-2.5 py-1 text-sm font-semibold text-colorText no-underline
           transition-colors hover:border-colorText hover:bg-hover hover:text-colorText
           active:bg-pressed;
  }

  .action:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .notes {
    @apply m-0 mt-1.5 text-xs leading-snug text-colorTextSofter;
  }
</style>
