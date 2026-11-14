<script>
  import GameIcon from "$lib/components/Dles/GameIcon.svelte"
  import { base } from "$app/paths"
  import { changelog } from "$lib/stores"
  import PageIntro from "$lib/components/PageIntro.svelte"
  import SectionHeader from "$lib/components/SectionHeader.svelte"
  import BackToTopButton from "$lib/components/Buttons/BackToTopButton.svelte"

  export let data

  function formatDate(dateStr) {
    return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }

  function activeRemoved(log) {
    return (log["dles removed"] ?? []).filter((dle) => !dle.from_archive)
  }

  function archiveChanges(log) {
    return [
      { label: "Moved to the archive", dles: log["dles archived"] ?? [] },
      {
        label: "Removed from the archive",
        dles: (log["dles removed"] ?? []).filter((dle) => dle.from_archive),
      },
    ].filter((change) => change.dles.length > 0)
  }

  // The add/remove counts are already shown, so drop them from the notes
  function parseDescription(description) {
    if (!description) return []
    return description
      .split(/<br\s*\/?>/i)
      .map((part) =>
        part
          .trim()
          .replace(
            /^((add|remove|archive)\s+\d+\s+(archived\s+)?dles?\.\s*)+/gi,
            "",
          )
          .replace(
            /^<a [^>]*\/archived"[^>]*>View all archived dles<\/a>\.\s*/i,
            "",
          )
          .trim(),
      )
      .filter((part) => part.length > 0)
  }

  $: entries = $changelog.map((log) => ({
    date: log.date,
    groups: [
      { kind: "added", label: "Added", dles: log["dles added"] ?? [] },
      { kind: "removed", label: "Removed", dles: activeRemoved(log) },
    ].filter((group) => group.dles.length),
    added: log["dles added"]?.length ?? 0,
    removed: activeRemoved(log).length,
    archive: archiveChanges(log),
    notes: parseDescription(log.description),
  }))

  $: totalAdded = $changelog.reduce(
    (sum, log) => sum + (log["dles added"]?.length ?? 0),
    0,
  )
  $: totalRemoved = $changelog.reduce(
    (sum, log) => sum + activeRemoved(log).length,
    0,
  )
</script>

<svelte:head>
  <title>Changelog - The Dles</title>
  <meta
    name="description"
    content="Every game added to and removed from The Dles, by date."
  />
  <link rel="canonical" href="https://dles.aukspot.com/changelog/" />
</svelte:head>

<PageIntro
  title="Changelog"
  count="{$changelog.length} updates"
  hideToolbarOnMobile
>
  <p class="intro-sub">
    <span class="total added">+{totalAdded}</span> /
    <span class="total removed">−{totalRemoved}</span> games
  </p>
</PageIntro>

<div class="page">
  {#each entries as entry (entry.date)}
    <section class="dle-card">
      <SectionHeader title={formatDate(entry.date)}>
        {#if entry.groups.length}
          <span class="counts">
            <span class="total added">+{entry.added}</span>
            /
            <span class="total removed">−{entry.removed}</span>
          </span>
        {/if}
      </SectionHeader>

      {#each entry.groups as group (group.kind)}
        <h3 class="strip {group.kind}">
          {group.label}
          <span class="strip-count">{group.dles.length}</span>
        </h3>
        <ul class="rows">
          {#each group.dles as dle (dle.id ?? dle.name)}
            {@const slug = data.slugs[dle.id]}
            <li class="row {group.kind}">
              {#if dle.id}<GameIcon
                  dle={{ ...dle, category: data.categories[dle.id] }}
                  placeholder
                />{/if}
              <div class="game-text">
                {#if slug}
                  <a class="game-name" href="{base}/games/{slug}/"
                    >{dle.name}</a
                  >
                {:else}
                  <span class="game-name">{dle.name}</span>
                {/if}
                {#if dle.reason}
                  <span class="game-reason">{dle.reason}</span>
                {/if}
              </div>
            </li>
          {/each}
        </ul>
      {/each}

      {#if entry.archive.length || entry.notes.length}
        <h3 class="strip notes">Notes</h3>
        <ul class="rows">
          {#each entry.archive as change}
            <li class="row note">
              <span>
                <strong>{change.label}:</strong>
                {change.dles.map((dle) => dle.name).join(", ")}
                (<a href="{base}/archived/">view all archived games</a>)
              </span>
            </li>
          {/each}
          {#each entry.notes as note}
            <li class="row note"><span>{@html note}</span></li>
          {/each}
        </ul>
      {/if}
    </section>
  {/each}
</div>

<BackToTopButton />

<style lang="postcss">
  .page {
    @apply flex max-w-3xl flex-col gap-3 px-2 pb-5;
  }

  .total {
    @apply font-mono font-semibold;
  }

  .total.added {
    @apply text-green-700 dark:text-green-400;
  }

  .total.removed {
    @apply text-red-700 dark:text-red-400;
  }

  .counts {
    @apply text-sm text-colorTextSoft;
  }

  .strip {
    @apply m-0 flex items-center gap-1.5 border-b border-colorNeutralSoft px-3 py-1 text-sm font-bold text-colorText;
  }

  .rows + .strip {
    @apply border-t;
  }

  .strip.added {
    @apply bg-green-200/70 dark:bg-green-900/50;
  }

  .strip.removed {
    @apply bg-red-200/70 dark:bg-red-900/50;
  }

  .strip.notes {
    @apply bg-blue-200/70 dark:bg-blue-900/50;
  }

  .strip-count {
    @apply font-mono font-normal text-colorTextSoft;
  }

  .rows {
    @apply m-0 list-none p-0;
  }

  .row {
    @apply flex min-w-0 items-start gap-2 px-2 py-1 odd:bg-colorCardC even:bg-colorCardB;
  }

  :global(.dark) .row:nth-child(odd) {
    @apply bg-colorCardB;
  }

  :global(.dark) .row:nth-child(even) {
    @apply bg-colorCardA;
  }

  /* Two columns on wide screens, striped by row rather than by cell */
  @media (min-width: 48em) {
    .rows:not(:has(.note)) {
      @apply grid grid-cols-2;
    }

    .rows .row:last-child:nth-child(odd) {
      grid-column: span 2;
    }

    .rows:not(:has(.note)) .row:nth-child(4n + 1),
    .rows:not(:has(.note)) .row:nth-child(4n + 2) {
      @apply bg-colorCardC;
    }

    .rows:not(:has(.note)) .row:nth-child(4n + 3),
    .rows:not(:has(.note)) .row:nth-child(4n) {
      @apply bg-colorCardB;
    }

    :global(.dark) .rows:not(:has(.note)) .row:nth-child(4n + 1),
    :global(.dark) .rows:not(:has(.note)) .row:nth-child(4n + 2) {
      @apply bg-colorCardB;
    }

    :global(.dark) .rows:not(:has(.note)) .row:nth-child(4n + 3),
    :global(.dark) .rows:not(:has(.note)) .row:nth-child(4n) {
      @apply bg-colorCardA;
    }
  }




  .row > :global(.game-icon) {
    margin-top: 0.1875rem;
  }

  .game-text {
    @apply flex min-w-0 flex-col;
  }

  .game-name {
    @apply text-base leading-snug text-colorText;
    overflow-wrap: anywhere;
  }

  a.game-name {
    @apply underline decoration-colorTextSoftest hover:text-colorTextSoft hover:decoration-colorTextSoft;
    text-decoration-thickness: 2px;
  }

  .game-reason {
    @apply text-xs italic text-colorTextSoft;
  }

  .row.note {
    @apply px-3 py-1.5 text-sm text-colorText;
  }

  .row.note :global(a) {
    @apply underline;
  }

  .row.note strong {
    @apply font-semibold;
  }

  a:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }
</style>
