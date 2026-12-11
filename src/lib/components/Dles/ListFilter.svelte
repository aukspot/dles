<script>
  import IconReset from "$lib/components/Icons/IconReset.svelte"
  import HeaderIcon from "$lib/components/Header/HeaderIcon.svelte"

  export let id
  export let label
  export let value = ""
  export let allLabel = null
  // [{ label, options: [{ value, label }] }]; a group's label is only shown
  // as an optgroup when there's more than one group
  export let groups = []
  export let resetLabel = allLabel
  export let hideLabel = false
  export let reserveReset = false
</script>

<div class="list-filter">
  <label for={id} class="bar-label" class:sr-only={hideLabel}>{label}</label>
  <span class="select-wrap">
    <select {id} bind:value>
      {#if allLabel}<option value="">{allLabel}</option>{/if}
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
    <span class="select-arrow" aria-hidden="true"
      ><HeaderIcon name="chevronDown" size={14} /></span
    >
  </span>
  {#if value && allLabel}
    <button
      type="button"
      class="filter-reset"
      title={resetLabel}
      aria-label={resetLabel}
      on:click={() => (value = "")}><IconReset /></button
    >
  {:else if reserveReset}
    <span class="filter-reset spacer" aria-hidden="true"></span>
  {/if}
</div>

<style lang="postcss">
  .list-filter {
    @apply flex min-w-0 items-center;
  }

  .select-wrap {
    @apply relative flex min-w-0;
    max-width: min(16rem, 100%);
  }

  select {
    @apply w-full min-w-0 cursor-pointer appearance-none rounded-md border-[1.5px] border-colorBorder
           bg-colorCardB py-1 pl-2.5 pr-8 text-xs md:text-sm font-semibold text-colorText;
  }

  .select-arrow {
    @apply pointer-events-none absolute right-2.5 top-1/2 flex -translate-y-1/2 text-colorText;
  }

  @media (max-width: 47.99em) {
    select {
      @apply pl-2 pr-6;
    }

    .select-arrow {
      @apply right-1.5;
    }
  }

  .filter-reset {
    @apply ml-1 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border-0
           bg-transparent p-0 text-colorTextSoft hover:bg-hover hover:text-colorText active:bg-pressed;
  }

  .filter-reset.spacer {
    @apply invisible;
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
