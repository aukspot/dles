<script>
  import { onMount } from "svelte"
  import { persisted } from "$lib/js/persisted.js"
  import { dles, archivedDles, poppedUpDle } from "$lib/stores"
  import { streaks, playTimes, dayNumber } from "$lib/js/streaks.js"
  import { playedAt } from "$lib/js/playedResets.js"
  import { dleSlug } from "$lib/js/utilities.js"
  import Popover from "../Popover.svelte"
  import HeaderIcon from "../Header/HeaderIcon.svelte"
  import DlePopUp from "./DlePopUp.svelte"
  import GameIcon from "./GameIcon.svelte"
  import {
    customLinks,
    removedCustomLinks,
    loadCustomLinks,
    toDisplayLink,
  } from "$lib/composables/useCustomLinks.js"
  import { isCustomId } from "$lib/js/trackedIds.js"
  import removedNames from "$lib/data/removed_names.json"

  const DAY = 86400000
  const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"]
  const LEVELS = 4
  const SECTION = "history"

  const collapsed = persisted("playHistoryCollapsed", false)
  onMount(loadCustomLinks)

  function toggleCollapsed() {
    $collapsed = !$collapsed
    if ($collapsed) closePopups()
  }

  $: byId = new Map([...$archivedDles, ...$dles].map((dle) => [dle.id, dle]))
  const removedById = new Map(
    Object.entries(removedNames).map(([id, name]) => [
      id,
      { id, name, removed: true, color: "rgb(128 128 128 / 0.3)" },
    ]),
  )
  $: customById = new Map([
    ...Object.entries($removedCustomLinks).map(([id, name]) => [
      id,
      { id, name, custom: true, color: "rgb(128 128 128 / 0.3)" },
    ]),
    ...$customLinks.map((link) => [
      link.id,
      { ...toDisplayLink(link), custom: true },
    ]),
  ])

  $: playTime = (day, id) => {
    const logged = $playTimes[day]?.[id]
    if (logged) return logged
    const stamp = $playedAt[id]
    return stamp && dayNumber(new Date(stamp)) === day ? stamp : null
  }

  $: played = (() => {
    const games = new Map()
    for (const [id, runs] of Object.entries($streaks)) {
      const dle = byId.get(Number(id)) ??
        customById.get(id) ??
        removedById.get(id) ?? {
          id,
          name: isCustomId(id) ? "Custom link" : `Game #${id}`,
        }
      for (const [start, end] of runs) {
        for (let day = start; day <= end; day++) {
          if (!games.has(day)) games.set(day, [])
          games.get(day).push(dle)
        }
      }
    }
    for (const [day, list] of games) {
      const time = (dle) => playTime(day, dle.id)
      list.sort(
        (a, b) =>
          (time(b) ?? -Infinity) - (time(a) ?? -Infinity) ||
          a.name.localeCompare(b.name),
      )
    }
    return games
  })()

  const today = dayNumber()
  $: firstDay = played.size ? Math.min(...played.keys()) : today

  let shown = today
  $: games = played.get(shown) ?? []

  function showDay(day) {
    shown = Math.max(firstDay, Math.min(today, day))
    $poppedUpDle = ""
  }

  const dateOf = (day) => new Date(day * DAY)

  const shortDate = (date, withYear) =>
    date.toLocaleDateString(undefined, {
      timeZone: "UTC",
      weekday: "short",
      month: "short",
      day: "numeric",
      ...(withYear && { year: "numeric" }),
    })

  function dayLabel(day) {
    if (day === today) return "Today"
    if (day === today - 1) return "Yesterday"
    const withYear =
      dateOf(day).getUTCFullYear() !== dateOf(today).getUTCFullYear()
    return shortDate(dateOf(day), withYear)
  }

  $: sizerLabels = (() => {
    const year = dateOf(today).getUTCFullYear()
    const withYear = dateOf(firstDay).getUTCFullYear() !== year
    const labels = new Set(["Today", "Yesterday"])
    for (let month = 0; month < 12; month++)
      for (let day = 22; day <= 28; day++)
        labels.add(shortDate(new Date(Date.UTC(year, month, day)), withYear))
    return [...labels]
  })()

  const longLabel = (day) =>
    dateOf(day).toLocaleDateString(undefined, {
      timeZone: "UTC",
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    })

  const gamesLabel = (count) => `${count} game${count === 1 ? "" : "s"}`

  let pickerBtn
  let pickerOpen = false
  let year
  let month

  function togglePicker() {
    pickerOpen = !pickerOpen
    if (pickerOpen) {
      year = dateOf(shown).getUTCFullYear()
      month = dateOf(shown).getUTCMonth()
    }
  }

  function shiftMonth(by) {
    const date = new Date(Date.UTC(year, month + by, 1))
    year = date.getUTCFullYear()
    month = date.getUTCMonth()
  }

  function pickDay(day) {
    showDay(day)
    pickerOpen = false
  }

  $: busiest = Math.max(1, ...[...played.values()].map((list) => list.length))
  const level = (count) => (count ? Math.ceil((count / busiest) * LEVELS) : 0)

  $: monthStart = Date.UTC(year, month, 1) / DAY
  $: atFirstMonth = monthStart <= firstDay
  $: atLastMonth = Date.UTC(year, month + 1, 1) / DAY > today
  $: cells = pickerOpen
    ? [
        ...Array(dateOf(monthStart).getUTCDay()).fill(null),
        ...Array.from(
          { length: new Date(Date.UTC(year, month + 1, 0)).getUTCDate() },
          (_, i) => monthStart + i,
        ),
      ]
    : []
  $: monthTitle = pickerOpen
    ? dateOf(monthStart).toLocaleDateString(undefined, {
        timeZone: "UTC",
        month: "long",
        year: "numeric",
      })
    : ""

  const gameKey = (dle) => `${SECTION}-${dle.id}`
  let gameAnchors = {}

  function openGame(event, dle) {
    if (event.ctrlKey || event.metaKey) return
    event.preventDefault()
    const key = gameKey(dle)
    $poppedUpDle = $poppedUpDle === key ? "" : key
  }

  $: openDle = games.find((dle) => $poppedUpDle === gameKey(dle))

  function handleGameClickOutside(event) {
    const target = event.detail?.originalEvent?.target
    if (target?.closest?.(".dlePopUp")) return
    $poppedUpDle = ""
  }

  function closePopups() {
    pickerOpen = false
    if (openDle) $poppedUpDle = ""
  }
</script>

{#if played.size}
  <section
    class="group-card"
    class:collapsed={$collapsed}
    aria-labelledby="play-history-title"
  >
    <div class="group-card-head">
      <span class="group-card-title-group">
        <h2 id="play-history-title" class="group-card-title">Play history</h2>
        <button
          type="button"
          class="group-card-toggle"
          aria-expanded={!$collapsed}
          aria-controls="play-history-body"
          on:click={toggleCollapsed}>{$collapsed ? "Show" : "Hide"}</button
        >
      </span>
      {#if !$collapsed}
        <span class="day-nav">
          <button
            type="button"
            class="nav-btn"
            disabled={shown <= firstDay}
            aria-label="Previous day"
            title="Previous day"
            on:click={() => showDay(shown - 1)}
            ><HeaderIcon name="chevronLeft" size={16} /></button
          >
          <button
            type="button"
            class="day-btn"
            bind:this={pickerBtn}
            aria-expanded={pickerOpen}
            title="Pick a day"
            on:click={togglePicker}
            ><HeaderIcon name="calendar" size={14} /><span class="day-label"
              >{#each sizerLabels as label}<span
                  class="day-sizer"
                  aria-hidden="true">{label}</span
                >{/each}<span>{dayLabel(shown)}</span></span
            ></button
          >
          <button
            type="button"
            class="nav-btn"
            disabled={shown >= today}
            aria-label="Next day"
            title="Next day"
            on:click={() => showDay(shown + 1)}
            ><HeaderIcon name="chevronRight" size={16} /></button
          >
        </span>
      {/if}
    </div>
    <div id="play-history-body" hidden={$collapsed}>
      {#if games.length}
        <ul class="group-card-rows day-games">
          {#each games as dle (dle.id)}
            <li class="game-row">
              <GameIcon {dle} size={18} />
              {#if dle.custom && dle.url}
                <a href={dle.url} target="_blank" rel="noopener noreferrer"
                  >{dle.name}<span class="sr-only">
                    (opens in a new tab)</span
                  ></a
                >
              {:else if dle.removed}
                <a href="/games/{dleSlug(dle.name)}/">{dle.name}</a>
              {:else if dle.url}
                <a
                  href="/games/{dleSlug(dle.name)}/"
                  aria-expanded={$poppedUpDle === gameKey(dle)}
                  bind:this={gameAnchors[dle.id]}
                  on:click={(e) => openGame(e, dle)}>{dle.name}</a
                >
              {:else}
                <span>{dle.name}</span>
              {/if}
            </li>
          {/each}
        </ul>
      {:else}
        <p class="empty">
          No games played {shown === today ? "yet today" : "on this day"}.
        </p>
      {/if}
    </div>
  </section>
{/if}

{#if pickerOpen}
  <Popover
    label="Pick a day"
    referenceEl={pickerBtn}
    placement="bottom"
    gap={6}
    width="15.5rem"
    closeOnEscape
    onClose={() => (pickerOpen = false)}
    onClickOutside={(event) => {
      const target = event.detail?.originalEvent?.target
      if (pickerBtn?.contains(target)) return
      pickerOpen = false
    }}
  >
    <svelte:fragment slot="header">
      <div class="popover-heading">
        <h2 class="popover-title">Pick a day</h2>
      </div>
    </svelte:fragment>
    <div class="picker">
      <div class="month-nav">
        <button
          type="button"
          class="nav-btn"
          disabled={atFirstMonth}
          aria-label="Previous month"
          on:click={() => shiftMonth(-1)}
          ><HeaderIcon name="chevronLeft" size={16} /></button
        >
        <strong>{monthTitle}</strong>
        <button
          type="button"
          class="nav-btn"
          disabled={atLastMonth}
          aria-label="Next month"
          on:click={() => shiftMonth(1)}
          ><HeaderIcon name="chevronRight" size={16} /></button
        >
      </div>
      <div class="grid">
        {#each WEEKDAYS as weekday}<span class="weekday">{weekday}</span>{/each}
        {#each cells as day}
          {#if day === null}
            <span></span>
          {:else}
            {@const count = played.get(day)?.length ?? 0}
            <button
              type="button"
              class="heat-cell level-{level(count)}"
              aria-pressed={day === shown}
              disabled={day < firstDay || day > today}
              title="{longLabel(day)} - {gamesLabel(count)}"
              on:click={() => pickDay(day)}>{dateOf(day).getUTCDate()}</button
            >
          {/if}
        {/each}
      </div>
      <div class="legend" aria-hidden="true">
        Less
        {#each Array(LEVELS + 1) as _, i}<span class="swatch level-{i}"
          ></span>{/each}
        More
      </div>
    </div>
  </Popover>
{/if}

{#if openDle}
  {#key openDle.id}
    <DlePopUp
      dle={openDle}
      section={SECTION}
      referenceEl={gameAnchors[openDle.id]}
      handleClickOutside={handleGameClickOutside}
    />
  {/key}
{/if}

<style lang="postcss">
  #play-history-body[hidden] {
    display: none;
  }

  .day-nav {
    @apply flex items-center gap-0.5;
  }

  .nav-btn {
    @apply flex h-6 w-6 cursor-pointer items-center justify-center rounded border-none
           bg-transparent p-0 text-colorText hover:bg-hover
           disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent;
  }

  .day-btn {
    @apply flex h-6 cursor-pointer items-center gap-1.5 rounded border-none bg-transparent px-1.5
           text-xs font-semibold text-colorText hover:bg-hover;
    font-family: inherit;
  }

  .day-label {
    @apply flex flex-col items-center whitespace-nowrap;
  }

  .day-sizer {
    @apply h-0 overflow-hidden;
    visibility: hidden;
  }

  .day-btn[aria-expanded="true"] {
    @apply bg-hover;
  }

  .nav-btn:focus-visible,
  .day-btn:focus-visible,
  .heat-cell:focus-visible {
    @apply outline outline-2 outline-offset-1 outline-blue-500;
  }

  .day-games {
    max-height: 12rem;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  @media (pointer: coarse) {
    .day-games {
      overscroll-behavior: auto;
    }
  }

  .game-row {
    @apply flex items-center gap-2 px-3 py-1 text-sm;
  }

  .game-row:nth-child(even) {
    background: rgb(128 128 128 / 0.08);
  }

  .game-row a {
    @apply min-w-0 truncate font-medium text-colorTextSofter underline decoration-colorTextSoftest underline-offset-2
           hover:decoration-colorText hover:text-colorText;
  }

  .empty {
    @apply m-0 px-3 py-3 text-sm text-colorTextSoft;
  }

  .picker {
    @apply flex flex-col gap-1.5 bg-colorCardC p-3 dark:bg-colorCardA;
    --heat: 34 197 94;
  }

  .month-nav {
    @apply flex items-center justify-between text-sm;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 2px;
    font-size: 0.7rem;
    text-align: center;
  }

  .weekday {
    @apply text-colorTextSoft;
  }

  .heat-cell {
    @apply m-0 flex cursor-pointer items-center justify-center rounded-sm p-0 text-colorText
           disabled:cursor-default disabled:opacity-30;
    aspect-ratio: 1;
    border: 1px solid rgb(128 128 128 / 0.25);
    font: inherit;
  }

  .heat-cell[aria-pressed="true"] {
    outline: 2px solid currentColor;
    outline-offset: -1px;
  }

  .level-0 {
    background: transparent;
  }
  .level-1 {
    background: rgb(var(--heat) / 0.25);
  }
  .level-2 {
    background: rgb(var(--heat) / 0.5);
  }
  .level-3 {
    background: rgb(var(--heat) / 0.75);
  }
  .level-4 {
    background: rgb(var(--heat) / 1);
  }

  .legend {
    @apply flex items-center justify-end text-colorTextSoft;
    gap: 2px;
    font-size: 0.7rem;
  }

  .swatch {
    width: 0.7rem;
    height: 0.7rem;
    border: 1px solid rgb(128 128 128 / 0.25);
    border-radius: 2px;
  }
</style>
