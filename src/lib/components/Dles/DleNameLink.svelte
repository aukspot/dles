<script context="module">
  let instances = 0
</script>

<script>
  import { poppedUpDle } from "$lib/stores"
  import { usePlayedDles } from "$lib/composables/usePlayedDles.js"
  import { countClick } from "$lib/js/counter.js"
  import DlePopUp from "./DlePopUp.svelte"

  export let dle
  export let section = "regular"
  export let position = null

  const playedDles = usePlayedDles()

  let anchor

  const instance = ++instances
  $: popupKey = `${section}-${dle.id}-${instance}`

  function recordOpen() {
    countClick(dle.id, section)
    playedDles.markAsPlayed(dle)
  }

  function handleClick(event) {
    if (event.metaKey || event.ctrlKey || event.shiftKey) {
      recordOpen()
      return
    }
    event.preventDefault()
    $poppedUpDle = $poppedUpDle === popupKey ? "" : popupKey
  }

  function handleAuxClick(event) {
    if (event.button === 1) recordOpen()
  }

  function handleClickOutside(event) {
    const target = event.detail?.originalEvent?.target
    if (target?.closest(".dlePopUp") || target?.closest(".name-link")) return
    $poppedUpDle = ""
  }
</script>

<a
  class="name-link"
  href={dle.url}
  target="_blank"
  rel="noopener"
  bind:this={anchor}
  on:click={handleClick}
  on:auxclick={handleAuxClick}>{dle.name}</a
>
{#if $poppedUpDle === popupKey}
  <DlePopUp
    {dle}
    {handleClickOutside}
    {section}
    {position}
    referenceEl={anchor}
  />
{/if}
