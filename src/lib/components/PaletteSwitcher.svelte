<script>
  // Dev only: flips between the alternative dark palettes in app.css and
  // trial fonts, until they're offered to users as themes.
  import { onMount } from "svelte"
  import { useTheme } from "$lib/composables/useTheme.js"
  import {
    clearStreaks,
    getDayOffset,
    seedStreaks,
    setDayOffset,
  } from "$lib/js/devStreaks.js"

  const palettes = [
    { id: "", label: "Classic" },
    { id: "oled", label: "OLED" },
    { id: "midnight", label: "Midnight" },
    { id: "slate", label: "Slate" },
    { id: "slate-plus", label: "Slate+" },
    { id: "graphite", label: "Graphite" },
    { id: "dimmed", label: "Dimmed" },
    { id: "espresso", label: "Espresso" },
    { id: "forest", label: "Forest" },
    { id: "plum", label: "Plum" },
  ]

  const sansFonts = [
    ["Inter", "400..700"],
    ["Nunito", "400..700"],
    ["DM Sans", "400..700"],
    ["Outfit", "400..700"],
    ["Manrope", "400..700"],
    ["Plus Jakarta Sans", "400..700"],
    ["Figtree", "400..700"],
    ["Work Sans", "400..700"],
    ["Rubik", "400..700"],
    ["Lexend", "400..700"],
    ["Space Grotesk", "400..700"],
    ["Source Sans 3", "400..700"],
    ["Open Sans", "400..700"],
    ["Roboto", "400..700"],
    ["Quicksand", "400..700"],
    ["Poppins", "400;500;600;700"],
    ["IBM Plex Sans", "400;500;600;700"],
    ["Lato", "400;700"],
    ["Atkinson Hyperlegible", "400;700"],
  ]

  const monoFonts = [
    ["Fira Mono", "400;500;700"],
    ["JetBrains Mono", "400..700"],
    ["Fira Code", "400..700"],
    ["Roboto Mono", "400..700"],
    ["Source Code Pro", "400..700"],
    ["Red Hat Mono", "400..700"],
    ["IBM Plex Mono", "400;500;600;700"],
    ["DM Mono", "400;500"],
    ["Space Mono", "400;700"],
  ]

  const SAME_AS_SANS = "__sans__"

  const KEY = "devDarkPalette"
  const SANS_KEY = "devFontSans"
  const MONO_KEY = "devFontMono"
  const PASTEL_LIGHT_KEY = "devPastelLight"
  const PASTEL_DARK_KEY = "devPastelDark"
  const COLLAPSED_KEY = "devPaletteCollapsed"

  const { toggleTheme } = useTheme()

  let active = ""
  let dark = true
  let pastelLight = false
  let pastelDark = false
  let collapsed = false
  let sans = ""
  let mono = ""

  function loadFont(name, weights) {
    const id = `dev-font-${name.replace(/\s+/g, "-")}`
    if (document.getElementById(id)) return
    const link = document.createElement("link")
    link.id = id
    link.rel = "stylesheet"
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(name)}:wght@${weights}&display=swap`
    document.head.appendChild(link)
  }

  function setFont(kind, name) {
    const list = kind === "sans" ? sansFonts : monoFonts
    const style = document.documentElement.style
    const found = list.find(([n]) => n === name)
    if (found) {
      loadFont(...found)
      style.setProperty(
        `--font-${kind}`,
        `"${name}", ${kind === "sans" ? "sans-serif" : "monospace"}`,
      )
    } else if (kind === "mono" && name === SAME_AS_SANS) {
      style.setProperty("--font-mono", "var(--font-sans)")
    } else {
      name = ""
      style.removeProperty(`--font-${kind}`)
    }
    if (kind === "sans") sans = name
    else mono = name
    try {
      localStorage.setItem(kind === "sans" ? SANS_KEY : MONO_KEY, name)
    } catch {}
  }

  function setCollapsed(on) {
    collapsed = on
    try {
      localStorage.setItem(COLLAPSED_KEY, on ? "1" : "")
    } catch {}
  }

  function setPastelLight(on) {
    pastelLight = on
    document.documentElement.classList.toggle("pastel-light", on)
    try {
      localStorage.setItem(PASTEL_LIGHT_KEY, on ? "1" : "")
    } catch {}
  }

  function setPastelDark(on) {
    pastelDark = on
    document.documentElement.classList.toggle("pastel-dark", on)
    try {
      localStorage.setItem(PASTEL_DARK_KEY, on ? "1" : "")
    } catch {}
  }

  function toggleDark() {
    toggleTheme()
    dark = document.documentElement.classList.contains("dark")
  }

  function apply(id) {
    const html = document.documentElement
    for (const p of palettes) if (p.id) html.classList.remove(`palette-${p.id}`)
    if (id) html.classList.add(`palette-${id}`)
    active = id
    try {
      localStorage.setItem(KEY, id)
    } catch {}
  }

  onMount(() => {
    let saved = ""
    try {
      saved = localStorage.getItem(KEY) ?? ""
    } catch {}
    apply(saved)
    try {
      setPastelLight(localStorage.getItem(PASTEL_LIGHT_KEY) === "1")
    } catch {}
    try {
      setPastelDark(localStorage.getItem(PASTEL_DARK_KEY) === "1")
    } catch {}
    try {
      collapsed = localStorage.getItem(COLLAPSED_KEY) === "1"
    } catch {}
    dark = document.documentElement.classList.contains("dark")
    try {
      setFont("sans", localStorage.getItem(SANS_KEY) ?? "")
      setFont("mono", localStorage.getItem(MONO_KEY) ?? "")
    } catch {}
    dayOffset = getDayOffset()
  })

  let dayOffset = 0

  function shiftDay(days) {
    dayOffset = days === 0 ? 0 : dayOffset + days
    setDayOffset(dayOffset)
  }

  function streakAction(e) {
    const action = e.currentTarget.value
    e.currentTarget.value = ""
    if (action === "seed") seedStreaks()
    if (action === "clear") clearStreaks()
  }
</script>

<div class="switcher" role="group" aria-label="Dark palette (dev only)">
  {#if collapsed}
    <button
      type="button"
      title="Show theme switcher"
      on:click={() => setCollapsed(false)}>Themes</button
    >
  {:else}
    <button
      type="button"
      class="hide-btn"
      title="Hide theme switcher"
      aria-label="Hide theme switcher"
      on:click={() => setCollapsed(true)}>×</button
    >
    <button type="button" class="dark-btn" on:click={toggleDark}>
      {dark ? "Light" : "Dark"} mode
    </button>
    {#if dark}
      <button
        type="button"
        aria-pressed={pastelDark}
        on:click={() => setPastelDark(!pastelDark)}
      >
        Pastel
      </button>
    {:else}
      <button
        type="button"
        aria-pressed={pastelLight}
        on:click={() => setPastelLight(!pastelLight)}
      >
        Pastel
      </button>
    {/if}
    {#each palettes as p}
      <button
        type="button"
        aria-pressed={active === p.id}
        on:click={() => apply(p.id)}>{p.label}</button
      >
    {/each}
    <select
      aria-label="Sans font"
      title="Sans font"
      value={sans}
      on:change={(e) => setFont("sans", e.currentTarget.value)}
    >
      <option value="">Sans: Default (IBM Plex Sans)</option>
      {#each sansFonts as [name]}
        <option value={name}>Sans: {name}</option>
      {/each}
    </select>
    <select
      aria-label="Mono font"
      title="Mono font"
      value={mono}
      on:change={(e) => setFont("mono", e.currentTarget.value)}
    >
      <option value="">Mono: Default (Space Mono)</option>
      <option value={SAME_AS_SANS}>Mono: Same as sans</option>
      {#each monoFonts as [name]}
        <option value={name}>Mono: {name}</option>
      {/each}
    </select>
    <select aria-label="Streaks" title="Simulate streaks" on:change={streakAction}>
      <option value="">Streaks...</option>
      <option value="seed">Seed favorites + 25 random</option>
      <option value="clear">Clear all streaks</option>
    </select>
    <span class="day-shift" title="Pretend today is shifted (streaks only)">
      <button type="button" on:click={() => shiftDay(-1)}>-1d</button>
      <button
        type="button"
        aria-pressed={dayOffset !== 0}
        title="Reset to real today"
        on:click={() => shiftDay(0)}
        >Day {dayOffset > 0 ? "+" : ""}{dayOffset}</button
      >
      <button type="button" on:click={() => shiftDay(1)}>+1d</button>
    </span>
  {/if}
</div>

<style>
  .switcher {
    position: fixed;
    left: 8px;
    bottom: 8px;
    z-index: 5000;
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 4px;
    border-radius: 8px;
    background: #000c;
    font:
      12px/1 system-ui,
      sans-serif;
  }

  button {
    padding: 6px 8px;
    border: 1px solid #fff4;
    border-radius: 6px;
    background: transparent;
    color: #fff;
    cursor: pointer;
  }

  select {
    padding: 5px 6px;
    border: 1px solid #fff4;
    border-radius: 6px;
    background: #000;
    color: #fff;
    font: inherit;
    cursor: pointer;
  }

  button[aria-pressed="true"] {
    background: #fff;
    color: #000;
  }

  .hide-btn {
    padding: 6px 7px;
    border-color: transparent;
    font-size: 14px;
  }

  .day-shift {
    display: flex;
    gap: 2px;
  }

  .dark-btn {
    border-color: #fc6;
    color: #fc6;
  }
</style>
