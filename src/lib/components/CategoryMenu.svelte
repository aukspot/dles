<script>
  import { tick } from "svelte"
  import { base } from "$app/paths"
  import { categories, categoryColors, dles } from "$lib/stores"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import { categorySlug } from "$lib/js/categoryPages"
  import { clickOutside } from "$lib/js/clickOutside"
  import HeaderIcon from "./Header/HeaderIcon.svelte"

  export let category

  let open = false
  let button
  let panel

  $: rows = $categories
    .map((name) => ({
      name,
      slug: categorySlug(name),
      count: $dles.filter((dle) => dle.category === name).length,
    }))
    .sort((a, b) => a.name.localeCompare(b.name))

  $: category, (open = false)

  async function toggle() {
    open = !open
    if (!open) return
    await tick()
    panel
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: "nearest" })
  }

  function close({ restoreFocus = false } = {}) {
    open = false
    if (restoreFocus) button?.focus()
  }

  function onKeydown(event) {
    if (event.key === "Escape" && open) {
      event.stopPropagation()
      close({ restoreFocus: true })
    }
  }
</script>

<svelte:window on:keydown={onKeydown} />

<div
  class="category-menu"
  use:clickOutside
  on:click_outside={() => open && close()}
>
  <h1>
    <button
      type="button"
      bind:this={button}
      class="title-btn"
      aria-expanded={open}
      aria-controls="category-menu-panel"
      on:click={toggle}
    >
      {category}
      <span class="chevron" class:open aria-hidden="true"
        ><HeaderIcon name="chevronDown" size={20} strokeWidth={2.5} /></span
      >
    </button>
  </h1>

  <nav
    id="category-menu-panel"
    class="panel"
    aria-label="Categories"
    hidden={!open}
    bind:this={panel}
  >
    <ul>
      {#each rows as row (row.slug)}
        <li>
          <a
            href="{base}/categories/{row.slug}/"
            aria-current={row.name === category ? "page" : undefined}
            style="--category-color: {$categoryColors[row.name]}"
            on:click={() => close()}
          >
            <span class="icon" aria-hidden="true"
              ><svelte:component this={categoryIcons[row.name]} /></span
            >
            <span class="name">{row.name}</span>
            <span class="count">{row.count}</span>
          </a>
        </li>
      {/each}
    </ul>
    <a class="all-link" href="{base}/categories/" on:click={() => close()}
      >All categories</a
    >
  </nav>
</div>

<style lang="postcss">
  .category-menu {
    @apply relative min-w-0;
  }

  h1 {
    @apply m-0 text-2xl font-bold leading-tight text-colorText;
  }

  .title-btn {
    @apply -mx-1.5 -my-0.5 flex cursor-pointer items-center gap-1 rounded-md border-none bg-transparent
           px-1.5 py-0.5 text-left text-colorText hover:bg-hover active:bg-pressed;
    font: inherit;
    overflow-wrap: anywhere;
  }

  .title-btn:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .chevron {
    @apply flex flex-shrink-0 transition-transform;
  }

  .chevron.open {
    @apply rotate-180;
  }

  .panel {
    @apply absolute left-0 top-full z-50 mt-2 flex flex-col overflow-hidden rounded-lg border-2
           border-colorBorder bg-colorBackground text-base font-normal shadow-lg;
    width: min(20rem, calc(100vw - 2rem));
    max-height: min(70vh, 32rem);
  }

  .panel[hidden] {
    display: none;
  }

  ul {
    @apply m-0 list-none overflow-y-auto p-1;
  }

  li a {
    @apply flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm text-colorText no-underline
           hover:bg-hover active:bg-pressed;
    min-height: 2.5rem;
  }

  li a[aria-current="page"] {
    @apply font-semibold;
    background-color: var(--category-color);
  }

  .icon {
    @apply flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md p-1;
    background-color: var(--category-color);
  }

  .icon :global(svg) {
    @apply h-full w-full;
  }

  .name {
    @apply min-w-0 flex-1;
  }

  .count {
    @apply font-mono text-xs text-colorTextSoft;
  }

  .all-link {
    @apply border-t border-colorNeutralSoft px-3 py-2 text-center text-sm font-medium text-colorLink underline;
  }

  .panel a:focus-visible {
    @apply outline outline-2 -outline-offset-2 outline-blue-500;
  }

  @media (max-width: 47.99em) {
    .category-menu {
      position: static;
    }

    .panel {
      @apply left-0 right-0 mt-1.5;
      width: auto;
      max-height: 60vh;
    }

    li a {
      @apply gap-2 py-1;
      min-height: 2.25rem;
    }

    .icon {
      @apply h-6 w-6;
    }
  }
</style>
