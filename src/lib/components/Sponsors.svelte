<script>
  import {
    categoryColors,
    searchQuery,
    sponsors,
    favoriteIds,
    hiddenDleIdsSet,
  } from "$lib/stores"
  import { enhancedSearch } from "$lib/js/utilities"
  import DleGroup from "$lib/components/Dles/DleGroup.svelte"
  import SectionHeader from "./SectionHeader.svelte"
  import IconStar from "./Icons/IconStar.svelte"

  $: visibleSponsors = $sponsors.filter((s) => !$hiddenDleIdsSet.has(s.id))
  $: hasVisibleSponsors = visibleSponsors.length > 0
</script>

{#if hasVisibleSponsors}
  <div class="dle-card">
    <SectionHeader
      title="Sponsors"
      icon={IconStar}
      color={$categoryColors["Sponsors"]}
    />

    <DleGroup dleGroup={visibleSponsors} section="sponsors" />

    {#if $searchQuery.length == 0}
      <div class="dle-card-bar">
        <a
          href="https://tally.so/r/wgEX5K"
          class="partner-inquiry-link"
          target="_blank">Want to sponsor? Message me!</a
        >
      </div>
    {/if}
  </div>
{/if}

<style lang="postcss">

  .partner-inquiry-link {
    @apply text-tiny md:text-xs text-colorTextSofter hover:hover:text-colorLinkHover underline decoration-1 underline-offset-2 transition-colors;
  }
</style>
