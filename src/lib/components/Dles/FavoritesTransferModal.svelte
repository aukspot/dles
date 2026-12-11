<script>
  import { favorites, favoriteIds, filteredDles } from "$lib/stores"
  import { toasts } from "$lib/stores/toastStore.js"
  import { isLocalStorageAvailable } from "$lib/js/localStorage.js"
  import ModalPanel from "../ModalPanel.svelte"
  import Button from "../Button.svelte"
  import Input from "../Input.svelte"
  import IconDownload from "../Icons/IconDownload.svelte"
  import IconUpload from "../Icons/IconUpload.svelte"
  import IconCopy from "../Icons/IconCopy.svelte"
  import IconPaste from "../Icons/IconPaste.svelte"

  export let onClose
  export let zIndex = 1000

  const PREVIEW_COUNT = 5

  let fileInput
  let importIds = null
  let importError = null
  let copied = false
  let pasteText = ""
  let showPasteInput = false

  $: exportJson = JSON.stringify($favoriteIds, null, 2)
  $: importedDles = importIds
    ? importIds
        .map((id) => $filteredDles.find((dle) => dle.id === id))
        .filter(Boolean)
    : []

  function handleDownload() {
    const url = URL.createObjectURL(
      new Blob([exportJson], { type: "application/json" }),
    )
    const link = document.createElement("a")
    link.href = url
    link.download = `dles-favorites-${new Date().toISOString().split("T")[0]}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  // navigator.clipboard only exists on HTTPS/localhost, and some mobile
  // browsers reject it, so fall back to selecting a hidden textarea
  function copyWithTextarea(text) {
    const textarea = document.createElement("textarea")
    textarea.value = text
    textarea.setAttribute("readonly", "")
    textarea.style.cssText = "position:fixed;top:0;left:0;opacity:0;"
    document.body.appendChild(textarea)
    textarea.select()
    textarea.setSelectionRange(0, text.length)
    const ok = document.execCommand("copy")
    textarea.remove()
    return ok
  }

  async function handleCopy() {
    let ok = false
    try {
      await navigator.clipboard.writeText(exportJson)
      ok = true
    } catch {
      ok = copyWithTextarea(exportJson)
    }
    if (ok) {
      copied = true
      setTimeout(() => (copied = false), 2000)
    } else {
      toasts.show("Couldn't copy to clipboard", { type: "error" })
    }
  }

  function parse(text) {
    try {
      const data = JSON.parse(text)
      if (!Array.isArray(data)) throw new Error()
      importIds = data.filter((id) => id !== undefined && id !== null)
      importError = null
      showPasteInput = false
    } catch {
      importIds = null
      importError = "That doesn't look like a favorites export."
    }
  }

  function handleFileSelect(event) {
    const file = event.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (e) => parse(e.target.result)
    reader.readAsText(file)
    event.target.value = ""
  }

  async function handlePaste() {
    let text
    try {
      text = await navigator.clipboard.readText()
    } catch {
      // Clipboard read was blocked, so fall back to a text box
      showPasteInput = true
      return
    }
    pasteText = text
    parse(text)
    if (importError) showPasteInput = true
  }

  function resetImport() {
    importIds = null
    importError = null
    pasteText = ""
    showPasteInput = false
  }

  function handleImport() {
    favoriteIds.set(importIds)
    if (isLocalStorageAvailable()) {
      localStorage.favorites = JSON.stringify(importIds)
    }
    toasts.show(
      `Imported ${importedDles.length} favorite${importedDles.length === 1 ? "" : "s"}`,
      { type: "success" },
    )
    onClose()
  }
</script>

<ModalPanel title="Transfer favorites" {onClose} {zIndex} maxWidth="28rem">
  <div class="transfer">
    <section class="group-card" aria-labelledby="transfer-export">
      <div class="group-card-head">
        <h3 id="transfer-export" class="group-card-title">Export</h3>
        <span class="group-card-meta">{$favorites.length} games</span>
      </div>
      <div class="body">
        <p class="note">
          Save a backup, or move your favorites to another device.
        </p>
        <div class="actions">
          <Button
            variant="secondary"
            size="sm"
            icon={IconDownload}
            disabled={$favorites.length === 0}
            on:click={handleDownload}>Download file</Button
          >
          <Button
            variant="secondary"
            size="sm"
            icon={IconCopy}
            disabled={$favorites.length === 0 || copied}
            on:click={handleCopy}>{copied ? "Copied!" : "Copy"}</Button
          >
        </div>
      </div>
    </section>

    <section class="group-card" aria-labelledby="transfer-import">
      <div class="group-card-head">
        <h3 id="transfer-import" class="group-card-title">Import</h3>
      </div>
      <div class="body">
        {#if importIds}
          <p class="note">
            Ready to import <strong>{importedDles.length}</strong>
            {importedDles.length === 1 ? "game" : "games"}:
          </p>
          <ul class="preview">
            {#each importedDles.slice(0, PREVIEW_COUNT) as dle (dle.id)}
              <li>{dle.name}</li>
            {/each}
            {#if importedDles.length > PREVIEW_COUNT}
              <li class="more">
                and {importedDles.length - PREVIEW_COUNT} more
              </li>
            {/if}
          </ul>
          {#if $favoriteIds.length > 0}
            <p class="warning">
              This replaces your current {$favoriteIds.length} favorites.
            </p>
          {/if}
          <div class="actions">
            <Button variant="secondary" size="sm" on:click={resetImport}
              >Cancel</Button
            >
            <Button
              variant="primary"
              size="sm"
              icon={IconUpload}
              on:click={handleImport}>Import</Button
            >
          </div>
        {:else}
          <p class="note">Load a file or text from an export.</p>
          <input
            type="file"
            accept="application/json,.json"
            class="hidden"
            bind:this={fileInput}
            on:change={handleFileSelect}
          />
          <div class="actions">
            <Button
              variant="secondary"
              size="sm"
              icon={IconUpload}
              on:click={() => fileInput?.click()}>Choose file</Button
            >
            <Button
              variant="secondary"
              size="sm"
              icon={IconPaste}
              on:click={handlePaste}>Paste</Button
            >
          </div>
          {#if showPasteInput}
            <div class="paste">
              <Input
                type="textarea"
                bind:value={pasteText}
                placeholder="Paste your favorites export here"
                rows={4}
                fullWidth
              />
              <Button
                variant="secondary"
                size="sm"
                disabled={!pasteText.trim()}
                on:click={() => parse(pasteText)}>Load</Button
              >
            </div>
          {/if}
          {#if importError}
            <p class="error" role="alert">{importError}</p>
          {/if}
        {/if}
      </div>
    </section>
  </div>
</ModalPanel>

<style lang="postcss">
  .transfer {
    @apply flex flex-col gap-3 px-1 py-1;
  }

  .body {
    @apply flex flex-col gap-2 px-3 py-2.5;
  }

  .note {
    @apply m-0 text-sm text-colorTextSoft;
  }

  .warning {
    @apply m-0 text-sm font-semibold text-orange-800 dark:text-orange-300;
  }

  .error {
    @apply m-0 text-sm font-semibold text-red-700 dark:text-red-400;
  }

  .actions {
    @apply flex flex-wrap gap-2;
  }

  .actions :global(button > span:first-child) {
    margin-right: 0;
  }

  .paste {
    @apply flex flex-col items-start gap-2;
  }

  .preview {
    @apply m-0 list-disc pl-5 text-sm text-colorText;
  }

  .preview .more {
    @apply list-none -ml-5 text-colorTextSoft italic;
  }
</style>
