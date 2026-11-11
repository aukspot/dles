<script>
  import { dles } from "$lib/stores"
  import { SITE_LINKS } from "$lib/js/siteLinks"
</script>

<svelte:head>
  <title>What's a dle? - About The Dles</title>
  <meta
    name="description"
    content="The Dles is a curated collection of {$dles.length} free daily games: puzzle, word, trivia, logic, and geography games that change every day. No account needed."
  />
  <link rel="canonical" href="https://dles.aukspot.com/about/" />
</svelte:head>

<article class="page">
  <h1>About The Dles</h1>

  <section>
    <h2>What is this?</h2>
    <p>
      A curated collection of {$dles.length} free games that are updated daily: puzzle
      games, word games, trivia games, logic games, geography games and more! All
      games are completely free and
      <em>do not require an account or subscription.</em>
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
      >.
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
      and propose changes, as this project is open source. And come say hi on
      <a href={SITE_LINKS.discord} target="_blank" rel="noopener noreferrer"
        >Discord</a
      >.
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
    @apply mx-auto flex max-w-2xl flex-col gap-5 px-3 py-5;
  }

  h1 {
    @apply m-0 text-2xl font-bold;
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

  a {
    @apply underline;
  }

  blockquote {
    @apply m-0 border-t border-colorNeutralSoft pt-4 text-center italic text-colorTextSoft;
  }

  cite {
    @apply not-italic;
  }
</style>
