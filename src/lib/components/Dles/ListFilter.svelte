<script>
  import IconReset from "$lib/components/Icons/IconReset.svelte"

  export let id
  export let label
  export let value = ""
  export let allLabel
  // [{ label, options: [{ value, label }] }]; a group's label is only shown
  // as an optgroup when there's more than one group
  export let groups = []
  export let resetLabel = allLabel
  export let hideLabel = false
</script>

<div class="list-filter">
  <label for={id} class="bar-label" class:sr-only={hideLabel}>{label}</label>
  <select {id} bind:value>
    <option value="">{allLabel}</option>
    {#each groups as group (group.label)}
      {#if groups.length > 1}
        <optgroup label={group.label}>
          {#each group.options as option (option.value)}
            <option value={option.value}>{option.label}</option>
          {/each}
        </optgroup>
      {:else}
        {#each group.options as option (option.value)}
          <option value={option.value}>{option.label}</option>
        {/each}
      {/if}
    {/each}
  </select>
  {#if value}
    <button
      type="button"
      class="filter-reset"
      title={resetLabel}
      aria-label={resetLabel}
      on:click={() => (value = "")}><IconReset /></button
    >
  {/if}
</div>

<style lang="postcss">
  .list-filter {
    @apply flex min-w-0 items-center;
  }

  select {
    @apply min-w-0 cursor-pointer rounded-md border-[1.5px] border-colorBorder bg-colorCardB py-1 pl-2
           pr-1 text-sm font-semibold text-colorText;
    max-width: min(16rem, 100%);
  }

  .filter-reset {
    @apply ml-1 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border-0
           bg-transparent p-0 text-colorTextSoft hover:bg-hover hover:text-colorText active:bg-pressed;
  }

  .filter-reset :global(svg) {
    width: 1.1rem;
    height: 1.1rem;
  }

  .filter-reset:focus-visible,
  select:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }
</style>
