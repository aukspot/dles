<script>
  import {
    dles,
    pageScope,
    searchAllGames,
    chooseSearchScope,
    searchShowHidden,
    hiddenDleIdsSet,
  } from "$lib/stores"

  $: scopeLabel = $pageScope
    ? ($pageScope.name ?? $pageScope.dlesLabel ?? $pageScope.label)
    : ""
  $: allCount = $searchShowHidden
    ? $dles.length
    : $dles.filter((dle) => !$hiddenDleIdsSet.has(dle.id)).length
</script>

{#if $pageScope}
  <div class="scope-toggle" role="group" aria-label="What to search">
    <button
      type="button"
      class="scope-btn"
      aria-pressed={!$searchAllGames}
      on:click={() => chooseSearchScope(false)}
    >
      {scopeLabel[0].toUpperCase() + scopeLabel.slice(1)}
      <span class="scope-count">{$pageScope.dles.length}</span>
    </button>
    <button
      type="button"
      class="scope-btn"
      aria-pressed={$searchAllGames}
      on:click={() => chooseSearchScope(true)}
    >
      All dles <span class="scope-count">{allCount}</span>
    </button>
  </div>
{/if}

<style lang="postcss">
  .scope-toggle {
    @apply flex w-full overflow-hidden rounded-md border-[1.5px] border-colorTextSofter;
  }

  .scope-btn {
    @apply flex flex-1 items-center justify-center gap-1.5 bg-colorCardC px-2 py-1.5 text-sm
           font-medium text-colorText transition-colors hover:bg-hover active:bg-pressed;
    min-height: 2.25rem;
  }

  .scope-btn + .scope-btn {
    @apply border-l border-colorTextSofter;
  }

  .scope-btn[aria-pressed="true"] {
    @apply bg-colorText text-colorBackground hover:bg-colorText;
  }

  .scope-btn:focus-visible {
    @apply outline outline-2 -outline-offset-2 outline-blue-500;
  }

  .scope-count {
    @apply text-xs font-normal opacity-70;
  }
</style>
