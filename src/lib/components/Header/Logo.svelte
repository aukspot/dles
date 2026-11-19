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
  }

  .logo-link:hover {
    @apply text-colorText;
  }

  .logo-link:focus-visible {
    @apply outline outline-2 outline-offset-4 outline-blue-500;
  }

  .logo {
    @apply m-0 flex flex-col items-start font-mono font-bold;
    gap: 0.1875rem;
  }

  .tiles {
    @apply flex;
    gap: 0.125rem;
  }

  .the {
    @apply leading-none;
    font-size: 0.625rem;
    letter-spacing: 0.08em;
  }

  .tile {
    @apply flex items-center justify-center border-colorBorder
           text-zinc-900 dark:text-white leading-none;
    width: 1.5rem;
    height: 1.5rem;
    font-size: 0.9375rem;
    border-width: 1.5px;
    border-radius: 0.25rem;
  }

  @media (min-width: 48em) {
    .tiles {
      gap: 0.1875rem;
    }

    .the {
      font-size: 0.6875rem;
    }

    .tile {
      width: 1.75rem;
      height: 1.75rem;
      font-size: 1.0625rem;
      border-width: 2px;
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
