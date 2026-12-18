import type { Game } from "../types"

export const MAX_DAILY_DOUBLES = 2
export const MIN_CATEGORIES = 3
export const MAX_CATEGORIES = 6
export const MIN_CLUES = 3
export const MAX_CLUES = 5

export function countDailyDoubles(game: Game): number {
  let count = 0
  for (const category of game.categories) {
    for (const clue of category.clues) {
      if (clue.dailyDouble) count += 1
    }
  }
  return count
}

export function highestRemainingClueValue(
  game: Game,
  playedClueIds: readonly string[],
): number {
  const played = new Set(playedClueIds)
  let highest: number | null = null
  for (const category of game.categories) {
    for (const clue of category.clues) {
      if (played.has(clue.id)) continue
      if (highest === null || clue.value > highest) highest = clue.value
    }
  }
  return highest ?? 0
}

export function dailyDoubleWagerBounds(
  score: number,
  highestClueValue: number,
): { min: number; max: number } {
  const max = score >= highestClueValue ? score : highestClueValue
  const min = max < 5 ? max : 5
  return { min, max }
}

export function isValidDailyDoubleWager(
  wager: number,
  score: number,
  highestClueValue: number,
): boolean {
  if (!Number.isInteger(wager)) return false
  const { min, max } = dailyDoubleWagerBounds(score, highestClueValue)
  return wager >= min && wager <= max
}

export function applyScore(score: number, amount: number, correct: boolean): number {
  return correct ? score + amount : score - amount
}

export function canPlayFinal(score: number): boolean {
  return score > 0
}

export function isValidFinalWager(wager: number, score: number): boolean {
  if (!Number.isInteger(wager)) return false
  if (score <= 0) return wager === 0
  return wager >= 0 && wager <= score
}
