<script>
  import HeaderIcon from "../Header/HeaderIcon.svelte"
  import IconCheck from "../Icons/IconCheck.svelte"

  export let dle
  export let label = "Play"
  export let played = false
</script>

<a
  class="play-button"
  class:played
  href={dle.url}
  target="_blank"
  rel="noopener"
  aria-label="{played ? 'Played' : 'Play'} {dle.name} (opens in a new tab)"
  on:click
  on:auxclick
  on:contextmenu
>
  {#if played}
    <span class="check"><IconCheck /></span>
    <span class="label">Played</span>
  {:else}
    <HeaderIcon name="play" size={18} />
    <span class="label">{label}</span>
  {/if}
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

  .played {
    @apply border-colorTextSoftest bg-colorCardB font-semibold text-colorText dark:text-colorText;
  }

  .played:hover {
    @apply border-colorTextSofter text-colorText brightness-100 dark:text-colorText dark:brightness-100;
  }

  .check {
    @apply flex h-[18px] w-[18px] shrink-0 text-colorSuccess;
  }

  .label {
    @apply min-w-0 truncate;
  }
</style>
