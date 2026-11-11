<script>
  import { base } from "$app/paths"
  import { categories, categoryColors, dles } from "$lib/stores"
  import { categoryIcons } from "$lib/js/categoryIcons"
  import { categoryPageSlug } from "$lib/js/categoryPages"

  $: rows = $categories
    .map((category) => ({
      category,
      count: $dles.filter((dle) => dle.category === category).length,
      slug: categoryPageSlug(category),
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

<div class="page">
  <h1>Categories</h1>
  <p class="intro">
    Categories group similar games together! Each game has exactly one category
    for simplicity.
  </p>

  <ul class="category-grid">
    {#each rows as { category, count, slug }}
      <li style="--category-color: {$categoryColors[category]}">
        {#if slug}
          <a class="card" href="{base}/categories/{slug}/">
            <span class="icon" aria-hidden="true"
              ><svelte:component this={categoryIcons[category]} /></span
            >
            <span class="name">{category}</span>
            <span class="count">{count} games - browse</span>
          </a>
        {:else}
          <div class="card">
            <span class="icon" aria-hidden="true"
              ><svelte:component this={categoryIcons[category]} /></span
            >
            <span class="name">{category}</span>
            <span class="count">{count} games</span>
          </div>
        {/if}
      </li>
    {/each}
  </ul>
</div>

<style lang="postcss">
  .page {
    @apply mx-auto flex max-w-4xl flex-col gap-3 px-3 py-5;
  }

  h1 {
    @apply m-0 text-2xl font-bold;
  }

  .intro {
    @apply m-0 text-sm text-colorTextSoft;
  }

  .category-grid {
    @apply m-0 grid list-none gap-2 p-0;
    grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
  }

  .card {
    @apply grid h-full items-center gap-x-2 rounded-md border border-colorNeutralSoft
           bg-colorCardC px-3 py-2.5 text-colorText no-underline;
    grid-template-columns: auto 1fr;
    border-left: 6px solid var(--category-color);
  }

  a.card {
    @apply border-colorTextSofter;
    border-left-color: var(--category-color);
  }

  a.card:hover {
    @apply bg-colorCardB text-colorText;
  }

  a.card:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .icon {
    @apply row-span-2 flex h-6 w-6 items-center justify-center;
  }

  .icon :global(svg) {
    @apply h-full w-full;
  }

  .name {
    @apply font-bold;
  }

  a.card .name {
    @apply text-colorLink underline;
  }

  .count {
    @apply text-xs text-colorTextSoft;
  }
</style>
