<script>
  import ModalPanel from "./ModalPanel.svelte"
  import CategorySettings from "./CategorySettings.svelte"
  import { randomHiddenCategories } from "$lib/stores"

  export let onClose
</script>

<ModalPanel title="Categories" {onClose} maxWidth="32rem" zIndex={1000}>
  <CategorySettings
    idPrefix="modal-categories"
    hiddenStore={randomHiddenCategories}
    reorderable={false}
    note="Uncheck the categories you want to leave out when rolling a random dle."
  />
</ModalPanel>
