<script>
  import { clickOutside } from "$lib/js/clickOutside"
  import HeaderIcon from "$lib/components/Header/HeaderIcon.svelte"
  import HideButton from "$lib/components/Buttons/HideButton.svelte"
  import PlayedButton from "$lib/components/Buttons/PlayedButton.svelte"
  import { hiddenDleIdsSet, playedDleIdsSet } from "$lib/stores"

  export let dle
  export let align = "left"

  let open = false

  $: isHidden = $hiddenDleIdsSet.has(dle.id)
  $: isPlayed = $playedDleIdsSet.has(dle.id)
</script>

<svelte:window
  on:keydown={(e) => open && e.key === "Escape" && (open = false)}
/>

<div
  class="menu-anchor"
  use:clickOutside
  on:click_outside={() => (open = false)}
>
  <button
    type="button"
    class="options-btn"
    aria-expanded={open}
    aria-haspopup="menu"
    on:click={() => (open = !open)}
  >
    Options
    <span class="chevron"><HeaderIcon name="chevronDown" size={14} /></span>
  </button>
  <div
    class="options-menu"
    class:right={align === "right"}
    hidden={!open}
    on:click={() => (open = false)}
    role="presentation"
  >
    <PlayedButton
      {dle}
      label={isPlayed ? "Mark as not played" : "Mark as played"}
    />
    <HideButton {dle} label={isHidden ? "Unhide" : "Hide"} />
  </div>
</div>

<style lang="postcss">
  .menu-anchor {
    @apply relative;
  }

  .options-btn {
    @apply flex cursor-pointer items-center gap-1 rounded-md border-[1.5px] border-colorTextSoftest
           bg-transparent px-2.5 py-1 text-sm font-semibold text-colorTextSoft
           hover:border-colorTextSofter hover:text-colorText;
  }

  .options-btn[aria-expanded="true"] {
    @apply border-colorTextSofter text-colorText;
  }

  .chevron {
    @apply flex transition-transform;
  }

  .options-btn[aria-expanded="true"] .chevron {
    @apply rotate-180;
  }

  .options-menu {
    @apply absolute left-0 top-full z-20 mt-1 flex min-w-max flex-col overflow-hidden rounded-md
           border-[1.5px] border-colorBorder bg-colorCardC py-1 shadow-lg;
  }

  .options-menu[hidden] {
    display: none;
  }

  .options-menu.right {
    @apply left-auto right-0;
  }

  .options-menu :global(button) {
    @apply flex w-full cursor-pointer items-center justify-start gap-2 border-none bg-transparent
           px-3 py-2 text-left text-sm text-colorText hover:bg-hover active:bg-pressed;
    transform: none;
  }

  .options-menu :global(button:focus-visible),
  .options-btn:focus-visible {
    @apply outline outline-2 -outline-offset-2 outline-blue-500;
  }
</style>
