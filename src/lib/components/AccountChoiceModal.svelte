<script>
  import ModalPanel from "./ModalPanel.svelte"
  import { accountChoice } from "$lib/js/sync.js"

  const choose = (addLocal) => $accountChoice?.resolve(addLocal)
</script>

<ModalPanel
  title="Favorites on this device"
  onClose={() => choose(false)}
  maxWidth="24rem"
  closeOnClickOutside={false}
>
  <p class="text">
    This device has favorites and settings from another account. Add them to
    this account?
  </p>
  <p class="hint">
    If you don't, this device will show only this account's data.
  </p>
  <div class="actions">
    <button type="button" class="btn-secondary choice" on:click={() => choose(false)}>
      Don't add
    </button>
    <button type="button" class="btn-primary choice" on:click={() => choose(true)}>
      Add
    </button>
  </div>
</ModalPanel>

<style lang="postcss">
  .text {
    @apply m-0 mb-4 text-base;
  }

  .hint {
    @apply m-0 mb-4 text-sm text-colorTextSoft;
  }

  .actions {
    @apply flex justify-end gap-2;
  }

  .choice {
    min-height: 2.75rem;
    min-width: 6rem;
  }
</style>
