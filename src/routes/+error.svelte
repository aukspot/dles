<script>
  import { base } from "$app/paths"
  import { page } from "$app/stores"
  import PageIntro from "$lib/components/PageIntro.svelte"
</script>

<PageIntro title={$page.status === 404 ? "Page not found" : `Error ${$page.status}`}>
  <p class="intro-sub">{$page.error?.message}</p>
</PageIntro>

<p class="home-link">Would you like to go <a href="{base}/">home</a>?</p>

<style lang="postcss">
  .home-link {
    @apply m-0 px-2;
  }
</style>
