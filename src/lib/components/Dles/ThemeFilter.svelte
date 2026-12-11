<script>
  import ListFilter from "./ListFilter.svelte"

  export let themeGroups
  export let total
  export let theme = ""
  export let reserveReset = false

  $: if (
    theme &&
    themeGroups.groups.length &&
    !themeGroups.groups.some((g) => g.theme === theme)
  )
    theme = ""
</script>

{#if themeGroups.groups.length}
  <ListFilter
    id="theme-select"
    label="Theme"
    bind:value={theme}
    allLabel="All themes ({total})"
    resetLabel="Show all themes"
    {reserveReset}
    groups={themeGroups.rows.map((row) => ({
      label: row.label,
      options: row.groups.map((group) => ({
        value: group.theme,
        label: `${group.theme} (${group.dles.length})`,
      })),
    }))}
  />
{/if}
