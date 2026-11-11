<script>
  import { onMount } from "svelte"
  import {
    favoriteIds,
    poppedUpDle,
    showFavoritesSettingsModal,
  } from "$lib/stores"
  import { useFavorites } from "$lib/composables/useFavorites.js"
  import { toasts, toastName } from "$lib/stores/toastStore.js"
  import IconFavoriteOutline from "../Icons/IconFavoriteOutline.svelte"
  import IconFavoriteRemove from "../Icons/IconFavoriteRemove.svelte"

  export let dle
  export let size = "normal" // "normal" or "small"
  export let label = "" // optional text shown beside the icon

  const favorites = useFavorites()

  let favoriteFill
  let favoriteColor = "rgb(var(--colors-colorTextSofter))"
  let unFavoriteColor = "transparent"
  let isHovered = false
  let isTouchDevice = false

  // Use reactive store subscription instead of composable getter
  $: isFavorited = $favoriteIds.includes(dle.id)
  $: setFill(isFavorited)

  onMount(() => {
    isTouchDevice = "ontouchstart" in window || navigator.maxTouchPoints > 0
  })

  function setFill(isFavorited) {
    favoriteFill = isFavorited ? favoriteColor : unFavoriteColor
  }

  function toggleFavorite() {
    const result = favorites.toggleFavorite(dle)

    if (result.success) {
      setFill(!result.wasInFavorites)

      const manageAction = {
        label: "Manage",
        onClick: () => {
          $showFavoritesSettingsModal = true
        },
      }

      if (result.action === "favorite") {
        toasts.show(`${toastName(dle.name)} added to favorites`, {
          type: "info",
          duration: 5000,
          actions: [
            {
              label: "Undo",
              onClick: () => favorites.removeFromFavorites(dle),
            },
            manageAction,
          ],
        })
      } else {
        // Close popup when unfavoriting to prevent stale reference issues
        $poppedUpDle = ""

        const previousIndex = result.previousIndex
        toasts.show(`${toastName(dle.name)} removed from favorites`, {
          type: "info",
          duration: 5000,
          actions: [
            {
              label: "Undo",
              onClick: () => favorites.insertFavoriteAt(dle, previousIndex),
            },
            manageAction,
          ],
        })
      }
    }
  }
</script>

<button
  style="fill: {favoriteFill ?? 'transparent'};"
  on:click={toggleFavorite}
  on:mouseenter={() => !isTouchDevice && (isHovered = true)}
  on:mouseleave={() => (isHovered = false)}
  class="hover:scale-105 flex items-center justify-center favorite-button"
  class:small={size === "small"}
  class:labeled={label}
  class:is-favorited={isFavorited}
  title={isFavorited ? "Remove from favorites" : "Add to favorites"}
>
  {#if isFavorited && isHovered && !isTouchDevice}
    <IconFavoriteRemove />
  {:else}
    <IconFavoriteOutline />
  {/if}
  {#if label}
    <span>{label}</span>
  {/if}
</button>

<style lang="postcss">
  .favorite-button :global(svg) {
    width: 1.75rem;
    height: 1.75rem;
  }

  .small {
    @apply h-6 w-6 min-h-0;
  }

  .small :global(svg) {
    @apply w-6 h-6;
  }

  .labeled {
    @apply w-auto h-auto gap-1.5;
  }
</style>
