<script>
  export let title
  export let icon = null
  export let color = null
  export let rainbow = false

  let className = ""
  export { className as class }

  import { onMount, tick } from "svelte"

  let container, label, text

  function fit() {
    if (!label || !text) return
    label.style.setProperty("--fit-size", "var(--max)")
    const available = text.getBoundingClientRect().width
    if (!available) return
    const range = document.createRange()
    range.selectNodeContents(text)
    const natural = range.getBoundingClientRect().width
    if (natural <= available) return
    const maxPx = parseFloat(getComputedStyle(label).fontSize)
    const size = Math.floor(maxPx * (available / natural) * 10) / 10
    label.style.setProperty("--fit-size", `${size}px`)
  }

  $: title, tick().then(fit)

  onMount(() => {
    const observer = new ResizeObserver(fit)
    observer.observe(container)
    document.fonts?.ready.then(fit)
    return () => observer.disconnect()
  })
</script>

<div
  bind:this={container}
  class="labelContainer {rainbow ? 'rainbow-gradient' : ''} {className}"
  class:has-action={$$slots.default}
  style="--chars: {String(title).length};{!rainbow && color
    ? ` background-color: ${color}`
    : ''}"
>
  <h2 class="label" bind:this={label}>
    {#if icon}
      <span class="section-icon" aria-hidden="true">
        <svelte:component this={icon} />
      </span>
    {/if}
    <span class="label-text" bind:this={text}>{title}</span>
  </h2>
  <slot />
</div>

<style lang="postcss">
  .labelContainer {
    @apply flex items-center justify-between gap-1 bg-colorCardB border-b-2 border-colorBorder px-3 py-2;
    container-type: inline-size;
    --max: 1rem;
    --reserved: 1.75rem;
  }

  .labelContainer.has-action {
    --reserved: 3.25rem;
  }

  .label {
    @apply m-0 flex min-w-0 flex-1 items-center gap-2 font-semibold text-colorText whitespace-nowrap;
    line-height: 1.25;
    font-size: var(
      --fit-size,
      min(var(--max), (100cqi - var(--reserved)) / (var(--chars) * 0.62))
    );
  }

  .label-text {
    @apply min-w-0 flex-1 overflow-hidden;
  }

  .label .section-icon {
    @apply h-5 w-5 flex-shrink-0 lg:h-6 lg:w-6;
  }

  @media (min-width: 1024px) {
    .labelContainer {
      --max: 1.125rem;
      --reserved: 2rem;
    }

    .labelContainer.has-action {
      --reserved: 3.5rem;
    }
  }
</style>
