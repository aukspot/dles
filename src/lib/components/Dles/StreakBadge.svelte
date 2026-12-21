<script>
  import { streakInfo } from "$lib/js/streaks.js"
  import { showStreaks } from "$lib/stores"
  import IconFlame from "../Icons/IconFlame.svelte"

  export let dle
  export let min = 2
  export let tile = false
  export let pill = tile

  $: streak = $streakInfo(dle.id, dle.schedule)
</script>

{#if $showStreaks && streak.current >= min}
  <span
    class="streak"
    class:pending={!streak.playedToday}
    class:pill
    class:tile
    role="img"
    aria-label="{streak.current}-day streak{streak.playedToday
      ? ''
      : ', play today to keep it'}"
    title="{streak.current}-day streak{streak.playedToday
      ? ''
      : ' - play today to keep it'}"
    ><IconFlame /><span class="count">{streak.current}</span></span
  >
{/if}

<style lang="postcss">
  .streak {
    @apply inline-flex flex-shrink-0 items-center gap-px rounded-full bg-orange-500 font-semibold leading-none text-white;
    font-variant-numeric: tabular-nums;
  }

  .pending {
    @apply bg-colorCardB text-orange-500 ring-1 ring-inset ring-orange-500/40;
  }

  .streak:not(.pill) {
    @apply ml-1 h-4 px-1;
    font-size: 0.65rem;
    vertical-align: -0.05em;
  }

  :global(.played-check) + .streak:not(.pill) {
    margin-left: 0.2rem;
  }

  .streak:not(.pill) :global(svg) {
    width: 0.65rem;
    height: 0.65rem;
    margin: 0;
  }

  .pill {
    @apply h-5 px-1.5;
    font-size: 0.7rem;
  }

  .pill :global(svg) {
    width: 0.75rem;
    height: 0.75rem;
  }

  .tile {
    @apply absolute -bottom-1.5 -left-1.5 border-2 border-colorBackground px-1 ring-0;
    font-size: 0.65rem;
  }

  .tile :global(svg) {
    width: 0.7rem;
    height: 0.7rem;
  }
</style>
