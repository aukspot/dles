<script>
  import { pageScope, searchAllGames } from "$lib/stores"
  import ModalPanel from "./ModalPanel.svelte"
  import SearchInput from "./SearchInput.svelte"
  import SearchResults from "./SearchResults.svelte"
  import SearchScopeToggle from "./SearchScopeToggle.svelte"

  export let onClose

  let searchQuery = ""

  $: placeholder =
    $pageScope && !$searchAllGames ? `Search ${$pageScope.name ?? $pageScope.dlesLabel ?? $pageScope.label}...` : "Search all dles..."
</script>

<ModalPanel
  title="Search"
  {onClose}
  maxWidth="24rem"
  align="top"
  fullscreenMobile
>
  <div class="search-content">
    {#if $pageScope}
      <div class="scope"><SearchScopeToggle /></div>
    {/if}
    <div class="search-header">
      <SearchInput bind:value={searchQuery} {placeholder} autoFocus />
    </div>
    <SearchResults query={searchQuery} />
  </div>
</ModalPanel>

<style lang="postcss">
  .search-content {
    @apply mx-auto flex w-full flex-col items-center;
    max-width: 300px;
    --results-max-height: 300px;
  }

  .scope,
  .search-header {
    @apply mb-3 w-full;
  }

  @media (min-width: 768px) {
    .search-content {
      --results-max-height: calc(8 * 49.5px + 2px);
    }
  }

  @media (max-width: 767.98px) {
    .search-content {
      @apply min-h-0 flex-1;
      max-width: none;
      --results-max-height: none;
    }
  }
</style>
