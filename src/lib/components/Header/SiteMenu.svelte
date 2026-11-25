<script>
  import { base } from "$app/paths"
  import { changelog } from "$lib/stores"
  import { SITE_LINKS, formatDate } from "$lib/js/siteLinks"
  import { BLOG_ENABLED, latestBlogPost } from "$lib/js/blog"
  import HeaderIcon from "./HeaderIcon.svelte"

  // Shows a dot on Polls while there's a poll the visitor hasn't answered
  export let hasUnansweredPolls = false

  $: lastUpdated = $changelog[0]?.date

  const helpLinks = [
    { label: "Suggest a game", href: SITE_LINKS.suggest },
    { label: "Report a bug", href: SITE_LINKS.bug },
    { label: "Give feedback", href: SITE_LINKS.feedback },
    { label: "Donate on Ko-fi", href: SITE_LINKS.kofi },
    { label: "GitHub", href: SITE_LINKS.github },
  ]
</script>

<div class="site-menu">
  {#if BLOG_ENABLED && latestBlogPost}
    <a class="blog-card" href="{base}/blog/{latestBlogPost.slug}/">
      <span class="eyebrow">Latest on the blog</span>
      <span class="blog-title">{latestBlogPost.title}</span>
      <span class="blog-meta">{formatDate(latestBlogPost.date)}</span>
    </a>
  {/if}

  <section class="group-card" aria-labelledby="menu-explore">
    <div class="group-card-head">
      <h3 id="menu-explore" class="group-card-title">Explore</h3>
    </div>
    <ul class="group-card-rows link-list">
      <li>
        <a href="{base}/archived/">
          Archived dles<HeaderIcon name="chevronRight" size={16} />
        </a>
      </li>
      {#if BLOG_ENABLED}
        <li>
          <a href="{base}/blog/"
            >Blog<HeaderIcon name="chevronRight" size={16} /></a
          >
        </li>
      {/if}
      <li>
        <a href="{base}/changelog/">
          Changelog
          <span class="meta">
            {#if lastUpdated}updated {formatDate(lastUpdated, {
                year: false,
              })}{/if}
            <HeaderIcon name="chevronRight" size={16} />
          </span>
        </a>
      </li>
    </ul>
  </section>

  <section class="group-card" aria-labelledby="menu-community">
    <div class="group-card-head">
      <h3 id="menu-community" class="group-card-title">Community</h3>
    </div>
    <div class="community">
      <a
        class="community-btn teal"
        href={SITE_LINKS.discord}
        target="_blank"
        rel="noopener noreferrer">Discord</a
      >
      <a class="community-btn blue" href="{base}/polls/">
        Polls
        {#if hasUnansweredPolls}
          <span class="badge" aria-hidden="true"></span>
          <span class="sr-only">(new poll to answer)</span>
        {/if}
      </a>
    </div>
  </section>

  <section class="group-card" aria-labelledby="menu-help">
    <div class="group-card-head">
      <h3 id="menu-help" class="group-card-title">Help out</h3>
    </div>
    <ul class="group-card-rows link-list">
      {#each helpLinks as { label, href }}
        <li>
          <a {href} target="_blank" rel="noopener noreferrer">
            {label}
            <span class="meta">
              <span class="sr-only">(opens in a new tab)</span>
              <HeaderIcon name="external" size={16} />
            </span>
          </a>
        </li>
      {/each}
    </ul>
  </section>
</div>

<style lang="postcss">
  .site-menu {
    @apply flex flex-col gap-3;
  }

  .eyebrow {
    @apply m-0 text-xs font-bold text-colorTextSoft;
  }

  .blog-card {
    @apply flex flex-col gap-1 rounded-lg border-2 border-colorBorder bg-colorCardC
           px-3.5 py-3 text-colorText no-underline;
  }

  .blog-title {
    @apply text-sm font-bold text-colorLink underline;
  }

  .blog-meta {
    @apply text-xs text-colorTextSoft;
  }

  .link-list a {
    @apply flex items-center justify-between gap-2 px-3 text-sm text-colorText no-underline;
    min-height: 2.75rem;
  }

  .link-list a:hover {
    @apply bg-hover text-colorText;
  }

  .link-list :global(.header-icon) {
    @apply text-colorTextSofter;
  }

  .meta {
    @apply flex items-center gap-1 text-xs text-colorTextSoft;
  }

  .community {
    @apply grid grid-cols-2 gap-2 p-2;
  }

  .community-btn {
    @apply relative flex items-center justify-center rounded-md border-[1.5px]
           border-colorBorder text-sm font-bold text-zinc-900 no-underline dark:text-white;
    min-height: 2.75rem;
  }

  .community-btn:hover {
    @apply text-zinc-900 brightness-95 dark:text-white dark:brightness-110;
  }

  .community-btn.teal {
    @apply bg-teal-300 dark:bg-teal-800;
  }

  .community-btn.blue {
    @apply bg-blue-300 dark:bg-blue-800;
  }

  .badge {
    @apply absolute right-2 top-2 h-2.5 w-2.5 rounded-full border border-colorBorder bg-red-500;
  }

  a:focus-visible {
    @apply outline outline-2 -outline-offset-2 outline-blue-500;
  }
</style>
