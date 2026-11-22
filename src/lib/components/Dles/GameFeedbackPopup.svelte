<script>
  import { toasts } from "$lib/stores/toastStore.js"
  import Popover from "../Popover.svelte"
  import Button from "../Button.svelte"
  import Input from "../Input.svelte"

  export let dle
  export let anchor = null
  export let point = null
  export let onClose

  function handleClickOutside(event) {
    const target = event.detail?.originalEvent?.target
    if (anchor?.contains(target)) return
    onClose()
  }

  const KINDS = [
    { id: "broken", label: "The link is broken" },
    { id: "wrong", label: "The link goes to the wrong page" },
    { id: "general", label: "Something else" },
  ]
  const MAX_LENGTH = 1000

  let kind = ""
  let correctUrl = ""
  let message = ""
  let sending = false

  $: canSend = kind === "general" ? Boolean(message.trim()) : Boolean(kind)

  async function handleSend() {
    sending = true
    const payload = {
      id: dle.id,
      name: dle.name,
      url: dle.url,
      ...(kind === "general"
        ? { type: "general", message: message.trim() }
        : {
            type: "link",
            linkProblem: kind,
            correctUrl: kind === "wrong" ? correctUrl.trim() : "",
          }),
    }
    const apiUrl = import.meta.env.DEV
      ? "http://localhost:8788/api/feedback"
      : "/api/feedback"

    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!response.ok) throw new Error()
      toasts.show("Thanks for the feedback!", { type: "success" })
      onClose()
    } catch {
      toasts.show("Couldn't send feedback, please try again", {
        type: "error",
      })
    } finally {
      sending = false
    }
  }
</script>

<Popover
  label="Feedback for {dle.name}"
  referenceEl={anchor}
  {point}
  pointTarget="#feedback-kind"
  class="feedback-popup"
  placement="bottom"
  gap={6}
  width="24rem"
  closeOnEscape
  {onClose}
  onClickOutside={handleClickOutside}
>
  <svelte:fragment slot="header">
    <div class="popover-heading">
      <h2 class="popover-title">Give feedback</h2>
      <span class="popover-subtitle"
        >for <span class="subtitle-name">{dle.name}</span></span
      >
    </div>
  </svelte:fragment>

  <div class="feedback">
    <div class="field">
      <label class="field-label" for="feedback-kind">What's wrong?</label>
      <select id="feedback-kind" class="select" bind:value={kind}>
        <option value="" disabled>Choose one</option>
        {#each KINDS as option (option.id)}
          <option value={option.id}>{option.label}</option>
        {/each}
      </select>
      {#if kind === "broken" || kind === "wrong"}
        <span class="current-link"
          >Current link: <a
            class="url"
            href={dle.url}
            target="_blank"
            rel="noopener">{dle.url}</a
          ></span
        >
      {/if}
    </div>

    {#if kind === "wrong"}
      <div class="field">
        <label class="field-label" for="feedback-url"
          >Correct link, if you know it</label
        >
        <Input
          id="feedback-url"
          bind:value={correctUrl}
          placeholder="https://"
          size="sm"
          fullWidth
        />
      </div>
    {:else if kind === "general"}
      <div class="field">
        <label class="field-label" for="feedback-message">Your feedback</label>
        <Input
          id="feedback-message"
          type="textarea"
          bind:value={message}
          placeholder="What's up?"
          rows={5}
          maxlength={MAX_LENGTH}
          fullWidth
        />
        {#if message.length > MAX_LENGTH * 0.8}
          <span class="counter">{message.length}/{MAX_LENGTH}</span>
        {/if}
      </div>
    {/if}

    <div class="footer">
      <Button
        variant="primary"
        class="send-btn"
        disabled={!canSend || sending}
        on:click={handleSend}
        >{#if sending}<span class="send-spinner" aria-hidden="true"
          ></span>Sending{:else}Send{/if}</Button
      >
    </div>
  </div>
</Popover>

<style lang="postcss">
  .feedback {
    @apply flex flex-col gap-3 bg-colorCardC px-3.5 py-3.5 dark:bg-colorCardA;
  }

  .feedback :global(.input) {
    @apply m-0 box-border rounded-md text-sm;
    font-family: inherit;
  }

  .current-link {
    @apply min-w-0 text-xs text-colorTextSoft;
    overflow-wrap: anywhere;
  }

  .url {
    @apply text-colorLink underline;
  }

  .field {
    @apply flex flex-col gap-1;
  }

  .field-label {
    @apply text-xs font-semibold text-colorTextSoft;
  }

  .select:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .select {
    @apply m-0 w-full rounded-md border border-colorTextSofter bg-colorCardB px-2 py-1.5 text-sm
           text-colorText;
    font-family: inherit;
  }

  @media (max-width: 47.99em) {
    .select {
      font-size: 16px;
    }
  }

  .counter {
    @apply self-end text-xs text-colorTextSoft;
  }

  .footer {
    @apply flex pt-1;
  }

  .footer :global(.send-btn) {
    @apply min-h-[2.75rem] flex-1 text-base;
  }

  .subtitle-name {
    @apply font-semibold text-zinc-900;
  }

  :global(.dark) .subtitle-name {
    @apply text-white;
  }

  .send-spinner {
    @apply mr-2 inline-block h-3.5 w-3.5 rounded-full border-2 border-current;
    border-right-color: transparent;
    vertical-align: -0.1em;
    animation: spin 0.6s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  :global(.popover.feedback-popup) {
    z-index: 1200;
  }

  :global(.popover.feedback-popup .strip) {
    @apply bg-zinc-200;
  }

  :global(.dark .popover.feedback-popup .strip) {
    @apply bg-zinc-800;
  }
</style>
