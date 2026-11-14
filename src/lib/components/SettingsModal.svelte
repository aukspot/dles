<script>
  import ModalPanel from "./ModalPanel.svelte"
  import SettingsContent from "./SettingsContent.svelte"

  export let onClose

  let childModalOpen = false
</script>

<ModalPanel
  title="Settings"
  {onClose}
  maxWidth="32rem"
  closeOnEscape={!childModalOpen}
  closeOnClickOutside={!childModalOpen}
>
  <SettingsContent bind:childModalOpen />
</ModalPanel>
