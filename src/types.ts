export type Clue = {
  id: string
  value: number
  clue: string
  response: string
  dailyDouble: boolean
}

export type Category = {
  id: string
  name: string
  clues: Clue[]
}

export type FinalJeopardy = {
  category: string
  clue: string
  response: string
}

export type Game = {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  categories: Category[]
  finalJeopardy: FinalJeopardy | null
}

export type Contestant = {
  id: string
  name: string
  score: number
}

export type SessionPhase = "board" | "final" | "done"

export type FinalStep = "category" | "wagers" | "clue" | "judge"

export type Session = {
  gameId: string
  contestants: Contestant[]
  playedClueIds: string[]
  phase: SessionPhase
  /** Clue on screen during the board phase. Absent while the grid is showing. */
  openClueId?: string
  /** Contestants already marked wrong on the open clue. */
  lockoutIds?: string[]
  /** True once the host has revealed the response. */
  clueRevealed?: boolean
  /** Contestant who found the Daily Double, once the wager is locked. */
  dailyDoubleContestantId?: string
  /** Locked Daily Double wager. */
  dailyDoubleWager?: number
  finalStep?: FinalStep
  /** Locked Final Jeopardy wagers, keyed by contestant id. */
  finalWagers?: Record<string, number>
  /** Contestants whose Final Jeopardy result has been applied. */
  finalResolvedIds?: string[]
}

export type BoardFile = {
  format: "jeopardy-board"
  version: 1
  game: Game
}

export type LibraryFile = {
  format: "jeopardy-library"
  version: 1
  games: Game[]
}

export type View =
  | { name: "library" }
  | { name: "editor"; gameId: string }
  | { name: "play"; gameId: string }
