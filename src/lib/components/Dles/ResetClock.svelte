<script>
  import { onMount } from "svelte"

  // reset: { time: "HH:MM", timezone: IANA zone, e.g. "America/New_York" }
  export let reset

  // "stacked": ring over a short countdown (popup side column)
  // "inline": ring beside a full sentence (details page)
  // "text": just "resets in 3h 12m"
  export let layout = "stacked"

  const DAY = 86400
  const R = 13
  const CIRC = 2 * Math.PI * R

  let now = Date.now()
  let mounted = false

  onMount(() => {
    mounted = true
    now = Date.now()
    const timer = setInterval(() => (now = Date.now()), 1000)
    return () => clearInterval(timer)
  })

  function wallSeconds(ms, timeZone) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    }).formatToParts(new Date(ms))
    const get = (type) => +parts.find((p) => p.type === type).value
    return get("hour") * 3600 + get("minute") * 60 + get("second")
  }

  function parseTime(time) {
    const [h, m = 0] = time.split(":").map(Number)
    return h * 3600 + m * 60
  }

  function formatRemaining(s) {
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    if (h > 0) return `${h}h ${m}m`
    if (m > 0) return `${m}m`
    return `${s}s`
  }

  function formatLocalTime(ms) {
    return new Date(ms).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    })
  }

  function formatZoneTime(time, timeZone) {
    const [h, m = 0] = time.split(":").map(Number)
    const d = new Date(Date.UTC(2000, 0, 1, h, m))
    const t = d.toLocaleTimeString("en-US", {
      timeZone: "UTC",
      hour: "numeric",
      minute: "2-digit",
    })
    const zone = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "short",
    })
      .formatToParts(new Date())
      .find((p) => p.type === "timeZoneName")?.value
    return h === 0 && m === 0 ? `midnight ${zone}` : `${t} ${zone}`
  }

  // time since the game's last reset
  $: elapsed =
    (wallSeconds(now, reset.timezone) - parseTime(reset.time) + DAY) % DAY
  $: remaining = DAY - elapsed
  $: fractionLeft = remaining / DAY
  $: urgent = remaining < 3600
  $: label = formatRemaining(remaining)
  $: localResetTime = formatLocalTime(now + remaining * 1000)
  $: title = `Resets in ${label} (${localResetTime} your time) — ${formatZoneTime(
    reset.time,
    reset.timezone,
  )}`
</script>

<div
  class="reset-clock"
  class:inline={layout === "inline"}
  class:text={layout === "text"}
  class:urgent
  class:pending={!mounted}
  {title}
  aria-label={title}
  role="img"
>
  {#if layout === "text"}
    resets in {label}
  {:else}
    <svg viewBox="0 0 32 32">
      <circle class="track" cx="16" cy="16" r={R} />
      <circle
        class="remaining"
        cx="16"
        cy="16"
        r={R}
        stroke-dasharray={CIRC}
        stroke-dashoffset={CIRC * (1 - fractionLeft)}
      />
      <!-- clock hands -->
      <path class="hands" d="M16 9.5V16l4 2.5" />
    </svg>
  {/if}
  {#if layout === "inline"}
    <span class="sentence">
      Resets in <strong>{label}</strong>
      <span class="resets-at">({localResetTime} your time)</span>
    </span>
  {:else if layout !== "text"}
    <span class="label">{label}</span>
  {/if}
</div>

<style lang="postcss">
  .reset-clock {
    @apply flex flex-col items-center gap-0.5 text-colorTextSofter cursor-default select-none;
  }

  svg {
    @apply w-7 h-7;
  }

  circle {
    fill: none;
    stroke-width: 3;
  }

  .track {
    stroke: currentColor;
    opacity: 0.2;
  }

  .remaining {
    @apply stroke-colorLink;
    stroke-linecap: round;
    transition: stroke-dashoffset 1s linear;
    transform: rotate(-90deg) scaleY(-1);
    transform-origin: 16px 16px;
  }

  .urgent .remaining {
    @apply stroke-orange-500;
  }

  .hands {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .pending {
    visibility: hidden;
  }

  .inline {
    @apply flex-row justify-center gap-2 text-sm text-colorTextSoft;
  }

  .inline svg {
    @apply w-5 h-5 shrink-0;
  }

  .inline strong {
    @apply font-semibold text-colorText tabular-nums;
  }

  .resets-at {
    @apply text-colorTextSofter;
  }

  .text {
    display: block;
    color: inherit;
  }

  .label {
    @apply text-[0.625rem] leading-none font-medium tabular-nums whitespace-nowrap;
  }
</style>
