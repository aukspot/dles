<script>
  import { clickWord } from "$lib/js/clickWord"
  import {
    dles,
    playedDleIds,
    playedDleIdsSet,
    autoMarkPlayed,
    autoResetPlayed,
  } from "$lib/stores"
  import { usePlayedDles } from "$lib/composables/usePlayedDles.js"
  import { setPlayedAt } from "$lib/js/playedResets.js"
  import { isLocalStorageAvailable } from "$lib/js/localStorage.js"
  import Modal from "../Modal.svelte"
  import ModalHeader from "../ModalHeader.svelte"
  import Button from "../Button.svelte"
  import IconX from "../Icons/IconX.svelte"
  import DleResultRows from "./DleResultRows.svelte"

  export let onClose

  // Set false when a parent modal already holds the scroll lock.
  export let lockScroll = true
  const playedDlesComposable = usePlayedDles()

  let undoData = null

  // Get dles in the order they were marked (playedDleIds preserves order)
  $: markedDlesList = $playedDleIds
    .map((id) => $dles.find((dle) => dle.id === id))
    .filter(Boolean)

  let order = []
  let justUnmarked = new Set()

  $: order = [...order, ...$playedDleIds.filter((id) => !order.includes(id))]

  $: rows = order
    .filter((id) => $playedDleIdsSet.has(id) || justUnmarked.has(id))
    .map((id) => $dles.find((dle) => dle.id === id))
    .filter(Boolean)

  function toggleMarked(dle) {
    if ($playedDleIdsSet.has(dle.id)) {
      playedDlesComposable.unmarkAsPlayed(dle)
      justUnmarked = new Set(justUnmarked).add(dle.id)
    } else {
      playedDlesComposable.markAsPlayed(dle, true)
    }
  }

  function handleUnmarkAll() {
    const previousPlayedDles = playedDlesComposable.resetPlayedDles()
    justUnmarked = new Set()
    const count = previousPlayedDles.length

    if (isLocalStorageAvailable()) {
      localStorage.playedDlesLastReset = new Date().toDateString()
    }

    if (count > 0) {
      undoData = { ids: previousPlayedDles, count }
    }
  }

  function handleUndo() {
    if (undoData) {
      // Restore the played dles
      for (const id of undoData.ids) {
        const dle = $dles.find((d) => d.id === id)
        if (dle) {
          playedDlesComposable.markAsPlayed(dle, true)
        }
      }
      undoData = null
    }
  }

  function toggleAutoMarkPlayed() {
    $autoMarkPlayed = !$autoMarkPlayed
    if (isLocalStorageAvailable()) {
      localStorage.autoMarkPlayed = $autoMarkPlayed.toString()
    }
  }

  function toggleAutoResetPlayed() {
    $autoResetPlayed = !$autoResetPlayed
    if (isLocalStorageAvailable()) {
      localStorage.autoResetPlayed = $autoResetPlayed.toString()
      if ($autoResetPlayed) {
        localStorage.playedDlesLastReset = new Date().toDateString()
      }
    }
    if ($autoResetPlayed) {
      const now = Date.now()
      setPlayedAt(Object.fromEntries($playedDleIds.map((id) => [id, now])))
    }
  }
</script>

<Modal {onClose} overlay={true} zIndex={1000} {lockScroll} fullscreenMobile>
  <div class="modal-container modal-frame">
    <ModalHeader title="Marked as played today" {onClose} variant="section" />

    <div class="modal-content">
      <!-- List Section -->
      <div class="list-section">
        {#if rows.length === 0 && !undoData}
          <div class="empty-state">No dles marked as played yet.</div>
        {:else}
          <div class="list-header">
            {#if undoData}
              <span class="undo-message"
                >Unmarked {undoData.count}
                {undoData.count === 1 ? "dle" : "dles"}</span
              >
              <button class="undo-btn" on:click={handleUndo}>Undo</button>
            {:else}
              <span class="list-count"
                >{markedDlesList.length}
                {markedDlesList.length === 1 ? "dle" : "dles"} marked as played</span
              >
              <button class="unmark-all-btn" on:click={handleUnmarkAll}>
                Reset
              </button>
            {/if}
          </div>
          <DleResultRows
            dles={rows}
            section="played-modal"
            actionLabel={(dle) =>
              $playedDleIdsSet.has(dle.id)
                ? `Unmark ${dle.name} as played`
                : `Mark ${dle.name} as played again`}
            rowClass={(dle) => ($playedDleIdsSet.has(dle.id) ? "" : "unmarked")}
            on:action={(e) => toggleMarked(e.detail)}
            let:dle
          >
            {#if $playedDleIdsSet.has(dle.id)}
              <span class="unmark-icon"><IconX /></span>
            {:else}
              <span class="changed-message">
                <span class="changed-text">Unmarked!</span>
                <span>{$clickWord} to undo</span>
              </span>
            {/if}
          </DleResultRows>
        {/if}
      </div>

      <ul class="group-card group-card-rows settings">
        <li>
          <label class="check-row">
            <input
              type="checkbox"
              checked={$autoMarkPlayed}
              on:change={toggleAutoMarkPlayed}
            />
            <span>Mark as played when opened</span>
          </label>
        </li>
        <li>
          <label class="check-row">
            <input
              type="checkbox"
              checked={$autoResetPlayed}
              on:change={toggleAutoResetPlayed}
            />
            <span>Unmark each game when it resets</span>
          </label>
        </li>
      </ul>
    </div>
    <div class="mobile-close">
      <Button
        variant="secondary"
        size="md"
        fullWidth
        uppercase
        on:click={onClose}
      >
        Close
      </Button>
    </div>
  </div>
</Modal>

<style lang="postcss">
  .modal-container {
    width: min(400px, 90vw);
    max-height: 80vh;
    display: flex;
    flex-direction: column;
  }

  .modal-content {
    @apply p-3 flex flex-col gap-3 overflow-hidden;
    flex: 1;
    min-height: 0;
  }

  .settings {
    @apply flex-shrink-0;
  }

  .check-row input {
    @apply cursor-pointer;
  }

  .undo-message {
    @apply text-xs text-colorTextSoft;
  }

  .undo-btn {
    @apply px-2.5 py-1 text-xs font-medium rounded-md bg-colorCardC text-colorText border-[1.5px] border-colorTextSofter hover:border-colorText hover:bg-hover active:bg-pressed transition-colors;
  }

  .list-section {
    @apply flex flex-col gap-2 overflow-hidden;
    flex: 1;
    min-height: 0;
  }

  .list-header {
    @apply flex justify-between items-center;
  }

  .list-count {
    @apply text-xs text-colorTextSoft font-bold;
  }

  .unmark-all-btn {
    @apply px-2.5 py-1 text-xs font-medium rounded-md bg-colorCardC text-colorText border-[1.5px] border-colorTextSofter hover:border-colorText hover:bg-hover active:bg-pressed transition-colors;
  }

  .empty-state {
    @apply text-center text-colorTextSoft py-8 text-sm;
  }

  .list-section :global(.results-container) {
    @apply flex-1;
    min-height: 0;
    max-height: 300px;
  }

  .changed-message {
    @apply flex flex-col text-right text-xs leading-tight text-colorText;
  }

  .changed-text {
    @apply font-bold;
  }

  .list-section :global(.rows > .row.unmarked .dle-info) {
    @apply opacity-50;
  }

  .unmark-icon {
    @apply flex rounded-md p-1 text-colorTextSofter transition-colors;
  }

  :global(.row:hover) .unmark-icon {
    @apply text-colorText;
  }

  .unmark-icon :global(svg) {
    @apply h-5 w-5;
    stroke-width: 2;
  }

  .mobile-close {
    @apply hidden;
  }

  @media (max-width: 767.98px) {
    .modal-container {
      width: 100%;
      height: 100%;
      max-height: none;
    }

    .list-section :global(.results-container) {
      max-height: none;
    }

    .mobile-close {
      @apply block flex-shrink-0 px-3 pt-1;
      padding-bottom: calc(0.75rem + env(safe-area-inset-bottom));
    }
  }
</style>
