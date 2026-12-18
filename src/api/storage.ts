import { newId } from "../lib/id"
import {
  MAX_CATEGORIES,
  MAX_CLUES,
  MAX_DAILY_DOUBLES,
  MIN_CATEGORIES,
  MIN_CLUES,
  countDailyDoubles,
} from "../lib/rules"
import type {
  BoardFile,
  Category,
  Clue,
  FinalJeopardy,
  Game,
  LibraryFile,
  Session,
} from "../types"

const GAMES_KEY = "jeopardy.games.v1"

function sessionKey(gameId: string): string {
  return `jeopardy.session.${gameId}`
}

export class StorageError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "StorageError"
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function parseJson(json: string): unknown {
  try {
    return JSON.parse(json) as unknown
  } catch {
    throw new StorageError("Invalid JSON")
  }
}

function takeId(value: unknown, used: Set<string>, duplicateMessage: string): string {
  if (typeof value === "string" && value.length > 0) {
    if (used.has(value)) throw new StorageError(duplicateMessage)
    used.add(value)
    return value
  }
  let id = newId()
  while (used.has(id)) id = newId()
  used.add(id)
  return id
}

function parseClue(data: unknown, clueIds: Set<string>): Clue {
  if (!isRecord(data)) throw new StorageError("Clue must be an object")
  if (typeof data.clue !== "string") throw new StorageError("Clue text must be text")
  if (typeof data.response !== "string") throw new StorageError("Response must be text")
  if (typeof data.value !== "number" || !Number.isInteger(data.value) || data.value < 0) {
    throw new StorageError("Clue value must be a whole number zero or greater")
  }
  if (typeof data.dailyDouble !== "boolean") {
    throw new StorageError("Daily double must be true or false")
  }
  return {
    id: takeId(data.id, clueIds, "Clue ids must be unique"),
    value: data.value,
    clue: data.clue,
    response: data.response,
    dailyDouble: data.dailyDouble,
  }
}

function parseCategory(
  data: unknown,
  categoryIds: Set<string>,
  clueIds: Set<string>,
): Category {
  if (!isRecord(data)) throw new StorageError("Category must be an object")
  if (typeof data.name !== "string") throw new StorageError("Category name must be text")
  if (
    !Array.isArray(data.clues) ||
    data.clues.length < MIN_CLUES ||
    data.clues.length > MAX_CLUES
  ) {
    throw new StorageError("A category needs 3 to 5 clues")
  }
  return {
    id: takeId(data.id, categoryIds, "Category ids must be unique"),
    name: data.name,
    clues: data.clues.map((clue) => parseClue(clue, clueIds)),
  }
}

function parseFinalJeopardy(value: unknown): FinalJeopardy | null {
  if (value === null || value === undefined) return null
  if (
    !isRecord(value) ||
    typeof value.category !== "string" ||
    typeof value.clue !== "string" ||
    typeof value.response !== "string"
  ) {
    throw new StorageError(
      "Final Jeopardy must be empty or have text category, clue, and response",
    )
  }
  return {
    category: value.category,
    clue: value.clue,
    response: value.response,
  }
}

function parseGame(data: unknown): Game {
  if (!isRecord(data)) throw new StorageError("Game must be an object")
  if (typeof data.title !== "string") throw new StorageError("Title must be text")
  if (
    !Array.isArray(data.categories) ||
    data.categories.length < MIN_CATEGORIES ||
    data.categories.length > MAX_CATEGORIES
  ) {
    throw new StorageError("A game needs 3 to 6 categories")
  }

  const categoryIds = new Set<string>()
  const clueIds = new Set<string>()
  const categories = data.categories.map((category) =>
    parseCategory(category, categoryIds, clueIds),
  )
  const now = new Date().toISOString()
  const game: Game = {
    id: newId(),
    title: data.title,
    createdAt: typeof data.createdAt === "string" && data.createdAt.length > 0 ? data.createdAt : now,
    updatedAt: now,
    categories,
    finalJeopardy: parseFinalJeopardy(data.finalJeopardy),
  }
  if (countDailyDoubles(game) > MAX_DAILY_DOUBLES) {
    throw new StorageError("A game can have at most 2 daily doubles")
  }
  return game
}

function parseBoard(data: unknown): Game {
  if (!isRecord(data) || data.format !== "jeopardy-board") {
    throw new StorageError("Not a Jeopardy board file")
  }
  if (data.version !== 1) throw new StorageError("Unsupported board version")
  return parseGame(data.game)
}

function parseLibrary(data: unknown): Game[] {
  if (!isRecord(data) || data.format !== "jeopardy-library") {
    throw new StorageError("Not a Jeopardy library file")
  }
  if (data.version !== 1) throw new StorageError("Unsupported library version")
  if (!Array.isArray(data.games)) throw new StorageError("Library must include a list of games")
  return data.games.map((game) => parseGame(game))
}

function isStoredGame(value: unknown): value is Game {
  if (!isRecord(value)) return false
  if (typeof value.id !== "string") return false
  if (typeof value.title !== "string") return false
  if (typeof value.createdAt !== "string") return false
  if (typeof value.updatedAt !== "string") return false
  if (!Array.isArray(value.categories)) return false
  if (!(value.finalJeopardy === null || isRecord(value.finalJeopardy))) return false
  return true
}

function readGames(): Game[] {
  try {
    const raw = localStorage.getItem(GAMES_KEY)
    if (raw === null) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const games: Game[] = []
    for (const item of parsed) {
      if (!isStoredGame(item)) return []
      games.push(item)
    }
    return games
  } catch {
    return []
  }
}

function writeGames(games: Game[]): void {
  localStorage.setItem(GAMES_KEY, JSON.stringify(games))
}

function isSession(value: unknown): value is Session {
  if (!isRecord(value)) return false
  if (typeof value.gameId !== "string") return false
  if (!Array.isArray(value.contestants)) return false
  if (
    !Array.isArray(value.playedClueIds) ||
    value.playedClueIds.some((id) => typeof id !== "string")
  ) {
    return false
  }
  if (value.phase !== "board" && value.phase !== "final" && value.phase !== "done") return false
  return true
}

export function listGames(): Game[] {
  return readGames().sort((a, b) => {
    if (a.updatedAt === b.updatedAt) return 0
    return a.updatedAt < b.updatedAt ? 1 : -1
  })
}

export function getGame(id: string): Game | null {
  return readGames().find((game) => game.id === id) ?? null
}

export function saveGame(game: Game): Game {
  const games = readGames()
  const index = games.findIndex((item) => item.id === game.id)
  const existing = index === -1 ? undefined : games[index]
  const saved: Game = {
    id: game.id,
    title: game.title,
    createdAt: existing?.createdAt ?? game.createdAt,
    updatedAt: new Date().toISOString(),
    categories: game.categories,
    finalJeopardy: game.finalJeopardy,
  }
  if (index === -1) games.push(saved)
  else games[index] = saved
  writeGames(games)
  return saved
}

export function deleteGame(id: string): void {
  writeGames(readGames().filter((game) => game.id !== id))
  clearSession(id)
}

export function duplicateGame(id: string): Game {
  const original = getGame(id)
  if (!original) throw new StorageError("Game not found")
  const copy = structuredClone(original)
  copy.id = newId()
  const prefix = "Copy of "
  if (!copy.title.startsWith(prefix)) copy.title = `${prefix}${copy.title}`
  const now = new Date().toISOString()
  copy.createdAt = now
  copy.updatedAt = now
  return saveGame(copy)
}

export function createBlankGame(): Game {
  const now = new Date().toISOString()
  const values = [200, 400, 600, 800, 1000]
  return {
    id: newId(),
    title: "",
    createdAt: now,
    updatedAt: now,
    finalJeopardy: null,
    categories: Array.from({ length: 6 }, () => ({
      id: newId(),
      name: "",
      clues: values.map((value) => ({
        id: newId(),
        value,
        clue: "",
        response: "",
        dailyDouble: false,
      })),
    })),
  }
}

export function exportGame(id: string): string {
  const game = getGame(id)
  if (!game) throw new StorageError("Game not found")
  const file: BoardFile = {
    format: "jeopardy-board",
    version: 1,
    game,
  }
  return JSON.stringify(file, null, 2)
}

export function importGame(json: string): Game {
  return saveGame(parseBoard(parseJson(json)))
}

export function exportLibrary(): string {
  const file: LibraryFile = {
    format: "jeopardy-library",
    version: 1,
    games: listGames(),
  }
  return JSON.stringify(file, null, 2)
}

export function importLibrary(json: string): Game[] {
  const games = parseLibrary(parseJson(json))
  return games.map((game) => saveGame(game))
}

export function getSession(gameId: string): Session | null {
  try {
    const raw = localStorage.getItem(sessionKey(gameId))
    if (raw === null) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isSession(parsed)) return null
    return parsed
  } catch {
    return null
  }
}

export function saveSession(session: Session): void {
  localStorage.setItem(sessionKey(session.gameId), JSON.stringify(session))
}

export function clearSession(gameId: string): void {
  localStorage.removeItem(sessionKey(gameId))
}
