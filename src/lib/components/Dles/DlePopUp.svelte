<script>
  import {
    poppedUpDle,
    playedDleIdsSet,
    hiddenDleIds,
    favoriteIds,
    showHiddenDlesModal,
    feedbackDle,
    dles,
  } from "$lib/stores"
  import { usePlayedDles } from "$lib/composables/usePlayedDles.js"
  import { useHiddenDles } from "$lib/composables/useHiddenDles.js"
  import { countClick, slugifySection } from "$lib/js/counter.js"
  import { clickPoint, dleSlug } from "$lib/js/utilities.js"
  import IconFeedback from "../Icons/IconFeedback.svelte"
  import IconEye from "../Icons/IconEye.svelte"
  import IconEyeSlash from "../Icons/IconEyeSlash.svelte"
  import IconImage from "../Icons/IconImage.svelte"
  import DleFavorite from "../Buttons/FavoriteButton.svelte"
  import PlayedButton from "../Buttons/PlayedButton.svelte"
  import StreakBadge from "./StreakBadge.svelte"
  import PlayButton from "../Buttons/PlayButton.svelte"
  import Popover from "../Popover.svelte"
  import ResetClock from "./ResetClock.svelte"
  import { resetOverrides } from "$lib/stores/resetOverrides.js"
  import { DEFAULT_RESET } from "$lib/js/reset.js"
  import GameIcon from "./GameIcon.svelte"
  import { onDestroy, tick } from "svelte"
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

  $: isActiveGame = $dles.some((d) => d.id === dle.id)
  $: activeReset = $resetOverrides[dle.id] ?? dle.reset ?? DEFAULT_RESET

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
      const viewport = {
        x: 0,
        y: 0,
        width: window.innerWidth,
        height: window.innerHeight,
      }
      computePosition(popupEl, shotEl, {
        placement: "right-start",
        middleware: [
          offset(6),
          flip({
            boundary: viewport,
            fallbackPlacements: ["left-start", "bottom", "top"],
          }),
          shift({
            boundary: viewport,
            padding: 10,
            crossAxis: true,
          }),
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

  let feedbackBtn

  function openFeedback(event) {
    $feedbackDle = { dle, anchor: feedbackBtn, point: clickPoint(event) }
  }

  function closeOwnFeedback() {
    if (feedbackBtn && $feedbackDle?.anchor === feedbackBtn) $feedbackDle = null
  }

  function handleOutside(event) {
    const target = event.detail?.originalEvent?.target
    if (target?.closest?.(".feedback-popup")) return
    handleClickOutside(event)
  }

  function seeHiddenGames() {
    closePopup()
    $showHiddenDlesModal = true
  }

  onDestroy(() => {
    shotCleanup?.()
    closeOwnFeedback()
    if (!hidePending) return
    hiddenDles.hideDle(dle)
  })

  function handlePlay() {
    countClick(
      dle.id,
      section === "regular" ? slugifySection(dle.category) : section,
    )
    playedDles.markAsPlayed(dle)
    onPlay?.(dle)
  }

  function closePopup() {
    $poppedUpDle = ""
  }
</script>

<Popover
  class="dlePopUp"
  label={dle.name}
  {referenceEl}
  onClose={closePopup}
  onClickOutside={handleOutside}
  bind:el={popupEl}
>
  <svelte:fragment slot="header">
    <GameIcon {dle} size={24} />
    <div class="popover-heading">
      <div class="title-row">
        <h2 class="popover-title">{dle.name}</h2>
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
        <StreakBadge {dle} min={1} pill />
      </div>
      {#if isActiveGame}
        <ResetClock reset={activeReset} schedule={dle.schedule} layout="text" />
      {/if}
    </div>
  </svelte:fragment>

  <p class="description">{dle.description}</p>

  {#if showsHidden}
    <p class="hidden-note" role="status">
      {hidePending
        ? "Now hidden! You won't see this game anymore."
        : "This game is hidden."}
      {#if section !== "hidden-modal"}
        <button class="note-link" on:click={seeHiddenGames}>
          See all hidden games
        </button>
      {/if}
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
      bind:this={feedbackBtn}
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

  <svelte:fragment slot="outside">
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
  </svelte:fragment>
</Popover>

<style lang="postcss">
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

  .popover-heading :global(.reset-clock) {
    @apply text-[0.6875rem] text-zinc-700;
  }

  :global(.dark) .popover-heading :global(.reset-clock) {
    @apply text-zinc-300;
  }

  .description {
    @apply m-0 bg-colorCardC px-4 py-3.5 text-lg leading-snug text-colorText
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
  .action-row > :global(.played-button.checked) {
    @apply font-bold;
  }

  .action-row > :global(.favorite-button.is-favorited) {
    @apply font-bold;
    background: var(--favorite-tint);
    color: var(--favorite-ink);
    --favorite-fill: var(--favorite-heart);
  }

  .action-row > :global(.played-button.checked) {
    @apply bg-green-100 text-green-900 hover:text-green-900;
  }

  .action-row > .hide-btn.on {
    @apply bg-orange-100 text-orange-900 hover:text-orange-900;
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
  :global(.dlePopUp :is(a, button):focus-visible) {
    @apply outline outline-2 -outline-offset-2 outline-blue-500;
  }
</style>
