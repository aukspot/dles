<script>
  import HeaderIcon from "../Header/HeaderIcon.svelte"

  export let dle
  export let label = "Play"
</script>

<a
  class="play-button"
  href={dle.url}
  target="_blank"
  rel="noopener"
  aria-label="Play {dle.name} (opens in a new tab)"
  on:click
  on:auxclick
  on:contextmenu
>
  <HeaderIcon name="play" size={18} />
  <span class="label">{label}</span>
</a>

<style lang="postcss">
  .play-button {
    @apply flex w-full items-center justify-center gap-2 rounded-md border-[1.5px] border-colorPlayBorder
           bg-colorPlay px-3 text-base font-bold text-zinc-900 no-underline dark:text-white;
    min-height: 2.75rem;
  }

  .play-button:hover {
    @apply text-zinc-900 brightness-95 dark:text-white dark:brightness-110;
  }

  .play-button:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .play-button :global(.header-icon:first-child) {
    fill: currentColor;
  }

  .label {
    @apply min-w-0 truncate;
  }
</style>
