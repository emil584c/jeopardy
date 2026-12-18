import { dollars } from "../../lib/format"
import type { Game, Session } from "../../types"

function usableFinal(game: Game): boolean {
  const finalJeopardy = game.finalJeopardy
  if (finalJeopardy === null) return false
  return (
    finalJeopardy.category.trim() !== "" ||
    finalJeopardy.clue.trim() !== "" ||
    finalJeopardy.response.trim() !== ""
  )
}

function boardIsClear(game: Game, playedClueIds: readonly string[]): boolean {
  const played = new Set(playedClueIds)
  return game.categories.every((category) => category.clues.every((clue) => played.has(clue.id)))
}

function keptBoard(session: Session, phase: Session["phase"], finalStep?: Session["finalStep"]): Session {
  const next: Session = {
    gameId: session.gameId,
    contestants: session.contestants,
    playedClueIds: session.playedClueIds,
    phase,
  }
  if (finalStep !== undefined) next.finalStep = finalStep
  return next
}

export function Board(props: {
  game: Game
  session: Session
  onCommit: (next: Session) => void
  onExit: () => void
  onStartOver: () => void
}) {
  const { game, session } = props
  const clueRows = game.categories.reduce(
    (count, category) => Math.max(count, category.clues.length),
    0,
  )
  const columnCount = Math.max(game.categories.length, 1)
  const showFinal = usableFinal(game)
  const clear = boardIsClear(game, session.playedClueIds)
  const played = new Set(session.playedClueIds)

  return (
    <div className="play-board">
      <div className="play-strip">
        <button type="button" className="play-btn play-btn-ghost" onClick={props.onExit}>
          BOARD ROOM
        </button>
        <div className="play-strip-actions">
          {showFinal ? (
            <button
              type="button"
              className="play-btn play-btn-gold"
              onClick={() => props.onCommit(keptBoard(session, "final", "category"))}
            >
              FINAL JEOPARDY
            </button>
          ) : (
            <button
              type="button"
              className="play-btn play-btn-gold"
              onClick={() => props.onCommit(keptBoard(session, "done"))}
            >
              SHOW SCORES
            </button>
          )}
          <button
            type="button"
            className="play-btn play-btn-ghost"
            onClick={() => {
              if (window.confirm("Clear scores and start over?")) props.onStartOver()
            }}
          >
            START OVER
          </button>
        </div>
      </div>
      {clear ? <p className="play-board-clear">BOARD CLEAR</p> : null}
      <div className="play-grid-frame">
        <div
          className="play-grid"
          style={{
            gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))`,
            gridTemplateRows:
              clueRows > 0
                ? `minmax(64px, 0.7fr) repeat(${clueRows}, minmax(0, 1fr))`
                : "minmax(64px, 0.7fr)",
          }}
        >
          {game.categories.map((category) => (
            <div key={category.id} className="play-cat">
              <span className="play-cat-name">{category.name}</span>
            </div>
          ))}
          {Array.from({ length: clueRows }, (_, row) =>
            game.categories.map((category) => {
              const clue = category.clues[row]
              if (!clue) {
                return <div key={`${category.id}-empty-${row}`} className="play-cell-empty" />
              }
              if (played.has(clue.id)) {
                return (
                  <button
                    key={clue.id}
                    type="button"
                    className="play-cell play-cell-played"
                    disabled
                    aria-label="Played"
                  />
                )
              }
              const amount = dollars(clue.value)
              return (
                <button
                  key={clue.id}
                  type="button"
                  className="play-cell play-cell-value"
                  aria-label={`${category.name} ${amount}`}
                  onClick={() =>
                    props.onCommit({
                      gameId: session.gameId,
                      contestants: session.contestants,
                      playedClueIds: session.playedClueIds,
                      phase: "board",
                      openClueId: clue.id,
                      lockoutIds: [],
                      clueRevealed: false,
                    })
                  }
                >
                  {amount}
                </button>
              )
            }),
          )}
        </div>
      </div>
    </div>
  )
}
