<script>
  import { pollResponses, getActivePolls } from "$lib/stores"
  import { formatDate } from "$lib/js/siteLinks"
  import PollResults from "./PollResults.svelte"
  import HeaderIcon from "./Header/HeaderIcon.svelte"

  let loadingPollId = null
  let errorPollId = null
  let errorMessage = ""
  let pollResults = {} // { pollId: { results, showResults } }
  let currentPollIndex = 0

  // Get active polls, sorted by answered status (unanswered first)
  $: activePolls = getActivePolls().sort((a, b) => {
    const aAnswered = hasAnswered(a.id)
    const bAnswered = hasAnswered(b.id)
    if (aAnswered === bAnswered) return 0
    return aAnswered ? 1 : -1 // Unanswered first
  })

  // Reset to first unanswered poll when polls change
  $: if (activePolls.length > 0) {
    const firstUnanswered = activePolls.findIndex(
      (poll) => !hasAnswered(poll.id),
    )
    currentPollIndex = firstUnanswered !== -1 ? firstUnanswered : 0
  }

  $: currentPoll = activePolls[currentPollIndex]

  $: if (
    currentPoll &&
    hasAnswered(currentPoll.id) &&
    currentPoll.showResultsImmediately &&
    !pollResults[currentPoll.id]
  ) {
    loadResults(currentPoll)
  }

  function goToPrevPoll() {
    currentPollIndex =
      (currentPollIndex - 1 + activePolls.length) % activePolls.length
  }

  function goToNextPoll() {
    currentPollIndex = (currentPollIndex + 1) % activePolls.length
  }

  function hasAnswered(pollId) {
    return pollResponses.hasAnswered(pollId, $pollResponses)
  }

  function getUserAnswer(pollId) {
    return pollResponses.getAnswer(pollId, $pollResponses)
  }

  async function submitVote(poll, optionId) {
    loadingPollId = poll.id
    errorPollId = null
    errorMessage = ""

    try {
      // Use local worker in dev, production URL in prod
      const apiUrl = import.meta.env.DEV
        ? "http://localhost:8787/api/poll-vote"
        : "/api/poll-vote"

      const response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pollId: poll.id,
          optionId: optionId,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to submit vote")
      }

      const data = await response.json()

      // Record answer locally
      pollResponses.recordAnswer(poll.id, optionId)

      // Show results if configured
      if (poll.showResultsImmediately) {
        pollResults[poll.id] = {
          results: calculatePercentages(data.results),
          showResults: true,
        }
      }
    } catch (err) {
      errorPollId = poll.id
      errorMessage = err.message
    } finally {
      loadingPollId = null
    }
  }

  async function loadResults(poll) {
    loadingPollId = poll.id
    errorPollId = null
    errorMessage = ""

    try {
      // Use local worker in dev, production URL in prod
      const apiUrl = import.meta.env.DEV
        ? `http://localhost:8787/api/poll-results?pollId=${poll.id}`
        : `/api/poll-results?pollId=${poll.id}`

      const response = await fetch(apiUrl)

      if (!response.ok) {
        throw new Error("Failed to load results")
      }

      const data = await response.json()
      pollResults[poll.id] = {
        results: calculatePercentages(data.results),
        showResults: true,
      }
    } catch (err) {
      errorPollId = poll.id
      errorMessage = err.message
    } finally {
      loadingPollId = null
    }
  }

  function calculatePercentages(results) {
    const total = Object.values(results).reduce((sum, count) => sum + count, 0)
    const percentages = {}
    for (const [option, count] of Object.entries(results)) {
      percentages[option] = total > 0 ? Math.round((count / total) * 100) : 0
    }
    return { ...results, total, percentages }
  }
</script>

{#if activePolls.length === 0}
  <p class="no-polls">No polls are open right now.</p>
{:else if currentPoll}
  {@const answered = hasAnswered(currentPoll.id)}
  {@const userAnswer = getUserAnswer(currentPoll.id)}
  {@const showingResults = pollResults[currentPoll.id]?.showResults}
  {@const results = pollResults[currentPoll.id]?.results}

  <article class="group-card" aria-labelledby="current-poll-question">
    <div class="group-card-head">
      <h3 id="current-poll-question" class="group-card-title">
        {currentPoll.question}
      </h3>
      {#if activePolls.length > 1}
        <div class="poll-nav">
          <button
            type="button"
            class="nav-btn flip"
            on:click={goToPrevPoll}
            aria-label="Previous poll"
            ><HeaderIcon name="chevronRight" size={16} /></button
          >
          <span class="poll-counter"
            >{currentPollIndex + 1} / {activePolls.length}</span
          >
          <button
            type="button"
            class="nav-btn"
            on:click={goToNextPoll}
            aria-label="Next poll"
            ><HeaderIcon name="chevronRight" size={16} /></button
          >
        </div>
      {/if}
    </div>
    {#if currentPoll.subtitle}
      <p class="group-card-note">{currentPoll.subtitle}</p>
    {/if}

    <div class="poll-body" aria-live="polite">
      {#if errorPollId === currentPoll.id}
        <p class="error-message">{errorMessage}</p>
      {/if}

      {#if loadingPollId === currentPoll.id}
        <p class="loading-text">Loading...</p>
      {:else if !answered && !showingResults}
        <ul class="options">
          {#each currentPoll.options as option (option.id)}
            <li>
              <button
                type="button"
                class="modal-btn option-btn"
                on:click={() => submitVote(currentPoll, option.id)}
                disabled={loadingPollId === currentPoll.id}
              >
                {option.label}
              </button>
            </li>
          {/each}
        </ul>
      {:else if showingResults}
        <PollResults poll={currentPoll} {results} yourAnswer={userAnswer} />
      {:else}
        <p class="loading-text">Loading...</p>
      {/if}
    </div>

    <footer class="poll-foot">
      <span>Open until {formatDate(currentPoll.timeRange.end)}</span>
      {#if showingResults}<span>{results.total} votes</span>{/if}
    </footer>
  </article>
{/if}

<style lang="postcss">
  .no-polls {
    @apply m-0 text-sm text-colorTextSoft;
  }

  .group-card-head {
    @apply py-2;
  }

  .group-card-title {
    @apply text-base leading-snug;
  }

  .poll-nav {
    @apply -my-1 -mr-1.5 flex flex-shrink-0 items-center gap-1;
  }

  .nav-btn {
    @apply flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border-none
           bg-transparent p-0 text-colorTextSoft hover:bg-hover hover:text-colorText active:bg-pressed;
  }

  .nav-btn.flip {
    @apply rotate-180;
  }

  .nav-btn:focus-visible {
    @apply outline outline-2 outline-offset-2 outline-blue-500;
  }

  .poll-counter {
    @apply min-w-[2.5rem] text-center font-mono text-xs text-colorTextSoft;
  }

  .poll-body {
    @apply px-3 py-3;
  }

  .options {
    @apply m-0 grid list-none gap-2 p-0;
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  }

  .option-btn {
    @apply h-full w-full text-center leading-snug;
    min-height: 2.75rem;
  }

  .loading-text {
    @apply m-0 py-4 text-center text-sm text-colorTextSoft;
  }

  .error-message {
    @apply m-0 mb-3 rounded-md border border-red-300 bg-red-100 px-3 py-2 text-xs text-red-700
           dark:border-red-700 dark:bg-red-900/30 dark:text-red-400;
  }

  .poll-foot {
    @apply flex items-center justify-between gap-2 border-t border-colorNeutralSofter px-3 py-1.5
           font-mono text-xs text-colorTextSoft;
  }
</style>
