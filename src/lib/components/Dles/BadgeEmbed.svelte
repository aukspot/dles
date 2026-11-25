<script>
  import { tick } from "svelte"
  import IconCopy from "$lib/components/Icons/IconCopy.svelte"
  import ModalPanel from "$lib/components/ModalPanel.svelte"
  import { toasts } from "$lib/stores/toastStore.js"
  import { base } from "$app/paths"
  import { badgeHtml, BADGES } from "$lib/js/badge.js"

  export let dle

  let open = false
  let triggerEl
  let codeEl
  let selected = BADGES[0]

  $: snippet = badgeHtml(dle.slug, selected)

  async function close() {
    open = false
    await tick()
    triggerEl?.focus()
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet)
      toasts.show("Badge code copied", { type: "success", duration: 3000 })
    } catch {
      codeEl.select()
      toasts.show(
        "Couldn't copy automatically. The code is selected, so press Ctrl+C or ⌘C.",
        {
          type: "error",
          duration: 5000,
        },
      )
    }
  }
</script>

<button
  bind:this={triggerEl}
  type="button"
  class="trigger-btn"
  aria-haspopup="dialog"
  on:click={() => (open = true)}
>
  Is this your game?
</button>

{#if open}
  <ModalPanel title="Is this your game?" onClose={close} maxWidth="28rem">
    <div class="badge-body">
      <p class="badge-text">
        If {dle.name} is your game, you can add one of these badges to your site!
        That way, players can favorite it here for easy access.
      </p>
      <div class="badge-preview" role="group" aria-label="Choose a badge">
        {#each BADGES as badge (badge.id)}
          <button
            type="button"
            class="badge-option"
            aria-pressed={selected === badge}
            on:click={() => (selected = badge)}
          >
            <img
              src="{base}{badge.path}"
              alt={badge.alt}
              width={badge.width}
              height={badge.height}
            />
          </button>
        {/each}
      </div>
      <textarea
        bind:this={codeEl}
        class="badge-code"
        readonly
        rows="4"
        aria-label="Badge HTML"
        on:focus={(e) => e.currentTarget.select()}>{snippet}</textarea
      >
      <div class="badge-actions">
        <button type="button" class="copy-btn" on:click={copy}>
          <IconCopy /><span>Copy HTML</span>
        </button>
      </div>
    </div>
  </ModalPanel>
{/if}

<style lang="postcss">
  .trigger-btn {
    @apply ml-auto cursor-pointer rounded-sm border-0 bg-transparent p-0 text-xs font-semibold
           text-colorTextSoft underline underline-offset-2 hover:text-colorText;
  }

  .trigger-btn:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .badge-body {
    @apply flex flex-col gap-3;
  }

  .badge-text {
    @apply m-0 text-sm text-colorTextSoft;
  }

  .badge-preview {
    @apply flex flex-wrap justify-center gap-2 rounded-sm bg-colorCardB p-3;
  }

  .badge-option {
    @apply flex cursor-pointer rounded-md border-2 border-transparent bg-transparent p-1.5
           hover:border-colorTextSoftest;
  }

  .badge-option[aria-pressed="true"] {
    @apply border-blue-500;
  }

  .badge-option:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .badge-option img {
    @apply block;
  }

  .badge-actions {
    @apply flex justify-end;
  }

  .copy-btn {
    @apply flex cursor-pointer items-center gap-1.5 rounded-md border-[1.5px]
           border-colorNeutralSoft bg-transparent px-2.5 text-sm font-semibold text-colorTextSoft
           hover:border-colorBorder hover:text-colorText;
    min-height: 2.25rem;
  }

  .copy-btn :global(svg) {
    @apply h-4 w-4 stroke-current;
  }

  .badge-code {
    @apply w-full resize-none rounded-sm border border-colorTextSoftest bg-colorCardB p-2
           font-mono text-xs text-colorTextSoft;
  }
</style>
