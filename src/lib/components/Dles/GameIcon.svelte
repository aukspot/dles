<script>
  import { base } from "$app/paths"
  import favicons from "$lib/data/favicons.json"
  import lightTileIds from "$lib/data/faviconLightTile.json"
  import darkTileIds from "$lib/data/faviconDarkTile.json"
  import { categoryColors } from "$lib/stores"

  const lightTile = new Set(lightTileIds)
  const darkTile = new Set(darkTileIds)

  export let dle
  export let size = 16

  export let placeholder = false

  $: file = favicons[dle.id]
  $: letter = dle.name?.match(/[a-z0-9]/i)?.[0].toUpperCase()
  $: letterColor = dle.color ?? $categoryColors[dle.category]
</script>

{#if file}
  <img
    class="game-icon"
    class:light-tile={lightTile.has(dle.id)}
    class:dark-tile={darkTile.has(dle.id)}
    src="{base}/favicons/{file}"
    width={size}
    height={size}
    style="width: {size}px; height: {size}px"
    alt=""
    loading="lazy"
    decoding="async"
  />
{:else if letter && letterColor}
  <span
    class="game-icon letter"
    style="width: {size}px; height: {size}px; font-size: {Math.round(
      size * 0.7,
    )}px; background-color: {letterColor}"
    aria-hidden="true">{letter}</span
  >
{:else if placeholder}
  <span class="game-icon" style="width: {size}px; height: {size}px" />
{/if}

<style lang="postcss">
  .game-icon {
    @apply inline-block shrink-0 rounded-sm;
    vertical-align: middle;
    object-fit: contain;
  }

  .letter {
    @apply inline-flex items-center justify-center font-bold leading-none text-colorText;
  }

  img.game-icon.dark-tile {
    background-color: #1e2433;
    padding: 1px;
  }

  :global(.dark) img.game-icon {
    background-color: #1e2433;
    padding: 1px;
  }

  :global(.dark) img.game-icon.light-tile {
    @apply bg-white/90;
  }
</style>
