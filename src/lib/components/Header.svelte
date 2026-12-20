<script>
  import { BLOG_ENABLED } from "$lib/js/blog"
  import { base } from "$app/paths"
  import { page } from "$app/stores"
  import { afterNavigate } from "$app/navigation"
  import {
    getActivePolls,
    pollResponses,
    showSearchModal,
    showSettingsModal,
  } from "$lib/stores"
  import { SITE_LINKS } from "$lib/js/siteLinks"
  import { clickOutside } from "$lib/js/clickOutside"
  import Logo from "./Header/Logo.svelte"
  import HeaderIcon from "./Header/HeaderIcon.svelte"
  import SiteMenu from "./Header/SiteMenu.svelte"
  import Modal from "./Modal.svelte"
  import SettingsContent from "./SettingsContent.svelte"
  import { user, authReady, showSignInModal } from "$lib/stores/authStore.js"
  import IconProfile from "./Icons/IconProfile.svelte"
  import { authConfigured } from "$lib/js/supabase.js"

  $: initial = ($user?.name || $user?.email || "?")
    .trim()
    .charAt(0)
    .toUpperCase()
  let avatarFailed = false
  $: if ($user?.avatarUrl) avatarFailed = false

  $: routeId = $page.route.id
  $: isHome = routeId === "/"

  $: hasUnansweredPolls = getActivePolls().some(
    (poll) => !$pollResponses[poll.id],
  )

  const navItems = [
    { label: "Home", href: "/", icon: "home", routes: ["/"] },
    {
      label: "Favorites",
      href: "/favorites/",
      icon: "heart",
      routes: ["/favorites"],
    },
    {
      label: "All dles",
      href: "/all-dles/",
      icon: "list",
      routes: ["/all-dles"],
    },
    {
      label: "Categories",
      href: "/categories/",
      icon: "grid",
      routes: ["/categories", "/categories/[slug]"],
    },
    { label: "About", href: "/about/", icon: "info", routes: ["/about"] },
  ]
  // Desktop has room for Blog in the bar; on mobile it's in the menu.
  // Archived lives in the menu (More / hamburger) and the footer.
  const desktopNavItems = [
    ...navItems,
    ...(BLOG_ENABLED
      ? [{ label: "Blog", href: "/blog/", icon: "pencil", routes: ["/blog"] }]
      : []),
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
    settingsOpen = false
  })

  function openSearch() {
    const inline = document.querySelector(".inline-search-input")
    if (inline && inline.offsetParent !== null) inline.focus()
    else $showSearchModal = true
  }

  // A dropdown under the button on desktop; a modal on mobile
  let settingsOpen = false
  let settingsButton
  let settingsChildOpen = false

  function openSettings() {
    if (window.matchMedia("(min-width: 48em)").matches) {
      moreOpen = false
      settingsOpen = !settingsOpen
    } else {
      $showSettingsModal = true
    }
  }

  function closeSettings({ restoreFocus = false } = {}) {
    settingsOpen = false
    if (restoreFocus) settingsButton?.focus()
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
    if (event.key === "Escape" && settingsOpen && !settingsChildOpen) {
      closeSettings({ restoreFocus: true })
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
      !settingsOpen &&
      !menuSheetOpen
    ) {
      event.preventDefault()
      moreOpen = false
      openSearch()
    }
  }

  let headerWidth = 0
  let headerHeight = 0

  $: if (typeof document !== "undefined" && headerHeight)
    document.documentElement.style.setProperty(
      "--header-height",
      `${headerHeight}px`,
    )
  $: compact = headerWidth > 0 && headerWidth < 1040
  $: tight = headerWidth > 0 && headerWidth < 832
</script>

<svelte:window on:keydown={handleKeydown} />

<header
  class="site-header"
  class:compact
  class:tight
  bind:clientWidth={headerWidth}
  bind:offsetHeight={headerHeight}
>
  <div class="top-bar">
    <div class="brand">
      <Logo heading={isHome} />
      <span class="by">
        by <a href={SITE_LINKS.aukspot} target="_blank">aukspot</a>
      </span>
    </div>

    <div class="nav-group">
      <nav aria-label="Main" class="desktop-nav desktop-only">
        {#each desktopNavItems as item}
          <a
            href="{base}{item.href}"
            class="desktop-nav-link"
            aria-current={isCurrent(item, routeId) ? "page" : undefined}
            ><HeaderIcon name={item.icon} size={18} strokeWidth={2.25} />
            {item.label}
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
            on:click={() => {
              moreOpen = !moreOpen
              if (moreOpen) settingsOpen = false
            }}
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
        <div
          class="settings-menu"
          use:clickOutside
          on:click_outside={() =>
            settingsOpen && !settingsChildOpen && closeSettings()}
        >
          <button
            bind:this={settingsButton}
            type="button"
            class="action-btn"
            aria-haspopup="dialog"
            aria-expanded={settingsOpen}
            aria-controls="settings-dropdown"
            title="Settings"
            on:click={openSettings}
          >
            <HeaderIcon name="gear" size={20} />
            <span class="action-label">Settings</span>
          </button>
          {#if settingsOpen}
            <div
              id="settings-dropdown"
              class="settings-panel"
              role="dialog"
              aria-label="Settings"
            >
              <SettingsContent bind:childModalOpen={settingsChildOpen} />
            </div>
          {/if}
        </div>
        {#if $authReady}
          {#if $user}
            <button
              type="button"
              class="action-btn account-btn"
              aria-haspopup="dialog"
              on:click={() => ($showSignInModal = true)}
            >
              {#if $user.avatarUrl && !avatarFailed}
                <img
                  class="avatar"
                  src={$user.avatarUrl}
                  alt=""
                  referrerpolicy="no-referrer"
                  on:error={() => (avatarFailed = true)}
                />
              {:else}
                <span class="initial" aria-hidden="true">{initial}</span>
              {/if}
              <span class="sr-only">Account</span>
            </button>
          {:else}
            <button
              type="button"
              class="action-btn sign-in-btn"
              aria-haspopup="dialog"
              on:click={() => ($showSignInModal = true)}
            >
              <span class="mobile-only flex"><IconProfile size={20} /></span>
              <span class="action-label">Sign in</span>
            </button>
          {/if}
        {:else if authConfigured}
          <!-- Holds the button's space until auth loads; app.html sets has-session -->
          <span
            class="action-btn account-btn placeholder signed-in-placeholder"
            aria-hidden="true"
          >
            <span class="initial"></span>
          </span>
          <span
            class="action-btn sign-in-btn placeholder signed-out-placeholder"
            aria-hidden="true"
          >
            <span class="mobile-only flex"><IconProfile size={20} /></span>
            <span class="action-label">Sign in</span>
          </span>
        {/if}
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
  </div>

  <nav aria-label="Main" class="mobile-tabs mobile-only">
    {#each navItems as item}
      <a
        href="{base}{item.href}"
        class="tab"
        aria-current={isCurrent(item, routeId) ? "page" : undefined}
      >
        <HeaderIcon name={item.icon} size={20} strokeWidth={2.25} />{item.label}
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
    @apply flex flex-col bg-colorCardC border-b-2 border-colorBorder;
  }

  /* Top bar */
  /* Bottom-aligned, then each control is pulled down so its middle lines up
     with the middle of the D-L-E-S tiles rather than the whole two-line logo */
  .top-bar {
    @apply flex items-end justify-between gap-2 pl-3.5 pr-3 pt-3 pb-[1.375rem];
    --tile-size: 1.5rem;
  }

  .actions {
    --btn-height: 2.75rem;
    margin-bottom: calc((var(--tile-size) - var(--btn-height)) / 2);
  }

  /* Phones: centre the whole logo block (and the buttons) in the bar */
  @media (max-width: 47.99em) {
    .top-bar {
      @apply items-center pt-3 pb-2;
    }

    .actions {
      margin-bottom: 0;
    }

    .account-btn,
    .sign-in-btn {
      order: -1;
    }
  }

  @media (min-width: 48em) {
    .top-bar {
      --tile-size: 1.75rem;
    }

    .actions {
      --btn-height: 2.25rem;
    }
  }

  /* Nav and actions share one flex item so they wrap below the logo together;
     otherwise Settings can wrap alone to the left, opening its dropdown off-screen */
  .nav-group {
    @apply flex items-end justify-end;
    flex: 1 1 auto;
    column-gap: inherit;
  }

  @media (max-width: 47.99em) {
    .nav-group {
      @apply items-center;
    }
  }

  .brand {
    @apply flex min-w-0 items-end gap-2;
  }

  .by {
    @apply text-xs text-colorTextSoft whitespace-nowrap tracking-tight;
  }

  @media (max-width: 47.99em) {
    .brand {
      flex: 1 1 0;
      container: brand / inline-size;
    }

    .nav-group {
      flex: none;
    }

    @container brand (max-width: 11.5rem) {
      .by {
        @apply hidden;
      }
    }
  }

  .actions {
    @apply flex items-center gap-1.5;
  }

  .action-btn {
    @apply relative flex items-center justify-center gap-1.5 rounded-md border-[1.5px]
           border-colorTextSofter bg-colorCardC text-colorText cursor-pointer;
    min-width: 2.75rem;
    height: var(--btn-height, 2.75rem);
  }

  .action-btn:hover {
    @apply border-colorText bg-hover;
  }

  .action-label {
    @apply sr-only;
  }

  /* Mobile tabs */
  .mobile-tabs {
    @apply grid grid-cols-5 border-t-[1.5px] border-colorNeutral bg-colorCardB dark:bg-black/25;
  }

  .tab {
    @apply flex flex-col items-center justify-center gap-0.5 text-xs font-medium
           text-colorTextSoft no-underline;
    height: 3rem;
    padding-top: 4px;
    border-bottom: 3px solid transparent;
  }

  .tab + .tab {
    @apply border-l border-l-colorNeutralSoft;
  }

  .tab:hover {
    @apply text-colorText bg-hover;
  }

  .tab[aria-current="page"] {
    @apply bg-white font-bold text-colorText border-b-colorBorder dark:bg-colorCardA;
  }

  /* Desktop */
  .desktop-nav {
    @apply flex-wrap items-center gap-0.5;
    flex: 1 1 auto;
  }

  .desktop-nav-link {
    @apply relative flex items-center gap-1 rounded-md border-[1.5px] border-transparent
           bg-transparent px-2.5 text-sm text-colorTextSoft no-underline cursor-pointer;
    height: 2.5rem;
  }

  .desktop-nav-link:hover {
    @apply text-colorText bg-hover;
  }

  .desktop-nav-link[aria-current="page"] {
    @apply bg-white font-bold text-colorText border-colorBorder dark:bg-colorCardA;
  }

  .more {
    @apply relative;
  }

  .more-panel {
    @apply absolute right-0 top-full z-50 mt-0 rounded-b-lg border-2 border-colorBorder
           bg-colorBackground p-3 shadow-lg;
    width: 20rem;
  }

  .settings-menu {
    @apply relative;
  }

  .settings-panel {
    @apply absolute right-0 top-full z-50 mt-1.5 overflow-y-auto rounded-b-lg border-2
           border-colorBorder bg-colorBackground p-3 shadow-lg;
    width: min(26rem, calc(100vw - 2rem));
    max-height: calc(100dvh - 6rem);
    overscroll-behavior: contain;
  }

  .more-panel[hidden] {
    display: none;
  }

  .action-btn.account-btn {
    @apply px-0;
  }

  .placeholder {
    visibility: hidden;
  }

  .signed-in-placeholder,
  :global(html.has-session) .signed-out-placeholder {
    display: none;
  }

  :global(html.has-session) .signed-in-placeholder {
    display: flex;
  }

  .account-btn:not(.placeholder),
  .sign-in-btn:not(.placeholder) {
    animation: fade-in 200ms ease-out;
  }

  @keyframes fade-in {
    from {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .account-btn:not(.placeholder),
    .sign-in-btn:not(.placeholder) {
      animation: none;
    }
  }

  .avatar,
  .initial {
    @apply shrink-0 rounded-full;
    --circle: calc(var(--btn-height, 2.75rem) - 0.625rem);
    width: var(--circle);
    height: var(--circle);
  }

  .initial {
    @apply flex items-center justify-center bg-colorText text-sm font-bold text-colorBackground;
  }

  .dot {
    @apply absolute right-1 top-1 h-2.5 w-2.5 rounded-full border border-colorBorder bg-red-500;
  }

  @media (min-width: 48em) {
    .desktop-nav {
      display: flex;
    }

    .top-bar {
      @apply flex-wrap px-5 py-2.5;
      column-gap: 1.25rem;
      row-gap: 0.75rem;
    }

    .action-btn {
      @apply border-transparent bg-transparent px-3 text-sm text-colorTextSoft;
    }

    .action-btn:hover {
      @apply border-transparent bg-hover text-colorText;
    }

    .action-label {
      @apply not-sr-only;
    }

    .sign-in-btn,
    .sign-in-btn:hover {
      @apply border-colorBorder bg-colorText font-bold text-colorBackground;
    }

    .sign-in-btn:hover {
      @apply bg-colorTextSoft;
    }

    .desktop-nav {
      @apply justify-center;
      margin-bottom: -0.625rem;
    }

    .desktop-nav-link {
      @apply items-end rounded-b-none border-b-0;
      height: 2.5rem;
      line-height: 1.125rem;
      padding-bottom: 0.685rem;
    }
  }

  /* Mobile menu sheet */
  .sheet {
    @apply flex flex-col bg-colorBackground border-t-2 border-colorBorder;
    border-radius: 0.875rem 0.875rem 0 0;
    max-height: 92vh;
    max-height: calc(92dvh - var(--bottom-ad-offset, 0px));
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

  @media (min-width: 48em) and (max-width: 64.99em) {
    .top-bar {
      @apply px-3;
      column-gap: 0.75rem;
    }

    .desktop-nav-link {
      @apply px-2;
    }

    .settings-menu .action-label {
      @apply sr-only;
    }
  }

  @media (min-width: 48em) {
    .compact .top-bar {
      @apply px-3;
      column-gap: 0.75rem;
    }

    .compact .desktop-nav-link {
      @apply px-2;
    }

    .compact a.desktop-nav-link > :global(svg) {
      @apply hidden;
    }

    .compact .settings-menu .action-label {
      @apply sr-only;
    }

    .tight .by {
      @apply hidden;
    }
  }

  @media (min-width: 48em) and (max-width: 51.99em) {
    .by {
      @apply hidden;
    }
  }
</style>
