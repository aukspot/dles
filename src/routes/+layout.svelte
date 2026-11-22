<script>
  export const params = undefined

  import "../app.css"
  import dles_json from "$lib/data/dles.json"
  import new_dles_json from "$lib/data/new_dles.json"
  import changelog_json from "$lib/data/changelog.json"
  import dles_of_the_week_json from "$lib/data/dles_of_the_week.json"

  import {
    categories,
    categorizedDles,
    changelog,
    dles,
    newDles,
    favoriteIds,
    hiddenDleIds,
    playedDleIds,
    autoMarkPlayed,
    autoResetPlayed,
    filteredDles,
    dlesOfTheWeek,
    showHiddenDlesModal,
    feedbackDle,
    poppedUpDle,
    showMarkedDlesModal,
    showSearchModal,
    showSettingsModal,
    showCategoriesModal,
    searchAllGames,
    randomAllGames,
  } from "$lib/stores"

  import Header from "$lib/components/Header.svelte"
  import { onMount } from "svelte"
  import { afterNavigate } from "$app/navigation"
  import Footer from "$lib/components/Footer.svelte"
  import Sidebar from "$lib/components/Sidebar.svelte"
  import StickyFooter from "$lib/components/StickyFooter.svelte"
  import RandomModal from "$lib/components/RandomModal.svelte"
  import { showRandomModal } from "$lib/js/random"
  import SettingsModal from "$lib/components/SettingsModal.svelte"
  import CategoriesModal from "$lib/components/CategoriesModal.svelte"
  import SearchModalPanel from "$lib/components/SearchModalPanel.svelte"
  import {
    getCurrentDlesOfTheWeek,
    isLocalStorageAvailable,
  } from "$lib/js/utilities"
  import {
    migrateFavoritesToIds,
    needsFavoritesMigration,
  } from "$lib/js/favoritesMigration"
  import Toast from "$lib/components/Toast.svelte"
  import PaletteSwitcher from "$lib/components/PaletteSwitcher.svelte"
  import { dev } from "$app/environment"
  import HiddenDlesModal from "$lib/components/Dles/HiddenDlesModal.svelte"
  import GameFeedbackPopup from "$lib/components/Dles/GameFeedbackPopup.svelte"
  import MarkedDlesModal from "$lib/components/Dles/MarkedDlesModal.svelte"

  function initializeDles() {
    $dles = dles_json
    for (let dle of $dles) {
      dle.hidden = false
    }
  }

  function initializeNewDles() {
    $newDles = new_dles_json
  }

  function initializeChangelog() {
    $changelog = changelog_json
  }

  initializeDles()
  initializeNewDles()
  initializeChangelog()

  afterNavigate(({ from }) => {
    $searchAllGames = false
    $randomAllGames = false
    if (!from) return
    $showSearchModal = false
    $showRandomModal = false
    $showSettingsModal = false
    $showCategoriesModal = false
    $showHiddenDlesModal = false
    $showMarkedDlesModal = false
    $feedbackDle = null
    $poppedUpDle = ""
  })

  onMount(() => {
    if (dev && matchMedia("(pointer: coarse)").matches) {
      import("eruda").then(({ default: eruda }) => eruda.init())
    }

    if (isLocalStorageAvailable()) {
      const rawFavorites = JSON.parse(localStorage.favorites || "[]")

      // Check if migration is needed
      if (needsFavoritesMigration(rawFavorites)) {
        console.log("🔄 Migrating favorites to new ID-based format...")
        const migrationResult = migrateFavoritesToIds(rawFavorites, $dles)
        $favoriteIds = migrationResult.ids
        localStorage.favorites = JSON.stringify(migrationResult.ids)

        const { report } = migrationResult
        console.log(
          `✅ Migration complete: ${report.migrated}/${report.total} favorites migrated`,
        )

        if (report.failed.length > 0) {
          console.warn(
            "⚠️ Some favorites could not be migrated:",
            report.failed,
          )
          if (report.suggestions.length > 0) {
            console.log(
              "💡 Suggestions for failed migrations:",
              report.suggestions,
            )
          }
        }
      } else {
        $favoriteIds = rawFavorites
      }

      // Load hidden dles from localStorage
      $hiddenDleIds = JSON.parse(localStorage.hiddenDles || "[]")

      // Load played dles from localStorage
      $playedDleIds = JSON.parse(localStorage.playedDles || "[]")

      // Load auto-mark played setting
      $autoMarkPlayed = localStorage.autoMarkPlayed !== "false"

      // Load auto-reset played setting and check for midnight reset
      $autoResetPlayed = localStorage.autoResetPlayed !== "false"

      if ($autoResetPlayed) {
        const today = new Date().toDateString()
        const lastResetDate = localStorage.playedDlesLastReset

        if (lastResetDate !== today) {
          // Reset played dles at midnight
          $playedDleIds = []
          localStorage.playedDles = JSON.stringify([])
          localStorage.playedDlesLastReset = today
        }
      }
    }
  })

  for (let category of $categories) {
    let dlesInCategory = $dles.filter((dle) => dle.category == category)
    $categorizedDles[category] = dlesInCategory
  }

  $: {
    for (let category of $categories) {
      let dlesInCategory = $filteredDles.filter(
        (dle) => dle.category == category,
      )
      $categorizedDles[category] = dlesInCategory
    }
  }

  let currentDlesOfTheWeek = getCurrentDlesOfTheWeek(dles_of_the_week_json)

  $: $filteredDles = $dles
  $: $dlesOfTheWeek = $filteredDles.filter((dle) =>
    currentDlesOfTheWeek["dle_ids"].includes(dle.id),
  )
</script>

<svelte:head>
  <script>
    // Restore font size immediately to prevent flash
    if (typeof localStorage !== "undefined" && localStorage.fontSizeOffset) {
      document.documentElement.style.setProperty(
        "--font-size-offset",
        localStorage.fontSizeOffset,
      )
    }
  </script>
</svelte:head>

<noscript>
  <style>
    .js-only {
      display: none !important;
    }
  </style>
</noscript>

<div class="w-full text-colorText bg-colorPage">
  <div class="full-layout">
    <Sidebar />
    <div
      class="main-content flex flex-col flex-[0_1_73.125rem] min-w-0 max-w-screen-xl xl:max-w-[73.125rem] mx-auto bg-colorBackground"
    >
      <Header />
      <main
        class="flex flex-col flex-1 justify-between px-1.5 py-2 lg:px-3 lg:py-3 min-h-screen w-full mx-auto box-border"
      >
        <div>
          <slot />
        </div>
      </main>
      <Footer />
    </div>
    <Sidebar />
  </div>
  <StickyFooter />
  <!-- <ExamplePopUp /> -->
</div>

<Toast />
{#if dev}<PaletteSwitcher />{/if}

{#if $showSearchModal}
  <SearchModalPanel onClose={() => ($showSearchModal = false)} />
{/if}

{#if $showRandomModal}
  <RandomModal onClose={() => ($showRandomModal = false)} />
{/if}

{#if $showSettingsModal}
  <SettingsModal onClose={() => ($showSettingsModal = false)} />
{/if}

{#if $showCategoriesModal}
  <CategoriesModal onClose={() => ($showCategoriesModal = false)} />
{/if}

{#if $feedbackDle}
  {#key $feedbackDle.dle.id}
    <GameFeedbackPopup
      dle={$feedbackDle.dle}
      anchor={$feedbackDle.anchor}
      point={$feedbackDle.point}
      onClose={() => ($feedbackDle = null)}
    />
  {/key}
{/if}

{#if $showHiddenDlesModal}
  <HiddenDlesModal
    onClose={() => ($showHiddenDlesModal = false)}
    lockScroll={!$showSettingsModal}
  />
{/if}

{#if $showMarkedDlesModal}
  <MarkedDlesModal
    onClose={() => ($showMarkedDlesModal = false)}
    lockScroll={!$showSettingsModal}
  />
{/if}

