<script>
  import { base } from "$app/paths"

  export let heading = false

  const tiles = [
    { letter: "D", color: "red" },
    { letter: "L", color: "green" },
    { letter: "E", color: "blue" },
    { letter: "S", color: "purple" },
  ]
</script>

<a href="{base}/" class="logo-link" aria-label="The Dles - home">
  <svelte:element
    this={heading ? "h1" : "span"}
    class="logo"
    aria-label={heading ? "The Dles" : undefined}
  >
    <span class="the" aria-hidden="true">THE</span>
    <span class="tiles">
      {#each tiles as { letter, color }}
        <span class="tile {color}" aria-hidden="true">{letter}</span>
      {/each}
    </span>
  </svelte:element>
</a>

<style lang="postcss">
  .logo-link {
    @apply inline-flex text-colorText no-underline rounded-md;
    --tile-width: 1.5rem;
    --tile-border-width: 0.125rem;
    --tile-border-color: rgb(var(--colors-colorTextSoft));
  }

  .logo-link:hover {
    @apply text-colorText;
  }

  .logo-link:focus-visible {
    @apply outline outline-2 outline-offset-4 outline-blue-500;
  }

  .logo {
    @apply m-0 flex flex-col items-start font-mono font-bold;
    gap: 0.15rem;
  }

  .tiles {
    @apply flex overflow-hidden rounded-md;
    border-width: var(--tile-border-width);
    border-color: var(--tile-border-color);
  }

  .the {
    @apply leading-none text-colorTextSofter;
    font-size: 0.625rem;
    letter-spacing: 0.08em;
    padding-left: 0.45rem;
  }

  .tile {
    @apply flex items-center justify-center border-colorBorder
           text-colorText dark:text-white leading-none;
    width: var(--tile-width);
    height: calc(var(--tile-width) - var(--tile-border-width));
    font-size: 0.9375rem;
    &:last-child {
      width: calc(var(--tile-width) - var(--tile-border-width));
    }
    /* border-width: 1.5px; */
    /* border-radius: 0.25rem; */
  }

  .tile:not(:last-child) {
    border-right: var(--tile-border-width) solid var(--tile-border-color);
  }

  @media (min-width: 48em) {
    .logo-link {
      --tile-width: 1.65rem;
    }

    .tiles {
      gap: 0rem;
    }

    .the {
      font-size: 0.75rem;
    }

    .tile {
      font-size: 1.15rem;
    }
  }

  .tile.red {
    @apply bg-red-300 dark:bg-red-800;
  }
  .tile.green {
    @apply bg-green-300 dark:bg-green-800;
  }
  .tile.blue {
    @apply bg-blue-300 dark:bg-blue-800;
  }
  .tile.purple {
    @apply bg-purple-300 dark:bg-purple-800;
  }
</style>
