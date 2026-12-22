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
    randomAllGames,
  } from "$lib/stores"

  import Header from "$lib/components/Header.svelte"
  import { onMount } from "svelte"
  import { afterNavigate } from "$app/navigation"
  import { page } from "$app/stores"
  import Footer from "$lib/components/Footer.svelte"
  import Sidebar from "$lib/components/Sidebar.svelte"
  import StickyFooter from "$lib/components/StickyFooter.svelte"
  import { trackBottomAdOffset } from "$lib/js/bottomAdOffset"
  import RandomModal from "$lib/components/RandomModal.svelte"
  import { showRandomModal } from "$lib/js/random"
  import SettingsModal from "$lib/components/SettingsModal.svelte"
  import CategoriesModal from "$lib/components/CategoriesModal.svelte"
  import SearchModalPanel from "$lib/components/SearchModalPanel.svelte"
  import { getCurrentDlesOfTheWeek } from "$lib/js/utilities"
  import {
    isLocalStorageAvailable,
    getLocalStorageArray,
  } from "$lib/js/localStorage.js"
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
  import { initAuth, showSignInModal } from "$lib/stores/authStore.js"
  import SignInModal from "$lib/components/SignInModal.svelte"
  import AccountChoiceModal from "$lib/components/AccountChoiceModal.svelte"
  import { accountChoice } from "$lib/js/sync.js"
  import { loadStreaks, loadPlayTimes } from "$lib/js/streaks.js"
  import { loadPlayedAt, applyGameResets } from "$lib/js/playedResets.js"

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
    $randomAllGames = false
    if (!from) return
    $showSearchModal = false
    $showRandomModal = false
    $showSettingsModal = false
    $showCategoriesModal = false
    $showHiddenDlesModal = false
    $showMarkedDlesModal = false
    $showSignInModal = false
    $feedbackDle = null
    $poppedUpDle = ""
  })

  onMount(() => {
    if (dev && matchMedia("(pointer: coarse)").matches) {
      import("eruda").then(({ default: eruda }) => eruda.init())
    }

    if (isLocalStorageAvailable()) {
      const rawFavorites = getLocalStorageArray("favorites")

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
      $hiddenDleIds = getLocalStorageArray("hiddenDles")

      loadStreaks()
      loadPlayTimes()

      // Load played dles from localStorage
      $playedDleIds = getLocalStorageArray("playedDles")

      // Load auto-mark played setting
      $autoMarkPlayed = localStorage.autoMarkPlayed !== "false"

      $autoResetPlayed = localStorage.autoResetPlayed !== "false"
      loadPlayedAt()
    }

    applyGameResets()
    const resetTimer = setInterval(() => applyGameResets(), 20000)
    const onVisible = () =>
      document.visibilityState === "visible" && applyGameResets()
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      clearInterval(resetTimer)
      document.removeEventListener("visibilitychange", onVisible)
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

  onMount(() => {
    initAuth()
    return trackBottomAdOffset()
  })

  const AD_FREE_ROUTES = new Set(["/privacy"])
  let sidebarZonesRegistered = false
  $: adFree = AD_FREE_ROUTES.has($page.route.id ?? "")

  function getFusetag() {
    return window.fusetag || (window.fusetag = { que: [] })
  }

  function destroySidebarZones(fusetag) {
    fusetag.destroyZone("sidebar-lhs")
    fusetag.destroyZone("sidebar-rhs")
    sidebarZonesRegistered = false
  }

  onMount(() => {
    function removeSticky() {
      const fusetag = window.fusetag
      if (!adFree || typeof fusetag?.getSlots !== "function") return
      const slots = Object.values(fusetag.getSlots() ?? {})
      if (slots.some((slot) => slot?.attributes?.sticky)) {
        fusetag.destroySticky()
      }
    }

    removeSticky()
    const interval = setInterval(removeSticky, 500)
    return () => clearInterval(interval)
  })

  $: if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("reserve-sticky-ad", adFree)
  }

  const KEEP_ADS_ROUTES = new Set(["/games/[slug]"])
  let adsShowing = false

  afterNavigate(({ from }) => {
    if (!from) {
      sidebarZonesRegistered = !adFree
      adsShowing = !adFree
      return
    }
    const fusetag = getFusetag()
    const keepAds = KEEP_ADS_ROUTES.has($page.route.id ?? "")
    fusetag.que.push(() => {
      if (adFree) {
        if (sidebarZonesRegistered) destroySidebarZones(fusetag)
        adsShowing = false
      } else {
        if (keepAds && adsShowing) return
        if (!sidebarZonesRegistered) {
          fusetag.registerZone("sidebar-lhs")
          fusetag.registerZone("sidebar-rhs")
          sidebarZonesRegistered = true
        }
        adsShowing = true
      }
      fusetag.pageInit()
    })
  })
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
    <Sidebar>
      <div
        id="sidebar-lhs"
        data-fuse={adFree ? undefined : "Sidebar_LHS"}
        class="sidebar-slot"
      ></div>
    </Sidebar>
    <div
      class="main-content flex flex-col flex-[0_1_73.125rem] min-w-0 max-w-screen-xl xl:max-w-[73.125rem] mx-auto bg-colorBackground"
    >
      <Header />
      <main
        class="flex flex-col flex-1 justify-between lg:px-2 lg:py-2 min-h-screen w-full mx-auto box-border"
      >
        <div>
          <slot />
        </div>
      </main>
      <Footer />
    </div>
    <Sidebar>
      <div
        id="sidebar-rhs"
        data-fuse={adFree ? undefined : "Sidebar_RHS"}
        class="sidebar-slot"
      ></div>
    </Sidebar>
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

{#if $accountChoice}
  <AccountChoiceModal />
{/if}

{#if $showSignInModal}
  <SignInModal onClose={() => ($showSignInModal = false)} />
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
