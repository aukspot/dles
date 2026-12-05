<script>
  import PlayedMarks from "./PlayedMarks.svelte"
  import { playedDleIdsSet, favoriteIds } from "$lib/stores"
  import GameIcon from "./GameIcon.svelte"
  import DleNameLink from "./DleNameLink.svelte"
  import IconNew from "../Icons/IconNew.svelte"
  import IconFavoriteFilled from "../Icons/IconFavoriteFilled.svelte"

  export let dles
  export let section
  export let newUrls = new Set()

  $: favorited = new Set($favoriteIds)
</script>

<ul class="theme-games">
  {#each dles as dle (dle.id)}
    <li>
      <GameIcon {dle} placeholder />
      <DleNameLink {dle} {section} />
      {#if favorited.has(dle.id)}<span
          class="favorite-mark"
          role="img"
          aria-label="Favorite"
          title="In your favorites"><IconFavoriteFilled /></span
        >{/if}
      <span class="marks"
        ><PlayedMarks {dle} />{#if !$playedDleIdsSet.has(dle.id) && newUrls.has(dle.url)}<IconNew
          />{/if}</span
      >
    </li>
  {/each}
</ul>

<style lang="postcss">
  .theme-games {
    @apply m-0 list-none p-0 py-1.5;
    columns: 14rem;
    column-gap: 0;
  }

  li {
    @apply flex items-center gap-2 py-0.5 px-3;
    break-inside: avoid;
  }

  .theme-games :global(.name-link) {
    @apply text-base text-colorText underline decoration-colorTextSoftest underline-offset-2
           hover:decoration-colorText;
  }

  .favorite-mark {
    @apply inline-flex text-colorTextSofter;
  }

  .favorite-mark :global(svg) {
    width: 0.95rem;
    height: 0.95rem;
  }

  .marks {
    @apply shrink-0 whitespace-nowrap;
    margin-left: -0.375rem;
  }
</style>
