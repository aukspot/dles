<script>
  import { playedDleIdsSet, showMarkedDlesModal } from "$lib/stores"
  import { usePlayedDles } from "$lib/composables/usePlayedDles.js"
  import { toasts, toastName } from "$lib/stores/toastStore.js"
  import IconCheck from "../Icons/IconCheck.svelte"

  export let dle
  export let label = "" // optional text shown beside the icon

  const playedDles = usePlayedDles()

  $: isPlayed = $playedDleIdsSet.has(dle.id)

  const manageAction = {
    label: "Manage",
    onClick: () => {
      $showMarkedDlesModal = true
    },
  }

  function togglePlayed() {
    if (isPlayed) {
      playedDles.unmarkAsPlayed(dle)
      toasts.show(`${toastName(dle.name)} marked as not played`, {
        key: `played-${dle.id}`,
        duration: 5000,
        actions: [
          { label: "Undo", onClick: () => playedDles.markAsPlayed(dle, true) },
          manageAction,
        ],
      })
    } else {
      // Directly mark without checking autoMarkPlayed setting
      playedDles.markAsPlayed(dle, true)
      toasts.show(`${toastName(dle.name)} marked as played`, {
        key: `played-${dle.id}`,
        duration: 5000,
        actions: [
          { label: "Undo", onClick: () => playedDles.unmarkAsPlayed(dle) },
          manageAction,
        ],
      })
    }
  }
</script>

<button
  on:click={togglePlayed}
  class="flex items-center justify-center played-button"
  class:labeled={label}
  class:checked={isPlayed}
  title={isPlayed ? "Mark as not played" : "Mark as played"}
  aria-pressed={isPlayed}
>
  <IconCheck />
  {#if label}
    <span>{label}</span>
  {/if}
</button>

<style lang="postcss">
  .played-button {
    @apply text-colorTextSofter hover:text-colorText transition-colors;
  }

  .played-button :global(svg) {
    @apply w-5 h-5 flex-shrink-0;
  }

  .checked :global(svg) {
    @apply text-colorSuccess;
  }

  .labeled {
    @apply w-auto h-auto gap-1.5;
  }
</style>
