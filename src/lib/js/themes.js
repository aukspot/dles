// Themes about how a game plays vs what it's about (Baseball, Anime, Pokemon).
// All other themes are Topics.
export const mechanicThemes = new Set([
  // Words
  "Wordle-likes",
  "Multi-Board",
  "Anagrams",
  "Boggle-likes",
  "Clues",
  "Crosswords",
  "Cryptics",
  "Decoding",
  "Letter Reveal",
  "Scrabble-likes",
  "Semantics",
  "Rearranging",
  "Word Ladders",
  "Word Chains",
  "Word Searches",
  "Word Building",
  "Hot/Cold",
  "Vowels",
  // Shared across categories
  "Grouping",
  "Grids",
  "Timelines",
  "Guess the year",
  "Narrowing Down",
  "Connecting",
  "Ranking",
  "Memory",
  "Optimization",
  // Music
  "Listening",
  "Heardle-likes",
  "Ear Training",
  // Movies/TV, Video Games, History, Misc
  "Frames/Clips",
  "Quotes",
  "Screenshots/Art",
  "Photos",
  "Images",
  "Drawing",
  "Typing",
  // Geography
  "Pinpointing",
  "Photos/Streetview",
  "Satellite Images",
  "Borders",
  "Statistics",
  "Time/Place",
  "Estimation",
  // Trivia
  "Quizzes",
  "Guess the List",
  "Riddles/Clues",
  "Redacted Text",
  "Real or Fake",
  "Popular Answers",
  "Unpopular Answers",
  "Jeopardy",
  // Math
  "Arithmetic",
  "Sum Puzzles",
  "Number Guessing",
  "Dominoes/Dice",
  "Quick Math",
  // Logic
  "Deduction",
  "Sudoku",
  "Grid Logic",
  "Queens/Stars",
  "Minesweeper",
  "Nonograms",
  // Estimation
  "Perception",
  "Counting",
  "Timing",
  // Shapes/Patterns
  "Paths",
  "Partitioning",
  "Tile Swapping/Rotating",
  "Packing/Tiling",
  "Jigsaws",
  "Sets/Matching",
  "Arranging",
  // Colors, Arcade, Novelty, Card/Board Games
  "Color Mixing",
  "Physics",
  "Luck",
  "Creative",
  "Chess Puzzles",
  "Chess Variants",
  "Capturing",
  "Piece Placement",
])

// Too narrow to browse by, but still used to recommend similar dles
export const similarityOnlyThemes = new Set([
  "Capturing",
  "Chess Puzzles",
  "Chess Variants",
  "Piece Placement",
])

const browsableThemes = (dle, include = () => true) =>
  (dle.themes ?? []).filter(
    (theme) => !similarityOnlyThemes.has(theme) && include(theme),
  )


export function groupByTagged(dles, { include, first = [] } = {}) {
  const byTheme = new Map()
  for (const dle of dles) {
    for (const theme of browsableThemes(dle, include)) {
      if (!byTheme.has(theme)) byTheme.set(theme, [])
      byTheme.get(theme).push(dle)
    }
  }

  const pinned = (theme) => {
    const i = first.indexOf(theme)
    return i === -1 ? first.length : i
  }
  const groups = [...byTheme]
    .sort(
      (a, b) =>
        pinned(a[0]) - pinned(b[0]) ||
        a[0].localeCompare(b[0]),
    )
    .map(([theme, members]) => ({ theme, dles: members }))

  const other = dles.filter((dle) => !browsableThemes(dle, include).length)
  if (other.length) groups.push({ theme: "Other", dles: other, other: true })

  return groups
}

// How each category's themes are shown on its page:
//   "all"    - one "Themes" row, everything together
//   "topics" - one "Themes" row of topics only (which sport, which show)
//   "split"  - a "Topics" row and a "Mechanics" row (the default)
export const themeLayouts = {
  Words: { show: "all" },
  Trivia: { show: "all" },
  Arcade: { show: "all" },
  Colors: { show: "all" },
  Estimation: { show: "all" },
  Logic: { show: "all" },
  Math: { show: "all" },
  "Shapes/Patterns": { show: "all" },
  Novelty: { show: "all" },
  "Science/Nature": { show: "all" },
  Food: { show: "all" },
  Vehicles: { show: "all" },
  "Card/Board Games": { show: "topics" },
  Sports: { show: "topics", first: ["All Sports"] },
  "Movies/TV": { show: "topics" },
  "Video Games": { show: "topics", first: ["Any games"] },
}

export function buildThemeGroups(dles, category) {
  const layout = themeLayouts[category] ?? { show: "split" }
  const groups = groupByTagged(dles, {
    include:
      layout.show === "topics"
        ? (theme) => !mechanicThemes.has(theme)
        : undefined,
    first: layout.first,
  })

  if (layout.show !== "split") {
    return { groups, rows: [{ id: "themes", label: "Themes", groups }] }
  }
  const tagged = groups.filter((g) => !g.other)
  const rows = [
    {
      id: "topics",
      label: "Topics",
      groups: tagged.filter((g) => !mechanicThemes.has(g.theme)),
    },
    {
      id: "mechanics",
      label: "Mechanics",
      groups: tagged.filter((g) => mechanicThemes.has(g.theme)),
    },
  ].filter((row) => row.groups.length)
  const other = groups.find((g) => g.other)
  if (other && rows.length) rows.at(-1).groups.push(other)
  return { groups, rows }
}
