<script>
  import PageIntro from "$lib/components/PageIntro.svelte"
  import DleFavorite from "$lib/components/Buttons/FavoriteButton.svelte"
  import HideButton from "$lib/components/Buttons/HideButton.svelte"
  import GameOptionsMenu from "$lib/components/Dles/GameOptionsMenu.svelte"
  import PlayButton from "$lib/components/Buttons/PlayButton.svelte"
  import IconFeedback from "$lib/components/Icons/IconFeedback.svelte"
  import IconReset from "$lib/components/Icons/IconReset.svelte"
  import { toasts, toastName } from "$lib/stores/toastStore.js"
  import GameIcon from "$lib/components/Dles/GameIcon.svelte"
  import BadgeEmbed from "$lib/components/Dles/BadgeEmbed.svelte"
  import PuzzlePickerModal from "$lib/components/Dles/PuzzlePickerModal.svelte"
  import IconArchive from "$lib/components/Icons/IconArchive.svelte"
  import { ARCHIVE_PUZZLES } from "$lib/js/archivePuzzles"
  import { usePlayedDles } from "$lib/composables/usePlayedDles.js"
  import { countClick, slugifySection } from "$lib/js/counter.js"
  import { clickPoint } from "$lib/js/utilities.js"
  import {
    hiddenDleIds,
    hiddenDleIdsSet,
    playedDleIdsSet,
    feedbackDle,
    favoriteIds,
    categoryColors,
  } from "$lib/stores"
  import DleNameList from "$lib/components/Dles/DleNameList.svelte"
  import ResetClock from "$lib/components/Dles/ResetClock.svelte"
  import ResetTime from "$lib/components/Dles/ResetTime.svelte"
  import { DEFAULT_RESET, scheduleLabel } from "$lib/js/reset.js"
  import ResetChangerPopup from "$lib/components/Dles/ResetChangerPopup.svelte"
  import ThemeSuggestPopup from "$lib/components/Dles/ThemeSuggestPopup.svelte"
  import IconPencil from "$lib/components/Icons/IconPencil.svelte"
  import { resetOverrides } from "$lib/stores/resetOverrides.js"
  import StreakSummary from "$lib/components/Dles/StreakSummary.svelte"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import { CATEGORY_PAGES, categorySlug } from "$lib/js/categoryPages"

  export let data

  const playedDles = usePlayedDles()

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
  $: isArchived = dle.status === "archived"
  $: puzzlePicker = isArchived ? ARCHIVE_PUZZLES[dle.id] : null
  let pickerOpen = false
  $: dle, (pickerOpen = false)

  $: myReset = $resetOverrides[dle.id]
  $: activeReset = myReset ?? dle.reset ?? DEFAULT_RESET
  $: puzzleSchedule = scheduleLabel(dle.schedule)

  let resetChangerBtn
  let resetChanger = null
  $: dle, (resetChanger = null)

  function toggleResetChanger(event) {
    resetChanger = resetChanger ? null : { point: clickPoint(event) }
  }

  let themeSuggestBtn
  let themeSuggest = null
  $: dle, (themeSuggest = null)

  function toggleThemeSuggest(event) {
    themeSuggest = themeSuggest ? null : { point: clickPoint(event) }
  }
  $: history = [...(dle.history ?? [])].sort((a, b) =>
    a.date.localeCompare(b.date),
  )
  $: isHidden = $hiddenDleIds.includes(dle.id)
  $: isPlayed = $playedDleIdsSet.has(dle.id)
  $: isFavorited = $favoriteIds.includes(dle.id)

  $: notHidden = (list) => list.filter((d) => !$hiddenDleIdsSet.has(d.id))
  $: sameSiteDles = notHidden(data.sameSite.dles)
  $: related = notHidden(data.related)
  $: sameCategory = notHidden(data.sameCategory)

  function markUnplayed() {
    playedDles.unmarkAsPlayed(dle)
    toasts.show(`${toastName(dle.name)} marked as not played`, {
      key: `played-${dle.id}`,
      duration: 5000,
      actions: [
        { label: "Undo", onClick: () => playedDles.markAsPlayed(dle, true) },
      ],
    })
  }

  function handlePlay() {
    countClick(dle.id, "game-play")
    playedDles.markAsPlayed(dle)
  }

  function seconds(t) {
    if (!t) return 0
    if (/^\d+$/.test(t)) return Number(t)
    const [, h = 0, m = 0, s = 0] =
      t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/) ?? []
    return Number(h) * 3600 + Number(m) * 60 + Number(s)
  }

  function youtube(url) {
    let parsed
    try {
      parsed = new URL(url)
    } catch {
      return null
    }
    const host = parsed.hostname.replace(/^(www|m)\./, "")
    const id =
      host === "youtu.be"
        ? parsed.pathname.slice(1)
        : host === "youtube.com"
          ? parsed.searchParams.get("v")
          : null
    if (!id) return null
    const start = seconds(parsed.searchParams.get("t"))
    return {
      embed: `https://www.youtube-nocookie.com/embed/${id}?rel=0${start ? `&start=${start}` : ""}`,
      thumbnail: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
    }
  }

  let openVideos = {}
  $: resetOpenVideos(data.dle.slug)

  function resetOpenVideos(_slug) {
    openVideos = {}
  }

  $: news = [...(dle.news ?? [])].sort((a, b) =>
    (b.date ?? "").localeCompare(a.date ?? ""),
  )

  function hostOf(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "")
    } catch {
      return url
    }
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
          <div
            class="title-line"
            class:short-title={dle.name.length <= 14}
            style="--title-len: {dle.name.length + (isActive ? 0 : 7)}"
          >
            <GameIcon {dle} size={40} />
            <!-- Before the title so it can float beside it on phones -->
            {#if !isRemoved}
              <div class="title-play" class:is-played={isPlayed}>
                <div class="play-row">
                  <PlayButton
                    {dle}
                    played={isPlayed}
                    on:click={handlePlay}
                    on:auxclick={handlePlay}
                    on:contextmenu={() => playedDles.markAsPlayed(dle)}
                  />
                  {#if isPlayed}
                    <button
                      type="button"
                      class="unplay-btn"
                      title="Mark as not played"
                      aria-label="Mark {dle.name} as not played"
                      on:click={markUnplayed}
                    >
                      <IconReset />
                    </button>
                  {/if}
                </div>
                <div class="mt-0.5">
                  {#if isActive}
                    <ResetClock
                      reset={activeReset}
                      schedule={dle.schedule}
                      layout="short"
                    />
                  {/if}
                </div>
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
                on:click={(e) =>
                  ($feedbackDle = {
                    dle,
                    anchor: e.currentTarget,
                    point: clickPoint(e),
                  })}
              >
                <IconFeedback /><span>Feedback</span>
              </button>
              {#if puzzlePicker}
                <button
                  type="button"
                  class="pill-btn"
                  aria-haspopup="dialog"
                  on:click={() => (pickerOpen = true)}
                >
                  <IconArchive /><span>Browse puzzles</span>
                </button>
              {:else if isArchived && dle.archive_url}
                <a
                  class="pill-btn"
                  href={dle.archive_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <IconArchive /><span>Go to archive</span>
                </a>
              {/if}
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
            {#if !isRemoved}<StreakSummary {dle} />{/if}
          </div>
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
            <dd class="website-row">
              <span class="break-words min-w-0">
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
              </span>
              {#if isActive}
                <div class="options-mobile">
                  <GameOptionsMenu {dle} align="right" />
                </div>
              {/if}
            </dd>

            {#if dle.archive_url}
              <dt>Archive</dt>
              <dd class="website-row break-words">
                {#if isRemoved}
                  <span class="dead-url">{dle.archive_url}</span>
                {:else}
                  <a href={dle.archive_url} target="_blank">{dle.archive_url}</a
                  >
                {/if}
              </dd>
            {/if}

            {#if isActive}
              <dt>Reset time</dt>
              <dd>
                <button
                  type="button"
                  class="suggest-btn"
                  bind:this={resetChangerBtn}
                  aria-expanded={Boolean(resetChanger)}
                  title={myReset
                    ? "Change your reset time"
                    : "Set your own reset time"}
                  on:click={toggleResetChanger}
                >
                  {#if myReset}
                    <span
                      ><ResetTime reset={myReset} />
                      <span class="reset-default">- set by you</span></span
                    >
                  {:else if dle.reset}
                    <span><ResetTime reset={dle.reset} /></span>
                  {:else}
                    <span
                      >12AM local time <span class="reset-default"
                        >(site default)</span
                      ></span
                    >
                  {/if}
                  <IconPencil />
                </button>
              </dd>
              {#if puzzleSchedule}
                <dt>Schedule</dt>
                <dd>{puzzleSchedule}</dd>
              {/if}
            {/if}

            {#if !isRemoved}
              <dt>Themes</dt>
              <dd>
                <button
                  type="button"
                  class="suggest-btn"
                  bind:this={themeSuggestBtn}
                  aria-expanded={Boolean(themeSuggest)}
                  title="Suggest themes"
                  on:click={toggleThemeSuggest}
                >
                  {#if dle.themes?.length}
                    <span class="fact-themes">
                      {#each dle.themes as theme}
                        <span class="theme-chip">{theme}</span>
                      {/each}
                    </span>
                  {:else}
                    <span class="reset-default">None yet</span>
                  {/if}
                  <IconPencil />
                </button>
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
            <div class="below-facts">
              <div class="options-desktop">
                <GameOptionsMenu {dle} />
              </div>
              <!-- <BadgeEmbed {dle} /> -->
            </div>
          {/if}

          {#if dle.links?.length}
            <section class="videos" aria-labelledby="links-title">
              <h2 id="links-title" class="videos-title">Other links</h2>
              <ul class="links-list">
                {#each dle.links as link}
                  <li>
                    <a
                      class="link-title"
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer">{link.title}</a
                    >
                    <span class="link-host">{hostOf(link.url)}</span>
                    {#if link.description}
                      <div class="link-description">{link.description}</div>
                    {/if}
                  </li>
                {/each}
              </ul>
            </section>
          {/if}

          {#if news.length}
            <section class="videos" aria-labelledby="news-title">
              <h2 id="news-title" class="videos-title">In the news</h2>
              <ul class="news-list">
                {#each news as article}
                  <li>
                    <a
                      class="news-item"
                      href={article.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span class="news-headline">{article.headline}</span>
                      <span class="news-meta">
                        {article.source ?? hostOf(article.url)}
                        {#if article.date}
                          - {formatDate(article.date)}{/if}
                      </span>
                      {#if article.snippet}
                        <span class="news-snippet">{article.snippet}</span>
                      {/if}
                    </a>
                  </li>
                {/each}
              </ul>
            </section>
          {/if}

          {#if dle.videos?.length}
            <section class="videos" aria-labelledby="videos-title">
              <h2 id="videos-title" class="videos-title">
                Videos of {dle.name} gameplay
              </h2>
              <ul class="video-list">
                {#each dle.videos as video, i}
                  {@const yt = youtube(video.url)}
                  <li>
                    <details
                      class="video"
                      open={openVideos[i]}
                      on:toggle={(e) =>
                        (openVideos = {
                          ...openVideos,
                          [i]: e.currentTarget.open,
                        })}
                    >
                      <summary class="video-summary">
                        {#if (video.thumbnail || yt) && !openVideos[i]}
                          <img
                            class="video-thumb"
                            src={video.thumbnail ?? yt.thumbnail}
                            alt=""
                            loading="lazy"
                          />
                        {/if}
                        <span class="video-text">
                          <span class="video-name">{video.title}</span>
                          {#if video.creator}
                            <span class="video-creator">{video.creator}</span>
                          {/if}
                          {#if video.disclaimers?.length}
                            <span class="video-disclaimers">
                              {#each video.disclaimers as disclaimer}
                                <span class="disclaimer">{disclaimer}</span>
                              {/each}
                            </span>
                          {/if}
                        </span>
                        <svg
                          class="video-chevron"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg
                        >
                      </summary>
                      <div class="video-body">
                        {#if !yt}
                          <a
                            class="video-external"
                            href={video.url}
                            target="_blank"
                            rel="noopener">Watch the video</a
                          >
                        {:else if openVideos[i]}
                          <div class="video-embed">
                            <iframe
                              src={yt.embed}
                              title="{video.title} - {video.creator ??
                                'YouTube'}"
                              loading="lazy"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                              referrerpolicy="strict-origin-when-cross-origin"
                              allowfullscreen
                            ></iframe>
                          </div>
                        {/if}
                        {#if video.puzzles?.length}
                          <div class="video-puzzles">
                            <span class="puzzles-label"
                              >Play along, in order:</span
                            >
                            <ol class="puzzle-list">
                              <!-- A shared target reuses one tab instead of opening one per puzzle -->
                              {#each video.puzzles as puzzle}
                                <li>
                                  <a
                                    class="puzzle-link"
                                    href={puzzle.url}
                                    target="dles-puzzle">{puzzle.name}</a
                                  >
                                </li>
                              {/each}
                            </ol>
                          </div>
                        {/if}
                      </div>
                    </details>
                  </li>
                {/each}
              </ul>
            </section>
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
              <DleNameList dles={sameSiteDles} section="game-more-from-domain" />
            </section>
          {/if}

          {#if related.length}
            <section class="sub-section">
              <h3 class="section-title">
                <svg
                  class="section-icon"
                  viewBox="0 0 16 16"
                  fill="currentColor"
                  aria-hidden="true"
                  ><path
                    d="M3.06,9.64A4.68,4.68,0,1,1,9.64,3.06L10,3a7.83,7.83,0,0,1,1.29.12,6,6,0,1,0-8.13,8.13A7.83,7.83,0,0,1,3,10C3,9.88,3.05,9.76,3.06,9.64Zm8.68-5.38A5.74,5.74,0,0,0,10.24,4H10a6,6,0,0,0-6,6c0,.08,0,.16,0,.24a5.74,5.74,0,0,0,.25,1.5,6,6,0,1,0,7.48-7.48ZM10,14.7A4.7,4.7,0,0,1,5.76,12H6a6,6,0,0,0,6-6c0-.08,0-.16,0-.24a4.69,4.69,0,0,1-2,8.94Z"
                  /></svg
                >
                Similar dles
              </h3>
              <DleNameList dles={related} section="game-similar" />
            </section>
          {/if}

          {#if sameCategory.length}
            <section class="sub-section">
              <h3 class="section-title">
                <span class="section-icon">
                  <svelte:component this={categoryIcons[dle.category]} />
                </span>
                More from {#if CATEGORY_PAGES[dleCategorySlug]}<a
                    class="site site-link"
                    style:--category-color={$categoryColors[dle.category]}
                    href="/categories/{dleCategorySlug}/">{dle.category}</a
                  >{:else}<span class="site">{dle.category}</span>{/if}
              </h3>
              <DleNameList dles={sameCategory} section="game-more-from-category" />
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

{#if pickerOpen && puzzlePicker}
  <PuzzlePickerModal
    dleId={dle.id}
    title={dle.name}
    description={dle.description}
    puzzles={puzzlePicker.puzzles}
    sets={puzzlePicker.sets}
    calendar={puzzlePicker.calendar}
    onClose={() => (pickerOpen = false)}
  />
{/if}

{#if themeSuggest}
  <ThemeSuggestPopup
    {dle}
    categoryThemes={data.categoryThemes}
    anchor={themeSuggestBtn}
    point={themeSuggest.point}
    onClose={() => (themeSuggest = null)}
  />
{/if}

{#if resetChanger}
  <ResetChangerPopup
    {dle}
    anchor={resetChangerBtn}
    point={resetChanger.point}
    onClose={() => (resetChanger = null)}
  />
{/if}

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
    @apply w-full px-0 pb-4 flex flex-col gap-4 md:px-2;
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
  @media (max-width: 47.99em) {
    .hidden-box {
      @apply sticky;
      top: 30vh;
    }
  }

  .hidden-title {
    @apply m-0 text-xl font-bold text-colorText;
  }

  @media (min-width: 48em) {
    .page {
      @apply grid max-w-none items-start gap-x-4;
      grid-template-columns: minmax(0, 1fr) minmax(15rem, 22rem);
    }
  }

  @media (min-width: 64em) {
    .page {
      @apply gap-x-6;
      grid-template-columns: minmax(0, 1fr) 28rem;
    }
  }

  .fav-pill {
    @apply border-pink-300 bg-pink-100 p-0 text-pink-900 hover:border-pink-500 hover:text-pink-900
           dark:border-pink-400 dark:bg-pink-200 dark:text-pink-900 dark:hover:border-pink-100
           dark:hover:text-pink-900;
  }

  .fav-pill.favorited {
    @apply border-pink-400 bg-pink-200 hover:border-pink-600
           dark:border-pink-700 dark:bg-pink-900 dark:text-pink-200 dark:hover:border-pink-400
           dark:hover:text-pink-200;
    --favorite-fill: var(--favorite-heart);
  }

  .fav-pill :global(.favorite-button) {
    color: inherit;
  }

  .fav-pill :global(.favorite-button) {
    @apply h-full px-2.5 text-sm font-semibold;
    min-height: 2.25rem;
  }

  .fav-pill :global(.favorite-button:hover) {
    transform: none;
  }

  .intro-buttons {
    @apply mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2;
  }

  .title-play {
    @apply order-last ml-auto flex shrink-0 flex-col items-end;
  }

  .play-row {
    @apply flex;
  }

  /* Played + reset read as one split button: the link's right border is the divider */
  .is-played :global(.play-button) {
    @apply rounded-r-none;
  }

  .unplay-btn {
    @apply flex w-10 cursor-pointer items-center justify-center rounded-r-md border-[1.5px] border-l-0
           border-colorTextSoftest bg-colorCardB text-colorTextSoft hover:bg-hover hover:text-colorText;
  }

  .unplay-btn :global(svg) {
    @apply h-[18px] w-[18px];
  }

  .unplay-btn:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .title-play :global(.play-button) {
    @apply w-auto px-6;
  }

  .title-play.is-played :global(.play-button) {
    @apply px-4;
  }

  .secondary-buttons {
    @apply grid w-fit grid-cols-2 gap-2;
  }

  .secondary-buttons .pill-btn {
    @apply justify-center;
  }

  .secondary-buttons .pill-btn:not(.fav-pill),
  .fav-pill :global(.favorite-button) {
    @apply px-2.5 text-[0.8125rem];
  }

  .secondary-buttons .pill-btn,
  .fav-pill :global(.favorite-button) {
    min-height: 2rem;
  }

  .secondary-buttons :global(svg) {
    @apply h-[1.125rem] w-[1.125rem];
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
    @apply flex min-w-0 items-start gap-2.5;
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

    .title-play.is-played :global(.play-button) {
      @apply px-3;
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
      top: 0.1rem;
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
    @apply m-0 mt-1.5 max-w-2xl text-[1.1875rem] leading-snug text-colorText;
  }

  @media (min-width: 48em) {
    .title-line {
      @apply relative block text-3xl leading-tight;
    }

    .game-head :global(.title-line:has(> .game-icon)) {
      padding-left: calc(40px + 0.625rem);
    }

    .title-line > :global(.game-icon) {
      @apply absolute left-0 top-0 m-0;
    }

    .title-play {
      @apply float-right mb-2 ml-3;
    }

    h1 {
      @apply inline;
      overflow-wrap: normal;
    }

    .title-line .status-badge {
      @apply ml-2 inline-block align-middle;
    }

    .intro-buttons {
      clear: right;
    }
  }

  .game-head {
    container-type: inline-size;
  }

  @media (min-width: 48em) {
    .title-line::before {
      content: "";
      float: right;
      height: clamp(
        0rem,
        (40px + 0.625rem + var(--title-len) * 1rem + 10rem - 100cqi) * 999,
        2.5rem
      );
    }

    .title-line .title-play {
      clear: right;
    }
  }

  @container (max-width: 22rem) {
    .title-line,
    h1 {
      @apply text-2xl;
    }
  }

  .title-play :global(.reset-clock) {
    @apply mt-1 gap-1 text-xs;
  }

  .title-play :global(.reset-clock svg) {
    @apply h-3.5 w-3.5;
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

  .website-row {
    @apply flex items-start justify-between gap-3 text-xs;
  }

  .options-mobile {
    @apply shrink-0 lg:hidden;
    margin-top: -0.25rem;
  }

  .below-facts {
    @apply -mt-2 flex items-end justify-between gap-2;
  }

  .options-desktop {
    @apply hidden lg:flex;
  }

  .facts {
    @apply m-0 grid items-baseline gap-x-4 gap-y-2 rounded-sm bg-colorCardB p-3 text-sm;
    grid-template-columns: max-content 1fr;
  }

  .facts dt {
    @apply font-bold text-colorTextSoft text-sm;
  }

  .facts dd {
    @apply text-colorText min-w-0 text-xs;
  }

  .facts a {
    @apply text-colorLink underline underline-offset-2;
  }

  .dead-url {
    @apply text-colorTextSoft;
  }

  .reset-default {
    @apply text-colorTextSoft;
  }

  .suggest-btn {
    @apply -mx-1.5 -my-1 inline-flex items-center gap-1.5 rounded-md border-none bg-transparent
           px-1.5 py-1 text-left text-xs text-colorText hover:bg-hover active:bg-pressed;
    font-family: inherit;
  }

  .fact-themes {
    @apply flex flex-wrap gap-1;
  }

  .suggest-btn :global(svg) {
    @apply h-3.5 w-3.5 shrink-0 text-colorTextSoft;
  }

  .suggest-btn:hover :global(svg) {
    @apply text-colorText;
  }

  .suggest-btn:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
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

  .site-link {
    @apply text-colorText no-underline hover:underline;
    background-color: var(--category-color);
  }

  .history {
    @apply flex flex-col gap-2 text-xs;
  }

  .videos {
    @apply flex flex-col gap-2 pt-3;
  }

  .videos-title {
    @apply m-0 text-sm font-bold text-colorTextSoft;
  }

  .video-list {
    @apply m-0 flex list-none flex-col gap-2 p-0;
  }

  .video {
    @apply rounded-md border border-colorTextSoftest;
  }

  .video-summary {
    @apply flex cursor-pointer list-none items-center gap-3 rounded-md p-2 hover:bg-colorCardB;
  }

  .video-summary::-webkit-details-marker {
    display: none;
  }

  .video-thumb {
    @apply w-28 shrink-0 rounded-sm bg-black object-cover;
    aspect-ratio: 16 / 9;
  }

  .video-chevron {
    @apply ml-auto h-5 w-5 shrink-0 text-colorTextSoft transition-transform;
  }

  .video[open] .video-chevron {
    @apply rotate-180;
  }

  .video-body {
    @apply flex flex-col gap-3 px-2 pb-3;
  }

  .video-external {
    @apply text-sm text-colorLink underline underline-offset-2;
  }

  .video-text {
    @apply flex min-w-0 flex-col text-sm;
  }

  .video-name {
    @apply font-semibold text-colorText;
  }

  .video-creator {
    @apply text-xs text-colorTextSoft;
  }

  .video-disclaimers {
    @apply mt-1 flex flex-wrap gap-1;
  }

  .disclaimer {
    @apply rounded-sm border border-amber-400/60 bg-amber-100 px-1 py-px text-tiny text-amber-900
           first-letter:uppercase dark:border-amber-700/60 dark:bg-amber-950 dark:text-amber-200;
  }

  .video-embed {
    @apply w-full overflow-hidden rounded-sm bg-black;
    aspect-ratio: 16 / 9;
  }

  .video-embed iframe {
    @apply block h-full w-full border-0;
  }

  .video-puzzles {
    @apply flex flex-col gap-1.5;
  }

  .puzzles-label {
    @apply text-sm text-colorTextSoft;
  }

  .puzzle-list {
    @apply m-0 flex list-none flex-wrap gap-1.5 p-0;
  }

  .puzzle-link {
    @apply flex min-h-[2.25rem] min-w-[3.25rem] items-center justify-center rounded-md
           border-[1.5px] border-colorTextSoftest bg-colorCardB px-2.5 text-sm font-semibold
           tabular-nums text-colorLink no-underline transition-colors
           hover:border-colorTextSofter hover:text-colorText;
  }

  .puzzle-link:visited {
    @apply text-colorTextSofter;
  }

  .links-list {
    @apply m-0 flex list-none flex-col gap-1.5 p-0 text-sm;
  }

  .link-title {
    @apply text-colorLink underline underline-offset-2;
  }

  .link-host {
    @apply ml-1 text-xs text-colorTextSoft;
  }

  .link-description {
    @apply text-colorTextSoft;
  }

  .news-list {
    @apply m-0 flex list-none flex-col gap-2 p-0;
  }

  .news-item {
    @apply flex flex-col gap-0.5 rounded-md border border-colorTextSoftest p-2 text-sm
           no-underline hover:bg-colorCardB;
  }

  .news-headline {
    @apply text-colorLink underline underline-offset-2;
  }

  .news-meta {
    @apply text-xs text-colorTextSoft;
  }

  .news-snippet {
    @apply mt-1 text-colorText;
  }

  .event {
    @apply font-bold text-colorText;
  }

  .date,
  .reason {
    @apply text-colorTextSoft;
  }

  .theme-chip {
    @apply px-1.5 py-0.5 rounded-sm text-colorTextSoft
           bg-colorCardB border border-colorTextSoftest;
  }
</style>
