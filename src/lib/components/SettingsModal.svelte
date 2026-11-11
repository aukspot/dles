<script>
  import {
    settings,
    hiddenDleIds,
    playedDleIds,
    categoryRanks,
    completelyHiddenSections,
    showHiddenDlesModal,
    showMarkedDlesModal,
  } from "$lib/stores"
  import ManageCategoriesModal from "./ManageCategoriesModal.svelte"
  import ToggleSwitch from "./Buttons/ToggleSwitch.svelte"
  import HeaderIcon from "./Header/HeaderIcon.svelte"
  import { onMount } from "svelte"
  import { isLocalStorageAvailable } from "$lib/js/utilities"
  import ModalPanel from "./ModalPanel.svelte"
  import { useTheme } from "$lib/composables/useTheme"

  export let onClose

  let showCategoriesModal = false

  $: childModalOpen =
    showCategoriesModal || $showHiddenDlesModal || $showMarkedDlesModal

  $: hiddenCount = $hiddenDleIds.length
    ? `${$hiddenDleIds.length} hidden`
    : "None"

  $: playedCount = $playedDleIds.length
    ? `${$playedDleIds.length} played`
    : "None"

  $: orderedCategories = Object.keys($categoryRanks).sort(
    (a, b) => $categoryRanks[a] - $categoryRanks[b],
  )

  $: hiddenCategoryCount = orderedCategories.filter(
    (c) => $completelyHiddenSections[c],
  ).length

  function toggleCategory(category) {
    if ($completelyHiddenSections[category]) {
      completelyHiddenSections.show(category)
    } else {
      completelyHiddenSections.completelyHide(category)
    }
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

  // Four increasingly sized "A"s
  const fontSizes = [
    { label: "Small", value: "-2px", glyph: "0.75rem" },
    { label: "Default", value: "0px", glyph: "0.9375rem" },
    { label: "Large", value: "2px", glyph: "1.125rem" },
    { label: "Extra large", value: "4px", glyph: "1.3125rem" },
  ]
  const DEFAULT_FONT_SIZE_INDEX = 1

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

<ModalPanel
  title="Settings"
  {onClose}
  maxWidth="32rem"
  closeOnEscape={!childModalOpen}
  closeOnClickOutside={!childModalOpen}
>
  <div class="settings">
    <section class="group-card" aria-labelledby="settings-display">
      <div class="group-card-head">
        <h3 id="settings-display" class="group-card-title">Display</h3>
      </div>
      <ul class="group-card-rows">
        <li class="row">
          <span class="row-label">Dark mode</span>
          <ToggleSwitch
            checked={$isDark}
            label="Dark mode"
            on:click={toggleTheme}
          />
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
        <h3 id="settings-games" class="group-card-title">Your games</h3>
      </div>
      <ul class="group-card-rows two-up">
        <li>
          <button
            type="button"
            class="row row-button"
            on:click={() => ($showHiddenDlesModal = true)}
          >
            <span class="row-label">Hidden games</span>
            <span class="row-meta">
              {hiddenCount}<HeaderIcon name="chevronRight" size={16} />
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
              {playedCount}<HeaderIcon name="chevronRight" size={16} />
            </span>
          </button>
        </li>
      </ul>
    </section>

    <section class="group-card" aria-labelledby="settings-categories">
      <div class="group-card-head">
        <h3 id="settings-categories" class="group-card-title">Categories</h3>
        <div class="group-card-meta">
          {#if hiddenCategoryCount}<span>{hiddenCategoryCount} hidden</span
            >{/if}
          <button
            type="button"
            class="text-button"
            on:click={() => (showCategoriesModal = true)}
          >
            Reorder
          </button>
        </div>
      </div>
      <p class="group-card-note">
        Hidden categories are left out of the list and Random.
      </p>
      <ul class="group-card-rows category-list">
        {#each orderedCategories as category (category)}
          <li>
            <label class="row category-row">
              <span class="row-label">{category}</span>
              <input
                type="checkbox"
                checked={!$completelyHiddenSections[category]}
                on:change={() => toggleCategory(category)}
              />
            </label>
          </li>
        {/each}
      </ul>
    </section>
  </div>
</ModalPanel>

{#if showCategoriesModal}
  <ManageCategoriesModal
    onClose={() => (showCategoriesModal = false)}
    lockScroll={false}
  />
{/if}

<style lang="postcss">
  .settings {
    @apply flex flex-col gap-3 px-1 py-1;
  }

  .row {
    @apply flex w-full items-center justify-between gap-3 px-3 py-1 text-sm text-colorText;
    min-height: 2.5rem;
  }

  .row-label {
    @apply min-w-0 flex-1 text-left;
  }

  .row-button {
    @apply cursor-pointer border-none bg-transparent;
  }

  .row-button:hover,
  .category-row:hover {
    @apply bg-colorCardB;
  }

  .row-meta {
    @apply flex items-center gap-1 text-xs text-colorTextSoft whitespace-nowrap;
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
  }

  @media (min-width: 30em) {
    .category-list,
    .two-up {
      @apply grid grid-cols-2;
    }

    .category-list > li + li,
    .two-up > li + li {
      @apply border-t-0;
    }

    .category-list > li:nth-child(n + 3) {
      @apply border-t border-colorNeutralSofter;
    }

    .category-list > li:nth-child(even),
    .two-up > li:nth-child(even) {
      @apply border-l border-colorNeutralSofter;
    }
  }

  .category-row {
    @apply cursor-pointer;
    min-height: 2.125rem;
  }

  .category-row input {
    @apply m-0 h-4 w-4 flex-shrink-0 cursor-pointer;
    accent-color: currentColor;
  }

  .text-button {
    @apply border-none bg-transparent p-0 text-xs font-medium text-colorLink underline cursor-pointer;
  }

  .settings :is(button, input):focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }
</style>
