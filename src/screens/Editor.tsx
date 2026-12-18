import { useState } from "react"
import { getGame, saveGame } from "../api/storage"
import { newId } from "../lib/id"
import {
  MAX_CATEGORIES,
  MAX_CLUES,
  MAX_DAILY_DOUBLES,
  MIN_CATEGORIES,
  MIN_CLUES,
  countDailyDoubles,
} from "../lib/rules"
import type { Category, Clue, FinalJeopardy, Game } from "../types"
import { CategoryColumn } from "../components/studio/CategoryColumn"
import { FinalPanel } from "../components/studio/FinalPanel"
import "../styles/studio.css"

function withCategory(
  game: Game,
  categoryId: string,
  update: (category: Category) => Category,
): Game {
  return {
    ...game,
    categories: game.categories.map((category) =>
      category.id === categoryId ? update(category) : category,
    ),
  }
}

function withClue(
  game: Game,
  categoryId: string,
  clueId: string,
  update: (clue: Clue) => Clue,
): Game {
  return withCategory(game, categoryId, (category) => ({
    ...category,
    clues: category.clues.map((clue) => (clue.id === clueId ? update(clue) : clue)),
  }))
}

function prepareGame(game: Game): Game | string {
  if (game.categories.length < MIN_CATEGORIES || game.categories.length > MAX_CATEGORIES) {
    return `A board needs ${MIN_CATEGORIES} to ${MAX_CATEGORIES} categories.`
  }
  for (const category of game.categories) {
    if (category.clues.length < MIN_CLUES || category.clues.length > MAX_CLUES) {
      return `Each category needs ${MIN_CLUES} to ${MAX_CLUES} clues.`
    }
    for (const clue of category.clues) {
      if (!Number.isInteger(clue.value) || clue.value < 0) {
        return "Clue values have to be whole dollar amounts."
      }
    }
  }
  if (countDailyDoubles(game) > MAX_DAILY_DOUBLES) {
    return "Only two daily doubles."
  }
  const title = game.title.trim() || "Untitled Board"
  const finalJeopardy: FinalJeopardy | null = game.finalJeopardy
    ? {
        category: game.finalJeopardy.category,
        clue: game.finalJeopardy.clue,
        response: game.finalJeopardy.response,
      }
    : null
  return {
    id: game.id,
    title,
    createdAt: game.createdAt,
    updatedAt: game.updatedAt,
    finalJeopardy,
    categories: game.categories.map((category) => ({
      id: category.id,
      name: category.name,
      clues: category.clues.map((clue) => ({
        id: clue.id,
        value: clue.value,
        clue: clue.clue,
        response: clue.response,
        dailyDouble: clue.dailyDouble,
      })),
    })),
  }
}

export function Editor(props: { gameId: string; onBack: () => void }) {
  const [draft, setDraft] = useState<Game | null>(() => {
    const found = getGame(props.gameId)
    return found ? structuredClone(found) : null
  })
  const [error, setError] = useState("")
  const [saved, setSaved] = useState(false)

  function edit(recipe: (game: Game) => Game) {
    setDraft((current) => (current ? recipe(current) : current))
    setSaved(false)
    setError("")
  }

  function saveDraft(): boolean {
    if (!draft) return false
    const prepared = prepareGame(draft)
    if (typeof prepared === "string") {
      setError(prepared)
      return false
    }
    try {
      const stored = saveGame(prepared)
      setDraft(structuredClone(stored))
      setSaved(true)
      setError("")
      return true
    } catch {
      setSaved(false)
      setError("COULD NOT SAVE THIS BOARD.")
      return false
    }
  }

  function leave() {
    if (!saveDraft()) return
    props.onBack()
  }

  function toggleDailyDouble(categoryId: string, clueId: string) {
    if (!draft) return
    const clue = draft.categories
      .find((category) => category.id === categoryId)
      ?.clues.find((item) => item.id === clueId)
    if (!clue) return
    if (!clue.dailyDouble && countDailyDoubles(draft) >= MAX_DAILY_DOUBLES) {
      setError("Only two daily doubles.")
      return
    }
    edit((game) =>
      withClue(game, categoryId, clueId, (item) => ({
        ...item,
        dailyDouble: !item.dailyDouble,
      })),
    )
  }

  function addCategory() {
    if (!draft || draft.categories.length >= MAX_CATEGORIES) return
    const first = draft.categories[0]
    if (!first) return
    const category: Category = {
      id: newId(),
      name: "",
      clues: first.clues.map((clue) => ({
        id: newId(),
        value: clue.value,
        clue: "",
        response: "",
        dailyDouble: false,
      })),
    }
    edit((game) => {
      if (game.categories.length >= MAX_CATEGORIES) return game
      if (game.categories.some((item) => item.id === category.id)) return game
      return { ...game, categories: [...game.categories, category] }
    })
  }

  function addRow() {
    if (!draft || !draft.categories.every((category) => category.clues.length < MAX_CLUES)) return
    const added: Clue[] = draft.categories.map((category) => {
      const last = category.clues[category.clues.length - 1]
      return {
        id: newId(),
        value: last ? last.value + 200 : 200,
        clue: "",
        response: "",
        dailyDouble: false,
      }
    })
    edit((game) => ({
      ...game,
      categories: game.categories.map((category, index) => {
        const clue = added[index]
        if (!clue || category.clues.some((item) => item.id === clue.id)) return category
        return { ...category, clues: [...category.clues, clue] }
      }),
    }))
  }

  function dropRow() {
    if (!draft || !draft.categories.every((category) => category.clues.length > MIN_CLUES)) return
    edit((game) => ({
      ...game,
      categories: game.categories.map((category) => ({
        ...category,
        clues: category.clues.slice(0, -1),
      })),
    }))
  }

  if (!draft) {
    return (
      <div className="ed">
        <div className="ed-missing">
          <h1>THIS BOARD IS GONE.</h1>
          <button type="button" className="ghost" onClick={props.onBack}>
            BACK TO THE BOARD ROOM
          </button>
        </div>
      </div>
    )
  }

  const showAddCategory = draft.categories.length < MAX_CATEGORIES
  const showAddRow =
    draft.categories.length > 0 &&
    draft.categories.every((category) => category.clues.length < MAX_CLUES)
  const showDropRow =
    draft.categories.length > 0 &&
    draft.categories.every((category) => category.clues.length > MIN_CLUES)

  return (
    <div className="ed">
      <header className="ed-bar">
        <div className="ed-bar-row">
          <button type="button" className="ghost ed-bar-start" onClick={leave}>
            BOARD ROOM
          </button>
          <input
            className="ed-title"
            aria-label="Board title"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="UNTITLED BOARD"
            value={draft.title}
            onChange={(event) => {
              const title = event.target.value
              edit((game) => ({ ...game, title }))
            }}
          />
          <div className="ed-save">
            <span className="ed-saved" role="status">
              {saved ? "SAVED" : ""}
            </span>
            <button type="button" className="plaque" onClick={saveDraft}>
              SAVE
            </button>
          </div>
        </div>
        <p className="ed-alert" role="alert">
          {error}
        </p>
      </header>
      <div className="ed-scroll">
        <div className="ed-board" role="group" aria-label="Board">
          {draft.categories.map((category, index) => (
            <CategoryColumn
              key={category.id}
              category={category}
              index={index}
              canDrop={draft.categories.length > MIN_CATEGORIES}
              onName={(name) => {
                edit((game) => withCategory(game, category.id, (item) => ({ ...item, name })))
              }}
              onDrop={() => {
                edit((game) => {
                  if (game.categories.length <= MIN_CATEGORIES) return game
                  return {
                    ...game,
                    categories: game.categories.filter((item) => item.id !== category.id),
                  }
                })
              }}
              onValue={(clueId, value) => {
                edit((game) =>
                  withClue(game, category.id, clueId, (clue) => ({ ...clue, value })),
                )
              }}
              onClue={(clueId, text) => {
                edit((game) =>
                  withClue(game, category.id, clueId, (clue) => ({ ...clue, clue: text })),
                )
              }}
              onResponse={(clueId, text) => {
                edit((game) =>
                  withClue(game, category.id, clueId, (clue) => ({
                    ...clue,
                    response: text,
                  })),
                )
              }}
              onDailyDouble={(clueId) => toggleDailyDouble(category.id, clueId)}
            />
          ))}
        </div>
      </div>
      {showAddCategory || showAddRow || showDropRow ? (
        <div className="ed-tools">
          {showAddCategory ? (
            <button type="button" className="ghost" onClick={addCategory}>
              ADD CATEGORY
            </button>
          ) : null}
          {showAddRow ? (
            <button type="button" className="ghost" onClick={addRow}>
              ADD A ROW
            </button>
          ) : null}
          {showDropRow ? (
            <button type="button" className="ghost" onClick={dropRow}>
              DROP BOTTOM ROW
            </button>
          ) : null}
        </div>
      ) : null}
      <FinalPanel
        finalJeopardy={draft.finalJeopardy}
        onAdd={() => {
          edit((game) => ({
            ...game,
            finalJeopardy: game.finalJeopardy ?? { category: "", clue: "", response: "" },
          }))
        }}
        onRemove={() => {
          edit((game) => ({ ...game, finalJeopardy: null }))
        }}
        onCategory={(category) => {
          edit((game) => {
            if (!game.finalJeopardy) return game
            return { ...game, finalJeopardy: { ...game.finalJeopardy, category } }
          })
        }}
        onClue={(clue) => {
          edit((game) => {
            if (!game.finalJeopardy) return game
            return { ...game, finalJeopardy: { ...game.finalJeopardy, clue } }
          })
        }}
        onResponse={(response) => {
          edit((game) => {
            if (!game.finalJeopardy) return game
            return { ...game, finalJeopardy: { ...game.finalJeopardy, response } }
          })
        }}
      />
    </div>
  )
}
