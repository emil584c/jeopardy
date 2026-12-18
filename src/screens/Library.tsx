import { useRef, useState, type ChangeEvent } from "react"
import {
  StorageError,
  createBlankGame,
  deleteGame,
  duplicateGame,
  exportGame,
  exportLibrary,
  importGame,
  importLibrary,
  listGames,
  saveGame,
} from "../api/storage"
import type { Game } from "../types"
import "../styles/studio.css"

function download(filename: string, contents: string) {
  const blob = new Blob([contents], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function peekFormat(value: unknown): unknown {
  if (typeof value !== "object" || value === null) return undefined
  if (!("format" in value)) return undefined
  return value.format
}

function boardFilename(title: string): string {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return `${slug || "board"}.json`
}

function categoryLine(count: number): string {
  return `${count} ${count === 1 ? "category" : "categories"}`
}

function formatBoardDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function boardLabel(title: string): string {
  const trimmed = title.trim()
  return trimmed || "UNTITLED BOARD"
}

export function Library(props: {
  onEdit: (gameId: string) => void
  onPlay: (gameId: string) => void
}) {
  const [games, setGames] = useState<Game[]>(() => listGames())
  const [message, setMessage] = useState("")
  const fileRef = useRef<HTMLInputElement>(null)

  function refresh() {
    setGames(listGames())
  }

  function onNewBoard() {
    try {
      const saved = saveGame(createBlankGame())
      props.onEdit(saved.id)
    } catch {
      setMessage("COULD NOT CREATE A BOARD.")
    }
  }

  function onChooseFile() {
    fileRef.current?.click()
  }

  function onExportAll() {
    if (games.length === 0) {
      setMessage("NO BOARDS TO EXPORT.")
      return
    }
    try {
      download("jeopardy-library.json", exportLibrary())
      setMessage("")
    } catch (error) {
      setMessage(error instanceof StorageError ? error.message : "COULD NOT EXPORT THE LIBRARY.")
    }
  }

  async function onImportChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ""
    if (!file) return
    try {
      const text = await file.text()
      let parsed: unknown
      try {
        parsed = JSON.parse(text)
      } catch {
        setMessage("INVALID JSON")
        return
      }
      const format = peekFormat(parsed)
      if (format === "jeopardy-library") importLibrary(text)
      else if (format === "jeopardy-board") importGame(text)
      else throw new StorageError("Not a Jeopardy file")
      refresh()
      setMessage("")
    } catch (error) {
      refresh()
      setMessage(error instanceof StorageError ? error.message : "COULD NOT IMPORT THAT FILE.")
    }
  }

  function onCopy(gameId: string) {
    try {
      duplicateGame(gameId)
      refresh()
      setMessage("")
    } catch (error) {
      setMessage(error instanceof StorageError ? error.message : "COULD NOT COPY THAT BOARD.")
    }
  }

  function onExport(game: Game) {
    try {
      download(boardFilename(game.title), exportGame(game.id))
      setMessage("")
    } catch (error) {
      setMessage(error instanceof StorageError ? error.message : "COULD NOT EXPORT THAT BOARD.")
    }
  }

  function onDelete(game: Game) {
    const label = boardLabel(game.title)
    if (!window.confirm(`Delete ${label}?`)) return
    deleteGame(game.id)
    refresh()
    setMessage("")
  }

  return (
    <div className="lib">
      <main className="lib-column">
        <header className="lib-head">
          <p className="lib-kicker">BOARD ROOM</p>
          <h1 className="lib-title">JEOPARDY!</h1>
          <p className="lib-tag">BUILD IT. PLAY IT. KEEP IT.</p>
          <div className="lib-rule" aria-hidden="true" />
        </header>
        <div className="lib-actions">
          <button type="button" className="plaque" onClick={onNewBoard}>
            NEW BOARD
          </button>
          <button type="button" className="ghost" onClick={onChooseFile}>
            IMPORT
          </button>
          <button type="button" className="ghost" onClick={onExportAll}>
            EXPORT ALL
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(event) => {
              void onImportChange(event)
            }}
          />
        </div>
        <p className="lib-message" role="alert">
          {message}
        </p>
        <div className="lib-list">
          {games.length === 0 ? (
            <p className="lib-empty">NO BOARDS IN THE ROOM</p>
          ) : (
            games.map((game) => {
              const label = boardLabel(game.title)
              return (
                <article key={game.id} className="lib-slab">
                  <div className="lib-slab-copy">
                    <h2 className="lib-name">{label}</h2>
                    <p className="lib-meta">
                      <span>{categoryLine(game.categories.length)}</span>
                      <span aria-hidden="true"> · </span>
                      <time dateTime={game.updatedAt}>{formatBoardDate(game.updatedAt)}</time>
                    </p>
                  </div>
                  <div className="lib-slab-actions">
                    <button
                      type="button"
                      className="plaque"
                      aria-label={`Play ${label}`}
                      onClick={() => props.onPlay(game.id)}
                    >
                      PLAY
                    </button>
                    <button
                      type="button"
                      className="plaque"
                      aria-label={`Edit ${label}`}
                      onClick={() => props.onEdit(game.id)}
                    >
                      EDIT
                    </button>
                    <button
                      type="button"
                      className="ghost"
                      aria-label={`Copy ${label}`}
                      onClick={() => onCopy(game.id)}
                    >
                      COPY
                    </button>
                    <button
                      type="button"
                      className="ghost"
                      aria-label={`Export ${label}`}
                      onClick={() => onExport(game)}
                    >
                      EXPORT
                    </button>
                    <button
                      type="button"
                      className="ghost"
                      aria-label={`Delete ${label}`}
                      onClick={() => onDelete(game)}
                    >
                      DELETE
                    </button>
                  </div>
                </article>
              )
            })
          )}
        </div>
      </main>
    </div>
  )
}
