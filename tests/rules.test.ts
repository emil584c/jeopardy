import { describe, expect, it } from "vitest"
import { sampleGame } from "../src/data/sample"
import {
  applyScore,
  canPlayFinal,
  countDailyDoubles,
  dailyDoubleWagerBounds,
  highestRemainingClueValue,
  isValidDailyDoubleWager,
  isValidFinalWager,
} from "../src/lib/rules"
import type { Game } from "../src/types"

function board(): Game {
  return {
    id: "g",
    title: "Numbers",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    finalJeopardy: null,
    categories: [
      {
        id: "c",
        name: "Values",
        clues: [
          { id: "low", value: 200, clue: "Low", response: "200", dailyDouble: false },
          { id: "mid", value: 400, clue: "Mid", response: "400", dailyDouble: false },
          { id: "high", value: 1000, clue: "High", response: "1000", dailyDouble: true },
        ],
      },
    ],
  }
}

describe("dailyDoubleWagerBounds", () => {
  it("uses the score when it is at least the highest clue", () => {
    expect(dailyDoubleWagerBounds(2000, 1000)).toEqual({ min: 5, max: 2000 })
    expect(dailyDoubleWagerBounds(1000, 1000)).toEqual({ min: 5, max: 1000 })
  })

  it("uses the highest clue when the score is lower, zero, or negative", () => {
    expect(dailyDoubleWagerBounds(400, 1000)).toEqual({ min: 5, max: 1000 })
    expect(dailyDoubleWagerBounds(0, 1000)).toEqual({ min: 5, max: 1000 })
    expect(dailyDoubleWagerBounds(-200, 1000)).toEqual({ min: 5, max: 1000 })
  })

  it("shrinks the minimum when the maximum is under 5", () => {
    expect(dailyDoubleWagerBounds(0, 0)).toEqual({ min: 0, max: 0 })
    expect(dailyDoubleWagerBounds(4, 4)).toEqual({ min: 4, max: 4 })
  })
})

describe("isValidDailyDoubleWager", () => {
  it("accepts integers inside the bounds and rejects the rest", () => {
    expect(isValidDailyDoubleWager(4, 400, 1000)).toBe(false)
    expect(isValidDailyDoubleWager(1001, 400, 1000)).toBe(false)
    expect(isValidDailyDoubleWager(5, 400, 1000)).toBe(true)
    expect(isValidDailyDoubleWager(1000, 400, 1000)).toBe(true)
    expect(isValidDailyDoubleWager(5.5, 400, 1000)).toBe(false)
    expect(isValidDailyDoubleWager(2000, 2000, 1000)).toBe(true)
    expect(isValidDailyDoubleWager(2001, 2000, 1000)).toBe(false)
  })
})

describe("applyScore", () => {
  it("adds a correct amount and subtracts a miss", () => {
    expect(applyScore(1000, 200, true)).toBe(1200)
    expect(applyScore(1000, 200, false)).toBe(800)
    expect(applyScore(100, 400, false)).toBe(-300)
  })
})

describe("canPlayFinal", () => {
  it("allows only a positive score", () => {
    expect(canPlayFinal(1)).toBe(true)
    expect(canPlayFinal(0)).toBe(false)
    expect(canPlayFinal(-50)).toBe(false)
  })
})

describe("isValidFinalWager", () => {
  it("allows only zero when the score is not positive", () => {
    expect(isValidFinalWager(0, 0)).toBe(true)
    expect(isValidFinalWager(1, 0)).toBe(false)
    expect(isValidFinalWager(0, -200)).toBe(true)
    expect(isValidFinalWager(10, -200)).toBe(false)
  })

  it("allows integers from zero through the score", () => {
    expect(isValidFinalWager(0, 500)).toBe(true)
    expect(isValidFinalWager(500, 500)).toBe(true)
    expect(isValidFinalWager(501, 500)).toBe(false)
    expect(isValidFinalWager(1.5, 500)).toBe(false)
  })
})

describe("highestRemainingClueValue", () => {
  it("ignores played clue ids", () => {
    const game = board()
    expect(highestRemainingClueValue(game, [])).toBe(1000)
    expect(highestRemainingClueValue(game, ["low"])).toBe(1000)
    expect(highestRemainingClueValue(game, ["high"])).toBe(400)
    expect(highestRemainingClueValue(game, ["low", "mid", "high"])).toBe(0)
    expect(highestRemainingClueValue(game, ["missing"])).toBe(1000)
  })
})

describe("countDailyDoubles", () => {
  it("counts flags on the sample board", () => {
    const game = sampleGame()
    expect(countDailyDoubles(game)).toBe(1)
    expect(game.categories[2]?.clues.find((clue) => clue.value === 800)?.dailyDouble).toBe(true)
    expect(countDailyDoubles(board())).toBe(1)
  })
})
