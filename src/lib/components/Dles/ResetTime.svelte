<script>
  import { onMount } from "svelte"
  import {
    parseTime,
    resetZone,
    secondsToReset,
    shortTime,
  } from "$lib/js/reset.js"

  export let reset

  $: zone = resetZone(reset)
  $: secs = parseTime(reset.time)
  $: gameTime = shortTime(Math.floor(secs / 3600), (secs % 3600) / 60)
  $: zoneName = zone?.replace(/_/g, " ")

  let mounted = false
  onMount(() => (mounted = true))
  $: yourTime = mounted && zone ? localResetTime(reset) : null

  function localResetTime(reset) {
    const at = new Date(Date.now() + secondsToReset(reset) * 1000)
    return shortTime(at.getHours(), at.getMinutes())
  }
</script>

{#if !zone}
  {gameTime} locally
{:else if yourTime && yourTime !== gameTime}
  {yourTime} your time <span class="zone">- {gameTime} {zoneName}</span>
{:else}
  {gameTime} {zoneName}
{/if}

<style lang="postcss">
  .zone {
    @apply text-colorTextSoft;
  }
</style>
