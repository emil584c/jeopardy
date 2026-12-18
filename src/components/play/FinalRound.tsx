import { useEffect, useRef, useState } from "react"
import { dollars } from "../../lib/format"
import { applyScore, canPlayFinal, isValidFinalWager } from "../../lib/rules"
import type { Contestant, FinalStep, Game, Session } from "../../types"

function parseWhole(raw: string): number | null {
  const trimmed = raw.trim()
  if (!/^-?\d+$/.test(trimmed)) return null
  const value = Number(trimmed)
  if (!Number.isSafeInteger(value)) return null
  return value
}

function readStep(step: FinalStep | undefined): FinalStep {
  if (step === "wagers" || step === "clue" || step === "judge") return step
  return "category"
}

function scored(
  contestants: readonly Contestant[],
  contestantId: string,
  amount: number,
  correct: boolean,
): Contestant[] {
  return contestants.map((contestant) => {
    if (contestant.id !== contestantId) return contestant
    return {
      id: contestant.id,
      name: contestant.name,
      score: applyScore(contestant.score, amount, correct),
    }
  })
}

function collectWagers(
  contestants: readonly Contestant[],
  drafts: Readonly<Record<string, string>>,
): Record<string, number> | null {
  const finalWagers: Record<string, number> = {}
  for (const contestant of contestants) {
    if (!canPlayFinal(contestant.score)) continue
    const wager = parseWhole(drafts[contestant.id] ?? "")
    if (wager === null || !isValidFinalWager(wager, contestant.score)) return null
    finalWagers[contestant.id] = wager
  }
  return finalWagers
}

function keptFinal(session: Session, finalStep: FinalStep, extra?: Pick<Session, "finalWagers" | "clueRevealed" | "finalResolvedIds">): Session {
  const next: Session = {
    gameId: session.gameId,
    contestants: session.contestants,
    playedClueIds: session.playedClueIds,
    phase: "final",
    finalStep,
  }
  if (extra?.finalWagers !== undefined) next.finalWagers = extra.finalWagers
  if (extra?.clueRevealed !== undefined) next.clueRevealed = extra.clueRevealed
  if (extra?.finalResolvedIds !== undefined) next.finalResolvedIds = extra.finalResolvedIds
  return next
}

type WagerRow = {
  id: string
  name: string
  wager: number
}

function wagerRows(session: Session): WagerRow[] {
  const wagers = session.finalWagers ?? {}
  const rows: WagerRow[] = []
  const seen = new Set<string>()
  for (const contestant of session.contestants) {
    const wager = wagers[contestant.id]
    if (typeof wager !== "number" || !Number.isFinite(wager)) continue
    rows.push({ id: contestant.id, name: contestant.name, wager })
    seen.add(contestant.id)
  }
  for (const id of Object.keys(wagers)) {
    if (seen.has(id)) continue
    const wager = wagers[id]
    if (typeof wager !== "number" || !Number.isFinite(wager)) continue
    rows.push({ id, name: "PLAYER", wager })
  }
  return rows
}

export function FinalRound(props: {
  game: Game
  session: Session
  onCommit: (next: Session) => void
  onExit: () => void
}) {
  const { game, session, onCommit, onExit } = props
  const finalJeopardy = game.finalJeopardy
  const finalMissing = finalJeopardy === null
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const applied = useRef(new Set(session.finalResolvedIds ?? []))
  const bounced = useRef(false)

  useEffect(() => {
    if (!finalMissing || bounced.current) return
    bounced.current = true
    onCommit({
      gameId: session.gameId,
      contestants: session.contestants,
      playedClueIds: session.playedClueIds,
      phase: "done",
    })
  }, [finalMissing, onCommit, session])

  if (finalJeopardy === null) return null

  const step = readStep(session.finalStep)
  const pending = step === "wagers" ? collectWagers(session.contestants, drafts) : null
  const rows = wagerRows(session)
  const resolved = new Set(session.finalResolvedIds ?? [])
  const allResolved = rows.every((row) => resolved.has(row.id))

  function judge(contestantId: string, correct: boolean) {
    if (applied.current.has(contestantId)) return
    const wagers = session.finalWagers
    if (wagers === undefined) return
    const wager = wagers[contestantId]
    if (typeof wager !== "number" || !Number.isFinite(wager)) return
    if ((session.finalResolvedIds ?? []).includes(contestantId)) return
    applied.current.add(contestantId)
    onCommit({
      gameId: session.gameId,
      contestants: scored(session.contestants, contestantId, wager, correct),
      playedClueIds: session.playedClueIds,
      phase: "final",
      finalStep: "judge",
      finalWagers: wagers,
      finalResolvedIds: [...(session.finalResolvedIds ?? []), contestantId],
      clueRevealed: true,
    })
  }

  return (
    <div className="play-final">
      <div className="play-final-body">
        {step === "category" ? (
          <>
            <h2 className="play-final-title">FINAL JEOPARDY</h2>
            <p className="play-final-category">{finalJeopardy.category}</p>
            <div className="play-actions">
              <button
                type="button"
                className="play-btn play-btn-gold"
                onClick={() => onCommit(keptFinal(session, "wagers"))}
              >
                MAKE YOUR WAGERS
              </button>
              <button type="button" className="play-btn play-btn-ghost" onClick={onExit}>
                BOARD ROOM
              </button>
            </div>
          </>
        ) : null}
        {step === "wagers" ? (
          <>
            <h2 className="play-step-title">WAGERS</h2>
            <div className="play-wager-list">
              {session.contestants.map((contestant) => (
                <div key={contestant.id} className="play-wager-row">
                  <span className="play-wager-name">{contestant.name}</span>
                  {canPlayFinal(contestant.score) ? (
                    <>
                      <input
                        type="number"
                        step={1}
                        min={0}
                        max={contestant.score}
                        aria-label={`${contestant.name} wager`}
                        value={drafts[contestant.id] ?? ""}
                        onChange={(event) => {
                          const value = event.target.value
                          setDrafts((current) => ({ ...current, [contestant.id]: value }))
                        }}
                      />
                      <span className="play-range">UP TO {dollars(contestant.score)}</span>
                    </>
                  ) : (
                    <span className="play-sits-out">SITS OUT</span>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              className="play-btn play-btn-gold"
              disabled={pending === null}
              onClick={() => {
                const finalWagers = collectWagers(session.contestants, drafts)
                if (finalWagers === null) return
                onCommit(keptFinal(session, "clue", { finalWagers }))
              }}
            >
              LOCK WAGERS
            </button>
          </>
        ) : null}
        {step === "clue" ? (
          <>
            <p className="play-clue-text">{finalJeopardy.clue}</p>
            <button
              type="button"
              className="play-btn play-btn-gold"
              onClick={() =>
                onCommit(
                  keptFinal(session, "judge", {
                    finalWagers: session.finalWagers,
                    clueRevealed: true,
                    finalResolvedIds: session.finalResolvedIds,
                  }),
                )
              }
            >
              REVEAL
            </button>
          </>
        ) : null}
        {step === "judge" ? (
          <>
            <p className="play-clue-text">{finalJeopardy.clue}</p>
            <hr className="play-rule" />
            <p className="play-response">{finalJeopardy.response}</p>
            <div className="play-final-judge">
              {rows.map((row) => {
                const done = resolved.has(row.id)
                return (
                  <div key={row.id} className="play-final-row">
                    <span className="play-wager-name">{row.name}</span>
                    <span className="play-wager-amount">{dollars(row.wager)}</span>
                    {done ? null : (
                      <>
                        <button
                          type="button"
                          className="play-btn play-btn-right"
                          onClick={() => judge(row.id, true)}
                        >
                          RIGHT
                        </button>
                        <button
                          type="button"
                          className="play-btn play-btn-wrong"
                          onClick={() => judge(row.id, false)}
                        >
                          WRONG
                        </button>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
            {allResolved ? (
              <button
                type="button"
                className="play-btn play-btn-gold"
                onClick={() =>
                  onCommit({
                    gameId: session.gameId,
                    contestants: session.contestants,
                    playedClueIds: session.playedClueIds,
                    phase: "done",
                  })
                }
              >
                TO THE PODIUM
              </button>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  )
}
