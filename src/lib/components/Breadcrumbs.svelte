<script>
  import { base } from "$app/paths"

  export let items = []
  export let current = null

  const SITE = "https://dles.aukspot.com"

  $: jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [...items, ...(current ? [current] : [])].map(
      (item, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: item.label,
        ...(item.href ? { item: `${SITE}${item.href}` } : {}),
      }),
    ),
  })
</script>

<svelte:head>
  {@html `<script type="application/ld+json">${jsonLd.replace(/</g, "\\u003c")}</script>`}
</svelte:head>

<nav class="breadcrumbs" aria-label="Breadcrumb">
  <ol>
    {#each items as item}
      <li><a href="{base}{item.href}">{item.label}</a></li>
    {/each}
  </ol>
</nav>

<style lang="postcss">
  ol {
    @apply m-0 flex list-none flex-wrap items-center p-0 text-sm text-colorTextSoft;
  }

  li + li::before {
    content: "/";
    @apply mx-1.5 text-colorTextSofter;
  }

  a {
    @apply text-colorTextSoft underline decoration-colorTextSoftest underline-offset-2
           hover:text-colorText hover:decoration-colorTextSoft;
  }

  a:focus-visible {
    @apply rounded-sm outline outline-2 outline-offset-2 outline-blue-500;
  }
</style>
