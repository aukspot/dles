<script>
  import { clickWord } from "$lib/js/clickWord"
  import { onMount, onDestroy, tick } from "svelte"
  import { slide } from "svelte/transition"
  import { base } from "$app/paths"
  import {
    dles,
    poppedUpDle,
    hiddenDleIds,
    playedDleIds,
    showHiddenDlesModal,
    showMarkedDlesModal,
    showCategoriesModal,
    randomHiddenCategories,
    randomAllGames,
  } from "$lib/stores"
  import {
    randomSettings,
    rollLog,
    randomPool,
    randomScope,
    pickRandom,
    recordPlay,
  } from "$lib/js/random"
  import { dleSlug, openInNewTab } from "$lib/js/utilities"
  import { usePlayedDles } from "$lib/composables/usePlayedDles.js"
  import Modal from "./Modal.svelte"
  import ModalHeader from "./ModalHeader.svelte"
  import ToggleSwitch from "./Buttons/ToggleSwitch.svelte"
  import DlePopUp from "./Dles/DlePopUp.svelte"
  import HeaderIcon from "./Header/HeaderIcon.svelte"

  export let onClose

  const { markAsPlayed } = usePlayedDles()

  const SPIN_NAMES = 18
  const SPIN_MS = 2600
  const SPIN_EASING = "cubic-bezier(0.1, 0.6, 0.15, 1)"
  const IDLE = { name: "ROLL" }

  let result = null
  let strip = [IDLE]
  let stripEl
  let offset = 0
  let spin = null
  let rolling = false
  let rollId = 0
  let playLink
  let rollButton
  let reducedMotion = false
  let opened = false
  let chosenFrom = ""

  $: poolSize = $randomPool.length
  $: scopeLabel = $randomScope
    ? ($randomScope.dlesLabel ?? $randomScope.label)
    : null
  $: poolNounPlural =
    $randomScope && !$randomAllGames ? scopeLabel.replace(/^your /, "") : "dles"
  $: poolNoun =
    poolSize === 1 ? poolNounPlural.replace(/s$/, "") : poolNounPlural
  $: hiddenCategoryCount = Object.values($randomHiddenCategories).filter(
    Boolean,
  ).length
  $: changedCount = [
    !$randomSettings.animation,
    !$randomSettings.showDescription,
    $randomSettings.openRightAway,
    !$randomSettings.skipHidden,
    !$randomSettings.skipPlayed,
    hiddenCategoryCount > 0,
  ].filter(Boolean).length
  $: panel = $randomSettings.panel

  $: dlesById = new Map($dles.map((d) => [d.id, d]))
  $: logEntries = $rollLog
    .map((entry) => ({ ...entry, dle: dlesById.get(entry.id) }))
    .filter((entry) => entry.dle)

  let now = Date.now()
  function ago(at, now) {
    const seconds = (now - at) / 1000
    if (seconds < 45) return "just now"
    if (seconds < 3600) return `${Math.max(1, Math.round(seconds / 60))}m ago`
    if (seconds < 86400) return `${Math.round(seconds / 3600)}h ago`
    const date = new Date(at)
    const yesterday = new Date(now - 86400000)
    if (date.toDateString() === yesterday.toDateString()) return "yesterday"
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    })
  }

  const LOG_POPUP = "random-log-"
  const logKey = (entry) => `${LOG_POPUP}${entry.at}-${entry.id}`
  let logRefs = {}
  $: logPopupOpen = $poppedUpDle.startsWith?.(LOG_POPUP)

  function toggleLogPopup(entry) {
    const key = logKey(entry)
    $poppedUpDle = $poppedUpDle === key ? "" : key
  }

  function closeLogPopup(event) {
    const target = event?.detail?.originalEvent?.target
    if (target?.closest?.(".dlePopUp, .log-btn, .about-btn")) return
    if (logPopupOpen) $poppedUpDle = ""
  }

  const ABOUT_POPUP = `${LOG_POPUP}about`
  let aboutBtn
  function openAbout(event) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0)
      return
    event.preventDefault()
    $poppedUpDle = $poppedUpDle === ABOUT_POPUP ? "" : ABOUT_POPUP
  }

  let clearedLog = null
  function clearLog() {
    clearedLog = $rollLog
    rollLog.set([])
  }
  function undoClearLog() {
    rollLog.set([...$rollLog, ...clearedLog].slice(0, 50))
    clearedLog = null
  }

  $: childModalOpen =
    $showHiddenDlesModal || $showMarkedDlesModal || $showCategoriesModal
  $: done = result && !rolling

  let descHeight = 0
  $: showDesc =
    done &&
    $randomSettings.showDescription &&
    Boolean(result?.description) &&
    strip.length === 1
  $: descExtra = showDesc ? Math.max(0, descHeight - 22) : 0

  const descSize = (text) =>
    text.length <= 60
      ? "short"
      : text.length <= 100
        ? "medium"
        : text.length <= 140
          ? "long"
          : "longest"

  function rollAgain() {
    if (!$randomSettings.openRightAway) {
      roll()
      return
    }
    const dle = pickRandom($randomPool)
    if (!dle) return
    if ($poppedUpDle === ABOUT_POPUP) $poppedUpDle = ""
    chosenFrom = `${poolSize} ${poolNoun}`
    rollId++
    spin?.cancel()
    openInNewTab(dle.url)
    rollLog.add(dle)
    recordPlay(dle, markAsPlayed)
    result = dle
    strip = [dle]
    offset = 0
    rolling = false
    opened = true
  }

  async function roll() {
    opened = false
    if ($poppedUpDle === ABOUT_POPUP) $poppedUpDle = ""
    const pool = $randomPool
    chosenFrom = `${poolSize} ${poolNoun}`
    const id = ++rollId
    spin?.cancel()
    const final = pickRandom(pool)
    if (!final) {
      result = null
      strip = [IDLE]
      offset = 0
      rolling = false
      return
    }

    if ($randomSettings.animation && !reducedMotion && pool.length > 1) {
      rolling = true
      const current = strip[strip.length - 1]
      const filler = []
      let prev = final
      for (let i = 0; i < SPIN_NAMES; i++) {
        let next
        do next = pool[Math.floor(Math.random() * pool.length)]
        while ((next === prev || next === current) && pool.length > 2)
        filler.push(next)
        prev = next
      }

      strip = [final, ...filler, current]
      offset = ((strip.length - 1) / strip.length) * 100
      await tick()
      if (id !== rollId) return
      spin = stripEl.animate(
        [
          { transform: `translate3d(0, -${offset}%, 0)` },
          { transform: "translate3d(0, 0, 0)" },
        ],
        { duration: SPIN_MS, easing: SPIN_EASING, fill: "forwards" },
      )
      try {
        await spin.finished
      } catch {
        return
      }
      if (id !== rollId) return
    }

    rollLog.add(final)
    result = final
    strip = [final]
    offset = 0
    rolling = false
    await tick()
    spin?.cancel()
    spin = null
    playLink?.focus()
  }

  function handlePlay(dle) {
    recordPlay(dle, markAsPlayed)
  }

  function openCategorySettings() {
    $showCategoriesModal = true
  }

  function handleKeydown(event) {
    if (event.key === "Escape" && logPopupOpen) {
      $poppedUpDle = ""
      return
    }
    if (childModalOpen || event.metaKey || event.ctrlKey || event.altKey) return
    const target = event.target
    if (
      target instanceof HTMLElement &&
      /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
    )
      return
    if ((event.key === "r" || event.key === "R") && !rolling) {
      event.preventDefault()
      rollAgain()
    }
  }

  onMount(() => {
    reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches
    tick().then(() => rollButton?.focus())
    const timer = setInterval(() => (now = Date.now()), 30000)
    return () => clearInterval(timer)
  })
  onDestroy(() => {
    if (logPopupOpen) $poppedUpDle = ""
    rollId++
    spin?.cancel()
  })
</script>

<svelte:window on:keydown={handleKeydown} />

<Modal
  {onClose}
  overlay={true}
  closeOnEscape={!childModalOpen && !logPopupOpen}
  closeOnClickOutside={!childModalOpen}
>
  <div
    class="random-modal modal-frame"
    role="dialog"
    aria-modal="true"
    aria-label="Random dle"
  >
    <ModalHeader
      title="Play random"
      {onClose}
      variant="section"
      tone="orange"
    />

    <div class="body">
      <div class="main">
        {#if $randomScope}
          <div class="scope-toggle" role="group" aria-label="What to roll from">
            <button
              class="scope-btn"
              aria-pressed={!$randomAllGames}
              disabled={rolling}
              on:click={() => ($randomAllGames = false)}
            >
              {scopeLabel[0].toUpperCase() + scopeLabel.slice(1)}
            </button>
            <button
              class="scope-btn"
              aria-pressed={$randomAllGames}
              disabled={rolling}
              on:click={() => ($randomAllGames = true)}
            >
              All dles
            </button>
          </div>
        {/if}
        <p class="status">
          {#if poolSize === 0}
            No dles match your settings
          {:else if rolling}
            Rolling {chosenFrom}...
          {:else if opened}
            Opened in a new tab - chosen from {chosenFrom}
          {:else if result}
            Chosen from {chosenFrom}
          {:else}
            Ready to roll from {poolSize} {poolNoun}
          {/if}
        </p>

        <div
          class="reel"
          class:done
          class:idle={!result && !rolling}
          class:with-desc={descExtra > 0}
          style:height={descExtra
            ? `calc(var(--reel-h) + ${descExtra}px)`
            : null}
        >
          <div class="reel-stage" aria-hidden="true">
            <div
              class="reel-strip"
              bind:this={stripEl}
              style:transform={offset ? `translate3d(0, -${offset}%, 0)` : null}
            >
              {#each strip as dle, i (i)}
                <div
                  class="reel-name"
                  class:long={dle.name.length > 18}
                  style:height={i === 0 && descExtra
                    ? `calc(var(--reel-h) - 6px + ${descExtra}px)`
                    : null}
                >
                  <span>{dle.name}</span>
                  {#if i === 0 && showDesc}
                    <div
                      class="desc-wrap"
                      in:slide={{
                        duration: reducedMotion ? 0 : 350,
                        delay: 60,
                      }}
                    >
                      <p
                        class="reel-desc {descSize(dle.description)}"
                        bind:offsetHeight={descHeight}
                      >
                        {dle.description}
                      </p>
                    </div>
                  {/if}
                </div>
              {/each}
            </div>
          </div>
          <div class="reel-hint" aria-hidden="true">
            {#if done}
              <span class="reel-cta">{$clickWord} to play!</span>
            {:else}
              &nbsp;
            {/if}
          </div>
          {#if done}
            <kbd class="reel-kbd desktop-only" aria-hidden="true">Enter</kbd>
          {:else if !rolling}
            <kbd class="reel-kbd desktop-only" aria-hidden="true">R</kbd>
          {/if}

          {#if done}
            <a
              bind:this={playLink}
              class="reel-hit"
              href={result.url}
              target="_blank"
              rel="noopener"
              aria-label="Play {result.name} ({result.category})"
              on:click={() => handlePlay(result)}
            ></a>
          {:else if !rolling}
            <button
              bind:this={rollButton}
              class="reel-hit"
              aria-label="Roll from {poolSize} {poolNoun}"
              disabled={poolSize === 0}
              on:click={rollAgain}
            ></button>
          {/if}
        </div>
        <p class="sr-only" aria-live="polite">
          {#if done}You rolled {result.name}, {result.category}{/if}
        </p>

        <div class="secondary" class:concealed={!done} inert={!done}>
          <a
            class="about-btn"
            href={result ? `${base}/games/${dleSlug(result.name)}/` : undefined}
            aria-expanded={$poppedUpDle === ABOUT_POPUP}
            bind:this={aboutBtn}
            on:click={openAbout}
          >
            About this dle
          </a>
          <button class="roll-btn" on:click={rollAgain}>
            Roll again <kbd class="desktop-only">R</kbd>
          </button>
        </div>
      </div>
    </div>

    {#if result && $poppedUpDle === ABOUT_POPUP}
      <DlePopUp
        dle={result}
        section="random"
        referenceEl={aboutBtn}
        handleClickOutside={closeLogPopup}
        onPlay={(dle) => rollLog.markOpened(dle)}
      />
    {/if}

    <div class="options">
      <div class="panel-tabs">
        <button
          class="options-toggle"
          class:active={panel === "settings"}
          aria-expanded={panel === "settings"}
          aria-controls="random-options"
          on:click={() => randomSettings.togglePanel("settings")}
        >
          <HeaderIcon name="gear" size={16} />
          <span class="options-title">Settings</span>
          {#if panel !== "settings" && changedCount}
            <span class="meta">
              {changedCount}<span class="meta-word"> changed</span></span
            >
          {/if}
          <span class="chevron" class:open={panel === "settings"}>
            <HeaderIcon name="chevronDown" size={16} />
          </span>
        </button>
        <button
          class="options-toggle"
          class:active={panel === "log"}
          aria-expanded={panel === "log"}
          aria-controls="random-log"
          on:click={() => randomSettings.togglePanel("log")}
        >
          <HeaderIcon name="clock" size={16} />
          <span class="options-title">Roll log</span>
          {#if logEntries.length}
            <span class="meta">{logEntries.length}</span>
          {/if}
          <span class="chevron" class:open={panel === "log"}>
            <HeaderIcon name="chevronDown" size={16} />
          </span>
        </button>
      </div>
      {#if panel === "log"}
        <div class="log" id="random-log">
          {#if logEntries.length === 0}
            <p class="log-empty">
              {#if clearedLog}
                Log cleared.
                <button class="meta-link" on:click={undoClearLog}>Undo</button>
              {:else}
                Dles you roll will show up here.
              {/if}
            </p>
          {:else}
            <div class="log-head">
              <span
                >Last {logEntries.length}
                {logEntries.length === 1 ? "roll" : "rolls"}</span
              >
              <button class="meta-link" on:click={clearLog}>Clear</button>
            </div>
            <ol class="log-list" on:scroll={() => closeLogPopup()}>
              {#each logEntries as entry (entry.at + "-" + entry.id)}
                <li class="log-row">
                  <button
                    type="button"
                    class="log-btn"
                    aria-label="{entry.dle.name} - show details"
                    bind:this={logRefs[logKey(entry)]}
                    on:click={() => toggleLogPopup(entry)}
                  >
                    <span class="log-name">{entry.dle.name}</span>
                    {#if entry.opened}<span class="log-opened">Opened</span
                      >{/if}
                    <time
                      class="log-time"
                      datetime={new Date(entry.at).toISOString()}
                      >{ago(entry.at, now)}</time
                    >
                  </button>
                </li>
              {/each}
            </ol>
            <!-- Outside the scrolling list so the popup isn't clipped -->
            {#each logEntries as entry, i (entry.at + "-" + entry.id)}
              {#if $poppedUpDle === logKey(entry)}
                <DlePopUp
                  dle={entry.dle}
                  section="random-log"
                  position={i}
                  referenceEl={logRefs[logKey(entry)]}
                  handleClickOutside={closeLogPopup}
                  onPlay={(dle) => rollLog.markOpened(dle)}
                />
              {/if}
            {/each}
          {/if}
        </div>
      {/if}
      {#if panel === "settings"}
        <ul class="option-list" id="random-options">
          <li class="option-row">
            <label for="random-animation">Rolling animation</label>
            <ToggleSwitch
              id="random-animation"
              checked={$randomSettings.animation}
              label="Rolling animation"
              on:click={() => randomSettings.toggle("animation")}
            />
          </li>
          <li class="option-row">
            <label for="random-open"> Open right when you roll </label>
            <ToggleSwitch
              id="random-open"
              checked={$randomSettings.openRightAway}
              label="Open dles right when you roll"
              on:click={() => randomSettings.toggle("openRightAway")}
            />
          </li>
          <li class="option-row">
            <label for="random-description">Show description</label>
            <ToggleSwitch
              id="random-description"
              checked={$randomSettings.showDescription}
              label="Show description"
              on:click={() => randomSettings.toggle("showDescription")}
            />
          </li>
          <li class="option-row">
            <label for="random-skip-hidden">Skip hidden dles</label>
            <button
              class="meta-link"
              on:click={() => ($showHiddenDlesModal = true)}
            >
              {$hiddenDleIds.length} hidden
            </button>
            <ToggleSwitch
              id="random-skip-hidden"
              checked={$randomSettings.skipHidden}
              label="Skip hidden dles"
              on:click={() => randomSettings.toggle("skipHidden")}
            />
          </li>
          <li class="option-row">
            <label for="random-skip-played">Skip played dles</label>
            <button
              class="meta-link"
              on:click={() => ($showMarkedDlesModal = true)}
            >
              {$playedDleIds.length} played
            </button>
            <ToggleSwitch
              id="random-skip-played"
              checked={$randomSettings.skipPlayed}
              label="Skip played dles"
              on:click={() => randomSettings.toggle("skipPlayed")}
            />
          </li>
          <li>
            <button
              class="option-row categories-row"
              on:click={openCategorySettings}
            >
              <span class="categories-label">Categories</span>
              <span class="meta">
                {hiddenCategoryCount
                  ? `${hiddenCategoryCount} hidden`
                  : "All included"}
              </span>
              <HeaderIcon name="chevronRight" size={16} />
            </button>
          </li>
        </ul>
      {/if}
    </div>
  </div>
</Modal>

<style lang="postcss">
  .random-modal {
    width: min(26rem, 94vw);
    max-height: 92vh;
    max-height: calc(92dvh - var(--bottom-ad-offset, 0px));
  }

  .body {
    @apply flex flex-col gap-4 overflow-y-auto p-4;
  }

  .main {
    @apply flex min-w-0 flex-col gap-2.5;
  }

  .scope-toggle {
    @apply flex overflow-hidden rounded-md border-[1.5px] border-colorTextSofter;
  }

  .scope-btn {
    @apply flex flex-1 items-center justify-center bg-colorCardC px-2 py-1.5 text-sm font-medium
           text-colorText transition-colors hover:bg-hover active:bg-pressed;
    min-height: 2.25rem;
  }

  .scope-btn + .scope-btn {
    @apply border-l border-colorTextSofter;
  }

  .scope-btn[aria-pressed="true"] {
    @apply bg-colorText text-colorBackground hover:bg-colorText;
  }

  .status {
    @apply m-0 text-center text-sm text-colorTextSoft;
  }

  .reel {
    @apply relative overflow-hidden rounded-lg border-[3px] border-colorBorder bg-white
           text-center dark:bg-colorCardA;
    --reel-h: 8.5rem;
    height: var(--reel-h);
    box-shadow:
      inset 0 3px 0 rgb(0 0 0 / 0.08),
      inset 0 -3px 0 rgb(0 0 0 / 0.08);
  }

  .reel.idle {
    @apply cursor-pointer;
  }

  .reel.done {
    @apply cursor-pointer bg-colorPlay;
  }

  .reel.idle:hover,
  .reel.done:hover {
    @apply brightness-95 dark:brightness-110;
  }

  .reel:has(.reel-hit:focus-visible) {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .reel-hit {
    @apply absolute inset-0 z-10 cursor-pointer border-none bg-transparent p-0;
  }

  .reel-hit:focus-visible {
    outline: none;
  }

  .reel-hit:disabled {
    @apply cursor-default;
  }

  .reel-hint {
    @apply absolute inset-x-0 bottom-1.5 flex items-center justify-center gap-1 text-xs;
  }

  .reel-cta {
    @apply font-bold text-colorText;
  }

  .reel-kbd {
    @apply absolute bottom-2 right-2.5;
  }

  .reel.idle .reel-name {
    @apply tracking-widest;
  }

  .reel-stage {
    @apply absolute inset-0 overflow-hidden;
  }

  .reel-strip {
    @apply absolute inset-x-0 top-0 flex flex-col;
    will-change: transform;
    backface-visibility: hidden;
  }

  .reel-name.long {
    @apply text-2xl;
  }

  .reel.with-desc,
  .reel.with-desc .reel-name {
    transition: height 350ms cubic-bezier(0.2, 0.8, 0.3, 1);
  }

  @media (prefers-reduced-motion: reduce) {
    .reel.with-desc,
    .reel.with-desc .reel-name {
      transition: none;
    }
  }

  .desc-wrap {
    margin: 0 -2.25rem;
    width: calc(100% + 4.5rem);
  }

  .reel-desc {
    @apply m-0 mx-auto max-w-md pt-1.5 text-center font-medium leading-snug text-colorTextSoft;
  }

  .reel-desc.short {
    font-size: 0.9375rem;
  }

  .reel-desc.medium {
    font-size: 0.875rem;
  }

  .reel-desc.long {
    font-size: 0.8125rem;
  }

  .reel-desc.longest {
    font-size: 0.75rem;
  }

  .reel-name {
    @apply flex flex-shrink-0 flex-col items-center justify-center px-12 pb-2 text-3xl
           font-extrabold leading-tight text-colorText;
    height: calc(var(--reel-h) - 6px);
    overflow-wrap: anywhere;
  }

  .secondary.concealed {
    visibility: hidden;
  }

  .secondary {
    @apply grid grid-cols-2 gap-2;
  }

  .roll-btn,
  .about-btn {
    @apply flex items-center justify-center gap-1.5 rounded-md border-[1.5px] px-3
           text-sm font-medium no-underline;
    min-height: 2.75rem;
  }

  .roll-btn {
    @apply border-colorBorder bg-orange-300 font-bold text-zinc-900
           dark:bg-orange-800 dark:text-white;
  }

  .roll-btn:hover:not(:disabled) {
    @apply brightness-95 dark:brightness-110;
  }

  .about-btn {
    @apply border-colorTextSofter bg-colorCardC text-colorText;
  }

  .about-btn:hover {
    @apply border-colorText bg-hover text-colorText;
  }

  kbd {
    @apply rounded border border-current px-1 font-sans text-xs font-normal opacity-70;
  }

  .options {
    @apply flex flex-col gap-2 border-t border-colorNeutralSofter bg-colorCardC px-4 py-2;
  }

  .panel-tabs {
    @apply -mx-1 grid grid-cols-2 gap-1;
    container: panel-tabs / inline-size;
  }

  .options-toggle {
    @apply flex min-w-0 cursor-pointer items-center gap-1.5 rounded-md border-none bg-transparent
           px-1.5 py-1 text-sm font-medium text-colorTextSoft hover:bg-hover active:bg-pressed;
  }

  .options-toggle.active {
    @apply text-colorText;
  }

  .log {
    @apply flex flex-col gap-1.5;
  }

  .log-head {
    @apply flex items-center justify-between px-1 text-xs text-colorTextSoft;
  }

  .log-empty {
    @apply m-0 rounded-lg border border-dashed border-colorNeutralSoft px-3 py-4 text-center text-sm
           text-colorTextSoft;
  }

  .log-list {
    @apply m-0 list-none overflow-y-auto rounded-lg border border-colorNeutralSoft bg-colorBackground
           p-0;
    max-height: 15rem;
    overscroll-behavior: contain;
  }

  .log-row {
    @apply odd:bg-colorCardC even:bg-colorCardB;
  }

  .log-btn {
    @apply flex w-full cursor-pointer items-center gap-2 border-none bg-transparent px-3 text-left
           text-sm hover:bg-hover active:bg-pressed;
    min-height: 2.5rem;
  }

  .log-btn:focus-visible {
    @apply outline outline-2 -outline-offset-2 outline-blue-500;
  }

  .log-name {
    @apply min-w-0 flex-1 truncate py-2 font-medium text-colorText underline
           decoration-colorTextSoftest underline-offset-2;
  }

  .log-btn:hover .log-name {
    @apply decoration-colorText;
  }

  .log-opened {
    @apply flex-shrink-0 px-1.5 py-0.5 text-tiny font-semibold rounded border border-green-700
            text-green-700;
  }

  :global(.dark) .log-opened {
    @apply text-green-300 border-green-300;
  }

  .log-time {
    @apply flex-shrink-0 whitespace-nowrap text-xs text-colorTextSoft;
  }

  .options-toggle:hover {
    @apply text-colorText;
  }

  .options-title {
    @apply min-w-0 truncate text-left;
  }

  .options-toggle .meta {
    @apply ml-0 shrink-0 whitespace-nowrap;
  }

  .meta-word {
    @apply ml-1;
  }

  @container panel-tabs (max-width: 25rem) {
    .meta {
      @apply hidden;
    }
  }

  .chevron {
    @apply ml-auto flex shrink-0 transition-transform duration-150;
  }

  .chevron.open {
    @apply rotate-180;
  }

  @media (prefers-reduced-motion: reduce) {
    .chevron {
      @apply transition-none;
    }
  }

  .option-list {
    @apply m-0 list-none overflow-hidden rounded-lg border border-colorNeutralSoft
           bg-colorBackground p-0;
  }

  .option-list > li + li {
    @apply border-t border-colorNeutralSofter;
  }

  .option-row {
    @apply flex w-full items-center gap-2 px-3 py-1 text-sm text-colorText;
    min-height: 2.5rem;
  }

  .option-row label {
    @apply flex-1 cursor-pointer text-sm font-normal;
  }

  .meta {
    @apply ml-1 text-xs text-colorTextSoft;
  }

  .meta-link {
    @apply cursor-pointer whitespace-nowrap border-none bg-transparent p-0 text-xs
           text-colorLink underline;
  }

  .option-row :global(.track) {
    width: 2.5rem;
    height: 1.375rem;
  }

  .option-row :global(.knob) {
    width: 0.875rem;
    height: 0.875rem;
  }

  .option-row :global(.on .knob) {
    transform: translateX(1.125rem);
  }

  .option-row :global(.state) {
    display: none;
  }

  .categories-row {
    @apply cursor-pointer border-none bg-transparent text-left hover:bg-hover active:bg-pressed;
  }

  .categories-label {
    @apply flex-1;
  }

  .categories-row .meta {
    @apply ml-0;
  }

  .categories-row :global(.header-icon) {
    @apply text-colorTextSofter;
  }

  .desktop-only {
    @apply hidden;
  }

  .random-modal :is(a, button):focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  @media (min-width: 48em) {
    .random-modal {
      width: min(32rem, 94vw);
    }

    .reel {
      --reel-h: 9.5rem;
    }

    .desktop-only {
      @apply inline;
    }

    .reel-name {
      @apply text-4xl;
    }

    .reel-name.long {
      @apply text-3xl;
    }

    .reel-desc.short {
      font-size: 1.0625rem;
    }

    .reel-desc.medium {
      font-size: 1rem;
    }

    .reel-desc.long {
      font-size: 0.9375rem;
    }

    .reel-desc.longest {
      font-size: 0.875rem;
    }
  }
</style>
