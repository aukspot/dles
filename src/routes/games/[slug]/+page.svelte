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
  } from "$lib/stores"
  import { dev } from "$app/environment"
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
  title={dle.name}
  toolbarFirst
  actionsBesideTitle
  {crumbs}
  crumbsCurrent={{ label: dle.name, href: `/games/${dle.slug}/` }}
>
  <svelte:fragment slot="icon">
    <GameIcon {dle} size={28} />
  </svelte:fragment>
  <svelte:fragment slot="actions">
    {#if !isActive}
      <span class="status-badge {dle.status}">{EVENT_LABELS[dle.status]}</span>
    {/if}
    {#if isActive}
      <div class="header-favorite">
        <DleFavorite {dle} size="small" />
      </div>
    {/if}
    {#if !isRemoved}
      <div class="header-play">
        <PlayButton
          {dle}
          on:click={handlePlay}
          on:auxclick={handlePlay}
          on:contextmenu={() => playedDles.markAsPlayed(dle)}
        />
      </div>
    {/if}
    <button
      type="button"
      class="feedback-btn"
      aria-haspopup="dialog"
      title="Send feedback about {dle.name}"
      on:click={() => ($feedbackDle = dle)}
    >
      <IconFeedback /><span class="feedback-label">Feedback</span>
    </button>
  </svelte:fragment>

  {#if dle.description}
    <p class="intro-description">{dle.description}</p>
  {/if}
  {#if !isRemoved}
    <div class="intro-play">
      <PlayButton
        {dle}
        on:click={handlePlay}
        on:auxclick={handlePlay}
        on:contextmenu={() => playedDles.markAsPlayed(dle)}
      />
    </div>
  {/if}
  {#if isActive && dle.reset}
    <div class="intro-reset">
      <ResetClock reset={dle.reset} layout="inline" />
    </div>
  {/if}
</PageIntro>

<div class="page">
  <section class="card bevel details-card">
    <h2 class="section-title">
      <svg
        class="section-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        ><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 7.5h.01" /></svg
      >
      Details
    </h2>

    {#if dle.screenshot}
      <figure class="screenshot">
        <img
          src={dle.screenshot}
          alt="Screenshot of {dle.name}"
          loading="lazy"
        />
      </figure>
    {/if}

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

      <!-- Category and themes: only while developing, not in production yet -->
      {#if dev}
        <dt class="dev-only">Category</dt>
        <dd>{dle.category ?? "None"}</dd>

        <dt class="dev-only">Themes</dt>
        <dd>{dle.themes?.length ? dle.themes.join(", ") : "None"}</dd>
      {/if}

      {#if dle.previous_names?.length}
        <dt>Formerly</dt>
        <dd>{dle.previous_names.join(", ")}</dd>
      {/if}

      {#if dle.notes}
        <dt>Notes</dt>
        <dd>{dle.notes}</dd>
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

  {#if history.length || sameSiteDles.length || related.length || sameCategory.length}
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

      {#if history.length}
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
              ><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg
            >
            History
          </h3>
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
        </section>
      {/if}
    </div>
  {/if}
</div>

<style lang="postcss">
  .feedback-btn {
    @apply ml-auto flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border-[1.5px]
           border-colorNeutralSoft bg-transparent px-2.5 text-sm font-semibold text-colorTextSoft
           hover:border-colorBorder hover:text-colorText;
    min-height: 2.25rem;
  }

  .feedback-btn :global(svg) {
    @apply h-5 w-5;
  }

  @media (max-width: 47.99em) {
    .feedback-label {
      @apply sr-only;
    }
  }

  .page {
    @apply w-full max-w-xl px-2 pb-4 flex flex-col gap-4;
  }

  @media (min-width: 64em) {
    .page {
      @apply grid max-w-none items-start gap-x-6;
      grid-template-columns: minmax(0, 34rem) minmax(0, 1fr);
    }

    .page > :global(*) {
      grid-column: 1;
    }

    .page > .more-card {
      grid-column: 2;
      grid-row: 1 / span 3;
    }
  }

  .header-favorite {
    @apply flex w-7 h-7 shrink-0 items-center justify-center;
  }

  .header-favorite :global(.favorite-button),
  .header-favorite :global(.favorite-button svg) {
    @apply w-7 h-7;
  }

  .header-play :global(.play-button) {
    @apply w-auto px-4 text-sm;
    min-height: 2.25rem;
  }

  /* Phones get the play button under the description instead of in the toolbar */
  .header-play {
    @apply hidden lg:block;
  }

  .intro-play {
    @apply mt-3 lg:hidden;
  }

  .intro-play :global(.play-button) {
    @apply w-full text-base;
    min-height: 2.75rem;
  }

  .intro-description {
    @apply m-0 mt-1 max-w-2xl text-base text-colorText;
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

  .details-card > .section-title {
    @apply -mt-4 mb-0 rounded-t-sm;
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

  /* Rows only shown in development */
  .facts dt.dev-only {
    @apply italic;
  }

  .facts dt.dev-only::after {
    content: " (dev)";
    @apply font-normal text-colorTextSofter;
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
