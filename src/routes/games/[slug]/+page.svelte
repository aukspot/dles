<script>
  import BackArrow from "$lib/components/Buttons/BackArrow.svelte"
  import DleFavorite from "$lib/components/Buttons/FavoriteButton.svelte"
  import HideButton from "$lib/components/Buttons/HideButton.svelte"
  import PlayedButton from "$lib/components/Buttons/PlayedButton.svelte"
  import IconBug from "$lib/components/Icons/IconBug.svelte"
  import { usePlayedDles } from "$lib/composables/usePlayedDles.js"
  import { countClick, slugifySection } from "$lib/js/counter.js"
  import { hiddenDleIds, hiddenDleIdsSet, playedDleIdsSet } from "$lib/stores"
  import { dev } from "$app/environment"
  import DleNameList from "$lib/components/Dles/DleNameList.svelte"
  import ResetClock from "$lib/components/Dles/ResetClock.svelte"
  import { categoryIcons } from "$lib/js/categoryIcons"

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
  $: hasFacts = Boolean(
    dev || dle.archive_url || dle.previous_names?.length || dle.notes,
  )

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
  <meta name="description" content={dle.description} />
  <link rel="canonical" href="https://dles.aukspot.com/games/{dle.slug}/" />
  {#if isRemoved}
    <meta name="robots" content="noindex" />
  {/if}
</svelte:head>

<div class="page">
  <div class="page-header">
    <BackArrow />
    <h2 class="page-title">{dle.name}</h2>
    {#if isActive}
      <div class="header-favorite">
        <DleFavorite {dle} size="small" />
      </div>
    {:else}
      <div class="header-spacer"></div>
    {/if}
  </div>

  {#if !isActive}
    <p class="status-note">
      {isRemoved
        ? "This game was removed from The Dles."
        : "This game has been archived."}
    </p>
  {/if}

  <section class="card bevel">
    <p class="description">{dle.description}</p>

    <div class="url" class:live={!isRemoved}>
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
    </div>

    {#if isActive && dle.reset}
      <div class="-mt-2">
        <ResetClock reset={dle.reset} layout="inline" />
      </div>
    {/if}

    {#if dle.screenshot}
      <figure class="screenshot">
        <img
          src={dle.screenshot}
          alt="Screenshot of {dle.name}"
          loading="lazy"
        />
      </figure>
    {/if}

    {#if isActive || hasFacts}
      <div class="card-footer">
        {#if isActive}
          <div class="actions" class:divided={hasFacts}>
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

        {#if hasFacts}
          <dl class="facts">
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
              <dd>{dle.category}</dd>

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
        {/if}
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
  .page {
    @apply w-full max-w-xl mx-auto px-1.5 py-4 flex flex-col gap-4;
  }

  .page-header {
    @apply px-2 flex items-center justify-between gap-4;
  }

  .page-header > :global(.back-arrow),
  .header-spacer,
  .header-favorite {
    @apply w-7 h-7 shrink-0;
  }

  .header-favorite :global(.favorite-button),
  .header-favorite :global(.favorite-button svg) {
    @apply w-7 h-7;
  }

  .header-favorite {
    @apply flex items-center justify-center;
  }

  .page-title {
    @apply flex-1 min-w-0 text-xl font-bold text-colorText m-0 text-center break-words;
  }

  .status-note {
    @apply text-center text-sm text-colorTextSoft;
  }

  .card {
    @apply p-4 bg-colorCardC rounded-sm flex flex-col gap-4;
  }

  .screenshot {
    @apply m-0 w-full overflow-hidden rounded-sm border border-colorTextSoftest;
    aspect-ratio: 4 / 3;
  }

  .screenshot img {
    @apply w-full h-full object-cover object-top;
  }

  .description {
    @apply text-center text-base text-colorText;
  }

  .url {
    @apply text-center text-lg break-words;
  }

  .url.live {
    @apply rounded-md px-3 py-3
           bg-colorLink/[0.025] dark:bg-colorLink/10 border border-colorLink/25
           hover:border-colorLink/50 dark:hover:bg-colorLink/15 transition-colors;
  }

  .url a {
    @apply text-colorLink hover:text-colorLink underline underline-offset-2;
  }

  .card-footer {
    @apply -mx-4 -mb-4 px-4 py-3 flex flex-col gap-3
           bg-colorCardB border-t border-colorTextSoftest rounded-b-sm;
  }

  .actions {
    @apply flex items-center gap-2;
  }

  .actions.divided {
    @apply pb-3 border-b border-colorTextSoftest;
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
    @apply underline;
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
