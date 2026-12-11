<script>
  import { autoFocus as autoFocusAction } from "$lib/js/autoFocus"
  import IconX from "./Icons/IconX.svelte"
  import HeaderIcon from "./Header/HeaderIcon.svelte"

  export let value = ""
  export let placeholder = "Search dles..."
  export let autoFocus = false
  export let size = "md"
  export let icon = false

  let input

  function focusIfEnabled(node) {
    if (autoFocus) autoFocusAction(node)
  }

  function clear() {
    value = ""
    input?.focus()
  }
</script>

<div class="search-input-wrapper">
  {#if icon}
    <span class="search-icon"><HeaderIcon name="search" size={20} /></span>
  {/if}
  <input
    type="search"
    autocomplete="off"
    spellcheck="false"
    data-1p-ignore
    data-lpignore="true"
    data-bwignore
    data-form-type="other"
    aria-label={placeholder}
    {placeholder}
    bind:value
    bind:this={input}
    class="search-input"
    class:sm={size === "sm"}
    class:with-icon={icon}
    use:focusIfEnabled
  />
  {#if value}
    <button
      type="button"
      class="btn-clear"
      on:click={clear}
      aria-label="Clear search"
      title="Clear search"
    >
      <IconX />
    </button>
  {/if}
</div>

<style lang="postcss">
  .search-input-wrapper {
    @apply relative w-full;
  }

  .search-input {
    @apply m-0 w-full appearance-none p-3 pr-10 border-[1.5px] border-colorTextSofter rounded-md bg-colorCardC text-colorText placeholder-colorTextSofter focus:outline-none focus:border-colorText focus:ring-2 focus:ring-blue-500 font-sans text-sm;
  }

  .search-input::-webkit-search-cancel-button,
  .search-input::-webkit-search-decoration {
    @apply appearance-none;
  }

  .search-icon {
    @apply pointer-events-none absolute left-3 top-1/2 flex -translate-y-1/2 text-colorTextSoft;
  }

  .search-input.with-icon {
    @apply py-0 pl-10 placeholder-colorTextSoft hover:border-colorText;
    height: 2.75rem;
  }

  .search-input.sm {
    @apply p-2 pr-9;
  }

  @media (max-width: 767.98px) {
    .search-input {
      font-size: 16px;
    }
  }

  .btn-clear {
    @apply absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center w-8 h-8 rounded text-colorTextSoft hover:text-colorText hover:bg-hover active:bg-pressed transition-colors;
  }

  .search-input.sm + .btn-clear {
    @apply right-0.5 w-7 h-7;
  }

  .btn-clear :global(svg) {
    @apply w-6 h-6;
    stroke-width: 3.5;
  }

  .search-input.sm + .btn-clear :global(svg) {
    @apply w-5 h-5;
  }
</style>
