<script>
  import { favorites, pageScope, favoritesZen } from "$lib/stores"
  import { getLocalStorage } from "$lib/js/localStorage.js"
  import PageIntro from "../PageIntro.svelte"
  import FavoritesList from "./FavoritesList.svelte"
  import CustomLinks from "./CustomLinks.svelte"
  import FavoritesInsights from "./FavoritesInsights.svelte"
  import PlayHistory from "./PlayHistory.svelte"
  import SearchModal from "./SearchModal.svelte"
  import IconPlus from "../Icons/IconPlus.svelte"
  import { onMount, onDestroy } from "svelte"

  let mounted = false
  let showSearchModal = false
  let addAnchor = null
  let listEl = null

  onMount(() => {
    $favoritesZen = getLocalStorage("favoritesZen") === "true"
    mounted = true
  })

  $: $pageScope = {
    label: "your favorites",
    dles: $favorites,
    memoryKey: "favorites",
  }
  onDestroy(() => ($pageScope = null))
</script>

{#if !$favoritesZen}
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
          title="Add a game to your favorites"
        >
          <IconPlus /> Add
        </button>
      {/if}
    </svelte:fragment>
  </PageIntro>
{/if}

{#if showSearchModal}
  <SearchModal
    onClose={() => (showSearchModal = false)}
    zIndex={1100}
    anchorEl={addAnchor}
    alignEl={listEl}
  />
{/if}

<div class="favorites-layout" class:zen={$favoritesZen}>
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
      />
      <CustomLinks zen={$favoritesZen} />
    {/if}
  </div>
  {#if mounted && !$favoritesZen}
    <aside class="favorites-side" aria-label="Favorites overview">
      <PlayHistory />
      {#if $favorites.length > 0}
        <FavoritesInsights />
      {/if}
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
    @apply flex w-full flex-col gap-3;
  }

  @media (min-width: 64em) {
    .favorites-layout {
      @apply grid items-start gap-6 pr-2;
      grid-template-columns: minmax(0, 1fr) min(28rem, 40%);
    }
  }

  :global(main > div:has(> .favorites-layout.zen)) {
    @apply flex flex-1 flex-col;
  }

  :global(main:has(> div > .favorites-layout.zen)) {
    min-height: calc(
      100dvh - var(--header-height, 0px) - var(--bottom-ad-offset, 0px)
    );
  }

  .favorites-layout.zen {
    @apply flex w-full flex-1 flex-col pb-0;
    --zen-width: 52rem;
  }

  .zen :global(:is(.fav-rows, .fav-apps)) {
    @apply mx-auto w-full;
    max-width: var(--zen-width);
  }

  .zen :global(:is(.fav-rows, .fav-apps)) {
    @apply py-6;
  }

  .zen :global(.fav-rows.columns .fav-row.first-row) {
    @apply border-t;
  }

  .zen :global(.fav-rows.columns .fav-row.last-col) {
    @apply border-r;
  }

  .zen :global(.slim-bar) {
    padding-inline: max(0.75rem, calc((100% - var(--zen-width)) / 2))
      max(0.25rem, calc((100% - var(--zen-width)) / 2));
  }

  .zen .favorites-container,
  .zen .favorites-container :global(.favorites-list-container) {
    @apply flex flex-1 flex-col;
  }

  .zen .favorites-container :global(.fav-card) {
    @apply flex-1;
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
