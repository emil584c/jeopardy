import { useEffect, useRef, useState } from "react"
import { dollars } from "../../lib/format"
import {
  applyScore,
  dailyDoubleWagerBounds,
  highestRemainingClueValue,
  isValidDailyDoubleWager,
} from "../../lib/rules"
import type { Clue, Contestant, Game, Session } from "../../types"

function findLiveClue(game: Game, session: Session): Clue | null {
  const openId = session.openClueId
  if (typeof openId !== "string" || openId.length === 0) return null
  if (session.playedClueIds.includes(openId)) return null
  for (const category of game.categories) {
    for (const clue of category.clues) {
      if (clue.id === openId) return clue
    }
  }
  return null
}

function parseWhole(raw: string): number | null {
  const trimmed = raw.trim()
  if (!/^-?\d+$/.test(trimmed)) return null
  const value = Number(trimmed)
  if (!Number.isSafeInteger(value)) return null
  return value
}

function leaveClue(session: Session, contestants: Contestant[], playedClueIds: string[]): Session {
  return {
    gameId: session.gameId,
    contestants,
    playedClueIds,
    phase: "board",
  }
}

function withPlayed(playedClueIds: readonly string[], clueId: string): string[] {
  if (playedClueIds.includes(clueId)) return [...playedClueIds]
  return [...playedClueIds, clueId]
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

function stayOnClue(
  session: Session,
  clue: Clue,
  contestants: Contestant[],
  lockoutIds: string[],
  clueRevealed: boolean,
): Session {
  const next: Session = {
    gameId: session.gameId,
    contestants,
    playedClueIds: session.playedClueIds,
    phase: "board",
    openClueId: clue.id,
    lockoutIds,
    clueRevealed,
  }
  if (
    clue.dailyDouble &&
    typeof session.dailyDoubleContestantId === "string" &&
    typeof session.dailyDoubleWager === "number" &&
    Number.isInteger(session.dailyDoubleWager)
  ) {
    next.dailyDoubleContestantId = session.dailyDoubleContestantId
    next.dailyDoubleWager = session.dailyDoubleWager
  }
  return next
}

export function ClueStage(props: {
  game: Game
  session: Session
  onCommit: (next: Session) => void
}) {
  const { game, session, onCommit } = props
  const clue = findLiveClue(game, session)
  const [pickerId, setPickerId] = useState<string | null>(null)
  const [wagerText, setWagerText] = useState("")
  const closed = useRef(false)
  const wrongIds = useRef(new Set(session.lockoutIds ?? []))
  const bounced = useRef(false)

  useEffect(() => {
    if (clue || bounced.current) return
    bounced.current = true
    onCommit(leaveClue(session, session.contestants, session.playedClueIds))
  }, [clue, onCommit, session])

  if (!clue) return null
  const openClue = clue

  const lockedDailyDouble =
    openClue.dailyDouble &&
    typeof session.dailyDoubleContestantId === "string" &&
    typeof session.dailyDoubleWager === "number" &&
    Number.isInteger(session.dailyDoubleWager)
      ? {
          contestantId: session.dailyDoubleContestantId,
          wager: session.dailyDoubleWager,
        }
      : null
  const showWager = openClue.dailyDouble && lockedDailyDouble === null
  const revealed = session.clueRevealed === true
  const lockouts = session.lockoutIds ?? []
  const highest = highestRemainingClueValue(game, session.playedClueIds)
  const selected = session.contestants.find((contestant) => contestant.id === pickerId) ?? null
  const bounds = selected ? dailyDoubleWagerBounds(selected.score, highest) : null
  const wager = parseWhole(wagerText)
  const wagerReady =
    selected !== null &&
    wager !== null &&
    isValidDailyDoubleWager(wager, selected.score, highest)

  function backToBoard() {
    if (!showWager && revealed) return
    onCommit(leaveClue(session, session.contestants, session.playedClueIds))
  }

  function lockWager() {
    if (!selected || wager === null) return
    if (!isValidDailyDoubleWager(wager, selected.score, highest)) return
    onCommit({
      gameId: session.gameId,
      contestants: session.contestants,
      playedClueIds: session.playedClueIds,
      phase: "board",
      openClueId: openClue.id,
      lockoutIds: [],
      clueRevealed: false,
      dailyDoubleContestantId: selected.id,
      dailyDoubleWager: wager,
    })
  }

  function reveal() {
    onCommit(stayOnClue(session, openClue, session.contestants, lockouts, true))
  }

  function markRight(contestantId: string) {
    if (closed.current) return
    if (lockouts.includes(contestantId)) return
    if (lockedDailyDouble) {
      if (contestantId !== lockedDailyDouble.contestantId) return
      closed.current = true
      onCommit(
        leaveClue(
          session,
          scored(session.contestants, contestantId, lockedDailyDouble.wager, true),
          withPlayed(session.playedClueIds, openClue.id),
        ),
      )
      return
    }
    closed.current = true
    onCommit(
      leaveClue(
        session,
        scored(session.contestants, contestantId, openClue.value, true),
        withPlayed(session.playedClueIds, openClue.id),
      ),
    )
  }

  function markWrong(contestantId: string) {
    if (closed.current) return
    if (lockouts.includes(contestantId) || wrongIds.current.has(contestantId)) return
    if (lockedDailyDouble) {
      if (contestantId !== lockedDailyDouble.contestantId) return
      closed.current = true
      onCommit(
        leaveClue(
          session,
          scored(session.contestants, contestantId, lockedDailyDouble.wager, false),
          withPlayed(session.playedClueIds, openClue.id),
        ),
      )
      return
    }
    wrongIds.current.add(contestantId)
    onCommit(
      stayOnClue(
        session,
        openClue,
        scored(session.contestants, contestantId, openClue.value, false),
        [...lockouts, contestantId],
        revealed,
      ),
    )
  }

  function nobody() {
    if (closed.current || openClue.dailyDouble) return
    closed.current = true
    onCommit(leaveClue(session, session.contestants, withPlayed(session.playedClueIds, openClue.id)))
  }

  const answering = lockedDailyDouble
    ? session.contestants.filter((contestant) => contestant.id === lockedDailyDouble.contestantId)
    : session.contestants

  return (
    <div className="play-clue">
      <div className="play-clue-body">
        {showWager ? (
          <div className="play-dd">
            <h2 className="play-dd-title">DAILY DOUBLE</h2>
            <p className="play-dd-line">PICK WHO FOUND IT.</p>
            <div className="play-dd-picks">
              {session.contestants.map((contestant) => {
                const picked = pickerId === contestant.id
                return (
                  <button
                    key={contestant.id}
                    type="button"
                    className={picked ? "play-btn play-btn-gold" : "play-btn play-btn-ghost"}
                    aria-pressed={picked}
                    onClick={() => setPickerId(contestant.id)}
                  >
                    {contestant.name}
                  </button>
                )
              })}
            </div>
            {bounds ? (
              <p className="play-range">
                {dollars(bounds.min)} TO {dollars(bounds.max)}
              </p>
            ) : null}
            <input
              type="number"
              step={1}
              aria-label="Wager"
              value={wagerText}
              min={bounds?.min}
              max={bounds?.max}
              onChange={(event) => setWagerText(event.target.value)}
            />
          </div>
        ) : (
          <>
            <p className="play-clue-text">{clue.clue}</p>
            {revealed ? (
              <>
                <hr className="play-rule" />
                <p className="play-response">{clue.response}</p>
              </>
            ) : (
              <button type="button" className="play-btn play-btn-gold" onClick={reveal}>
                REVEAL
              </button>
            )}
          </>
        )}
      </div>
      <div className="play-judge">
        {showWager ? (
          <>
            <button
              type="button"
              className="play-btn play-btn-gold"
              disabled={!wagerReady}
              onClick={lockWager}
            >
              LOCK WAGER
            </button>
            <button type="button" className="play-btn play-btn-ghost" onClick={backToBoard}>
              BACK TO BOARD
            </button>
          </>
        ) : (
          <>
            {revealed
              ? answering.map((contestant) => {
                  const lockedOut = lockouts.includes(contestant.id)
                  return (
                    <div key={contestant.id} className="play-judge-player">
                      <span className="play-judge-name">{contestant.name}</span>
                      <button
                        type="button"
                        className="play-btn play-btn-right"
                        disabled={lockedOut}
                        onClick={() => markRight(contestant.id)}
                      >
                        RIGHT
                      </button>
                      <button
                        type="button"
                        className="play-btn play-btn-wrong"
                        disabled={lockedOut}
                        onClick={() => markWrong(contestant.id)}
                      >
                        WRONG
                      </button>
                    </div>
                  )
                })
              : null}
            {revealed ? null : (
              <button type="button" className="play-btn play-btn-ghost" onClick={backToBoard}>
                BACK TO BOARD
              </button>
            )}
            {clue.dailyDouble || !revealed ? null : (
              <button type="button" className="play-btn play-btn-ghost" onClick={nobody}>
                NOBODY GOT IT
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
