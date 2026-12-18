import { beforeEach, describe, expect, it } from "vitest"
import {
  StorageError,
  clearSession,
  createBlankGame,
  deleteGame,
  duplicateGame,
  exportGame,
  getGame,
  getSession,
  importGame,
  importLibrary,
  listGames,
  saveGame,
  saveSession,
} from "../src/api/storage"
import type { Session } from "../src/types"

type RawClue = {
  value: number
  clue: string
  response: string
  dailyDouble: boolean
}

type RawCategory = {
  name: string
  clues: RawClue[]
}

type RawGame = {
  title: string
  categories: RawCategory[]
  finalJeopardy: null
}

function category(name: string, dailyDoubleValues: number[] = []): RawCategory {
  return {
    name,
    clues: [200, 400, 600].map((value) => ({
      value,
      clue: `${name} ${value}`,
      response: `Answer ${value}`,
      dailyDouble: dailyDoubleValues.includes(value),
    })),
  }
}

function rawGame(title = "Quiz"): RawGame {
  return {
    title,
    categories: [category("One"), category("Two"), category("Three")],
    finalJeopardy: null,
  }
}

function boardFile(game: unknown): string {
  return JSON.stringify({ format: "jeopardy-board", version: 1, game })
}

describe("storage", () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it("saves, lists, and gets a game", () => {
    const game = createBlankGame()
    game.title = "Hello"
    const createdAt = game.createdAt
    const saved = saveGame(game)
    expect(saved.id).toBe(game.id)
    expect(saved.title).toBe("Hello")
    expect(saved.createdAt).toBe(createdAt)
    expect(getGame(saved.id)?.title).toBe("Hello")

    game.title = "Hello again"
    const updated = saveGame(game)
    expect(updated.createdAt).toBe(createdAt)
    expect(listGames()).toHaveLength(1)
    expect(listGames()[0]?.title).toBe("Hello again")

    localStorage.setItem(
      "jeopardy.games.v1",
      JSON.stringify([
        {
          id: "old",
          title: "Old",
          createdAt: "2020-01-01T00:00:00.000Z",
          updatedAt: "2020-01-01T00:00:00.000Z",
          categories: [],
          finalJeopardy: null,
        },
        {
          id: "new",
          title: "New",
          createdAt: "2024-01-01T00:00:00.000Z",
          updatedAt: "2024-01-01T00:00:00.000Z",
          categories: [],
          finalJeopardy: null,
        },
      ]),
    )
    expect(listGames().map((item) => item.id)).toEqual(["new", "old"])
  })

  it("deletes the game and its session", () => {
    const saved = saveGame(createBlankGame())
    saveSession({
      gameId: saved.id,
      contestants: [{ id: "p1", name: "Ada", score: 200 }],
      playedClueIds: [],
      phase: "board",
    })
    deleteGame(saved.id)
    expect(getGame(saved.id)).toBeNull()
    expect(getSession(saved.id)).toBeNull()
    expect(listGames()).toEqual([])
  })

  it("duplicates with a new id and a Copy of title", () => {
    const game = createBlankGame()
    game.title = "World Desk"
    const saved = saveGame(game)
    const copy = duplicateGame(saved.id)
    expect(copy.id).not.toBe(saved.id)
    expect(copy.title).toBe("Copy of World Desk")
    expect(copy.categories[0]?.id).toBe(saved.categories[0]?.id)
    expect(copy.categories[0]?.clues[0]?.id).toBe(saved.categories[0]?.clues[0]?.id)
    expect(getGame(saved.id)?.title).toBe("World Desk")
    expect(listGames()).toHaveLength(2)
  })

  it("imports an exported board as a second game", () => {
    const game = createBlankGame()
    const firstClue = game.categories[0]?.clues[0]
    if (!firstClue) throw new Error("Expected a clue")
    firstClue.clue = "Capital of Denmark"
    const saved = saveGame(game)
    const json = exportGame(saved.id)
    expect(json).toContain('\n  "format": "jeopardy-board"')
    const imported = importGame(json)
    expect(imported.id).not.toBe(saved.id)
    expect(imported.categories[0]?.clues[0]?.clue).toBe("Capital of Denmark")
    expect(listGames()).toHaveLength(2)
  })

  it("rejects invalid board files", () => {
    expect(() => importGame("{}")).toThrow(StorageError)
    expect(() =>
      importGame(JSON.stringify({ format: "jeopardy-library", version: 1, games: [] })),
    ).toThrow(StorageError)

    const twoCategories = rawGame()
    twoCategories.categories = twoCategories.categories.slice(0, 2)
    expect(() => importGame(boardFile(twoCategories))).toThrow(StorageError)

    const threeDailyDoubles = rawGame()
    threeDailyDoubles.categories = [
      category("One", [200]),
      category("Two", [200]),
      category("Three", [200]),
    ]
    expect(() => importGame(boardFile(threeDailyDoubles))).toThrow(StorageError)
    expect(listGames()).toEqual([])
  })

  it("imports a library as new games", () => {
    const saved = importLibrary(
      JSON.stringify({
        format: "jeopardy-library",
        version: 1,
        games: [rawGame("Alpha"), rawGame("Beta")],
      }),
    )
    expect(saved).toHaveLength(2)
    expect(saved[0]?.id).not.toBe(saved[1]?.id)
    expect(saved.map((game) => game.title).sort()).toEqual(["Alpha", "Beta"])
    expect(listGames()).toHaveLength(2)

    expect(() =>
      importLibrary(
        JSON.stringify({
          format: "jeopardy-library",
          version: 1,
          games: [rawGame("Kept"), { title: "Broken" }],
        }),
      ),
    ).toThrow(StorageError)
    expect(listGames().map((game) => game.title).sort()).toEqual(["Alpha", "Beta"])
  })

  it("treats corrupt storage as an empty library", () => {
    localStorage.setItem("jeopardy.games.v1", "{not json")
    expect(listGames()).toEqual([])
  })

  it("saves, gets, and clears a session", () => {
    const session: Session = {
      gameId: "game-1",
      contestants: [{ id: "p1", name: "Ada", score: 400 }],
      playedClueIds: ["c1"],
      phase: "board",
    }
    saveSession(session)
    expect(getSession("game-1")).toEqual(session)
    clearSession("game-1")
    expect(getSession("game-1")).toBeNull()
  })
})
