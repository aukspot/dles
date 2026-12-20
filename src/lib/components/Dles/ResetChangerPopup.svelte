<script>
  import { onMount } from "svelte"
  import { toasts } from "$lib/stores/toastStore.js"
  import {
    resetOverrides,
    sendResetSuggestions,
  } from "$lib/stores/resetOverrides.js"
  import {
    DEFAULT_RESET,
    secondsToReset,
    shortTime,
    timeZones,
    userTimeZone,
  } from "$lib/js/reset.js"
  import Popover from "../Popover.svelte"
  import Button from "../Button.svelte"

  export let dle
  export let anchor = null
  export let point = null
  export let onClose

  function handleClickOutside(event) {
    const target = event.detail?.originalEvent?.target
    if (anchor?.contains(target)) return
    onClose()
  }

  const ownZone = userTimeZone()
  const existing = $resetOverrides[dle.id]
  const current = existing ?? dle.reset ?? DEFAULT_RESET

  const startTime = current.time
  const startZone = current.timezone === "Local" ? ownZone : current.timezone
  let time = startTime
  let timezone = startZone
  const zones = [...new Set([...timeZones(), timezone])].sort()
  let sending = false

  function clearOverride() {
    resetOverrides.clear(dle.id)
    toasts.show("Back to the default reset time")
    onClose()
  }

  let now = Date.now()
  let settleTimer
  onMount(() => {
    const timer = setInterval(() => (now = Date.now()), 30000)
    return () => {
      clearInterval(timer)
      clearTimeout(settleTimer)
    }
  })

  $: canSend = /^\d{2}:\d{2}$/.test(time)
  $: changed = time !== startTime || timezone !== startZone

  let settledChanged = false
  $: settle(changed)
  function settle(value) {
    clearTimeout(settleTimer)
    settleTimer = setTimeout(() => (settledChanged = value), 600)
  }
  $: resetAt = canSend
    ? now + secondsToReset({ time, timezone }, now) * 1000
    : null
  $: preview = resetAt
    ? shortTime(new Date(resetAt).getHours(), new Date(resetAt).getMinutes())
    : null

  function zoneLabel(timeZone, at) {
    const part = (timeZoneName) =>
      new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName })
        .formatToParts(at)
        .find((p) => p.type === "timeZoneName")?.value ?? ""
    const short = part("short")
    let offset = part("shortOffset")
    if (offset === "GMT") offset = "GMT+0"
    const name = /^(GMT|UTC)([+-]|$)/.test(short)
      ? timeZone.split("/").pop().replace(/_/g, " ")
      : short
    return `${name} (${offset})`
  }
  async function handleSave() {
    if (!canSend || !changed || sending) return
    resetOverrides.set(dle.id, { time, timezone })
    if (!$sendResetSuggestions) {
      toasts.show("Reset time saved", { type: "success" })
      onClose()
      return
    }

    sending = true
    const payload = {
      id: dle.id,
      name: dle.name,
      url: dle.url,
      type: "reset",
      time,
      timezone,
      reporterTimezone: ownZone,
    }
    const apiUrl = import.meta.env.DEV
      ? "http://localhost:8788/api/feedback"
      : "/api/feedback"

    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!response.ok) throw new Error()
      toasts.show("Reset time saved - suggestion received, thanks!", {
        type: "success",
      })
    } catch {
      toasts.show("Reset time saved, but couldn't send the suggestion", {
        type: "error",
      })
    } finally {
      sending = false
    }
    onClose()
  }
</script>

<Popover
  label="Reset time for {dle.name}"
  referenceEl={anchor}
  {point}
  pointTarget="#reset-time"
  class="reset-changer-popup"
  placement="bottom"
  gap={6}
  width="22rem"
  closeOnEscape
  {onClose}
  onClickOutside={handleClickOutside}
>
  <svelte:fragment slot="header">
    <div class="popover-heading">
      <h2 class="popover-title">Change reset time</h2>
      <span class="popover-subtitle"
        >for <span class="subtitle-name">{dle.name}</span></span
      >
    </div>
  </svelte:fragment>

  <form class="popover-form" on:submit|preventDefault={handleSave}>
    <p class="popover-intro">What time does a new puzzle come out for you?</p>

    <div class="row">
      <div class="field time-field">
        <input
          id="reset-time"
          class="popover-control"
          type="time"
          step="60"
          aria-label="Reset time"
          bind:value={time}
        />
      </div>
      <div class="field zone-field">
        <div class="zone-text">
          <span class="zone-name" title={timezone.replace(/_/g, " ")}
            >{zoneLabel(timezone, now)}</span
          >
          <!-- The select sits invisibly over "Change" so a click opens the native picker -->
          <span class="zone-change">
            <span aria-hidden="true">Change</span>
            <select aria-label="Change time zone" bind:value={timezone}>
              {#each zones as zone (zone)}
                <option value={zone}
                  >{zone.replace(/_/g, " ")}{zone === ownZone
                    ? " (this device)"
                    : ""}</option
                >
              {/each}
            </select>
          </span>
        </div>
      </div>
    </div>

    <div class="summary">
      {#if (preview && timezone !== ownZone) || !settledChanged}
        <p class="preview" aria-live="polite">
          {#if preview && timezone !== ownZone}
            That's <strong>{preview}</strong> on this device.{#if !settledChanged}
              <span class="current-note">(current setting)</span>{/if}
          {:else}
            This is the current setting.
          {/if}
        </p>
      {/if}
      <label class="check-row">
        <input
          type="checkbox"
          checked={$sendResetSuggestions}
          on:change={(e) => sendResetSuggestions.set(e.currentTarget.checked)}
        />
        <span>Let aukspot know the reset time is wrong.</span>
      </label>
    </div>

    <div class="footer">
      <Button
        variant="primary"
        class="popover-submit"
        disabled={!canSend || !(changed || settledChanged) || sending}
        >{#if sending}<span class="load-spinner mr-2" aria-hidden="true"
          ></span>Saving{:else}Save{/if}</Button
      >
      {#if existing}
        <button type="button" class="clear-btn" on:click={clearOverride}
          >Reset to default</button
        >
      {/if}
    </div>
  </form>
</Popover>

<style lang="postcss">
  .row {
    @apply flex items-center gap-2;
  }

  .field {
    @apply flex min-w-0 flex-col gap-1;
  }

  .time-field {
    @apply shrink-0;
  }

  .zone-field {
    @apply flex-1;
  }

  :global(.dark) .zone-change select {
    color-scheme: dark;
  }

  .zone-text {
    @apply flex min-h-10 min-w-0 items-center gap-2 text-sm leading-tight text-colorText;
  }

  .zone-name {
    @apply min-w-0;
    overflow-wrap: anywhere;
  }

  .zone-change {
    @apply relative shrink-0 rounded px-1 py-0.5 text-xs text-colorLink underline
           underline-offset-2 hover:bg-hover;
  }

  .zone-change select {
    @apply absolute inset-0 m-0 h-full w-full cursor-pointer opacity-0;
    font-size: 16px;
  }

  .zone-change:has(select:focus-visible) {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .current-note {
    @apply text-colorTextSofter;
  }

  .summary {
    @apply flex flex-col divide-y divide-colorTextSoftest overflow-hidden rounded-md border
           border-colorTextSoftest bg-colorCardC text-xs;
  }

  .preview {
    @apply m-0 px-2.5 py-1.5 text-colorTextSoft;
  }

  .preview strong {
    @apply font-semibold text-colorText;
  }

  .check-row {
    @apply flex cursor-pointer items-center gap-2 px-2.5 py-1.5 text-xs text-colorText
           hover:bg-hover;
  }

  .check-row input {
    @apply m-0 h-3.5 w-3.5 cursor-pointer;
  }

  .footer {
    @apply flex flex-col items-center gap-1.5;
  }

  .clear-btn {
    @apply m-0 rounded border-none bg-transparent px-2 py-1 text-xs text-colorTextSoft underline
           underline-offset-2 hover:text-colorText;
    font-family: inherit;
  }

  :global(.popover.reset-changer-popup) {
    z-index: 1200;
  }
</style>
