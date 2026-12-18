import { useState } from "react"
import { newId } from "../../lib/id"
import type { Contestant } from "../../types"

type DraftContestant = {
  id: string
  name: string
}

const MAX_CONTESTANTS = 6

function openingRoster(): DraftContestant[] {
  return [
    { id: newId(), name: "Player 1" },
    { id: newId(), name: "Player 2" },
    { id: newId(), name: "Player 3" },
  ]
}

export function Setup(props: {
  onStart: (contestants: Contestant[]) => void
  onExit: () => void
}) {
  const [rows, setRows] = useState(() => openingRoster())
  const ready = rows.every((row) => row.name.trim() !== "")

  return (
    <div className="play">
      <div className="play-setup">
        <h1>CONTESTANTS</h1>
        <p className="play-setup-tag">ONE SCREEN. YOU KEEP SCORE.</p>
        <div className="play-setup-rows">
          {rows.map((row) => (
            <div key={row.id} className="play-setup-row">
              <input
                type="text"
                aria-label="Contestant name"
                autoComplete="off"
                value={row.name}
                onChange={(event) => {
                  const name = event.target.value
                  setRows((current) =>
                    current.map((item) => (item.id === row.id ? { ...item, name } : item)),
                  )
                }}
              />
              <button
                type="button"
                className="play-btn play-btn-ghost"
                disabled={rows.length <= 1}
                onClick={() => {
                  setRows((current) => {
                    if (current.length <= 1) return current
                    return current.filter((item) => item.id !== row.id)
                  })
                }}
              >
                REMOVE
              </button>
            </div>
          ))}
        </div>
        <div className="play-actions">
          <button
            type="button"
            className="play-btn play-btn-ghost"
            disabled={rows.length >= MAX_CONTESTANTS}
            onClick={() => {
              setRows((current) => {
                if (current.length >= MAX_CONTESTANTS) return current
                return [...current, { id: newId(), name: `Player ${current.length + 1}` }]
              })
            }}
          >
            ADD PLAYER
          </button>
          <button
            type="button"
            className="play-btn play-btn-gold"
            disabled={!ready}
            onClick={() => {
              if (!ready) return
              props.onStart(
                rows.map((row) => ({
                  id: row.id,
                  name: row.name.trim(),
                  score: 0,
                })),
              )
            }}
          >
            START THE GAME
          </button>
          <button type="button" className="play-btn play-btn-ghost" onClick={props.onExit}>
            BOARD ROOM
          </button>
        </div>
      </div>
    </div>
  )
}
