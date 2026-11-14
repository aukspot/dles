<script>
  import HeaderIcon from "./Header/HeaderIcon.svelte"

  export let title
  export let onClose
  export let variant = "inline" // 'inline' or 'section'
  export let tone = "neutral" // 'neutral' or 'orange'
</script>

{#if variant === "section"}
  <div class="modal-header-section" class:orange={tone === "orange"}>
    <h2 class="modal-title">{title}</h2>
    <div class="modal-header-actions">
      <!-- Extra controls before the close button (e.g. a view toggle) -->
      <slot name="actions" />
      <button
        type="button"
        on:click={onClose}
        class="close-button"
        aria-label="Close {title}"
      >
        <HeaderIcon name="close" size={18} />
      </button>
    </div>
  </div>
{:else}
  <div class="modal-header-inline">
    <div class="w-6"></div>
    <h2 class="modal-title-inline">{title}</h2>
    <button
      type="button"
      on:click={onClose}
      class="close-button"
      aria-label="Close {title}"
    >
      <HeaderIcon name="close" size={18} />
    </button>
  </div>
{/if}

<style lang="postcss">
  /* Matches the header's menu sheet: bold title, outlined close button */
  .modal-header-section {
    @apply flex flex-shrink-0 items-center justify-between gap-2 border-b-[1.5px]
           border-colorNeutral bg-colorCardC py-2 pl-4 pr-2;
  }

  .modal-header-section.orange {
    @apply border-b-2 border-colorBorder bg-orange-300 dark:bg-orange-800;
  }

  .modal-title {
    @apply m-0 text-lg font-bold text-colorText;
  }

  .modal-header-actions {
    @apply flex items-center gap-1.5;
  }

  .close-button {
    @apply flex flex-shrink-0 items-center justify-center rounded-md border-[1.5px]
           border-colorTextSofter bg-colorCardC text-colorText cursor-pointer;
    width: 2.5rem;
    height: 2.5rem;
  }

  .close-button:hover {
    @apply border-colorText bg-hover;
  }

  .close-button:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  /* Inline - used by SearchModal */
  .modal-header-inline {
    @apply mb-2 flex items-center justify-around;
  }

  .modal-title-inline {
    @apply m-0 text-lg font-semibold text-colorText;
  }
</style>
