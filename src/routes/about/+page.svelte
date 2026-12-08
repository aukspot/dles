<script>
  import PageIntro from "$lib/components/PageIntro.svelte"
  import { base } from "$app/paths"
  import { dles } from "$lib/stores"
  import { SITE_LINKS } from "$lib/js/siteLinks"
  import { showRandomModal } from "$lib/js/random"
</script>

<svelte:head>
  <title>About - The Dles</title>
  <meta
    name="description"
    content="The Dles is a curated collection of {$dles.length} free daily games: puzzle, word, trivia, logic, and geography games that change every day. No account needed."
  />
  <link rel="canonical" href="https://dles.aukspot.com/about/" />
</svelte:head>

<PageIntro title="About the DLES" hideToolbarOnMobile />

<article class="page">
  <section>
    <p>
      The DLES is a curated collection of {$dles.length} free web games that are
      updated daily: puzzle games, word games, trivia games, logic games, geography
      games, and more!
    </p>
  </section>

  <section>
    <h2>What's a dle?</h2>
    <p>
      A <strong>dle</strong>, or <em>daily game</em>, is generally a game that
      changes every day and has the same version for everyone who plays, often
      taking inspiration from
      <a
        href="https://en.wikipedia.org/wiki/Wordle"
        target="_blank"
        rel="noopener noreferrer">Wor<strong>dle</strong></a
      >. Dles are completely free and
      <em>do not require an account or subscription.</em>
    </p>
  </section>
  <section>
    <h2>Who curates the dles here?</h2>
    <p>
      <a href={SITE_LINKS.aukspot}>aukspot</a> does, they are the singular person
      responsible for adding and removing dles on the site. They test each game extensively
      before adding it, nothing is automated by AI.
    </p>
  </section>
  <section>
    <h2>Where do I start?</h2>
    <p>
      Browse the <a href="{base}/">homepage</a> and try some dles, press the
      heart to add them to <a href="{base}/favorites">your favorites</a>! Or try
      sorting and filtering
      <a href="{base}/all-dles">all of the dles</a>, if that works better for
      you. The
      <button
        type="button"
        class="link-button"
        aria-haspopup="dialog"
        on:click={() => ($showRandomModal = true)}>Random modal</button
      > is also a great place to start!
    </p>
  </section>
  <section>
    <h2>Can I help?</h2>
    <p>
      Sure! You can
      <a href={SITE_LINKS.suggest} target="_blank" rel="noopener noreferrer"
        >suggest a dle</a
      >,
      <a href={SITE_LINKS.bug} target="_blank" rel="noopener noreferrer"
        >report a bug</a
      >, or
      <a href={SITE_LINKS.feedback} target="_blank" rel="noopener noreferrer"
        >give general feedback</a
      >. If you want to support monetarily, you can
      <a href={SITE_LINKS.kofi} target="_blank" rel="noopener noreferrer"
        >donate on Ko-fi</a
      >. You can also
      <a href={SITE_LINKS.github} target="_blank" rel="noopener noreferrer"
        >look at the code on GitHub</a
      >
      and propose changes, as this project is open source. Lastly, we have a
      <a href={SITE_LINKS.discord} target="_blank" rel="noopener noreferrer"
        >Discord</a
      > if you'd like to say hi or discuss daily games.
    </p>
  </section>

  <blockquote>
    "They call them the dles, but they are anything but." - <cite
      >Northernlion</cite
    >
  </blockquote>
</article>

<style lang="postcss">
  .page {
    @apply flex flex-col gap-5 px-2 pb-5 lg:max-w-2xl;
  }

  section {
    @apply flex flex-col gap-1;
  }

  h2 {
    @apply m-0 text-lg font-bold;
  }

  p {
    @apply m-0 leading-relaxed;
  }

  a,
  .link-button {
    @apply underline;
  }

  .link-button {
    @apply inline cursor-pointer border-0 bg-transparent p-0 text-colorLink hover:text-colorLinkHover active:text-colorLinkActive;
    font: inherit;
  }

  blockquote {
    @apply m-0 border-t border-colorNeutralSoft pt-4 text-center italic text-colorTextSoft;
  }

  cite {
    @apply not-italic;
  }
</style>
