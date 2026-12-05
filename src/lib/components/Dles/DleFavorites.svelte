<script>
  import { favorites, pageScope } from "$lib/stores"
  import PageIntro from "../PageIntro.svelte"
  import FavoritesList from "./FavoritesList.svelte"
  import FavoritesInsights from "./FavoritesInsights.svelte"
  import SearchModal from "./SearchModal.svelte"
  import IconPlus from "../Icons/IconPlus.svelte"
  import { onMount, onDestroy } from "svelte"

  let mounted = false
  let showSearchModal = false
  let addAnchor = null
  let listEl = null
  let highlightCategories = null

  onMount(() => {
    mounted = true
  })

  $: $pageScope = { label: "your favorites", dles: $favorites }
  onDestroy(() => ($pageScope = null))
</script>

<PageIntro title="Your favorites">
  <svelte:fragment slot="actions">
    {#if mounted}
      <button
        type="button"
        class="card-btn add-btn"
        on:click={(e) => {
          addAnchor = e.currentTarget
          showSearchModal = true
        }}
        title="Add a game to favorites"
      >
        <IconPlus /> Add
      </button>
    {/if}
  </svelte:fragment>
</PageIntro>

{#if showSearchModal}
  <SearchModal
    onClose={() => (showSearchModal = false)}
    zIndex={1100}
    anchorEl={addAnchor}
    alignEl={listEl}
  />
{/if}

<div class="favorites-layout">
  <div class="favorites-container" bind:this={listEl}>
    {#if !mounted}
      <div class="loading-container js-only">
        <span class="loading-text">LOADING</span>
      </div>
      <noscript>
        <p class="noscript-note">
          Favorites are stored in your browser, so this page needs JavaScript to
          show them.
        </p>
      </noscript>
    {:else}
      <FavoritesList
        section="favorites-page"
        showCategory={false}
        showGameIcons
        viewMode="grid"
        {highlightCategories}
      />
    {/if}
  </div>
  {#if mounted && $favorites.length > 0}
    <aside class="favorites-side" aria-label="Favorites overview">
      <FavoritesInsights bind:highlightCategories />
    </aside>
  {/if}
</div>

<style lang="postcss">
  .add-btn {
    @apply text-sm;
  }

  .add-btn :global(svg) {
    @apply h-4 w-4 shrink-0;
  }

  .favorites-layout {
    @apply flex flex-col gap-4 px-0 pb-4;
  }

  .favorites-container {
    @apply w-full;
  }

  .favorites-side {
    @apply w-full;
  }

  @media (min-width: 64em) {
    .favorites-layout {
      @apply grid items-start gap-6 pr-2;
      grid-template-columns: minmax(0, 1fr) min(28rem, 40%);
    }
  }

  .noscript-note {
    @apply text-center text-sm text-colorTextSoft px-4;
  }

  .loading-container {
    @apply flex justify-center py-12;
  }

  .loading-text {
    @apply text-sm font-mono text-colorTextSoft tracking-widest;
  }
</style>
