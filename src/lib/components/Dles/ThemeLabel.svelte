<script>
  export let theme
  export let icon = null
</script>

<span class="theme-label">
  {#if icon}<span class="theme-icon" aria-hidden="true"
      ><svelte:component this={icon} /></span
    >{/if}<span>{theme}</span>
</span>

<style lang="postcss">
  .theme-label {
    @apply inline-flex min-w-0 items-center gap-1.5;
  }

  .theme-icon {
    @apply flex shrink-0 text-colorTextSoft opacity-95;
  }

  .theme-icon :global(svg) {
    width: 1.15em;
    height: 1.15em;
  }
</style>
