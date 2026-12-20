<script>
  import { pageScope, searchAllGames } from "$lib/stores"
  import { showRandomModal } from "$lib/js/random"
  import InlineSearch from "./InlineSearch.svelte"
  import IconDice from "./Icons/IconDice.svelte"
  import Breadcrumbs from "./Breadcrumbs.svelte"

  export let title = null
  export let count = null
  export let hideToolbarOnMobile = false
  export let toolbarFirst = false
  export let crumbs = null
  export let toolbarFirstOnMobile = false
  export let titleColor = null
  export let crumbsCurrent = null
  export let actionsBesideTitle = false
  export let showIntro = true

  let search
  let searchOpen = false

  $: searchLabel =
    $pageScope && !$searchAllGames
      ? `Search ${$pageScope.name ?? $pageScope.dlesLabel ?? $pageScope.label}...`
      : "Search dles..."
</script>

<section
  class="page-intro"
  class:toolbar-first={toolbarFirst}
  class:has-crumbs={crumbs}
  class:mobile-toolbar-first={toolbarFirstOnMobile || crumbs}
>
  {#if crumbs}
    <div class="crumbs">
      <Breadcrumbs items={crumbs} current={crumbsCurrent} />
    </div>
  {/if}
  {#if showIntro}
    <div class="intro-text">
      {#if $$slots.lead}
        <slot name="lead" />
      {:else}
        <div class="title-line" class:actions-beside={actionsBesideTitle}>
          <div
            class="title-badge"
            class:colored={titleColor}
            style={titleColor ? `background-color: ${titleColor}` : null}
          >
            <slot name="icon" />
            <slot name="title"><h1>{title}</h1></slot>
            {#if count && titleColor}<span class="count">{count}</span>{/if}
          </div>
          {#if count && !titleColor}<span class="count">{count}</span>{/if}
          <slot name="actions" />
        </div>
        <slot />
      {/if}
    </div>
  {/if}

  <div class="toolbar js-only" class:mobile-hidden={hideToolbarOnMobile}>
    <InlineSearch
      bind:this={search}
      bind:open={searchOpen}
      placeholder={searchLabel}
    />
    <button
      type="button"
      class="cancel-btn"
      class:shown={searchOpen}
      on:pointerdown|preventDefault
      on:click={() => search.close()}
    >
      Cancel
    </button>
    <button
      type="button"
      class="random-btn"
      class:search-open={searchOpen}
      aria-haspopup="dialog"
      on:click={() => ($showRandomModal = true)}
    >
      <span class="random-icon"><IconDice /></span>Random
    </button>
  </div>
</section>

<style lang="postcss">
  .page-intro {
    @apply flex flex-col gap-2.5 px-2 pb-3 pt-3.5 lg:pt-2;
  }

  .intro-text {
    @apply flex min-w-0 flex-col gap-0.5 tracking-tight;
  }

  .title-badge {
    @apply relative flex min-w-0 items-center gap-2.5;
  }

  .title-badge.colored {
    @apply rounded-md py-2 px-2.5;
    flex: 1 1 100%;
  }

  .title-badge.colored .count {
    @apply ml-auto whitespace-nowrap font-semibold text-colorText;
  }

  .title-line {
    @apply flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1;
  }

  .title-line.actions-beside {
    @apply flex-nowrap items-start;
  }

  .title-line.actions-beside .title-badge {
    @apply items-start;
    flex: 0 1 auto;
  }

  .title-line.actions-beside :global(.game-icon) {
    margin-top: 0.125rem;
  }

  .title-line :global(.title-icon) {
    @apply flex h-7 w-7 flex-shrink-0 items-center justify-center;
  }

  .title-line :global(.title-icon svg) {
    @apply h-full w-full;
  }

  h1 {
    @apply m-0 text-2xl font-bold leading-tight text-colorText;
    overflow-wrap: anywhere;
  }

  .count {
    @apply text-sm text-colorTextSoft;
  }

  .intro-text :global(.intro-sub) {
    @apply m-0 text-sm text-colorTextSoft mt-1;
  }

  .toolbar {
    @apply relative flex gap-2;
  }

  .random-btn {
    @apply flex cursor-pointer items-center rounded-md border-[1.5px];
    height: 2.75rem;
  }

  .random-btn {
    @apply justify-center gap-1.5 border-colorBorder bg-orange-300 px-3.5 text-sm font-bold
           text-zinc-900 dark:bg-orange-800 dark:text-white;
  }

  .random-btn:hover {
    @apply brightness-95 dark:brightness-110;
  }

  .random-icon {
    @apply flex flex-shrink-0;
  }

  .random-icon :global(svg) {
    width: 1.25rem;
    height: 1.25rem;
  }

  .page-intro :is(a, button):focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .crumbs {
    order: -2;
    flex-basis: 100%;
    margin-bottom: -0.375rem;
  }

  .toolbar-first .toolbar {
    order: -1;
  }

  .cancel-btn {
    @apply hidden flex-shrink-0 border-none bg-transparent px-2 text-sm font-semibold text-colorLink;
    height: 2.75rem;
  }

  @media (max-width: 47.99em) {
    .toolbar.mobile-hidden {
      display: none;
    }

    .mobile-toolbar-first .toolbar {
      order: -2;
    }

    .has-crumbs .crumbs {
      order: -1;
    }

    .random-btn.search-open {
      display: none;
    }

    .cancel-btn.shown {
      display: block;
    }
  }

  @media (min-width: 48em) {
    .cancel-btn {
      display: none;
    }
  }

  @media (min-width: 48em) {
    .page-intro {
      @apply flex-row flex-wrap items-center justify-between px-2 pb-4 pt-1;
      gap: 0.875rem 1.5rem;
    }

    .intro-text {
      flex: 1 1 12rem;
    }

    .crumbs {
      margin-bottom: -0.625rem;
    }

    .toolbar-first .crumbs {
      @apply m-0 self-center;
      flex: 1 1 auto;
    }

    .toolbar {
      @apply ml-auto flex-wrap self-start;
      flex: 0 1 28rem;
    }

    .toolbar :global(.inline-search) {
      flex-basis: 16rem;
    }

    .random-btn {
      min-width: 7.5rem;
    }

    .toolbar-first .intro-text {
      flex-basis: 100%;
    }
  }
</style>
