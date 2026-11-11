<script>
  import { base } from "$app/paths"
  import { page } from "$app/stores"
  import { afterNavigate } from "$app/navigation"
  import {
    changelog,
    dles,
    getActivePolls,
    pollResponses,
    activePanelStore,
    showSearchModal,
    showSettingsModal,
  } from "$lib/stores"
  import { SITE_LINKS, formatDate } from "$lib/js/siteLinks"
  import { clickOutside } from "$lib/js/clickOutside"
  import Logo from "./Header/Logo.svelte"
  import HeaderIcon from "./Header/HeaderIcon.svelte"
  import SiteMenu from "./Header/SiteMenu.svelte"
  import Modal from "./Modal.svelte"
  import IconDice from "./Icons/IconDice.svelte"

  $: routeId = $page.route.id
  $: isHome = routeId === "/"

  $: gameCount = $dles.length
  $: lastUpdated = $changelog[0]?.date

  $: hasUnansweredPolls = getActivePolls().some(
    (poll) => !$pollResponses[poll.id],
  )

  const navItems = [
    { label: "Home", href: "/", icon: "home", routes: ["/"] },
    { label: "About", href: "/about/", icon: "info", routes: ["/about"] },
    {
      label: "Favorites",
      href: "/favorites/",
      icon: "heart",
      routes: ["/favorites"],
    },
    {
      label: "Categories",
      href: "/categories/",
      icon: "grid",
      routes: ["/categories", "/categories/[slug]"],
    },
  ]
  // Desktop has room for Blog in the bar; on mobile it's in the menu.
  // Archived lives in the menu (More / hamburger) and the footer.
  const desktopNavItems = [
    ...navItems,
    { label: "Blog", href: "/blog/", icon: "pencil", routes: ["/blog"] },
  ]

  const isCurrent = (item, id) => item.routes.includes(id)

  // Mobile: menu opens as a bottom sheet. Desktop: "More" opens a dropdown.
  let menuSheetOpen = false
  let moreOpen = false
  let moreButton

  function closeMore({ restoreFocus = false } = {}) {
    moreOpen = false
    if (restoreFocus) moreButton?.focus()
  }

  afterNavigate(() => {
    menuSheetOpen = false
    moreOpen = false
  })

  function openSearch() {
    $activePanelStore = null
    $showSearchModal = true
  }

  function openSettings() {
    $activePanelStore = null
    $showSettingsModal = true
  }

  function toggleRandom() {
    $activePanelStore = $activePanelStore === "random" ? null : "random"
  }

  function isTypingTarget(el) {
    return (
      el instanceof HTMLElement &&
      (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
    )
  }

  function handleKeydown(event) {
    if (event.key === "Escape" && moreOpen) {
      closeMore({ restoreFocus: true })
      return
    }
    // "/" opens search, unless they are typing or a dialog is open
    if (
      event.key === "/" &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !isTypingTarget(event.target) &&
      !$showSearchModal &&
      !$showSettingsModal &&
      !menuSheetOpen
    ) {
      event.preventDefault()
      moreOpen = false
      openSearch()
    }
  }
</script>

<svelte:window on:keydown={handleKeydown} />

<header class="site-header">
  <div class="top-bar">
    <div class="brand">
      <Logo heading={isHome} />
      <span class="by">
        by <a href={SITE_LINKS.aukspot}>aukspot</a>
      </span>
    </div>

    <nav aria-label="Main" class="desktop-nav desktop-only">
      {#each desktopNavItems as item}
        <a
          href="{base}{item.href}"
          class="desktop-nav-link"
          aria-current={isCurrent(item, routeId) ? "page" : undefined}
        >
          <HeaderIcon name={item.icon} size={18} />{item.label}
        </a>
      {/each}
      <div
        class="more"
        use:clickOutside
        on:click_outside={() => moreOpen && closeMore()}
      >
        <button
          bind:this={moreButton}
          type="button"
          class="desktop-nav-link"
          aria-expanded={moreOpen}
          aria-controls="more-menu"
          on:click={() => (moreOpen = !moreOpen)}
        >
          More<HeaderIcon name="chevronDown" size={16} />
          {#if hasUnansweredPolls}
            <span class="dot" aria-hidden="true"></span>
            <span class="sr-only">(new poll)</span>
          {/if}
        </button>
        <div id="more-menu" class="more-panel" hidden={!moreOpen}>
          <SiteMenu {hasUnansweredPolls} />
        </div>
      </div>
    </nav>

    <div class="actions js-only">
      <button
        type="button"
        class="action-btn"
        aria-haspopup="dialog"
        on:click={openSettings}
      >
        <HeaderIcon name="gear" size={20} />
        <span class="action-label">Settings</span>
      </button>
      <button
        type="button"
        class="action-btn mobile-only"
        aria-haspopup="dialog"
        aria-expanded={menuSheetOpen}
        on:click={() => (menuSheetOpen = true)}
      >
        <HeaderIcon name="menu" size={22} />
        <span class="sr-only">Menu</span>
        {#if hasUnansweredPolls}
          <span class="dot" aria-hidden="true"></span>
          <span class="sr-only">(new poll)</span>
        {/if}
      </button>
    </div>
  </div>

  <div class="intro-row">
    {#if isHome}
      <div class="tagline">
        <p class="lead">
          Discover {gameCount} free daily games.
          <a class="new-here" href="{base}/about/">New here?</a>
        </p>
        <p class="sub">
          Last updated
          {#if lastUpdated}
            <a href="{base}/changelog/">{formatDate(lastUpdated)}</a>
          {/if}
          <span class="mobile-only">
            - <a href="{base}/blog/">Blog</a>
          </span>
        </p>
      </div>
    {/if}

    <div class="toolbar js-only">
      <button
        type="button"
        class="search-btn"
        aria-haspopup="dialog"
        aria-keyshortcuts="/"
        on:click={openSearch}
      >
        <HeaderIcon name="search" size={20} />
        <span>Search {gameCount} games...</span>
        <kbd class="desktop-only" aria-hidden="true">/</kbd>
      </button>
      <button
        type="button"
        class="random-btn"
        aria-expanded={$activePanelStore === "random"}
        on:click={toggleRandom}
      >
        <span class="random-icon"><IconDice /></span>Random
      </button>
    </div>
  </div>

  <nav aria-label="Main" class="mobile-tabs mobile-only">
    {#each navItems as item}
      <a
        href="{base}{item.href}"
        class="tab"
        aria-current={isCurrent(item, routeId) ? "page" : undefined}
      >
        <HeaderIcon name={item.icon} size={20} />{item.label}
      </a>
    {/each}
  </nav>
</header>

{#if menuSheetOpen}
  <Modal onClose={() => (menuSheetOpen = false)} overlay={true} align="bottom">
    <div
      class="sheet"
      role="dialog"
      aria-modal="true"
      aria-labelledby="menu-title"
    >
      <div class="sheet-header">
        <h2 id="menu-title">Menu</h2>
        <button
          type="button"
          class="action-btn"
          on:click={() => (menuSheetOpen = false)}
        >
          <HeaderIcon name="close" size={20} />
          <span class="sr-only">Close menu</span>
        </button>
      </div>
      <div class="sheet-body">
        <SiteMenu {hasUnansweredPolls} />
      </div>
    </div>
  </Modal>
{/if}

<style lang="postcss">
  /* Below 48em (768px) is the mobile header; tailwind's `lg` here */
  .desktop-only {
    display: none;
  }

  @media (min-width: 48em) {
    .desktop-only {
      display: revert;
    }
    .mobile-only {
      display: none !important;
    }
  }

  .site-header {
    @apply flex flex-col bg-colorCardC border-b-2 border-colorText;
  }

  /* Top bar */
  .top-bar {
    @apply flex items-center justify-between gap-2 pl-3.5 pr-3 pt-3 pb-1.5;
  }

  .brand {
    @apply flex min-w-0 items-baseline gap-2;
  }

  .by {
    @apply text-xs text-colorTextSoft whitespace-nowrap;
  }

  .actions {
    @apply flex items-center gap-1.5;
  }

  .action-btn {
    @apply relative flex items-center justify-center gap-1.5 rounded-md border-[1.5px]
           border-colorTextSofter bg-colorCardC text-colorText cursor-pointer;
    min-width: 2.75rem;
    height: 2.75rem;
  }

  .action-btn:hover {
    @apply border-colorText bg-colorCardB;
  }

  .action-label {
    @apply sr-only;
  }

  .intro-row {
    @apply flex flex-col;
  }

  .tagline {
    @apply flex flex-col gap-0.5 px-3.5 pb-1;
  }

  .tagline p {
    @apply m-0;
  }

  .lead {
    @apply text-sm font-medium leading-snug;
  }

  .new-here {
    @apply text-xs font-normal whitespace-nowrap;
  }

  .sub {
    @apply text-xs text-colorTextSoft;
  }

  .toolbar {
    @apply flex gap-2 px-3 pt-2 pb-2.5;
  }

  .search-btn,
  .random-btn {
    @apply flex items-center rounded-md border-[1.5px] cursor-pointer;
    height: 2.75rem;
  }

  .search-btn {
    @apply flex-1 min-w-0 gap-2 px-3 border-colorTextSofter bg-colorCardC
           text-colorTextSoft text-sm text-left;
  }

  .search-btn > span {
    @apply truncate;
  }

  .search-btn:hover {
    @apply border-colorText text-colorText;
  }

  kbd {
    @apply ml-auto rounded border border-colorNeutral px-1.5 font-mono text-xs;
  }

  .random-btn {
    @apply gap-1.5 px-3.5 border-colorText bg-orange-300 font-bold text-sm
           text-zinc-900 dark:bg-orange-800 dark:text-white;
  }

  /* The site's dice icon, drawn in the button's text color */
  .random-icon {
    @apply flex flex-shrink-0;
  }

  .random-icon :global(svg) {
    width: 1.25rem;
    height: 1.25rem;
  }

  .random-btn:hover {
    @apply brightness-95 dark:brightness-110;
  }

  .random-btn[aria-expanded="true"] {
    @apply ring-2 ring-colorText ring-offset-1;
  }

  /* Mobile tabs */
  .mobile-tabs {
    @apply grid grid-cols-4 border-t-[1.5px] border-colorNeutral;
  }

  .tab {
    @apply flex flex-col items-center justify-center gap-0.5 text-xs font-medium
           text-colorTextSoft no-underline;
    height: 3rem;
    border-bottom: 3px solid transparent;
  }

  .tab + .tab {
    @apply border-l border-l-colorNeutralSoft;
  }

  .tab:hover {
    @apply text-colorText bg-colorCardB;
  }

  .tab[aria-current="page"] {
    @apply bg-white font-bold text-colorText border-b-colorText dark:bg-colorCardA;
  }

  /* Desktop */
  .desktop-nav {
    @apply flex-wrap items-center gap-0.5;
    flex: 1 1 auto;
  }

  .desktop-nav-link {
    @apply relative flex items-center gap-1.5 rounded-md border-[1.5px] border-transparent
           bg-transparent px-2.5 text-sm text-colorTextSoft no-underline cursor-pointer;
    height: 2.5rem;
  }

  .desktop-nav-link:hover {
    @apply text-colorText bg-colorCardB;
  }

  .desktop-nav-link[aria-current="page"] {
    @apply bg-white font-bold text-colorText border-colorText dark:bg-colorCardA;
  }

  .more {
    @apply relative;
  }

  .more-panel {
    @apply absolute right-0 top-full z-50 mt-1.5 rounded-lg border-2 border-colorText
           bg-colorBackground p-4 shadow-lg;
    width: 22rem;
  }

  .more-panel[hidden] {
    display: none;
  }

  .dot {
    @apply absolute right-1 top-1 h-2.5 w-2.5 rounded-full border border-colorText bg-red-500;
  }

  @media (min-width: 48em) {
    .desktop-nav {
      display: flex;
    }

    .top-bar {
      @apply flex-wrap px-5 pb-1 pt-2.5;
      column-gap: 1.25rem;
      row-gap: 0.75rem;
    }

    /* Same size as the Random button below it */
    .action-btn {
      @apply px-3.5 text-sm;
      height: 2.75rem;
      min-width: 7.5rem;
    }

    .action-label {
      @apply not-sr-only;
    }

    .intro-row {
      @apply flex-row flex-wrap items-center justify-between px-5 pb-3 pt-1;
      gap: 0.875rem 1.5rem;
    }

    .tagline {
      @apply gap-1 p-0;
    }

    .lead {
      @apply text-base;
    }

    .sub {
      @apply text-xs;
    }

    .toolbar {
      @apply ml-auto flex-wrap p-0;
      flex: 0 1 28rem;
    }

    .search-btn,
    .random-btn {
      height: 2.75rem;
    }

    .random-btn {
      @apply justify-center;
      min-width: 7.5rem;
    }

    .search-btn {
      flex-basis: 16rem;
    }
  }

  /* Mobile menu sheet */
  .sheet {
    @apply flex flex-col bg-colorBackground border-t-2 border-colorText;
    border-radius: 0.875rem 0.875rem 0 0;
    max-height: 92vh;
  }

  .sheet-header {
    @apply flex items-center justify-between border-b-[1.5px] border-colorNeutral
           py-2.5 pl-4 pr-2.5;
  }

  .sheet-header h2 {
    @apply m-0 text-lg font-bold;
  }

  .sheet-body {
    @apply overflow-y-auto px-4 py-3.5;
    padding-bottom: calc(1rem + env(safe-area-inset-bottom));
  }

  /* Shared focus style for everything clickable in the header */
  .site-header :is(a, button):focus-visible,
  .sheet button:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }
</style>
