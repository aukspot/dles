<script>
  import { base } from "$app/paths"
  import { blogPosts } from "$lib/js/blog"
  import { SITE_LINKS, formatDate } from "$lib/js/siteLinks"
</script>

<svelte:head>
  <title>Blog - The Dles</title>
  <meta
    name="description"
    content="News and notes from The Dles: new games, site updates and more."
  />
  <link rel="canonical" href="https://dles.aukspot.com/blog/" />
  {#if !blogPosts.length}
    <!-- Nothing to index until the first post -->
    <meta name="robots" content="noindex" />
  {/if}
</svelte:head>

<div class="page">
  <h1>Blog</h1>

  {#if blogPosts.length}
    <ul class="posts">
      {#each blogPosts as post}
        <li>
          <a href="{base}/blog/{post.slug}/">{post.title}</a>
          <time datetime={post.date}>{formatDate(post.date)}</time>
        </li>
      {/each}
    </ul>
  {:else}
    <p>No posts yet</p>
  {/if}
</div>

<style lang="postcss">
  .page {
    @apply mx-auto flex max-w-2xl flex-col gap-3 px-3 py-5;
  }

  h1 {
    @apply m-0 text-2xl font-bold;
  }

  p {
    @apply m-0 leading-relaxed;
  }

  p a {
    @apply underline;
  }

  .posts {
    @apply m-0 flex list-none flex-col gap-3 p-0;
  }

  .posts li {
    @apply flex flex-col;
  }

  .posts a {
    @apply text-lg font-bold underline;
  }

  time {
    @apply text-sm text-colorTextSoft;
  }
</style>
