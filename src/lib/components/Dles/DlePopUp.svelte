<script>
  import { poppedUpDle } from "$lib/stores"
  import { usePlayedDles } from "$lib/composables/usePlayedDles.js"
  import { countClick, slugifySection } from "$lib/js/counter.js"
  import { dleSlug } from "$lib/js/utilities.js"
  import IconClose from "../Icons/IconClose.svelte"
  import IconBug from "../Icons/IconBug.svelte"
  import DleFavorite from "../Buttons/FavoriteButton.svelte"
  import HideButton from "../Buttons/HideButton.svelte"
  import PlayedButton from "../Buttons/PlayedButton.svelte"
  import ResetClock from "./ResetClock.svelte"
  import { clickOutside } from "$lib/js/clickOutside"
  import { onMount } from "svelte"
  import {
    computePosition,
    offset,
    flip,
    shift,
    autoUpdate,
  } from "svelte-floating-ui/dom"

  export let dle, handleClickOutside, referenceEl
  export let section = "regular"
  export let position = null

  const playedDles = usePlayedDles()
  let popupEl
  let cleanup

  // Dragging across the link selects its text instead of dragging the link;
  // don't open it when the click just ended a selection.
  function handleUrlClick(e) {
    const selection = window.getSelection()
    if (
      selection &&
      !selection.isCollapsed &&
      e.currentTarget.contains(selection.anchorNode)
    ) {
      e.preventDefault()
      return
    }
    handleClick()
  }

  function handleClick() {
    countClick(
      dle.id,
      section === "regular" ? slugifySection(dle.category) : section,
    )
    playedDles.markAsPlayed(dle)
  }

  onMount(() => {
    if (referenceEl && popupEl) {
      cleanup = autoUpdate(referenceEl, popupEl, () => {
        computePosition(referenceEl, popupEl, {
          placement: "top",
          middleware: [offset(-10), flip(), shift({ padding: 10 })],
        }).then(({ x, y }) => {
          Object.assign(popupEl.style, {
            left: `${x}px`,
            top: `${y}px`,
          })
        })
      })
    }

    return () => {
      if (cleanup) cleanup()
    }
  })

  function closePopup() {
    $poppedUpDle = ""
  }
</script>

<div
  class="dlePopUp bevel"
  bind:this={popupEl}
  use:clickOutside
  on:click_outside={handleClickOutside}
>
  <div class="corner-favorite">
    <DleFavorite {dle} {section} {position} />
  </div>

  <button class="close-btn" on:click={closePopup} title="Close">
    <IconClose />
  </button>

  <div class="popup-title">{dle.name}</div>

  <a
    class="details-link"
    href="/games/{dleSlug(dle.name)}/"
    on:click={closePopup}
    title="Game info & feedback"
  >
    Details
  </a>

  <div class="description">{dle.description}</div>

  <div class="url-row">
    <div class="side-actions">
      <!-- HideButton closes the popup itself after hiding (and may show a confirm modal first) -->
      <HideButton {dle} />
      <a
        class="side-btn"
        href="https://tally.so/r/wQpPpY"
        target="_blank"
        title="Report game"
      >
        <IconBug />
      </a>
    </div>
    <div class="url-box">
      <a
        class="url-link"
        href={dle.url}
        target="_blank"
        draggable="false"
        on:click={handleUrlClick}
        on:auxclick={handleClick}
        on:contextmenu={() => playedDles.markAsPlayed(dle)}
      >
        {dle.url}
      </a>
    </div>
    <div class="side-actions">
      <PlayedButton {dle} />
      {#if dle.reset}
        <ResetClock reset={dle.reset} />
      {/if}
    </div>
  </div>
</div>

<style lang="postcss">
  .dlePopUp {
    @apply absolute p-4 flex flex-col gap-3 bg-colorCardC rounded-lg shadow-md shadow-colorTextSoftest z-[130] dark:shadow-sm;
    width: min(24rem, calc(100vw - 20px));
    top: 0;
    left: 0;
  }

  .close-btn {
    @apply absolute top-2.5 right-2.5 z-10 flex items-center justify-center w-8 h-8 p-0
           border border-colorTextSoftest text-colorTextSoft hover:text-colorText transition-colors;
  }

  .close-btn :global(svg) {
    @apply w-full h-full;
  }

  .popup-title {
    @apply -mt-1 text-center text-xl font-bold px-9;
  }

  .details-link {
    @apply -mt-2.5 self-center text-xs text-colorTextSoft hover:text-colorText
           underline underline-offset-2 transition-colors;
  }

  .description {
    @apply text-center text-base text-colorTextSoft px-2;
  }

  .url-row {
    @apply flex items-center gap-3;
  }

  .side-actions {
    @apply flex flex-col items-center gap-3 flex-shrink-0;
  }

  .side-actions > .side-btn,
  .side-actions > :global(.hide-button),
  .side-actions > :global(.played-button) {
    @apply flex items-center justify-center w-8 h-8 rounded-md
           text-colorTextSofter hover:text-colorText hover:bg-colorTextSoft/10 transition-colors;
    transform: none;
  }

  .side-actions :global(svg) {
    @apply w-5 h-5;
  }

  .side-btn :global(svg) {
    fill: currentColor;
  }

  /* Eye-slash path fills its whole viewBox, so it reads larger than the others */
  .side-actions :global(.hide-button svg) {
    @apply w-[1.125rem] h-[1.125rem];
  }

  .url-box {
    @apply flex-1 self-stretch flex items-center justify-center rounded-md px-1.5 py-1.5 text-center
           bg-colorLink/[0.02] dark:bg-colorLink/10 border border-colorLink/25
           hover:border-colorLink/50 dark:hover:bg-colorLink/15 transition-colors;
  }

  .url-link {
    @apply text-base text-colorLink hover:text-colorLink underline underline-offset-2;
    word-break: break-word;
    user-select: text;
    -webkit-user-select: text;
    -webkit-user-drag: none;
  }

  .corner-favorite {
    @apply absolute top-2.5 left-2.5 z-10;
  }

  .corner-favorite :global(.favorite-button) {
    @apply w-8 h-8;
  }

  .corner-favorite :global(.favorite-button svg) {
    @apply w-7 h-7;
  }
</style>
