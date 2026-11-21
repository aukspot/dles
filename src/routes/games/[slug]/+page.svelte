<script>
  import PageIntro from "$lib/components/PageIntro.svelte"
  import DleFavorite from "$lib/components/Buttons/FavoriteButton.svelte"
  import HideButton from "$lib/components/Buttons/HideButton.svelte"
  import PlayedButton from "$lib/components/Buttons/PlayedButton.svelte"
  import PlayButton from "$lib/components/Buttons/PlayButton.svelte"
  import IconBug from "$lib/components/Icons/IconBug.svelte"
  import IconFeedback from "$lib/components/Icons/IconFeedback.svelte"
  import GameIcon from "$lib/components/Dles/GameIcon.svelte"
  import { usePlayedDles } from "$lib/composables/usePlayedDles.js"
  import { countClick, slugifySection } from "$lib/js/counter.js"
  import {
    hiddenDleIds,
    hiddenDleIdsSet,
    playedDleIdsSet,
    feedbackDle,
    favoriteIds,
  } from "$lib/stores"
  import DleNameList from "$lib/components/Dles/DleNameList.svelte"
  import ResetClock from "$lib/components/Dles/ResetClock.svelte"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import { CATEGORY_PAGES, categorySlug } from "$lib/js/categoryPages"

  export let data

  const playedDles = usePlayedDles()

  const REPORT_URL = "https://tally.so/r/wQpPpY"

  const EVENT_LABELS = {
    added: "Added",
    readded: "Re-added",
    archived: "Archived",
    removed: "Removed",
  }

  $: dle = data.dle
  $: dleCategorySlug = categorySlug(dle.category ?? "")
  $: crumbs = [
    { label: "Home", href: "/" },
    { label: "Categories", href: "/categories/" },
    ...(CATEGORY_PAGES[dleCategorySlug]
      ? [{ label: dle.category, href: `/categories/${dleCategorySlug}/` }]
      : []),
  ]
  $: isActive = dle.status === "active"
  $: isRemoved = dle.status === "removed"
  $: history = [...(dle.history ?? [])].sort((a, b) =>
    a.date.localeCompare(b.date),
  )
  $: isHidden = $hiddenDleIds.includes(dle.id)
  $: isPlayed = $playedDleIdsSet.has(dle.id)
  $: isFavorited = $favoriteIds.includes(dle.id)

  $: notHidden = (list) => list.filter((d) => !$hiddenDleIdsSet.has(d.id))
  $: sameSiteDles = notHidden(data.sameSite.dles)
  $: related = data.related
    .map((group) => ({ ...group, dles: notHidden(group.dles) }))
    .filter((group) => group.dles.length)
  $: sameCategory = related.length ? [] : notHidden(data.sameCategory)

  function handlePlay() {
    countClick(dle.id, slugifySection(dle.category))
    playedDles.markAsPlayed(dle)
  }

  function formatDate(date) {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }
</script>

<svelte:head>
  <title>{dle.name} - The Dles</title>
  <meta
    name="description"
    content={dle.description ?? `${dle.name}, a daily game on The Dles.`}
  />
  <link rel="canonical" href="https://dles.aukspot.com/games/{dle.slug}/" />
  {#if isRemoved}
    <meta name="robots" content="noindex" />
  {/if}
</svelte:head>

<PageIntro
  showIntro={false}
  toolbarFirst
  {crumbs}
  crumbsCurrent={{ label: dle.name, href: `/games/${dle.slug}/` }}
/>

<div class="page-wrap">
  <div class="page" class:is-hidden={isHidden} inert={isHidden}>
    <div class="main-col">
      <div class="main-inner">
        <header class="game-head">
          <div class="title-line" class:short-title={dle.name.length <= 14}>
            <GameIcon {dle} size={40} />
            <!-- Before the title so it can float beside it on phones -->
            {#if !isRemoved}
              <div class="title-play">
                <PlayButton
                  {dle}
                  on:click={handlePlay}
                  on:auxclick={handlePlay}
                  on:contextmenu={() => playedDles.markAsPlayed(dle)}
                />
              </div>
            {/if}
            <h1>{dle.name}</h1>
            {#if !isActive}
              <span class="status-badge {dle.status}"
                >{EVENT_LABELS[dle.status]}</span
              >
            {/if}
          </div>
          {#if dle.description}
            <p class="intro-description">{dle.description}</p>
          {/if}
          <div class="intro-buttons">
            <div class="secondary-buttons">
              <button
                type="button"
                class="pill-btn"
                aria-haspopup="dialog"
                title="Send feedback about {dle.name}"
                on:click={() => ($feedbackDle = dle)}
              >
                <IconFeedback /><span>Feedback</span>
              </button>
              {#if isActive}
                <div class="pill-btn fav-pill" class:favorited={isFavorited}>
                  <DleFavorite
                    {dle}
                    size="small"
                    label={isFavorited ? "Favorited" : "Favorite"}
                  />
                </div>
              {/if}
            </div>
          </div>
          {#if isActive && dle.reset}
            <div class="intro-reset">
              <ResetClock reset={dle.reset} layout="inline" />
            </div>
          {/if}
        </header>

        {#if dle.screenshot}
          <figure class="screenshot mobile-shot">
            <img
              src={dle.screenshot}
              alt="Screenshot of {dle.name}"
              loading="lazy"
            />
          </figure>
        {/if}

        <section class="details" aria-label="Details">
          <dl class="facts">
            <dt>Website</dt>
            <dd class="break-words">
              {#if isRemoved}
                <span class="dead-url">{dle.url}</span>
              {:else}
                <a
                  href={dle.url}
                  target="_blank"
                  on:click={handlePlay}
                  on:auxclick={handlePlay}
                  on:contextmenu={() => playedDles.markAsPlayed(dle)}
                >
                  {dle.url}
                </a>
              {/if}
            </dd>

            {#if dle.archive_url}
              <dt>Archive</dt>
              <dd class="break-words">
                {#if isRemoved}
                  <span class="dead-url">{dle.archive_url}</span>
                {:else}
                  <a href={dle.archive_url} target="_blank">{dle.archive_url}</a
                  >
                {/if}
              </dd>
            {/if}

            {#if dle.previous_names?.length}
              <dt>Formerly</dt>
              <dd>{dle.previous_names.join(", ")}</dd>
            {/if}

            {#if dle.notes}
              <dt>Notes</dt>
              <dd>{dle.notes}</dd>
            {/if}

            {#if history.length}
              <dt>History</dt>
              <dd>
                <ol class="history">
                  {#each history as event}
                    <li>
                      <span class="event"
                        >{EVENT_LABELS[event.event] ?? event.event}</span
                      >
                      <span class="date">{formatDate(event.date)}</span>
                      {#if event.reason}
                        <div class="reason">{event.reason}</div>
                      {/if}
                    </li>
                  {/each}
                </ol>
              </dd>
            {/if}
          </dl>

          {#if isActive}
            <div class="actions">
              <div class="action">
                <a
                  class="report"
                  href="{REPORT_URL}?dle={encodeURIComponent(
                    dle.name,
                  )}&id={dle.id}"
                  target="_blank"
                  title="Report a problem with {dle.name}"
                >
                  <IconBug />
                  <span>Report</span>
                </a>
              </div>
              <div class="action" class:on={isHidden}>
                <HideButton
                  {dle}
                  size="small"
                  label={isHidden ? "Hidden" : "Hide"}
                />
              </div>
              <div class="action played" class:on={isPlayed}>
                <PlayedButton
                  {dle}
                  label={isPlayed ? "Played" : "Mark as played"}
                />
              </div>
            </div>
          {/if}
        </section>
      </div>
    </div>

    <aside class="side-col">
      {#if dle.screenshot}
        <figure class="screenshot desktop-shot">
          <img
            src={dle.screenshot}
            alt="Screenshot of {dle.name}"
            loading="lazy"
          />
        </figure>
      {/if}

      {#if sameSiteDles.length || related.length || sameCategory.length}
        <div class="card bevel more-card">
          {#if sameSiteDles.length}
            <section class="sub-section">
              <h3 class="section-title">
                <svg
                  class="section-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                  ><circle cx="12" cy="12" r="9" /><path
                    d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"
                  /></svg
                >
                More from <span class="site">{data.sameSite.site}</span>
              </h3>
              <DleNameList dles={sameSiteDles} />
            </section>
          {/if}

          {#if related.length}
            <section class="sub-section">
              <h3 class="section-title">
                <svg
                  class="section-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                  ><path d="m12 3-9 5 9 5 9-5-9-5Z" /><path
                    d="m3 13 9 5 9-5"
                  /></svg
                >
                Similar dles
              </h3>
              {#each related as group (group.label)}
                <div class="related-group">
                  {#if related.length > 1}
                    <div class="group-label">
                      {#each group.themes as theme, t}
                        {#if t > 0}<span class="plus">+</span>{/if}
                        <span class="theme-chip">{theme}</span>
                      {/each}
                      {#if group.otherCategory}
                        <span>other categories</span>
                      {/if}
                    </div>
                  {/if}
                  <DleNameList dles={group.dles} />
                </div>
              {/each}
            </section>
          {/if}

          {#if sameCategory.length}
            <section class="sub-section">
              <h3 class="section-title">
                <span class="section-icon">
                  <svelte:component this={categoryIcons[dle.category]} />
                </span>
                More from <span class="site">{dle.category}</span>
              </h3>
              <DleNameList dles={sameCategory} />
            </section>
          {/if}
        </div>
      {/if}
    </aside>
  </div>
  {#if isHidden}
    <div class="hidden-overlay" role="status">
      <div class="hidden-box">
        <p class="hidden-title">You've hidden this game</p>
        <div class="hidden-unhide">
          <HideButton {dle} size="small" label="Unhide" />
        </div>
      </div>
    </div>
  {/if}
</div>

<style lang="postcss">
  .pill-btn {
    @apply flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border-[1.5px]
           border-colorNeutralSoft bg-transparent px-2.5 text-sm font-semibold text-colorTextSoft
           hover:border-colorBorder hover:text-colorText;
    min-height: 2.25rem;
  }

  .pill-btn :global(svg) {
    @apply h-5 w-5;
  }

  .page {
    @apply w-full max-w-xl px-0 pb-4 flex flex-col gap-4 md:px-2;
  }

  .main-col {
    @apply relative min-w-0 rounded-sm bg-colorCardC px-3 py-4 md:p-4;
  }

  .main-inner,
  .side-col {
    @apply flex min-w-0 flex-col gap-4;
  }

  .mobile-shot {
    @apply lg:hidden;
  }

  .desktop-shot {
    @apply hidden lg:block;
  }

  .page-wrap {
    @apply relative;
  }

  .page.is-hidden {
    @apply select-none opacity-10 grayscale;
  }

  .hidden-overlay {
    @apply absolute inset-0 flex justify-center p-4 text-center;
  }

  .hidden-box {
    @apply flex h-fit flex-col items-center gap-3;
    margin-top: 4rem;
  }

  /* The single-column phone layout is long, so keep the message in view there */
  @media (max-width: 63.99em) {
    .hidden-box {
      @apply sticky;
      top: 30vh;
    }
  }

  .hidden-title {
    @apply m-0 text-xl font-bold text-colorText;
  }

  @media (min-width: 64em) {
    .page {
      @apply grid max-w-none items-start gap-x-6;
      grid-template-columns: minmax(0, 1fr) 28rem;
    }
  }

  .fav-pill {
    @apply border-colorBorder bg-fuchsia-200 p-0 text-zinc-900 dark:bg-fuchsia-900 dark:text-white;
  }

  .fav-pill.favorited {
    @apply bg-fuchsia-300 dark:bg-fuchsia-800;
  }

  .fav-pill:hover {
    @apply border-colorBorder text-zinc-900 brightness-95 dark:text-white dark:brightness-110;
  }

  .fav-pill :global(.favorite-button) {
    color: inherit;
  }

  /* FavoriteButton sets its gray fill inline, so this needs !important */
  .fav-pill :global(.favorite-button.is-favorited) {
    fill: theme("colors.fuchsia.600") !important;
  }

  :global(.dark) .fav-pill :global(.favorite-button.is-favorited) {
    fill: theme("colors.fuchsia.300") !important;
  }

  .fav-pill :global(.favorite-button) {
    @apply h-full px-2.5 text-sm font-semibold;
    min-height: 2.25rem;
  }

  .fav-pill :global(.favorite-button:hover) {
    transform: none;
  }

  .intro-buttons {
    @apply mt-3 flex max-w-[24rem] flex-col gap-2;
  }

  .title-play {
    @apply order-last ml-auto shrink-0;
  }

  .title-play :global(.play-button) {
    @apply w-auto px-6;
  }

  .secondary-buttons {
    @apply grid w-fit grid-cols-2 gap-2;
  }

  .secondary-buttons .pill-btn {
    @apply justify-center;
  }

  .secondary-buttons .pill-btn:not(.fav-pill),
  .fav-pill :global(.favorite-button) {
    @apply px-3;
  }

  .fav-pill :global(.favorite-button) {
    @apply w-full;
  }

  .hidden-unhide :global(button) {
    @apply gap-1.5 rounded-md border-[1.5px] border-colorBorder bg-colorCardC px-4 py-2
           text-base font-semibold;
    transform: none;
  }

  .hidden-unhide :global(svg) {
    @apply h-5 w-5;
  }

  .title-line {
    @apply flex min-w-0 items-center gap-2.5;
  }

  h1 {
    @apply m-0 text-3xl font-bold leading-tight text-colorText;
    overflow-wrap: break-word;
  }

  /* On phones the title wraps around the Play button instead of squeezing beside it */
  @media (max-width: 47.99em) {
    /* Not a flow-root, so the Play float spills into the description and it wraps too */
    .title-line {
      @apply relative block text-2xl leading-tight;
    }

    /* Some games have no icon, and then the title shouldn't be indented */
    .game-head :global(.title-line:has(> .game-icon)) {
      padding-left: calc(28px + 0.5rem);
    }

    .intro-buttons {
      clear: right;
    }

    /* Zero-width spacer pushes Play down a line so the title's first line runs above it */
    .title-line::before {
      content: "";
      float: right;
      height: 2.75rem;
    }

    .title-play {
      /* Clearing below the float swallows the buttons' top margin, so the gap lives here */
      @apply float-right mb-6 ml-2;
      clear: right;
    }

    .title-play :global(.play-button) {
      @apply px-4;
    }

    .title-line.short-title::before {
      height: 0.875rem;
    }

    .short-title .title-play {
      @apply mb-3;
    }

    /* Hangs in the left padding so wrapped title lines never run under it */
    .title-line > :global(.game-icon) {
      @apply absolute left-0;
      top: 0.4rem;
      /* Overrides GameIcon's inline size, which is set for desktop */
      width: 28px !important;
      height: 28px !important;
      font-size: 20px !important;
    }

    h1 {
      @apply inline text-2xl;
      hyphens: auto;
    }

    .title-line .status-badge {
      @apply ml-2 inline-block align-middle;
    }
  }

  .intro-description {
    @apply m-0 mt-1.5 max-w-2xl text-lg text-colorText;
  }

  .intro-reset {
    @apply mt-1.5;
  }

  .intro-reset :global(.reset-clock) {
    @apply justify-start;
  }

  .status-badge {
    @apply rounded-md border border-colorBorder px-2 py-0.5 text-sm font-bold text-colorText;
  }

  .status-badge.removed {
    @apply bg-red-200/70 dark:bg-red-900/50;
  }

  .status-badge.archived {
    @apply bg-amber-200/70 dark:bg-amber-900/50;
  }

  .card {
    @apply p-4 bg-colorCardC rounded-sm flex flex-col gap-4;
  }

  .details {
    @apply flex flex-col gap-4;
  }

  .screenshot {
    @apply m-0 w-full overflow-hidden rounded-sm border border-colorTextSoftest;
    aspect-ratio: 4 / 3;
  }

  .screenshot img {
    @apply w-full h-full object-cover object-top;
  }

  .actions {
    @apply flex items-center gap-2 pt-3 border-t border-colorTextSoftest;
  }

  .played {
    @apply ml-auto;
  }

  .action {
    @apply flex;
  }

  .action :global(button),
  .report {
    @apply flex items-center gap-1 px-1.5 py-1 rounded text-xs text-colorTextSofter no-underline
           border border-colorTextSoftest
           bg-colorCardC dark:bg-colorCardA
           hover:text-colorText hover:border-colorTextSofter transition-colors;
    transform: none;
  }

  .actions .action :global(svg) {
    @apply w-4 h-4;
  }

  .report :global(svg) {
    fill: currentColor;
  }

  .action.on :global(button) {
    @apply text-colorTextSoft;
  }

  .facts {
    @apply grid gap-x-4 gap-y-2 text-sm;
    grid-template-columns: max-content 1fr;
  }

  .facts dt {
    @apply font-bold text-colorTextSoft;
  }

  .facts dd {
    @apply text-colorText min-w-0;
  }

  .facts a {
    @apply text-colorLink underline underline-offset-2;
  }

  .dead-url {
    @apply text-colorTextSoft;
  }

  .more-card {
    @apply gap-0;
  }

  .sub-section {
    @apply flex flex-col gap-3 pb-5;
  }

  .sub-section:last-child {
    @apply pb-0;
  }

  .section-title {
    @apply -mx-4 px-4 py-2.5 flex items-center gap-2 flex-wrap
           text-base font-bold text-colorText bg-colorCardB;
  }

  .sub-section:first-child .section-title {
    @apply -mt-4 rounded-t-sm;
  }

  .section-icon {
    @apply w-5 h-5 flex-shrink-0 text-colorTextSoft;
  }

  .section-icon :global(svg) {
    @apply w-full h-full;
  }

  .site {
    @apply px-1.5 py-0.5 rounded-md text-colorText
           bg-colorCardC border border-colorTextSoftest;
  }

  .history {
    @apply flex flex-col gap-2 text-sm;
  }

  .event {
    @apply font-bold text-colorText;
  }

  .date,
  .reason {
    @apply text-colorTextSoft;
  }

  .related-group {
    @apply flex flex-col gap-1.5;
  }

  .group-label {
    @apply flex flex-wrap items-center gap-1 text-xs text-colorTextSofter;
  }

  .theme-chip {
    @apply px-1.5 py-0.5 rounded-sm text-colorTextSoft
           bg-colorCardB border border-colorTextSoftest;
  }
</style>
