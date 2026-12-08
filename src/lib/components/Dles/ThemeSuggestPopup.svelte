<script>
  import { toasts } from "$lib/stores/toastStore.js"
  import Popover from "../Popover.svelte"
  import Button from "../Button.svelte"

  export let dle
  export let categoryThemes = []
  export let anchor = null
  export let point = null
  export let onClose

  function handleClickOutside(event) {
    const target = event.detail?.originalEvent?.target
    if (anchor?.contains(target)) return
    onClose()
  }

  const MAX_THEMES = 8
  const MAX_LENGTH = 40

  const startThemes = dle.themes ?? []
  let selected = [...startThemes]
  let added = []
  let newTheme = ""
  let sending = false

  $: options = [...new Set([...startThemes, ...categoryThemes, ...added])]
  $: changed =
    selected.length !== startThemes.length ||
    selected.some((theme) => !startThemes.includes(theme))
  $: full = selected.length >= MAX_THEMES

  function toggle(theme) {
    selected = selected.includes(theme)
      ? selected.filter((t) => t !== theme)
      : full
        ? selected
        : [...selected, theme]
  }

  function addTheme() {
    const theme = newTheme.trim().replace(/\s+/g, " ")
    if (!theme) return
    const match = options.find((t) => t.toLowerCase() === theme.toLowerCase())
    const value = match ?? theme
    if (!match) added = [...added, value]
    if (!selected.includes(value) && !full) selected = [...selected, value]
    newTheme = ""
  }

  async function handleSend() {
    if (!changed || sending) return
    sending = true
    const payload = {
      id: dle.id,
      name: dle.name,
      url: dle.url,
      type: "themes",
      themes: selected,
      previousThemes: startThemes,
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
      toasts.show("Suggestion received, thanks!", { type: "success" })
      onClose()
    } catch {
      toasts.show("Couldn't send the suggestion, please try again", {
        type: "error",
      })
    } finally {
      sending = false
    }
  }
</script>

<Popover
  label="Themes for {dle.name}"
  referenceEl={anchor}
  {point}
  pointTarget="#theme-new"
  class="theme-suggest-popup"
  placement="bottom"
  gap={6}
  width="24rem"
  closeOnEscape
  {onClose}
  onClickOutside={handleClickOutside}
>
  <svelte:fragment slot="header">
    <div class="popover-heading">
      <h2 class="popover-title">Suggest themes</h2>
      <span class="popover-subtitle"
        >for <span class="subtitle-name">{dle.name}</span></span
      >
    </div>
  </svelte:fragment>

  <form class="popover-form" on:submit|preventDefault={handleSend}>
    <p class="popover-intro">Which themes fit this game?</p>

    <div class="chips" role="group" aria-label="Themes">
      {#each options as theme (theme)}
        {@const on = selected.includes(theme)}
        <button
          type="button"
          class="chip"
          class:on
          aria-pressed={on}
          disabled={!on && full}
          on:click={() => toggle(theme)}>{theme}</button
        >
      {/each}
    </div>

    <div class="add-row">
      <input
        id="theme-new"
        class="popover-control"
        type="text"
        maxlength={MAX_LENGTH}
        placeholder="Add a new theme"
        aria-label="Add a new theme"
        bind:value={newTheme}
        on:keydown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault()
            addTheme()
          }
        }}
      />
      <button
        type="button"
        class="add-btn"
        disabled={!newTheme.trim() || full}
        on:click={addTheme}>Add</button
      >
    </div>

    <div class="footer">
      <Button
        variant="primary"
        class="popover-submit"
        disabled={!changed || sending}
        >{#if sending}<span class="load-spinner mr-2" aria-hidden="true"
          ></span>Sending{:else}Send suggestion{/if}</Button
      >
    </div>
  </form>
</Popover>

<style lang="postcss">
  .chips {
    @apply flex max-h-60 flex-wrap gap-1.5 overflow-y-auto;
  }

  .chip {
    @apply m-0 cursor-pointer rounded-md border border-colorTextSoftest bg-colorCardB px-2 py-1
           text-xs text-colorTextSoft hover:border-colorTextSofter hover:text-colorText
           disabled:cursor-default disabled:opacity-50;
    font-family: inherit;
  }

  .chip.on {
    @apply border-colorLink bg-colorCardC font-semibold text-colorLink;
  }

  .chip:focus-visible,
  .add-btn:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .add-row {
    @apply flex items-center gap-2;
  }

  .add-btn {
    @apply m-0 h-10 shrink-0 cursor-pointer rounded-md border border-colorTextSofter bg-transparent
           px-3 text-sm text-colorText hover:bg-hover disabled:cursor-default disabled:opacity-50;
    font-family: inherit;
  }

  :global(.popover.theme-suggest-popup) {
    z-index: 1200;
  }
</style>
