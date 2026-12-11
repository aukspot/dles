<script>
  import GameIcon from "./GameIcon.svelte"
  import StreakBadge from "./StreakBadge.svelte"
  import IconCheckBold from "../Icons/IconCheckBold.svelte"
  import IconFavoriteFilled from "../Icons/IconFavoriteFilled.svelte"

  export let dle
  export let href = null
  export let played = false
  export let favorite = false
  export let external = false
  export let noreferrer = false
  export let onName = null
  export let onPlay = null
  export let onContextMenu = null

  $: target = external ? "_blank" : null
  $: rel = external ? (noreferrer ? "noopener noreferrer" : "noopener") : null
  const fire = (handler, active) => (e) => active && handler?.(e)
</script>

<!-- svelte-ignore a11y-no-static-element-interactions -->
<svelte:element
  this={onName ? "div" : "a"}
  class="app"
  href={onName ? null : href}
  target={onName ? null : target}
  rel={onName ? null : rel}
  on:click={fire(onPlay, !onName)}
  on:auxclick={fire(onPlay, !onName)}
  on:contextmenu={fire(onContextMenu, !onName)}
>
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <svelte:element
    this={onName ? "a" : "span"}
    class="app-tile"
    href={onName ? href : null}
    target={onName ? target : null}
    rel={onName ? rel : null}
    on:click={fire(onPlay, onName)}
    on:auxclick={fire(onPlay, onName)}
    on:contextmenu={fire(onContextMenu, onName)}
  >
    <GameIcon {dle} size={64} placeholder />
    <StreakBadge {dle} tile />
    {#if played}<span
        class="app-badge played"
        role="img"
        aria-label="Played"
        title="Played"><IconCheckBold /></span
      >{/if}{#if favorite}<span
        class="app-badge favorite"
        role="img"
        aria-label="Favorite"
        title="In your favorites"><IconFavoriteFilled /></span
      >{/if}
    {#if onName}<span class="sr-only"
        >Play {dle.name}{external ? " (opens in a new tab)" : ""}</span
      >{/if}
  </svelte:element>
  {#if onName}
    <button
      type="button"
      class="app-name name-btn"
      aria-label="{dle.name} - show details"
      on:click={(e) => onName(e.currentTarget)}>{dle.name}</button
    >
  {:else}
    <span class="app-name"
      >{dle.name}{#if external}<span class="sr-only">
          (opens in a new tab)</span
        >{/if}</span
    >
  {/if}
</svelte:element>

<style lang="postcss">
  .app {
    @apply flex w-full flex-col items-center gap-1.5 text-colorText no-underline;
  }

  .app:focus-visible,
  a.app-tile:focus-visible,
  .name-btn:focus-visible {
    @apply rounded-lg outline outline-2 outline-offset-2 outline-blue-500;
  }

  .app-tile {
    @apply relative flex h-16 w-16 items-center justify-center rounded-[22%] bg-colorCardB shadow-md
           ring-1 ring-black/5 transition-transform dark:ring-white/10;
  }

  .app:hover .app-tile,
  a.app-tile:hover {
    @apply -translate-y-0.5 brightness-110;
  }

  .app:active .app-tile {
    @apply scale-95;
  }

  .app-tile :global(.game-icon) {
    @apply m-0;
    width: 100% !important;
    height: 100% !important;
    padding: 0 !important;
    border-radius: inherit;
  }

  .app-badge {
    @apply absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full
           border-2 border-colorBackground text-white;
  }

  .app-badge :global(svg) {
    width: 0.65rem;
    height: 0.65rem;
  }

  .app-badge.played {
    @apply -bottom-1.5 top-auto bg-green-600;
  }

  .app-badge.favorite {
    @apply -right-2 -top-2 h-7 w-7 bg-rose-500;
  }

  .app-badge.favorite :global(svg) {
    width: 1rem;
    height: 1rem;
  }

  .app-name {
    @apply line-clamp-3 w-full text-center text-xs font-medium leading-tight;
    overflow-wrap: anywhere;
  }

  a.app:hover .app-name {
    @apply underline;
  }

  .name-btn {
    @apply cursor-pointer border-0 bg-transparent p-0 text-colorText underline underline-offset-2;
    text-decoration-color: color-mix(in srgb, theme("colors.colorTextSoftest") 50%, transparent);
  }

  .name-btn:hover {
    @apply decoration-colorText;
  }
</style>
