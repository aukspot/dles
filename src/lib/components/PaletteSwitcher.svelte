<script>
  // Dev only: flips between the alternative dark palettes in app.css, until
  // they're offered to users as themes.
  import { onMount } from "svelte"
  import { useTheme } from "$lib/composables/useTheme.js"

  const palettes = [
    { id: "", label: "Midnight" },
    { id: "classic", label: "Classic" },
    { id: "slate", label: "Slate" },
    { id: "slate-plus", label: "Slate+" },
  ]

  const KEY = "devDarkPalette"
  const VIVID_KEY = "devVivid"
  const COLLAPSED_KEY = "devPaletteCollapsed"

  const { toggleTheme } = useTheme()

  let active = ""
  let dark = true
  let vivid = false
  let collapsed = false

  function setCollapsed(on) {
    collapsed = on
    try {
      localStorage.setItem(COLLAPSED_KEY, on ? "1" : "")
    } catch {}
  }

  function setVivid(on) {
    vivid = on
    document.documentElement.classList.toggle("vivid", on)
    try {
      localStorage.setItem(VIVID_KEY, on ? "1" : "")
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
      setVivid(localStorage.getItem(VIVID_KEY) === "1")
    } catch {}
    try {
      collapsed = localStorage.getItem(COLLAPSED_KEY) === "1"
    } catch {}
    dark = document.documentElement.classList.contains("dark")
  })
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
    <button
      type="button"
      aria-pressed={vivid}
      on:click={() => setVivid(!vivid)}
    >
      Vivid
    </button>
    {#each palettes as p}
      <button
        type="button"
        aria-pressed={active === p.id}
        on:click={() => apply(p.id)}>{p.label}</button
      >
    {/each}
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

  button[aria-pressed="true"] {
    background: #fff;
    color: #000;
  }

  .hide-btn {
    padding: 6px 7px;
    border-color: transparent;
    font-size: 14px;
  }

  .dark-btn {
    border-color: #fc6;
    color: #fc6;
  }
</style>
