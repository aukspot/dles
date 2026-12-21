<script>
  import { streakInfo } from "$lib/js/streaks.js"
  import { showStreaks } from "$lib/stores"
  import IconFlame from "../Icons/IconFlame.svelte"

  export let dle

  $: streak = $streakInfo(dle.id, dle.schedule)
</script>

{#if $showStreaks && (streak.current || streak.best >= 2)}
  <div
    class="streak-summary"
    class:active={streak.current && streak.playedToday}
    title={streak.current && !streak.playedToday
      ? "Play today to keep your streak"
      : null}
  >
    <IconFlame />
    <span class="main">
      {#if streak.current}
        <strong>{streak.current}</strong> day streak
      {:else}
        Best streak: <strong>{streak.best}</strong> days
      {/if}
    </span>
  </div>
{/if}

<style lang="postcss">
  .streak-summary {
    @apply flex items-center gap-1 text-colorTextSoft;
  }

  .streak-summary > :global(svg) {
    @apply h-5 w-5 flex-shrink-0 text-colorTextSofter;
  }

  .active > :global(svg) {
    @apply text-orange-500;
  }

  .main {
    @apply text-sm leading-tight;
  }

  strong {
    @apply font-semibold text-colorText;
  }
</style>
