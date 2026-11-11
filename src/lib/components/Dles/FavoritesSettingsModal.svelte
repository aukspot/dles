<script>
  import { poppedUpDle, favoritesView } from "$lib/stores"
  import Modal from "../Modal.svelte"
  import FavoritesList from "./FavoritesList.svelte"
  import ViewModeToggle from "./ViewModeToggle.svelte"
  import ModalHeader from "../ModalHeader.svelte"
  import Button from "../Button.svelte"

  export let onClose

  const { viewMode } = favoritesView
  let favoritesListRef
  let dragEnabled = false

  function handleClose() {
    $poppedUpDle = ""
    onClose()
  }
</script>

<Modal
  onClose={handleClose}
  overlay={true}
  zIndex={1000}
  closeOnClickOutside={!dragEnabled}
  fullscreenMobile
>
  <div class="modal-container modal-frame" class:wide={$viewMode === "grid"}>
    <ModalHeader title="Favorites menu" onClose={handleClose} variant="section">
      <ViewModeToggle slot="actions" showBadge={true} />
    </ModalHeader>
    <FavoritesList
      bind:this={favoritesListRef}
      bind:dragEnabled
      section="favorites-modal"
      showCategory={false}
      searchModalZIndex={1100}
      viewMode={$viewMode}
    />
    <div class="mobile-close">
      <Button
        variant="secondary"
        size="md"
        fullWidth
        uppercase
        on:click={handleClose}
      >
        Close
      </Button>
    </div>
  </div>
</Modal>

<style lang="postcss">
  .modal-container {
    @apply transition-all duration-200;
    max-width: 400px;
    width: 95vw;
    max-height: 80vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .modal-container.wide {
    @apply max-w-3xl;
  }


  .mobile-close {
    @apply hidden;
  }

  @media (max-width: 767.98px) {
    .modal-container,
    .modal-container.wide {
      width: 100%;
      max-width: none;
      height: 100%;
      max-height: none;
    }

    .mobile-close {
      @apply block px-2 pt-1 flex-shrink-0;
      padding-bottom: calc(0.75rem + env(safe-area-inset-bottom));
    }
  }
</style>
