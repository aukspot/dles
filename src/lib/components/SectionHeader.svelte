<script>
  export let title
  export let icon = null
  export let color = null
  export let rainbow = false

  let className = ""
  export { className as class }
</script>

<div
  class="labelContainer {rainbow ? 'rainbow-gradient' : ''} {className}"
  style={!rainbow && color ? `background-color: ${color}` : ""}
>
  <h2 class="label">
    {#if icon}
      <span class="section-icon" aria-hidden="true">
        <svelte:component this={icon} />
      </span>
    {/if}
    <span>{title}</span>
  </h2>
</div>

<style lang="postcss">
  .labelContainer {
    @apply bg-colorCardB border-b-2 border-colorText px-3 py-2;
  }

  .label {
    @apply m-0 flex items-center gap-2 text-base font-bold text-colorText lg:text-lg;
    line-height: 1.25;
  }

  .label .section-icon {
    @apply h-5 w-5 lg:h-6 lg:w-6;
  }
</style>
