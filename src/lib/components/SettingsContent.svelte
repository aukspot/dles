<script>
  import {
    settings,
    hiddenDleIds,
    playedDleIds,
    searchShowHidden,
    showStreaks,
    completelyHiddenSections,
    showHiddenDlesModal,
    showMarkedDlesModal,
  } from "$lib/stores"
  import CategorySettings from "./CategorySettings.svelte"
  import ToggleSwitch from "./Buttons/ToggleSwitch.svelte"
  import HeaderIcon from "./Header/HeaderIcon.svelte"
  import { onMount } from "svelte"
  import { page } from "$app/stores"
  import { isLocalStorageAvailable } from "$lib/js/localStorage.js"
  import { useTheme } from "$lib/composables/useTheme"
  import { authEnabled } from "$lib/js/supabase.js"
  import {
    user,
    authReady,
    showSignInModal,
    hideEmail,
  } from "$lib/stores/authStore.js"
  import { syncStatus, lastSyncedAt, syncLabel } from "$lib/js/sync.js"

  let now = Date.now()
  onMount(() => {
    const timer = setInterval(() => (now = Date.now()), 30000)
    return () => clearInterval(timer)
  })

  export let childModalOpen = false

  $: childModalOpen =
    $showHiddenDlesModal || $showMarkedDlesModal || $showSignInModal

  const homeSections = [
    { id: "dlesOfTheWeek", label: "Dles of the week" },
    { id: "favorites", label: "Favorites" },
    { id: "new", label: "New dles" },
  ]

  function toggleSection(id) {
    if ($completelyHiddenSections[id]) completelyHiddenSections.show(id)
    else completelyHiddenSections.completelyHide(id)
  }

  onMount(() => {
    if (isLocalStorageAvailable()) {
      const storedView = localStorage.view
      if (storedView === "Detailed View") {
        $settings.view = "Category View"
        localStorage.view = "Category View"
      } else {
        $settings.view = storedView || "Category View"
      }
    } else {
      $settings.view = "Category View"
    }
  })

  const theme = useTheme()
  const { isDark, toggleTheme } = theme

  onMount(() => {
    return theme.initTheme()
  })

  // Five increasingly sized "A"s, with the default in the middle
  const fontSizes = [
    { label: "Extra small", value: "-4px", glyph: "0.625rem" },
    { label: "Small", value: "-2px", glyph: "0.8125rem" },
    { label: "Default", value: "0px", glyph: "1rem" },
    { label: "Large", value: "2px", glyph: "1.1875rem" },
    { label: "Extra large", value: "4px", glyph: "1.375rem" },
  ]
  const DEFAULT_FONT_SIZE_INDEX = 2

  let fontSizeIndex = DEFAULT_FONT_SIZE_INDEX

  onMount(() => {
    if (!isLocalStorageAvailable()) return
    const stored = localStorage.fontSizeOffset
    const i = fontSizes.findIndex((s) => s.value === stored)
    if (i !== -1) fontSizeIndex = i
  })

  function setFontSize(index) {
    fontSizeIndex = index
    const offset = fontSizes[index].value
    document.documentElement.style.setProperty("--font-size-offset", offset)
    if (isLocalStorageAvailable()) {
      localStorage.fontSizeOffset = offset
    }
  }
</script>

<div class="settings card-container">
  {#if authEnabled && $authReady}
    {#if $user}
      <section class="group-card" aria-labelledby="settings-account">
        <div class="group-card-head">
          <h3 id="settings-account" class="group-card-title">Account</h3>
          <span
            class="group-card-meta"
            class:sync-error={$syncStatus === "error"}
          >
            {syncLabel($syncStatus, $lastSyncedAt, now)}
          </span>
        </div>
        <ul class="group-card-rows">
          <li>
            <button
              type="button"
              class="row row-button"
              on:click={() => ($showSignInModal = true)}
            >
              <span class="row-label truncate">
                {($hideEmail ? null : $user.email) ?? $user.name ?? "Signed in"}
              </span>
              <span class="row-meta">
                Account
                <HeaderIcon name="chevronRight" size={16} />
              </span>
            </button>
          </li>
        </ul>
      </section>
    {/if}
  {/if}

  <section class="group-card" aria-labelledby="settings-display">
    <div class="group-card-head">
      <h3 id="settings-display" class="group-card-title">Display</h3>
    </div>
    <ul class="group-card-rows">
      <li>
        <label class="row toggle-row" for="settings-dark-mode">
          <span class="row-label">Dark mode</span>
          <ToggleSwitch
            id="settings-dark-mode"
            checked={$isDark}
            label="Dark mode"
            on:click={toggleTheme}
          />
        </label>
      </li>
      <li>
        <label class="row toggle-row" for="settings-show-streaks">
          <span class="row-label">Show streaks</span>
          <ToggleSwitch
            id="settings-show-streaks"
            checked={$showStreaks}
            label="Show streaks"
            on:click={() => ($showStreaks = !$showStreaks)}
          />
        </label>
      </li>
      <li class="row text-size-row">
        <span class="row-label" id="text-size-label">Text size</span>
        <div class="segmented" role="group" aria-labelledby="text-size-label">
          {#each fontSizes as size, i}
            <button
              type="button"
              aria-pressed={fontSizeIndex === i}
              aria-label={size.label}
              title={size.label}
              style="font-size: {size.glyph}"
              on:click={() => setFontSize(i)}>A</button
            >
          {/each}
        </div>
      </li>
    </ul>
  </section>

  <section class="group-card" aria-labelledby="settings-games">
    <div class="group-card-head">
      <h3 id="settings-games" class="group-card-title">Your dles</h3>
    </div>
    <ul class="group-card-rows group-card-cells">
      <li>
        <button
          type="button"
          class="row row-button"
          on:click={() => ($showHiddenDlesModal = true)}
        >
          <span class="row-label">Hidden dles</span>
          <span class="row-meta">
            {$hiddenDleIds.length || "None"}
            <HeaderIcon name="chevronRight" size={16} />
          </span>
        </button>
      </li>
      <li>
        <button
          type="button"
          class="row row-button"
          on:click={() => ($showMarkedDlesModal = true)}
        >
          <span class="row-label">Played today</span>
          <span class="row-meta">
            {$playedDleIds.length || "None"}
            <HeaderIcon name="chevronRight" size={16} />
          </span>
        </button>
      </li>
      <li>
        <label class="check-row">
          <input
            type="checkbox"
            checked={!$searchShowHidden}
            on:change={(e) => ($searchShowHidden = !e.currentTarget.checked)}
          />
          <span class="row-label">Hide hidden dles in search</span>
        </label>
      </li>
    </ul>
  </section>

  {#if $page.route.id === "/"}
    <section class="group-card" aria-labelledby="settings-home">
      <div class="group-card-head">
        <h3 id="settings-home" class="group-card-title">Homepage sections</h3>
      </div>
      <ul class="group-card-rows group-card-cells wide-3">
        {#each homeSections as section (section.id)}
          <li>
            <label class="check-row">
              <input
                type="checkbox"
                checked={!$completelyHiddenSections[section.id]}
                on:change={() => toggleSection(section.id)}
              />
              <span class="row-label">{section.label}</span>
            </label>
          </li>
        {/each}
      </ul>
    </section>

    <CategorySettings collapsible idPrefix="settings-categories" />
  {/if}
</div>

<style lang="postcss">
  .settings {
    @apply flex flex-col gap-3 px-1 py-1;
  }

  .row {
    @apply flex w-full items-center justify-between gap-2 px-2 text-sm text-colorText;
    min-height: 2.5rem;
  }

  .row-label {
    @apply min-w-0 flex-1 cursor-pointer text-left text-sm font-normal;
  }

  .toggle-row,
  .text-size-row {
    @apply justify-start;
  }

  .toggle-row {
    @apply cursor-pointer hover:bg-hover;
  }

  .toggle-row .row-label,
  .text-size-row .row-label {
    @apply flex-none;
  }

  .row-button {
    @apply cursor-pointer border-none bg-transparent;
  }

  .row-button:hover {
    @apply bg-hover;
  }

  .row-meta {
    @apply flex items-center gap-1 text-sm text-colorTextSoft whitespace-nowrap;
  }

  .segmented {
    @apply flex overflow-hidden rounded-md border-[1.5px] border-colorTextSofter;
  }

  .segmented button {
    @apply flex items-center justify-center bg-colorCardC text-colorText cursor-pointer
           border-none leading-none;
    width: 2.5rem;
    height: 2rem;
  }

  .segmented button + button {
    @apply border-l border-colorTextSofter;
  }

  .segmented button[aria-pressed="true"] {
    @apply bg-colorText text-colorBackground;
  }

  @media (min-width: 48em) {
    .text-size-row {
      display: none;
    }

    .toggle-row {
      @apply justify-between;
    }
  }

  .sync-error {
    @apply text-red-700 dark:text-red-400;
  }

  .signed-out {
    @apply flex items-center gap-3 px-3 py-2.5;
  }

  .signed-out-text {
    @apply m-0 flex-1 text-xs text-colorTextSoft;
  }

  .sign-in {
    @apply flex-shrink-0;
    min-height: 2.75rem;
  }

  .settings :is(button, input):focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }
</style>
