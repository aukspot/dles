import { accent } from "$lib/js/accent"
export const wordsThemes = [
  "Wordle-likes",
  "Multi-Board",
  "Anagrams",
  "Boggle-likes",
  "Clues",
  "Crosswords",
  "Cryptics",
  "Decoding",
  "Grouping",
  "Linguistics",
  "Letter Reveal",
  "Scrabble-likes",
  "Semantics",
  "Rearranging",
  "Word Ladders",
  "Word Chains",
  "Word Searches",
]

export const themeDescriptions = {
  "Wordle-likes": "Progressively learn about each letter on the board.",
  "Multi-Board": "Each guess gets shared across multiple boards.",
  Anagrams: "Create words using the letters provided.",
  "Boggle-likes": "Find words by tracing between letters.",
  Clues: "Solve puzzles based on their clues.",
  Crosswords: "Solve crossword grids of any size.",
  Cryptics: "Solve cryptic clues from nonsensical phrases.",
  Decoding: "The answer is hidden behind a code.",
  Grouping: "Sort words into categories.",
  Linguistics: "Language and how it's used.",
  "Letter Reveal": "Guess letters to solve the puzzle, like Wheel of Fortune.",
  "Scrabble-likes": "Place letter tiles on a board to build words.",
  Semantics: "Solve based on the meaning of words.",
  "Rearranging": "Move letters or words into place.",
  "Word Ladders": "Transform one word into another, one step at a time.",
  "Word Chains": "Create a chain of compound words and phrases.",
  "Word Searches": "Find specific words in a grid of letters.",
}

export const themesByCategory = {
  Words: wordsThemes,
}

const WORDS_HUE = 336
const SPREAD_BELOW = 55
const SPREAD_ABOVE = 30

export function themeColor(theme, themes = wordsThemes) {
  const index = themes.indexOf(theme)
  if (index === -1) return accent(0, 0, 49)
  const t = index / Math.max(themes.length - 1, 1)
  const offset = -SPREAD_BELOW + t * (SPREAD_BELOW + SPREAD_ABOVE)
  const hue = (WORDS_HUE + offset + 360) % 360
  return accent(hue.toFixed(0), 90, 50)
}

export const UNTHEMED_SECTION = "Other"
export const UNTHEMED_DESCRIPTION =
  "Games without a subcategory."

export function groupByTheme(dles, themes = wordsThemes) {
  const groups = []

  for (const theme of themes) {
    const members = dles.filter((dle) => (dle.themes || []).includes(theme))
    if (members.length) {
      groups.push({ theme, dles: members, description: themeDescriptions[theme] })
    }
  }

  const untyped = dles.filter((dle) => !(dle.themes || []).length)
  if (untyped.length) {
    groups.push({
      theme: UNTHEMED_SECTION,
      dles: untyped,
      untyped: true,
      description: UNTHEMED_DESCRIPTION,
    })
  }

  return groups
}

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
  // Math/Logic
  "Arithmetic",
  "Deduction",
  "Sudoku",
  "Grid Logic",
  "Sum Puzzles",
  "Number Guessing",
  "Queens/Stars",
  "Dominoes/Dice",
  "Paths",
  "Quick Math",
  "Minesweeper",
  "Nonograms",
  // Estimation
  "Perception",
  "Counting",
  "Timing",
  // Shapes/Patterns
  "Paths/Loops",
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
        b[1].length - a[1].length ||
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
//   "split"  - a "Topics" row and a "How you play" row (the default)
export const themeLayouts = {
  Words: { show: "all" },
  Trivia: { show: "all" },
  Arcade: { show: "all" },
  Colors: { show: "all" },
  Estimation: { show: "all" },
  "Math/Logic": { show: "all" },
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
  const curated = themesByCategory[category] ?? null
  const layout = themeLayouts[category] ?? { show: "split" }
  const groups = curated
    ? groupByTheme(dles, curated).map((group) => ({
      ...group,
      other: Boolean(group.untyped),
    }))
    : groupByTagged(dles, {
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
      id: "how-you-play",
      label: "How you play",
      groups: tagged.filter((g) => mechanicThemes.has(g.theme)),
    },
  ].filter((row) => row.groups.length)
  const other = groups.find((g) => g.other)
  if (other && rows.length) rows.at(-1).groups.push(other)
  return { groups, rows }
}
