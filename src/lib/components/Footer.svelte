<script>
  import { base } from "$app/paths"
  import { dles } from "$lib/stores"
  import { SITE_LINKS } from "$lib/js/siteLinks"
  import { BLOG_ENABLED } from "$lib/js/blog"

  const groups = [
    {
      title: "About",
      color: "orange",
      links: [
        { label: "What is this site?", href: `${base}/about/` },
        ...(BLOG_ENABLED ? [{ label: "Blog", href: `${base}/blog/` }] : []),
        { label: "Changelog", href: `${base}/changelog/` },
        { label: "All dles", href: `${base}/all-dles/` },
        { label: "All categories", href: `${base}/categories/` },
        { label: "Archived games", href: `${base}/archived/` },
      ],
    },
    {
      title: "Help out",
      color: "green",
      links: [
        { label: "Suggest a game", href: SITE_LINKS.suggest, external: true },
        { label: "Report a bug", href: SITE_LINKS.bug, external: true },
        { label: "Give feedback", href: SITE_LINKS.feedback, external: true },
        { label: "Donate on Ko-fi", href: SITE_LINKS.kofi, external: true },
        { label: "GitHub", href: SITE_LINKS.github, external: true },
      ],
    },
    {
      title: "Community",
      color: "teal",
      links: [
        { label: "Discord", href: SITE_LINKS.discord, external: true },
        { label: "Polls", href: `${base}/polls/` },
      ],
    },
    {
      title: "For creators",
      color: "blue",
      links: [
        {
          label: "Suggest your game",
          href: SITE_LINKS.suggest,
          external: true,
        },
      ],
    },
  ]
</script>

<footer class="site-footer">
  <div class="groups">
    {#each groups as group}
      <section aria-labelledby="footer-{group.color}">
        <h2 id="footer-{group.color}" class={group.color}>{group.title}</h2>
        <ul>
          {#each group.links as link}
            <li>
              {#if link.external}
                <a href={link.href} target="_blank" rel="noopener noreferrer"
                  >{link.label}<span class="sr-only">
                    (opens in a new tab)</span
                  ></a
                >
              {:else}
                <a href={link.href}>{link.label}</a>
              {/if}
            </li>
          {/each}
        </ul>
      </section>
    {/each}
  </div>

  <div class="bottom-row">
    <p class="site-line">
      THE DLES, by <a href={SITE_LINKS.aukspot}>aukspot</a> - {$dles.length} free
      daily games
    </p>

    <div class="privacy-links" data-sveltekit-reload>
      <a href="{base}/privacy">Privacy Policy</a>
      <a href="{base}/privacy#privacy-choices">Your Privacy Choices</a>
    </div>
  </div>
</footer>

<style lang="postcss">
  .site-footer {
    @apply mt-4 flex flex-col gap-5 bg-zinc-800 px-5 pb-6 pt-5 text-zinc-200;
  }

  .groups {
    @apply grid grid-cols-2 gap-x-4 gap-y-5;
  }

  @media (min-width: 48em) {
    .groups {
      @apply grid-cols-4;
    }
  }

  section {
    @apply flex flex-col gap-1;
  }

  h2 {
    @apply m-0 mb-1.5 text-lg font-bold;
  }

  h2.orange {
    @apply text-orange-300;
  }
  h2.green {
    @apply text-green-300;
  }
  h2.teal {
    @apply text-teal-300;
  }
  h2.blue {
    @apply text-blue-300;
  }

  ul {
    @apply m-0 flex list-none flex-col p-0;
  }

  a {
    @apply inline-block py-1.5 text-zinc-100 underline underline-offset-2;
    font-size: 0.9375rem;
  }

  a:hover {
    @apply text-white decoration-2;
  }

  a:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-300;
  }

  .bottom-row {
    @apply flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-zinc-600 pt-3.5;
  }

  .site-line {
    @apply m-0 font-mono text-xs text-zinc-300;
  }

  .privacy-links {
    @apply flex flex-wrap gap-x-4 gap-y-1;
  }

  .site-line a,
  .privacy-links a {
    @apply py-0 text-xs;
  }
</style>
