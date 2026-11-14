<script>
  import { poppedUpDle, favoriteIds } from "$lib/stores"
  import DlePopUp from "./DlePopUp.svelte"
  import GameIcon from "./GameIcon.svelte"
  import IconFavoriteFilled from "../Icons/IconFavoriteFilled.svelte"

  // Each dle needs id, slug, name, description, url, category
  export let dles = []

  let anchors = {}

  $: favorited = new Set($favoriteIds)

  const popupKey = (dle) => `name-list-${dle.id}`

  function handleClick(event, dle) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    $poppedUpDle = $poppedUpDle === popupKey(dle) ? "" : popupKey(dle)
  }

  function handleClickOutside(event) {
    const target = event.detail?.originalEvent?.target
    if (target?.closest(".dlePopUp") || target?.closest(".name-link")) return
    $poppedUpDle = ""
  }
</script>

<ul class="name-list">
  {#each dles as dle, i (dle.slug)}
    <li>
      <GameIcon {dle} placeholder />
      <span class="name-wrap">
        <a
          class="name-link"
          href="/games/{dle.slug}/"
          bind:this={anchors[dle.id]}
          on:click={(event) => handleClick(event, dle)}
        >
          {dle.name}
        </a>
        {#if favorited.has(dle.id)}
          <span class="favorite-mark" title="In your favorites">
            <IconFavoriteFilled />
          </span>
        {/if}
      </span>
      {#if $poppedUpDle === popupKey(dle)}
        <DlePopUp
          {dle}
          {handleClickOutside}
          position={i}
          referenceEl={anchors[dle.id]}
        />
      {/if}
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

  .name-link {
    @apply text-colorText hover:text-colorText underline decoration-2 decoration-colorTextSoftest
           underline-offset-[3px] hover:decoration-colorText transition-colors;
  }
</style>
