<script>
  import IconCheckBold from "./Icons/IconCheckBold.svelte"

  export let poll
  export let results
  export let winnerId = null
  export let yourAnswer = null
</script>

<ul class="results">
  {#each poll.options as option (option.id)}
    {@const count = results[option.id] || 0}
    {@const percentage = results.percentages[option.id] || 0}
    {@const isWinner = winnerId === option.id}
    <li class:winner={isWinner}>
      <div class="line">
        <span class="label">
          {option.label}
          {#if isWinner}<span class="winner-icon" role="img" aria-label="Winner"
              ><IconCheckBold /></span
            >{/if}
          {#if yourAnswer === option.id}<span class="yours">Your vote</span
            >{/if}
        </span>
        <span class="numbers">
          <span class="count">{count} {count === 1 ? "vote" : "votes"}</span>
          <span class="percentage">{percentage}%</span>
        </span>
      </div>
      <div class="track">
        <div class="fill" style="width: {percentage}%"></div>
      </div>
    </li>
  {/each}
</ul>

<style lang="postcss">
  .results {
    @apply m-0 flex list-none flex-col gap-3 p-0;
  }

  .line {
    @apply mb-1 flex items-baseline justify-between gap-3;
  }

  .label {
    @apply text-sm font-medium leading-snug text-colorText;
  }

  .winner-icon {
    @apply ml-0.5 inline-flex h-3 w-3 text-green-700 dark:text-green-400;
  }

  .yours {
    @apply ml-1 whitespace-nowrap rounded border border-colorNeutralSoft bg-colorCardB px-1.5
           py-px align-[0.1em] text-[0.6875rem] font-medium text-colorTextSoft;
  }

  .numbers {
    @apply flex flex-shrink-0 items-baseline gap-2 font-mono tabular-nums;
  }

  .count {
    @apply text-xs text-colorTextSoft;
  }

  .percentage {
    @apply w-10 text-right text-sm font-semibold text-colorText;
  }

  .winner .percentage {
    @apply text-green-700 dark:text-green-400;
  }

  .track {
    @apply h-2 w-full overflow-hidden rounded-full bg-colorNeutralSoft;
  }

  .fill {
    @apply h-full rounded-full bg-blue-500 transition-all duration-300 dark:bg-blue-400;
  }

  .winner .fill {
    @apply bg-green-600 dark:bg-green-500;
  }
</style>
