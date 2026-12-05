<script>
  // The last word and anything slotted after it never wrap apart
  export let name

  $: cut = name.lastIndexOf(" ") + 1
</script>

{name.slice(0, cut)}<span class="name-tail">{name.slice(cut)}<slot /></span>

<style>
  .name-tail {
    white-space: nowrap;
  }
</style>
