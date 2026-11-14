<script>
  import ModalPanel from "./ModalPanel.svelte"
  import CategorySettings from "./CategorySettings.svelte"

  export let onClose
</script>

<ModalPanel title="Categories" {onClose} maxWidth="32rem" zIndex={1000}>
  <CategorySettings idPrefix="modal-categories" />
</ModalPanel>
