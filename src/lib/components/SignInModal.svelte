<script>
  import { base } from "$app/paths"
  import { onMount, onDestroy } from "svelte"
  import ModalPanel from "./ModalPanel.svelte"
  import IconGoogle from "./Icons/IconGoogle.svelte"
  import IconDiscord from "./Icons/IconDiscord.svelte"
  import IconGitHub from "./Icons/IconGitHub.svelte"
  import {
    user,
    getEnabledProviders,
    signInWith,
    signInWithEmail,
    signOut,
    deleteAccount,
    verifyEmailCode,
    updateDisplayName,
    MAX_NAME_LENGTH,
    pendingEmail,
    clearPendingEmail,
    hideEmail,
  } from "$lib/stores/authStore.js"
  import { toasts } from "$lib/stores/toastStore.js"
  import { syncStatus, lastSyncedAt, syncLabel } from "$lib/js/sync.js"
  import {
    favoriteIds,
    hiddenDleIds,
    playedDleIds,
    showHiddenDlesModal,
    showMarkedDlesModal,
  } from "$lib/stores"

  export let onClose

  $: childModalOpen = $showHiddenDlesModal || $showMarkedDlesModal

  const PROVIDERS = {
    google: { label: "Google", icon: IconGoogle },
    discord: { label: "Discord", icon: IconDiscord },
    github: { label: "GitHub", icon: IconGitHub },
  }

  let providers = null
  let email = ""
  let sentTo = $user ? "" : (pendingEmail() ?? "")
  let busy = null // provider id or "email" while a request is in flight
  let errorMessage = ""

  let removeLocal = true
  let confirmingSignOut = false
  let code = ""
  let codeInput

  // Closes the modal when sign-in finishes here or in the tab the link opened
  const startedSignedOut = !$user
  $: if (startedSignedOut && $user) {
    toasts.show("Signed in", { type: "success" })
    onClose()
  }

  let now = Date.now()

  const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`

  onDestroy(clearPendingEmail)

  onMount(() => {
    if (sentTo) setTimeout(() => codeInput?.focus())
    getEnabledProviders().then((result) => (providers = result))
    const timer = setInterval(() => (now = Date.now()), 30000)
    return () => clearInterval(timer)
  })

  async function continueWith(provider) {
    busy = provider
    errorMessage = ""
    const { error } = await signInWith(provider)
    // On success the browser is already leaving for the provider
    if (error) {
      errorMessage = error.message
      busy = null
    }
  }

  async function sendLink() {
    const address = email.trim()
    if (!address) return
    busy = "email"
    errorMessage = ""
    const { error } = await signInWithEmail(address)
    busy = null
    if (error) {
      errorMessage =
        error.status === 429
          ? "Too many sign-in emails. Wait a minute and try again."
          : error.message
      return
    }
    sentTo = address
    code = ""
    setTimeout(() => codeInput?.focus())
  }

  async function submitCode() {
    const token = code.replace(/\s/g, "")
    if (!token) return
    busy = "code"
    errorMessage = ""
    const { error } = await verifyEmailCode(sentTo, token)
    busy = null
    if (error) {
      errorMessage = /expired|invalid/i.test(error.message)
        ? "That code is wrong or has expired. Check it, or request a new one."
        : error.message
    }
  }

  function useDifferentEmail() {
    clearPendingEmail()
    sentTo = ""
    email = ""
    code = ""
    errorMessage = ""
  }

  let editingName = false
  let nameDraft = ""
  let nameInput

  function startEditingName() {
    nameDraft = $user.name ?? ""
    errorMessage = ""
    editingName = true
    setTimeout(() => nameInput?.select())
  }

  async function saveName() {
    busy = "name"
    errorMessage = ""
    const { error } = await updateDisplayName(nameDraft)
    busy = null
    if (error) {
      errorMessage = "Couldn't save your name. Try again."
      return
    }
    editingName = false
    toasts.show("Name updated", { type: "success" })
  }

  let confirmingDelete = false
  let clearAfterDelete = true

  async function handleDelete() {
    busy = "delete"
    errorMessage = ""
    const { error } = await deleteAccount({ removeLocal: clearAfterDelete })
    busy = null
    if (error) {
      errorMessage = "Couldn't delete your account. Try again."
      return
    }
    onClose()
  }

  async function handleSignOut() {
    busy = "signout"
    await signOut({ removeLocal })
    busy = null
    onClose()
  }
</script>

<ModalPanel
  title={$user ? "Account" : "Sign in"}
  {onClose}
  maxWidth="24rem"
  closeOnEscape={!childModalOpen}
  closeOnClickOutside={!childModalOpen}
>
  {#if $user && confirmingDelete}
    <p class="lead">Delete your account?</p>
    <p class="hint">
      This removes your account and everything synced to it. This can't be
      undone.
    </p>
    <label class="checkbox">
      <input type="checkbox" bind:checked={clearAfterDelete} />
      Also clear my data from this device
    </label>
    {#if errorMessage}
      <p class="error" role="alert">{errorMessage}</p>
    {/if}
    <div class="confirm-actions">
      <button
        type="button"
        class="btn-secondary auth-btn"
        disabled={busy === "delete"}
        on:click={() => {
          confirmingDelete = false
          errorMessage = ""
        }}
      >
        Cancel
      </button>
      <button
        type="button"
        class="btn-primary auth-btn danger"
        disabled={busy === "delete"}
        on:click={handleDelete}
      >
        {busy === "delete" ? "Deleting..." : "Delete account"}
      </button>
    </div>
  {:else if $user && confirmingSignOut}
    <p class="lead">Sign out?</p>
    <p class="hint">Your synced data stays in your account.</p>
    <label class="checkbox">
      <input type="checkbox" bind:checked={removeLocal} />
      Clear my data from this device
    </label>
    <div class="confirm-actions">
      <button
        type="button"
        class="btn-secondary auth-btn"
        disabled={busy === "signout"}
        on:click={() => (confirmingSignOut = false)}
      >
        Cancel
      </button>
      <button
        type="button"
        class="btn-primary auth-btn"
        disabled={busy === "signout"}
        on:click={handleSignOut}
      >
        {busy === "signout" ? "Signing out..." : "Sign out"}
      </button>
    </div>
  {:else if $user}
    <div class="signed-in">
      {#if $user.avatarUrl}
        <img
          class="avatar"
          src={$user.avatarUrl}
          alt=""
          referrerpolicy="no-referrer"
        />
      {/if}
      <div class="min-w-0 flex-1">
        {#if !editingName}
          <div class="name-row">
            <p class="name">{$user.name ?? "No display name"}</p>
            <button
              type="button"
              class="link-btn edit-name"
              on:click={startEditingName}
            >
              Edit
            </button>
          </div>
        {/if}
        {#if $user.email}
          <div class="email-row">
            <p class="email">{$hideEmail ? "Email hidden" : $user.email}</p>
            <button
              type="button"
              class="link-btn hide-email"
              on:click={() => ($hideEmail = !$hideEmail)}
            >
              {$hideEmail ? "Show" : "Hide"}
            </button>
          </div>
        {/if}
      </div>
    </div>
    {#if editingName}
      <form on:submit|preventDefault={saveName} class="email-form name-form">
        <label for="display-name" class="label">Display name</label>
        <input
          id="display-name"
          class="email-input"
          type="text"
          autocomplete="nickname"
          maxlength={MAX_NAME_LENGTH}
          bind:this={nameInput}
          bind:value={nameDraft}
          disabled={busy === "name"}
          on:keydown={(e) =>
            e.key === "Escape" && (e.stopPropagation(), (editingName = false))}
        />
        <p class="hint">
          Leave empty to use the name from your sign-in provider.
        </p>
        <div class="confirm-actions">
          <button
            type="button"
            class="btn-secondary auth-btn"
            disabled={busy === "name"}
            on:click={() => {
              editingName = false
              errorMessage = ""
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            class="btn-primary auth-btn"
            disabled={busy === "name"}
          >
            {busy === "name" ? "Saving..." : "Save"}
          </button>
        </div>
        {#if errorMessage}
          <p class="error" role="alert">{errorMessage}</p>
        {/if}
      </form>
    {/if}
    <p class="sync-summary">
      <a href="{base}/favorites/" class="summary-link"
        >{plural($favoriteIds.length, "favorite", "favorites")}</a
      >
      <button
        type="button"
        class="link-btn summary-link"
        on:click={() => ($showHiddenDlesModal = true)}
        >{plural($hiddenDleIds.length, "hidden dle", "hidden dles")}</button
      >
      <button
        type="button"
        class="link-btn summary-link"
        on:click={() => ($showMarkedDlesModal = true)}
        >{plural($playedDleIds.length, "dle", "dles")} played today</button
      >
    </p>
    <p
      class="sync-status"
      class:error-text={$syncStatus === "error"}
      role="status"
    >
      {syncLabel($syncStatus, $lastSyncedAt, now)}
    </p>
    <div class="account-actions">
      <button
        type="button"
        class="btn-secondary auth-btn"
        on:click={() => (confirmingSignOut = true)}
      >
        Sign out
      </button>
      <div class="account-links">
        <button
          type="button"
          class="link-btn danger-text"
          on:click={() => (confirmingDelete = true)}
        >
          Delete account
        </button>
      </div>
    </div>
  {:else if sentTo}
    <div class="sent">
      <p class="lead" role="status">Check your email.</p>
      <p class="hint">
        We sent a code to <strong>{sentTo}</strong>. Enter it below, or click
        the link in the email.
      </p>
      <form on:submit|preventDefault={submitCode} class="email-form">
        <label for="sign-in-code" class="label">Code</label>
        <input
          id="sign-in-code"
          class="email-input code-input"
          type="text"
          inputmode="numeric"
          autocomplete="one-time-code"
          maxlength="12"
          required
          bind:this={codeInput}
          bind:value={code}
          disabled={busy !== null}
        />
        <button
          type="submit"
          class="btn-primary auth-btn"
          disabled={busy !== null}
        >
          {busy === "code" ? "Checking..." : "Sign in"}
        </button>
      </form>
      {#if errorMessage}
        <p class="error" role="alert">{errorMessage}</p>
      {/if}
      <button type="button" class="link-btn" on:click={useDifferentEmail}>
        Use a different email
      </button>
    </div>
  {:else}
    <p class="lead">Sign in to keep your favorites on all your devices.</p>

    {#if providers === null}
      <p class="hint" role="status">Loading...</p>
    {:else}
      {#if providers.oauth.length}
        <div class="providers">
          {#each providers.oauth as id}
            <button
              type="button"
              class="btn-secondary auth-btn provider-btn"
              class:is-busy={busy === id}
              disabled={busy !== null}
              aria-label="Continue with {PROVIDERS[id].label}"
              aria-busy={busy === id}
              on:click={() => continueWith(id)}
            >
              <span class="provider-icon"
                ><svelte:component this={PROVIDERS[id].icon} /></span
              >
              {PROVIDERS[id].label}
            </button>
          {/each}
        </div>
      {/if}

      {#if providers.email}
        {#if providers.oauth.length}
          <div class="divider-or"><span>or</span></div>
        {/if}
        <form on:submit|preventDefault={sendLink} class="email-form">
          <label for="sign-in-email" class="label">Email</label>
          <input
            id="sign-in-email"
            class="email-input"
            type="email"
            autocomplete="email"
            required
            bind:value={email}
            disabled={busy !== null}
          />
          <button
            type="submit"
            class="btn-primary auth-btn"
            disabled={busy !== null}
          >
            {busy === "email" ? "Sending..." : "Continue with email"}
          </button>
        </form>
      {/if}
    {/if}

    {#if errorMessage}
      <p class="error" role="alert">{errorMessage}</p>
    {/if}

    <p class="small-print">
      Signing in saves your email and synced data on a server, see the
      <a href="{base}/privacy/#accounts">privacy policy</a>.
    </p>
  {/if}
</ModalPanel>

<style lang="postcss">
  .lead {
    @apply m-0 mb-4 text-base;
  }

  .hint {
    @apply m-0 mb-3 text-sm text-colorTextSoft;
  }

  .providers {
    @apply flex gap-2;
  }

  .provider-btn {
    @apply min-w-0 flex-1 gap-1.5 px-2;
  }

  .provider-btn.is-busy:disabled {
    @apply opacity-100;
  }

  .auth-btn {
    @apply w-full;
    min-height: 2.75rem;
  }

  .provider-icon {
    @apply flex h-5 w-5 items-center justify-center;
  }

  .provider-icon :global(svg) {
    @apply h-5 w-5;
  }

  .divider-or {
    @apply my-4 flex items-center gap-3 text-xs uppercase text-colorTextSoft;
  }

  .divider-or::before,
  .divider-or::after {
    content: "";
    @apply h-px flex-1 bg-colorNeutral;
  }

  .email-form {
    @apply flex flex-col gap-2;
  }

  .label {
    @apply text-sm font-medium;
  }

  .code-input {
    @apply font-mono tracking-widest;
  }

  .email-input {
    @apply m-0 w-full rounded-md border-[1.5px] border-colorTextSofter bg-colorCardB px-3 text-base text-colorText
           transition-colors focus:border-blue-500 focus:outline-none;
    min-height: 2.75rem;
  }

  .error {
    @apply mt-3 mb-0 text-sm text-red-700 dark:text-red-400;
  }

  .small-print {
    @apply mt-5 mb-0 text-xs text-colorTextSoft;
  }

  .small-print a {
    @apply underline;
  }

  .link-btn {
    @apply cursor-pointer bg-transparent p-0 text-sm underline text-colorText;
    min-height: 2.75rem;
  }

  .confirm-actions {
    @apply flex gap-2;
  }

  .danger {
    @apply border-red-700 bg-red-700 text-white hover:bg-red-800;
  }

  .account-actions {
    @apply mt-2 border-t border-colorNeutral pt-3;
  }

  .account-links {
    @apply mt-2 flex justify-end;
  }

  .danger-text {
    @apply text-red-700 dark:text-red-400;
  }

  .sync-summary {
    @apply m-0 mb-4 flex flex-col items-start gap-1.5 text-sm;
  }

  .summary-link {
    @apply block text-sm text-colorLink underline;
    min-height: 0;
  }

  .sync-status {
    @apply m-0 mb-4 text-sm text-colorTextSoft;
  }

  .error-text {
    @apply text-red-700 dark:text-red-400;
  }

  .checkbox {
    @apply mb-2 flex cursor-pointer items-center gap-2 text-sm;
    min-height: 2.75rem;
  }

  .checkbox input {
    @apply m-0 h-4 w-4;
  }

  .signed-in {
    @apply mb-4 flex items-center gap-3;
  }

  .avatar {
    @apply h-11 w-11 flex-shrink-0 rounded-full border border-colorNeutral;
  }

  .name-row {
    @apply flex items-baseline gap-2;
  }

  .name {
    @apply m-0 truncate font-bold;
  }

  .edit-name {
    @apply shrink-0 text-colorTextSoft;
    min-height: 0;
  }

  .name-form {
    @apply mb-4;
  }

  .name-form .hint {
    @apply mb-1 text-xs;
  }

  .email-row {
    @apply flex items-baseline gap-2;
  }

  .email {
    @apply m-0 truncate text-sm text-colorTextSoft;
  }

  .hide-email {
    @apply shrink-0 text-colorTextSoft;
    min-height: 0;
  }
</style>
