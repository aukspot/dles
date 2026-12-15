<script>
  import { onMount, onDestroy, tick } from "svelte"
  import { dndzone } from "svelte-dnd-action"
  import {
    dles,
    favoritesLayout,
    favoritesColumns,
    favoritesHideIcons,
    playedDleIdsSet,
  } from "$lib/stores"
  import { toasts, toastName } from "$lib/stores/toastStore.js"
  import { useFavorites } from "$lib/composables/useFavorites"
  import { usePlayedDles } from "$lib/composables/usePlayedDles"
  import {
    customLinks,
    loadCustomLinks,
    addCustomLink,
    updateCustomLink,
    removeCustomLink,
    restoreCustomLink,
    setCustomLinkOrder,
    sanitizeUrl,
    hostnameOf,
    isSameGameUrl,
    MAX_URL_LENGTH,
    MAX_NAME_LENGTH,
    MAX_CUSTOM_LINKS,
    toDisplayLink,
  } from "$lib/composables/useCustomLinks.js"
  import { preventDragScroll } from "$lib/js/dndTransform.js"
  import { persisted } from "$lib/js/persisted.js"
  import { countGridColumns } from "$lib/js/gridColumns.js"
  import AppIcon from "./AppIcon.svelte"
  import GameIcon from "./GameIcon.svelte"
  import PlayedMarks from "./PlayedMarks.svelte"
  import HeaderIcon from "../Header/HeaderIcon.svelte"
  import IconPlus from "../Icons/IconPlus.svelte"
  import IconDragHandle from "../Icons/IconDragHandle.svelte"

  export let zen = false

  const favoritesApi = useFavorites()
  const playedDles = usePlayedDles()
  const markPlayed = (link) => playedDles.markAsPlayed(link)

  let adding = false
  let editingLink = null
  let editing = false
  let urlInput = ""
  let nameInput = ""
  let error = ""
  let directoryMatch = null
  let items = []

  const collapsed = persisted("customLinksCollapsed", false)

  onMount(loadCustomLinks)

  function toggleCollapsed() {
    $collapsed = !$collapsed
    if ($collapsed) {
      closeForm()
      editing = false
    }
  }

  $: items = $customLinks.map(toDisplayLink)
  $: namePlaceholder = hostnameOf(sanitizeUrl(urlInput) ?? "") || "Optional"
  $: {
    urlInput
    error = ""
    directoryMatch = null
  }
  $: if (items.length === 0) editing = false

  function focusOnMount(node) {
    node.focus()
  }

  $: formOpen = adding || editingLink !== null

  function openForm() {
    editing = false
    editingLink = null
    adding = true
  }

  function openEdit(link) {
    adding = false
    editingLink = link
    urlInput = link.url
    nameInput = link.name
  }

  const cancelOnEscape = (e) => e.key === "Escape" && closeForm()

  function closeForm() {
    adding = false
    editingLink = null
    urlInput = ""
    nameInput = ""
  }

  function findInDirectory(url) {
    return $dles.find((d) => d.url && isSameGameUrl(url, d.url)) ?? null
  }

  function failureMessage(result) {
    return result.reason === "duplicate"
      ? `You already added this as "${result.link.name}".`
      : result.reason === "limit"
        ? `You can have up to ${MAX_CUSTOM_LINKS} custom links.`
        : "That doesn't look like a web address."
  }

  function submit() {
    const clean = sanitizeUrl(urlInput)
    if (!clean) {
      error = "That doesn't look like a web address."
      return
    }
    const match = findInDirectory(clean)
    if (match && favoritesApi.isFavorited(match)) {
      error = `${match.name} is already in your favorites.`
      return
    }
    if (match) {
      directoryMatch = match
      return
    }
    if (editingLink) {
      const result = updateCustomLink(editingLink.id, {
        url: clean,
        name: nameInput,
      })
      if (!result.ok) {
        if (result.reason === "missing") closeForm()
        else error = failureMessage(result)
        return
      }
      toasts.show(`Saved ${toastName(result.link.name)}`, {
        type: "success",
        duration: 3000,
      })
      closeForm()
      return
    }
    const result = addCustomLink({ url: clean, name: nameInput })
    if (!result.ok) {
      error = failureMessage(result)
      return
    }
    toasts.show(`Added ${toastName(result.link.name)} to your custom links`, {
      type: "success",
      duration: 3000,
    })
    closeForm()
  }

  function favoriteMatch() {
    const dle = directoryMatch
    favoritesApi.addToFavorites(dle)
    if (editingLink) removeCustomLink(editingLink.id)
    toasts.show(`Added ${toastName(dle.name)} to favorites`, {
      type: "success",
      duration: 3000,
    })
    closeForm()
  }

  function remove(link) {
    const removed = removeCustomLink(link.id)
    if (!removed) return
    toasts.show(`Removed ${toastName(link.name)}`, {
      key: `custom-${link.id}`,
      action: {
        label: "Undo",
        onClick: () => restoreCustomLink(removed.link, removed.index),
      },
    })
  }

  function handleConsider(e) {
    items = e.detail.items
  }

  function handleFinalize(e) {
    setCustomLinkOrder(e.detail.items)
  }

  $: appsView = $favoritesLayout === "apps"
  $: showIcons = !$favoritesHideIcons
  $: columns = !editing && $favoritesColumns !== "1"
  $: columnMin =
    $favoritesColumns === "auto"
      ? "16rem"
      : `max(var(--col-floor), calc(100% / ${$favoritesColumns} - 1px))`

  let listEl
  let columnCount = 1
  function measureColumns() {
    if (!listEl) return
    columnCount = columns ? countGridColumns(listEl) : 1
  }
  let resizeObserver
  $: columns, columnMin, listEl, tick().then(measureColumns)
  $: if (listEl && typeof ResizeObserver !== "undefined") {
    resizeObserver?.disconnect()
    resizeObserver = new ResizeObserver(measureColumns)
    resizeObserver.observe(listEl)
  }
  onDestroy(() => resizeObserver?.disconnect())

  const dndOptions = (items, editing, flip) => ({
    items,
    dragDisabled: !editing,
    dropTargetStyle: {},
    type: "custom-links",
    flipDurationMs: flip,
    transformDraggedElement: (el) => {
      preventDragScroll(el)
      el.style.willChange = "transform"
    },
  })
</script>

{#if !zen || (items.length > 0 && !$collapsed)}
  <section
    class="dle-card custom-card"
    class:zen
    class:collapsed={$collapsed}
    aria-labelledby={zen ? null : "custom-links-title"}
    aria-label={zen ? "Your custom links" : null}
  >
    {#if !zen}
      <div class="custom-bar" class:edit-mode={editing}>
        <span class="group-card-title-group">
          <h2 id="custom-links-title">Your custom links</h2>
          <button
            type="button"
            class="group-card-toggle"
            aria-expanded={!$collapsed}
            aria-controls="custom-links-body"
            on:click={toggleCollapsed}>{$collapsed ? "Show" : "Hide"}</button
          >
        </span>
        {#if items.length > 0 && !formOpen && !$collapsed}
          <div class="bar-actions">
            <button
              type="button"
              class="ghost-btn"
              aria-pressed={editing}
              on:click={() => (editing = !editing)}
              >{editing ? "Done" : "Edit"}</button
            >
            {#if !editing}
              <button type="button" class="ghost-btn" on:click={openForm}
                ><IconPlus /> Add</button
              >
            {/if}
          </div>
        {/if}
      </div>
    {/if}

    <div id="custom-links-body" class="custom-body" hidden={$collapsed}>
      {#if formOpen}
        <form
          class="add-form"
          aria-label={editingLink
            ? `Edit ${editingLink.name}`
            : "Add a custom link"}
          on:submit|preventDefault={() => submit()}
        >
          <div class="fields">
            <label class="field link-field">
              <span class="field-label">Link</span>
              <input
                type="text"
                inputmode="url"
                autocomplete="off"
                data-1p-ignore
                data-lpignore="true"
                data-bwignore
                data-form-type="other"
                autocapitalize="off"
                spellcheck="false"
                placeholder="https://..."
                maxlength={MAX_URL_LENGTH}
                bind:value={urlInput}
                on:keydown={cancelOnEscape}
                use:focusOnMount
              />
            </label>
            <label class="field">
              <span class="field-label">Name</span>
              <input
                type="text"
                autocomplete="off"
                data-1p-ignore
                data-lpignore="true"
                data-bwignore
                data-form-type="other"
                spellcheck="false"
                placeholder={namePlaceholder}
                maxlength={MAX_NAME_LENGTH}
                bind:value={nameInput}
                on:keydown={cancelOnEscape}
              />
            </label>
          </div>

          {#if directoryMatch}
            <div class="notice" role="status">
              <p>
                <strong>{directoryMatch.name}</strong> is already in the directory.
              </p>
              <div class="notice-actions">
                <button type="button" class="card-btn" on:click={favoriteMatch}
                  >Add it to your favorites</button
                >
              </div>
            </div>
          {:else if error}
            <p class="error" role="alert">{error}</p>
          {/if}

          <div class="form-footer">
            <span class="private-hint">This will only be visible to you.</span>
            <div class="form-actions">
              <button type="button" class="card-btn" on:click={closeForm}
                >Cancel</button
              >
              <button
                type="submit"
                class="card-btn primary"
                disabled={!urlInput.trim()}
                >{editingLink ? "Save" : "Add"}</button
              >
            </div>
          </div>
        </form>
      {/if}

      {#if items.length > 0 && appsView}
        <ol
          class="fav-apps"
          class:editing
          use:dndzone={dndOptions(items, editing, 150)}
          on:consider={handleConsider}
          on:finalize={handleFinalize}
        >
          {#each items as link (link.id)}
            <li>
              {#if editing}
                <button
                  type="button"
                  class="app-remove"
                  title="Remove"
                  aria-label="Remove {link.name}"
                  on:click={() => remove(link)}
                  ><HeaderIcon name="close" size={14} strokeWidth={3} /></button
                >
                <button
                  type="button"
                  class="app-remove app-edit"
                  title="Edit"
                  aria-label="Edit {link.name}"
                  on:click={() => openEdit(link)}
                  ><HeaderIcon
                    name="pencil"
                    size={13}
                    strokeWidth={2.5}
                  /></button
                >
                <AppIcon dle={link} />
              {:else}
                <AppIcon
                  dle={link}
                  href={link.url}
                  external
                  noreferrer
                  played={$playedDleIdsSet.has(link.id)}
                  onPlay={() => markPlayed(link)}
                  onContextMenu={() => markPlayed(link)}
                />
              {/if}
            </li>
          {/each}
        </ol>
      {:else if items.length > 0}
        <ol
          class="fav-rows"
          bind:this={listEl}
          class:columns
          class:reorder-mode={editing}
          style="--col-min: {columnMin}"
          use:dndzone={dndOptions(items, editing, 0)}
          on:consider={handleConsider}
          on:finalize={handleFinalize}
        >
          {#each items as link, index (link.id)}
            <li
              class="fav-row"
              class:alt={Math.floor(index / columnCount) % 2 === 0}
              class:short-row-end={columns &&
                index === items.length - 1 &&
                items.length % columnCount !== 0}
              class:first-row={columns && index < columnCount}
              class:last-col={columns && (index + 1) % columnCount === 0}
              class:drag-enabled={editing}
              title={editing ? null : link.url}
            >
              {#if !editing}
                <a
                  class="row-link"
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Play {link.name} (opens in a new tab)"
                  on:click={() => markPlayed(link)}
                  on:auxclick={() => markPlayed(link)}
                  on:contextmenu={() => markPlayed(link)}
                ></a>
              {/if}
              {#if showIcons}<GameIcon size="22" dle={link} placeholder />{/if}
              <span class="name" class:drag-mode={editing}
                >{link.name}{#if !editing}<PlayedMarks
                    dle={link}
                    streak={false}
                  />{/if}</span
              >
              {#if editing}
                <button
                  type="button"
                  class="remove-btn edit-btn"
                  title="Edit"
                  aria-label="Edit {link.name}"
                  on:click={() => openEdit(link)}
                  ><HeaderIcon
                    name="pencil"
                    size={16}
                    strokeWidth={2}
                  /></button
                >
                <button
                  type="button"
                  class="remove-btn"
                  title="Remove"
                  aria-label="Remove {link.name}"
                  on:click={() => remove(link)}
                  ><HeaderIcon
                    name="close"
                    size={16}
                    strokeWidth={2.5}
                  /></button
                >
                <span class="drag-grip" aria-hidden="true"
                  ><IconDragHandle /></span
                >
              {:else}
                <span class="open-hint" aria-hidden="true"
                  ><HeaderIcon name="external" size={16} /></span
                >
              {/if}
            </li>
          {/each}
        </ol>
      {:else if !formOpen}
        <div class="empty-state">
          <p>
            Is there a game you want to play that's not in the directory? Add it
            here!
          </p>
          <button type="button" class="card-btn" on:click={openForm}
            ><IconPlus /> Add a custom link</button
          >
        </div>
      {/if}
    </div>
  </section>
{/if}

<style lang="postcss">
  .custom-card {
    @apply mt-4 flex flex-col;
  }

  .custom-card.zen {
    @apply mt-3;
    flex: none !important;
  }

  .custom-bar {
    @apply flex items-center justify-between gap-2 border-b border-colorNeutralSofter bg-colorCardB py-0.5 pl-3 pr-1;
    min-height: 2rem;
  }

  .collapsed .custom-bar {
    @apply border-b-0;
  }

  .custom-body {
    @apply flex flex-col;
  }

  .custom-body[hidden] {
    display: none;
  }

  .custom-bar.edit-mode {
    @apply bg-blue-50 dark:bg-blue-900/30;
  }

  h2 {
    @apply m-0 text-xs font-semibold text-colorTextSoft;
  }

  .bar-actions {
    @apply flex items-center gap-0.5;
  }

  .ghost-btn {
    @apply flex h-7 cursor-pointer items-center gap-1 rounded-md border-none bg-transparent px-2
           text-xs font-medium text-colorTextSoft hover:bg-hover hover:text-colorText active:bg-pressed;
  }

  .ghost-btn :global(svg),
  .card-btn :global(svg) {
    @apply h-4 w-4 shrink-0;
  }

  .ghost-btn[aria-pressed="true"] {
    @apply text-colorText;
  }

  .empty-state {
    @apply flex flex-col items-center gap-3 px-4 py-5 text-center;
  }

  .empty-state p {
    @apply m-0 text-sm text-colorTextSoft;
  }

  .add-form {
    @apply flex flex-col gap-2 border-b border-colorNeutralSofter px-3 py-3;
  }

  .fields {
    @apply flex flex-col gap-2;
  }

  .field {
    @apply flex min-w-0 items-center gap-2;
  }

  .field-label {
    @apply w-10 shrink-0 text-xs font-medium text-colorTextSoft;
  }

  .field input {
    @apply m-0 min-w-0 flex-1 px-2 py-1;
  }

  @media (min-width: 48em) {
    .fields {
      @apply grid gap-4;
      grid-template-columns: 3fr 2fr;
    }

    .field-label {
      @apply w-auto;
    }

    .field input {
      @apply text-xs;
      height: 1.75rem;
    }
  }

  .notice {
    @apply flex flex-col gap-2 rounded-md bg-colorCardB px-3 py-2 text-sm;
  }

  .notice p {
    @apply m-0;
  }

  .notice-actions {
    @apply flex flex-wrap gap-2;
  }

  .error {
    @apply m-0 text-sm text-red-700 dark:text-red-400;
  }

  .form-footer {
    @apply flex flex-wrap items-center justify-between gap-2;
  }

  .private-hint {
    @apply text-xs text-colorTextSoft;
  }

  .form-actions {
    @apply flex gap-2;
  }

  .card-btn.primary:not(:disabled) {
    @apply border-colorText text-colorText;
  }

  .name {
    @apply pointer-events-none min-w-0 text-left text-lg leading-snug text-colorText underline decoration-colorTextSoftest;
    text-decoration-thickness: 2px;
    overflow-wrap: anywhere;
  }

  .fav-row:hover .name {
    @apply text-colorTextSoft decoration-colorTextSoft;
  }

  .name.drag-mode {
    @apply no-underline;
  }

  @media (hover: hover) {
    .fav-row:hover .open-hint {
      @apply opacity-100;
    }
  }

  .fav-row.drag-enabled {
    @apply cursor-grab select-none;
  }

  .app-edit {
    left: auto;
    right: calc(50% - 2rem - 0.5rem);
  }

  .app-edit:hover {
    @apply bg-colorText text-colorBackground brightness-125;
  }

  .remove-btn.edit-btn {
    @apply hover:text-colorText;
  }

  .remove-btn.edit-btn + .remove-btn {
    @apply ml-0;
  }

  .remove-btn {
    @apply ml-auto flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border-none
           bg-transparent text-colorTextSoft hover:bg-hover hover:text-red-600;
  }

  .drag-grip {
    @apply flex shrink-0 text-colorTextSoft;
  }

  .drag-grip :global(svg) {
    @apply h-4 w-4;
  }
</style>
