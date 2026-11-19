<script>
  import { allPolls, getActivePolls, pollResponses } from "$lib/stores"
  import { formatDate } from "$lib/js/siteLinks"
  import PageIntro from "$lib/components/PageIntro.svelte"
  import CurrentPolls from "$lib/components/CurrentPolls.svelte"
  import PollResults from "$lib/components/PollResults.svelte"
  import BackToTopButton from "$lib/components/Buttons/BackToTopButton.svelte"
  import { onMount } from "svelte"

  let pollResults = {}
  let loadingPolls = new Set()
  let errorPolls = {}

  // Mock data for local development
  const mockResults = {
    "poll-1": { yes: 156, no: 23 },
    "poll-2": { yes: 89, no: 67 },
    "poll-3": { yes: 142, no: 31 },
    "poll-4": { "math-logic": 78, words: 94 },
    "poll-5": {
      "yes-it-is-a-good-feature": 45,
      "yes-but-i-dont-see-the-point": 12,
      no: 89,
    },
    "poll-6": { music: 112, "movies-tv": 98 },
    "poll-7": { sports: 67, "video-games": 134 },
  }

  const openCount = getActivePolls().length

  // Get completed polls (end date has passed), sorted by end date descending (most recent first)
  $: completedPolls = allPolls
    .filter((poll) => {
      const end = new Date(poll.timeRange.end)
      const now = new Date()
      return now > end
    })
    .sort((a, b) => new Date(b.timeRange.end) - new Date(a.timeRange.end))

  $: columns = [0, 1].map((col) =>
    completedPolls
      .map((poll, index) => ({ poll, index }))
      .filter(({ index }) => index % 2 === col),
  )

  onMount(() => {
    // Load results for all completed polls
    completedPolls.forEach((poll) => {
      loadResults(poll)
    })
  })

  async function loadResults(poll) {
    loadingPolls.add(poll.id)
    loadingPolls = loadingPolls

    try {
      // Use mock data in dev mode
      if (import.meta.env.DEV && mockResults[poll.id]) {
        // Simulate network delay
        await new Promise((resolve) => setTimeout(resolve, 200))
        pollResults[poll.id] = calculatePercentages(mockResults[poll.id])
        pollResults = pollResults
        return
      }

      const apiUrl = import.meta.env.DEV
        ? `http://localhost:8787/api/poll-results?pollId=${poll.id}`
        : `/api/poll-results?pollId=${poll.id}`

      const response = await fetch(apiUrl)

      if (!response.ok) {
        throw new Error("Failed to load results")
      }

      const data = await response.json()
      pollResults[poll.id] = calculatePercentages(data.results)
      pollResults = pollResults
    } catch (err) {
      errorPolls[poll.id] = err.message
      errorPolls = errorPolls
    } finally {
      loadingPolls.delete(poll.id)
      loadingPolls = loadingPolls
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

  function formatDateRange({ start, end }) {
    const sameYear = start.slice(0, 4) === end.slice(0, 4)
    return `${formatDate(start, { year: !sameYear })} - ${formatDate(end)}`
  }

  function getWinner(poll, results) {
    if (!results) return null

    let maxVotes = 0
    let winners = []

    for (const option of poll.options) {
      const votes = results[option.id] || 0
      if (votes > maxVotes) {
        maxVotes = votes
        winners = [option]
      } else if (votes === maxVotes) {
        winners.push(option)
      }
    }

    return winners.length === 1 ? winners[0] : null
  }
</script>

<svelte:head>
  <title>Polls - The Dles</title>
  <meta
    name="description"
    content="Vote in the current poll and see results from past polls on The Dles."
  />
</svelte:head>
<PageIntro title="Polls" count="{allPolls.length} polls" hideToolbarOnMobile />

<div class="page">
  <section aria-labelledby="current-polls">
    <h2 id="current-polls" class="section-title">
      {openCount === 1 ? "Current poll" : "Current polls"}
    </h2>
    <CurrentPolls />
  </section>

  <section aria-labelledby="past-polls">
    <h2 id="past-polls" class="section-title">
      Past polls <span class="section-count">{completedPolls.length}</span>
    </h2>

    {#if completedPolls.length === 0}
      <p class="empty-message">No finished polls yet.</p>
    {:else}
      <div class="polls-list">
        {#each columns as column}
          <div class="polls-column">
            {#each column as { poll, index } (poll.id)}
              {@const results = pollResults[poll.id]}
              {@const winner = getWinner(poll, results)}
              {@const isLoading = loadingPolls.has(poll.id)}
              {@const error = errorPolls[poll.id]}

              <article
                class="group-card"
                style="order: {index}"
                aria-labelledby="{poll.id}-question"
              >
                <div class="group-card-head">
                  <h3 id="{poll.id}-question" class="group-card-title">
                    {poll.question}
                  </h3>
                  <span class="poll-number"
                    >#{completedPolls.length - index}</span
                  >
                </div>
                {#if poll.subtitle}
                  <p class="group-card-note">{poll.subtitle}</p>
                {/if}

                <div class="poll-body">
                  {#if isLoading}
                    <p class="status-text">Loading...</p>
                  {:else if error}
                    <p class="status-text error">Couldn't load the results</p>
                  {:else if results}
                    <PollResults
                      {poll}
                      {results}
                      winnerId={winner?.id}
                      yourAnswer={$pollResponses[poll.id]}
                    />
                  {/if}
                </div>

                <footer class="poll-foot">
                  <span>{formatDateRange(poll.timeRange)}</span>
                  {#if results && !isLoading && !error}<span
                      >{results.total} votes</span
                    >{/if}
                </footer>
              </article>
            {/each}
          </div>
        {/each}
      </div>
    {/if}
  </section>
</div>

<BackToTopButton />

<style lang="postcss">
  .page {
    @apply flex max-w-4xl flex-col gap-6 px-2 pb-5;
  }

  section {
    @apply flex flex-col gap-2;
  }

  section:first-child {
    @apply max-w-xl;
  }

  .section-title {
    @apply m-0 flex items-baseline gap-2 text-lg font-bold text-colorText;
  }

  .section-count {
    @apply font-mono text-sm font-normal text-colorTextSoft;
  }

  .empty-message {
    @apply m-0 text-sm text-colorTextSoft;
  }

  .polls-list {
    @apply flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start;
  }

  .polls-column {
    @apply contents lg:flex lg:flex-col lg:gap-3;
  }

  .group-card-head {
    @apply items-start py-2;
  }

  .group-card-title {
    @apply leading-snug;
  }

  .poll-number {
    @apply flex-shrink-0 font-mono text-xs leading-5 text-colorTextSoft;
  }

  .poll-body {
    @apply px-3 py-3;
  }

  .status-text {
    @apply m-0 py-2 text-center text-sm text-colorTextSoft;
  }

  .status-text.error {
    @apply text-red-700 dark:text-red-400;
  }

  .poll-foot {
    @apply flex items-center justify-between gap-2 border-t border-colorNeutralSofter px-3 py-1.5
           font-mono text-xs text-colorTextSoft;
  }
</style>
