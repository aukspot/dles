<script>
  import { toasts } from "$lib/stores/toastStore.js"
  import Popover from "../Popover.svelte"
  import GameIcon from "./GameIcon.svelte"
  import Button from "../Button.svelte"
  import Input from "../Input.svelte"
  import { countryOptions, guessCountryCode } from "$lib/js/countries.js"

  export let dle
  export let anchor = null
  export let point = null
  export let onClose

  function handleClickOutside(event) {
    const target = event.detail?.originalEvent?.target
    if (anchor?.contains(target)) return
    onClose()
  }

  const LINK_PROBLEMS = [
    {
      id: "broken",
      label: "It's broken",
      hint: "Doesn't load or shows an error",
    },
    {
      id: "wrong",
      label: "It's wrong",
      hint: "Goes to a different game or page",
    },
  ]
  const MAX_LENGTH = 1000

  const STEPS = [
    {
      id: "link",
      label: "Report the link",
    },
    {
      id: "general",
      label: "General feedback",
    },
  ]

  let step = null
  let linkProblem = null
  let correctUrl = ""
  let country = ""
  const countries = countryOptions()
  const guessedCountry = countries.find((c) => c.code === guessCountryCode())
  let message = ""
  let sending = false

  $: canSend = step === "link" ? Boolean(linkProblem) : Boolean(message.trim())

  async function handleSend() {
    sending = true
    const payload = {
      id: dle.id,
      name: dle.name,
      url: dle.url,
      type: step,
      ...(step === "link"
        ? {
            linkProblem,
            correctUrl: linkProblem === "wrong" ? correctUrl.trim() : "",
            country: linkProblem === "broken" ? country : "",
          }
        : { message: message.trim() }),
    }
    // TODO: send to the feedback endpoint once it exists
    console.info("Feedback (not sent yet):", payload)
    sending = false
    toasts.show(`Thanks for the feedback!`, { type: "success" })
    onClose()
  }
</script>

<Popover
  label="Feedback for {dle.name}"
  referenceEl={anchor}
  {point}
  pointTarget=".steps"
  class="feedback-popup"
  placement="bottom"
  gap={6}
  width="24rem"
  closeOnEscape
  {onClose}
  onClickOutside={handleClickOutside}
>
  <svelte:fragment slot="header">
    <GameIcon {dle} size={24} />
    <div class="popover-heading">
      <h2 class="popover-title">Feedback</h2>
      <span class="popover-subtitle">{dle.name}</span>
    </div>
  </svelte:fragment>

  <div class="feedback">
    {#if !step}
      <div class="steps">
        {#each STEPS as option (option.id)}
          <button
            type="button"
            class="choice big"
            on:click={() => (step = option.id)}
          >
            <span class="choice-label">{option.label}</span>
          </button>
        {/each}
      </div>
    {:else if step === "link"}
      <p class="note" id="feedback-link-question">
        Is something wrong with this link?
      </p>
      <a class="url" href={dle.url} target="_blank" rel="noopener">{dle.url}</a>
      <div
        class="choices"
        role="radiogroup"
        aria-labelledby="feedback-link-question"
      >
        {#each LINK_PROBLEMS as problem (problem.id)}
          <button
            type="button"
            class="choice"
            role="radio"
            aria-checked={linkProblem === problem.id}
            on:click={() => (linkProblem = problem.id)}
          >
            <span class="choice-label">{problem.label}</span>
            <span class="choice-hint">{problem.hint}</span>
          </button>
        {/each}
      </div>
      {#if linkProblem === "broken"}
        <div class="field">
          <div class="field-row">
            <label class="field-label" for="feedback-country"
              >Where are you playing from? <span class="field-optional"
                >(Optional)</span
              ></label
            >
            {#if guessedCountry && country !== guessedCountry.code}
              <button
                type="button"
                class="link-btn"
                on:click={() => (country = guessedCountry.code)}
                >Use {guessedCountry.name}</button
              >
            {/if}
          </div>
          <select id="feedback-country" class="select" bind:value={country}>
            <option value="">Prefer not to say</option>
            {#each countries as { code, name } (code)}
              <option value={code}>{name}</option>
            {/each}
          </select>
          <span class="field-hint"
            >Unfortunately, some games are blocked in certain countries.</span
          >
        </div>
      {/if}
      {#if linkProblem === "wrong"}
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
      {/if}
    {:else}
      <div class="field">
        <label class="field-label" for="feedback-message">Your feedback</label>
        <Input
          id="feedback-message"
          type="textarea"
          bind:value={message}
          placeholder="What's wrong?"
          rows={5}
          maxlength={MAX_LENGTH}
          fullWidth
        />
        {#if message.length > MAX_LENGTH * 0.8}
          <span class="counter">{message.length}/{MAX_LENGTH}</span>
        {/if}
      </div>
    {/if}

    {#if step}
      <div class="footer">
        <Button variant="secondary" on:click={() => (step = null)}>Back</Button>
        <Button
          variant="primary"
          class="send-btn"
          disabled={!canSend || sending}
          on:click={handleSend}>Send</Button
        >
      </div>
    {/if}
  </div>
</Popover>

<style lang="postcss">
  .feedback {
    @apply flex flex-col gap-3 bg-colorCardC px-3.5 py-3.5 dark:bg-colorCardA;
  }

  .steps {
    @apply grid grid-cols-2 gap-2;
  }

  .choice.big {
    @apply items-center justify-center px-3 py-3 text-center;
  }

  .choice.big .choice-label {
    @apply text-base;
  }

  .feedback :global(.input) {
    @apply m-0 box-border rounded-md text-sm;
    font-family: inherit;
  }

  .url {
    @apply min-w-0 text-sm text-colorLink underline;
    overflow-wrap: anywhere;
  }

  .note {
    @apply m-0 text-sm text-colorTextSoft;
  }

  .choices {
    @apply grid grid-cols-2 gap-2;
  }

  .choice {
    @apply flex cursor-pointer flex-col items-start gap-0.5 rounded-md border-[1.5px]
           border-colorNeutralSoft bg-colorCardC px-2.5 py-2 text-left text-colorText
           hover:border-colorBorder;
  }

  .choice[aria-checked="true"] {
    @apply border-colorBorder bg-orange-200 dark:bg-orange-900;
  }

  .choice:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .choice-label {
    @apply text-sm font-bold;
  }

  .choice-hint {
    @apply text-xs leading-snug text-colorTextSoft;
  }

  .field {
    @apply flex flex-col gap-1;
  }

  .field-label {
    @apply text-xs font-semibold text-colorTextSoft;
  }

  .field-row {
    @apply flex items-baseline justify-between gap-2;
  }

  .field-optional {
    @apply font-normal;
  }

  .field-hint {
    @apply text-xs text-colorTextSoft;
  }

  .link-btn {
    @apply cursor-pointer border-0 bg-transparent p-0 text-xs font-semibold text-colorLink underline;
  }

  .link-btn:focus-visible,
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
    @apply flex gap-2 pt-1;
  }

  .footer :global(.btn-secondary) {
    @apply min-h-[2.75rem] px-5 text-base;
  }

  .footer :global(.send-btn) {
    @apply min-h-[2.75rem] flex-1 text-base;
  }

  :global(.popover.feedback-popup) {
    z-index: 140;
  }
</style>
