<script>
  import { favoriteIds } from "$lib/stores"
  import GameIcon from "./GameIcon.svelte"
  import DleNameLink from "./DleNameLink.svelte"
  import IconFavoriteFilled from "../Icons/IconFavoriteFilled.svelte"

  // Each dle needs id, slug, name, description, url, category
  export let dles = []
  export let section = "game-page"

  $: favorited = new Set($favoriteIds)
</script>

<ul class="name-list">
  {#each dles as dle, i (dle.slug)}
    <li>
      <GameIcon {dle} placeholder />
      <span class="name-wrap">
        <DleNameLink {dle} {section} position={i} />
        {#if favorited.has(dle.id)}
          <span class="favorite-mark" title="In your favorites">
            <IconFavoriteFilled />
          </span>
        {/if}
      </span>
    </li>
  {/each}
</ul>

<style lang="postcss">
  .name-list {
    @apply grid grid-cols-2 gap-x-4 gap-y-2 text-base;
  }

  .name-list li {
    @apply flex min-w-0 items-start gap-1.5 break-words;
  }

  .name-list li > :global(.game-icon) {
    margin-top: 0.25em;
  }

  .name-wrap {
    @apply min-w-0;
  }

  .favorite-mark {
    @apply inline-block ml-1 text-colorTextSofter;
    vertical-align: -0.28em;
  }

  .favorite-mark :global(svg) {
    @apply block w-[1.25em] h-[1.25em];
  }

  .name-wrap :global(.name-link) {
    @apply text-colorText no-underline decoration-2 underline-offset-[3px] hover:underline;
  }
</style>
