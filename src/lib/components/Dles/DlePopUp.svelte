<script>
  import {
    poppedUpDle,
    playedDleIdsSet,
    hiddenDleIds,
    favoriteIds,
    showHiddenDlesModal,
    feedbackDle,
  } from "$lib/stores"
  import { usePlayedDles } from "$lib/composables/usePlayedDles.js"
  import { useHiddenDles } from "$lib/composables/useHiddenDles.js"
  import { countClick, slugifySection } from "$lib/js/counter.js"
  import { dleSlug, isLocalStorageAvailable } from "$lib/js/utilities.js"
  import IconFeedback from "../Icons/IconFeedback.svelte"
  import IconEye from "../Icons/IconEye.svelte"
  import IconEyeSlash from "../Icons/IconEyeSlash.svelte"
  import IconImage from "../Icons/IconImage.svelte"
  import DleFavorite from "../Buttons/FavoriteButton.svelte"
  import PlayedButton from "../Buttons/PlayedButton.svelte"
  import PlayButton from "../Buttons/PlayButton.svelte"
  import HeaderIcon from "../Header/HeaderIcon.svelte"
  import ResetClock from "./ResetClock.svelte"
  import GameIcon from "./GameIcon.svelte"
  import { clickOutside } from "$lib/js/clickOutside"
  import { onMount, onDestroy, tick } from "svelte"
  import { scale } from "svelte/transition"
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

  export let onPlay = null

  const playedDles = usePlayedDles()
  const hiddenDles = useHiddenDles()
  let popupEl
  let shotEl
  let showShot = false
  let shotCleanup
  let shotOrigin = "left top"

  const ORIGINS = {
    right: "left top",
    left: "right top",
    bottom: "center top",
    top: "center bottom",
  }

  async function toggleShot() {
    showShot = !showShot
    shotCleanup?.()
    shotCleanup = null
    if (!showShot) return
    await tick()
    if (!shotEl || !popupEl) return
    shotCleanup = autoUpdate(popupEl, shotEl, () => {
      computePosition(popupEl, shotEl, {
        placement: "right-start",
        middleware: [
          offset(6),
          flip({ fallbackPlacements: ["left-start", "bottom", "top"] }),
          shift({ padding: 10, crossAxis: true }),
        ],
      }).then(({ x, y, placement }) => {
        shotOrigin = ORIGINS[placement.split("-")[0]]
        Object.assign(shotEl.style, {
          left: `${x}px`,
          top: `${y}px`,
          visibility: "visible",
        })
      })
    })
  }

  $: isFavorited = $favoriteIds.includes(dle.id)
  $: isPlayed = $playedDleIdsSet.has(dle.id)
  $: isHidden = $hiddenDleIds.includes(dle.id)

  let hidePending = false
  $: showsHidden = isHidden || hidePending

  function toggleHide() {
    if (isHidden) hiddenDles.unhideDle(dle)
    else hidePending = !hidePending
  }

  function openFeedback() {
    closePopup()
    $feedbackDle = dle
  }

  function seeHiddenGames() {
    closePopup()
    $showHiddenDlesModal = true
  }

  onDestroy(() => {
    if (!hidePending) return
    hiddenDles.hideDle(dle)
    if (isLocalStorageAvailable()) localStorage.setItem("hasHiddenDle", "true")
  })
  let cleanup

  function handlePlay() {
    countClick(
      dle.id,
      section === "regular" ? slugifySection(dle.category) : section,
    )
    playedDles.markAsPlayed(dle)
    onPlay?.(dle)
  }

  onMount(() => {
    if (referenceEl && popupEl) {
      let placement = null
      cleanup = autoUpdate(referenceEl, popupEl, () => {
        computePosition(referenceEl, popupEl, {
          placement: placement ?? "top",
          middleware: [
            offset(-10),
            ...(placement ? [] : [flip()]),
            shift({ padding: 10, crossAxis: true }),
          ],
        }).then((result) => {
          placement ??= result.placement
          const { x, y } = result
          Object.assign(popupEl.style, {
            left: `${x}px`,
            top: `${y}px`,
          })
        })
      })
    }

    return () => {
      if (cleanup) cleanup()
      shotCleanup?.()
    }
  })

  function closePopup() {
    $poppedUpDle = ""
  }
</script>

<div
  class="contents"
  use:clickOutside
  on:click_outside={handleClickOutside}
>
<div
  class="dlePopUp"
  role="dialog"
  aria-label={dle.name}
  bind:this={popupEl}
>
  <div class="strip">
    <GameIcon {dle} size={24} />
    <div class="heading">
      <div class="title-row">
        <h2 class="popup-title">{dle.name}</h2>
        {#if dle.screenshot}
          <button
            type="button"
            class="shot-btn"
            class:on={showShot}
            aria-expanded={showShot}
            title={showShot ? "Hide screenshot" : "Show screenshot"}
            aria-label={showShot ? "Hide screenshot" : "Show screenshot"}
            on:click={toggleShot}
          >
            <IconImage />
          </button>
        {/if}
      </div>
      {#if dle.reset}
        <ResetClock reset={dle.reset} layout="text" />
      {/if}
    </div>
    <button
      class="close-btn"
      on:click={closePopup}
      title="Close"
      aria-label="Close"
    >
      <HeaderIcon name="close" size={18} />
    </button>
  </div>

  <p class="description">{dle.description}</p>

  {#if showsHidden}
    <p class="hidden-note" role="status">
      {hidePending
        ? "Now hidden! You won't see this game anymore."
        : "This game is hidden."}
      <button class="note-link" on:click={seeHiddenGames}>
        See all hidden games
      </button>
    </p>
  {/if}

  <div class="action-row">
    <button
      class="hide-btn"
      class:on={showsHidden}
      aria-pressed={showsHidden}
      on:click={toggleHide}
    >
      {#if showsHidden}<IconEye />{:else}<IconEyeSlash />{/if}
      <span>{showsHidden ? "Unhide" : "Hide"}</span>
    </button>
    <PlayedButton {dle} label={isPlayed ? "Played" : "Played?"} />
    <button
      type="button"
      aria-haspopup="dialog"
      title="Send feedback about {dle.name}"
      on:click={openFeedback}
    >
      <IconFeedback />
      <span>Feedback</span>
    </button>
    <DleFavorite
      {dle}
      {section}
      {position}
      label={isFavorited ? "Favorited" : "Favorite"}
    />
  </div>

  <div class="footer">
    <a
      class="details-btn"
      href="/games/{dleSlug(dle.name)}/"
      on:click={closePopup}
    >
      Details
    </a>
    <PlayButton
      {dle}
      on:click={handlePlay}
      on:auxclick={handlePlay}
      on:contextmenu={() => playedDles.markAsPlayed(dle)}
    />
  </div>
</div>

{#if showShot && dle.screenshot}
  <button
    type="button"
    class="shot-panel"
    bind:this={shotEl}
    style:transform-origin={shotOrigin}
    title="Hide screenshot"
    on:click={toggleShot}
    transition:scale={{ start: 0.85, duration: 140 }}
  >
    <img src={dle.screenshot} alt="Screenshot of {dle.name}" />
  </button>
{/if}
</div>

<style lang="postcss">
  .dlePopUp {
    @apply absolute z-[130] flex flex-col overflow-hidden rounded-lg border-2 border-colorBorder
           bg-colorBackground text-left shadow-lg;
    width: min(22rem, calc(100vw - 20px));
    top: 0;
    left: 0;
  }

  .strip {
    @apply flex items-center gap-2 border-b-2 border-colorBorder bg-colorPopupHeader py-1.5 pl-3.5
           pr-1.5;
  }

  .heading {
    @apply flex min-w-0 flex-1 flex-col gap-px;
  }

  .contents {
    display: contents;
  }

  .title-row {
    @apply flex items-center gap-1.5;
  }

  .shot-btn {
    @apply flex h-7 w-7 shrink-0 items-center justify-center rounded-md border-none bg-transparent p-0
           text-zinc-700 hover:bg-hover active:bg-pressed hover:text-zinc-900
           dark:text-zinc-300 dark:hover:text-white;
  }

  .shot-btn.on {
    @apply bg-pressed text-zinc-900 dark:text-white;
  }

  .shot-btn :global(svg) {
    @apply h-4 w-4;
  }

  .shot-panel {
    @apply absolute z-[131] m-0 block overflow-hidden rounded-lg border-2 border-colorBorder
           bg-colorBackground p-0 shadow-lg cursor-zoom-out;
    width: min(20rem, calc(100vw - 20px));
    aspect-ratio: 4 / 3;
    top: 0;
    left: 0;
    visibility: hidden;
  }

  .shot-panel img {
    @apply block h-full w-full object-cover object-top;
  }

  .popup-title {
    @apply m-0 text-lg font-extrabold leading-tight text-zinc-900 dark:text-white;
    overflow-wrap: anywhere;
  }

  .heading :global(.reset-clock) {
    @apply font-mono text-[0.6875rem] text-zinc-700 dark:text-zinc-300;
  }

  .close-btn {
    @apply flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-none bg-transparent p-0
           text-zinc-900 hover:bg-hover active:bg-pressed dark:text-white;
  }

  .description {
    @apply m-0 bg-colorCardC px-4 py-3.5 text-[0.9375rem] leading-snug text-colorText
           dark:bg-colorCardA;
  }

  .action-row {
    @apply grid grid-cols-4 border-t border-colorNeutralSoft;
  }

  .action-row > :global(*) {
    @apply flex h-auto w-full items-center justify-center gap-1 border-none bg-transparent
           px-1 text-[0.6875rem] text-colorTextSoft no-underline
           hover:bg-hover active:bg-pressed hover:text-colorText transition-colors;
    min-height: 2.25rem;
    transform: none;
  }

  .action-row > :global(* + *) {
    @apply border-0 border-l border-solid border-colorNeutralSoft;
  }

  .action-row :global(svg) {
    @apply h-[0.9375rem] w-[0.9375rem] shrink-0;
  }

  .hidden-note {
    @apply m-0 border-t border-colorNeutralSoft bg-colorCardB px-4 py-2 text-xs text-colorTextSoft;
  }

  .note-link {
    @apply inline border-none bg-transparent p-0 text-xs text-colorLink underline underline-offset-2;
  }

  .action-row > .hide-btn.on,
  .action-row > :global(.played-button.checked),
  .action-row :global(.favorite-button.is-favorited) {
    @apply font-bold;
  }

  .action-row > :global(.played-button.checked) {
    @apply bg-green-100 text-green-900 hover:text-green-900;
  }

  .action-row > .hide-btn.on {
    @apply bg-orange-100 text-orange-900 hover:text-orange-900;
  }

  .action-row :global(.favorite-button.is-favorited) {
    @apply bg-pink-100 text-pink-900 hover:text-pink-900;
  }

  .action-row :global(.played-button.checked svg) {
    @apply text-green-700;
  }

  :global(.dark) .action-row > :global(.played-button.checked) {
    @apply bg-green-900/40 text-green-200;
  }

  :global(.dark) .action-row > .hide-btn.on {
    @apply bg-orange-900/40 text-orange-200;
  }

  :global(.dark) .action-row :global(.favorite-button.is-favorited) {
    @apply bg-pink-900/40 text-pink-200;
  }

  :global(.dark) .action-row :global(.played-button.checked svg) {
    @apply text-green-400;
  }

  .footer {
    @apply grid border-t-2 border-colorBorder;
    grid-template-columns: 2fr 3fr;
  }

  .details-btn {
    @apply flex items-center justify-center bg-colorCardC text-sm font-medium text-colorText no-underline
           hover:bg-hover active:bg-pressed hover:text-colorText;
    min-height: 2.75rem;
  }

  .footer :global(.play-button) {
    @apply rounded-none border-0 border-l-2 border-colorBorder;
  }

  .shot-panel:focus-visible,
  .dlePopUp :is(a, button):focus-visible {
    @apply outline outline-2 -outline-offset-2 outline-blue-500;
  }
</style>
