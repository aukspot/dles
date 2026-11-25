<script>
  export const params = undefined

  import { base } from "$app/paths"
  import { changelog, dles } from "$lib/stores"
  import { formatDate } from "$lib/js/siteLinks"
  import { BLOG_ENABLED } from "$lib/js/blog"
  import DleList from "$lib/components/Dles/DleList.svelte"
  import PageIntro from "$lib/components/PageIntro.svelte"

  $: lastUpdated = $changelog[0]?.date
</script>

<svelte:head>
  <title
    >The Dles - Discover 800+ Free Daily Games | Wordle, Connections & More</title
  >

  <meta
    name="description"
    content="Discover 800+ free games updated daily - Wordle, Connections, Bandle, and more. Your curated collection of daily puzzles, word games, trivia, and logic games."
  />
  <meta
    name="keywords"
    content="free games, daily games, puzzle games, word games, wordle, connections, bandle, trivia, logic games, quiz games, daily puzzles, online games, browser games"
  />
  <meta name="author" content="aukspot" />
  <meta
    property="og:title"
    content="The Dles - Discover 800+ Free Daily Games | Wordle, Connections & More"
  />
  <meta property="og:site_name" content="The Dles" />
  <meta property="og:url" content="https://dles.aukspot.com" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="en_US" />
  <meta
    property="og:description"
    content="Discover 800+ free games updated daily - Wordle, Connections, Bandle, and more. Your curated collection of daily puzzles, word games, trivia, and logic games."
  />
  <meta property="og:image" content="https://dles.aukspot.com/og-image.jpg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="https://dles.aukspot.com/og-image.jpg" />
  <meta
    name="twitter:title"
    content="The Dles - Discover 800+ Free Daily Games"
  />
  <meta
    name="twitter:description"
    content="Discover 800+ free games updated daily - Wordle, Connections, Bandle, and more. Your curated collection of daily puzzles, word games, trivia, and logic games."
  />
  <link rel="canonical" href="https://dles.aukspot.com" />
  {@html `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "name": "The Dles - Free Daily Games Collection",
  "description": "Discover 800+ free games updated daily including Wordle, Connections, Bandle, and more",
  "url": "https://dles.aukspot.com"
}
</script>`}
</svelte:head>
<PageIntro>
  <svelte:fragment slot="lead">
    <p class="lead">
      Discover {$dles.length} free daily games.
      <a class="new-here" href="{base}/about/">New here?</a>
    </p>
    <p class="sub">
      Last updated
      {#if lastUpdated}
        <a href="{base}/changelog/">{formatDate(lastUpdated)}</a>
      {/if}
      {#if BLOG_ENABLED}- <a href="{base}/blog/">Blog</a>{/if}
    </p>
  </svelte:fragment>
</PageIntro>
<DleList />

<style lang="postcss">
  p {
    @apply m-0;
  }

  .lead {
    @apply text-base font-medium leading-snug;
  }

  .new-here {
    @apply whitespace-nowrap text-xs font-normal;
  }

  .sub {
    @apply text-xs text-colorTextSoft;
  }

  @media (min-width: 48em) {
    .lead {
      @apply text-lg;
    }
  }
</style>
