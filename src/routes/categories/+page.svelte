<script>
  import PageIntro from "$lib/components/PageIntro.svelte"
  import { base } from "$app/paths"
  import { categories, categoryColors, dles } from "$lib/stores"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import { categorySlug } from "$lib/js/categoryPages"
  import { clickWord } from "$lib/js/clickWord"

  $: rows = $categories
    .map((category) => ({
      category,
      count: $dles.filter((dle) => dle.category === category).length,
      slug: categorySlug(category),
    }))
    .sort((a, b) => a.category.localeCompare(b.category))
</script>

<svelte:head>
  <title>Categories - The Dles</title>
  <meta
    name="description"
    content="Browse {$dles.length} free daily games by category: words, geography, music, trivia, math and logic, and more."
  />
  <link rel="canonical" href="https://dles.aukspot.com/categories/" />
</svelte:head>

<PageIntro title="Categories" toolbarFirstOnMobile>
  <p class="intro-sub">
    Categories group similar daily games together! Every game has a category
    that best represents it. {$clickWord} a category to see
  </p>
</PageIntro>

<div class="page">
  <ul class="category-grid">
    {#each rows as { category, count, slug }}
      <li style="--category-color: {$categoryColors[category]}">
        <a class="card" href="{base}/categories/{slug}/">
          <span class="icon" aria-hidden="true"
            ><svelte:component this={categoryIcons[category]} /></span
          >
          <span class="name">{category}</span>
          <span class="count">{count} games</span>
        </a>
      </li>
    {/each}
  </ul>
</div>

<style lang="postcss">
  .page {
    @apply flex flex-col gap-3 px-2 pb-5;
  }

  .category-grid {
    @apply m-0 grid list-none gap-2 p-0;
  }

  @media (min-width: 48em) {
    .category-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  .card {
    @apply grid h-full items-center gap-x-2.5 rounded-md border-[1.5px] border-colorBorder
           px-3 py-2.5 text-colorText no-underline;
    grid-template-columns: auto 1fr;
    background-color: var(--category-color);
  }

  .card:hover {
    @apply text-colorText;
    box-shadow: inset 0 0 0 999px rgb(255 255 255 / 0.3);
  }

  :global(.dark) .card:hover {
    box-shadow: inset 0 0 0 999px rgb(255 255 255 / 0.1);
  }

  .card:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .icon {
    @apply row-span-2 flex h-7 w-7 items-center justify-center;
  }

  .icon :global(svg) {
    @apply h-full w-full;
  }

  .name {
    @apply text-lg font-bold leading-tight text-colorText;
  }

  .card:hover .name {
    @apply underline;
  }

  .count {
    @apply text-xs text-colorText opacity-80;
  }
</style>
