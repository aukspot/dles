<script>
  import { playedDleIdsSet } from "$lib/stores"
  import IconCheckBold from "../Icons/IconCheckBold.svelte"
  import StreakBadge from "./StreakBadge.svelte"

  export let dle
  export let streak = true
</script>

{#if $playedDleIdsSet.has(dle.id)}<span
    class="played-check"
    role="img"
    aria-label="Played"
    title="Played"><IconCheckBold /></span
  >{/if}{#if streak}<StreakBadge {dle} />{/if}

<style lang="postcss">
  .played-check {
    @apply ml-1 inline-flex h-4 items-center text-green-700 dark:text-green-400;
    vertical-align: -0.125em;
  }

  .played-check :global(svg) {
    display: block;
    width: auto;
    height: 0.9rem;
    margin: 0;
  }
</style>
