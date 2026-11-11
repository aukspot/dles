<script>
  import { themeColor } from "$lib/js/themes"
  import { themeIcons } from "$lib/js/themeIcons"
  import { slugifySection } from "$lib/js/counter.js"
  import SectionHeader from "../SectionHeader.svelte"
  import DleGroup from "./DleGroup.svelte"

  export let theme
  export let dles
  export let themes
  export let category
  export let description = ""
  export let untyped = false

  $: sectionName = `theme-${slugifySection(category)}-${slugifySection(theme)}`
</script>

<div class="dle-card">
  <SectionHeader
    title={theme}
    icon={themeIcons[theme]}
    color={untyped ? "hsl(0, 0%, 49%, 45%)" : themeColor(theme, themes)}
  />
  {#if description}
    <p class="theme-description">{description}</p>
  {/if}
  <DleGroup dleGroup={dles} section={sectionName} />
</div>

<style lang="postcss">

  .theme-description {
    @apply block border-b border-colorNeutralSofter bg-colorCardC px-3 py-1.5 text-xs font-normal text-colorTextSoft;
  }
</style>
