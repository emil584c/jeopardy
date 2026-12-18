import { useState } from "react"
import { clearSession, getGame, getSession, saveSession } from "../api/storage"
import { Board } from "../components/play/Board"
import { ClueStage } from "../components/play/ClueStage"
import { FinalRound } from "../components/play/FinalRound"
import { Podium } from "../components/play/Podium"
import { ScoreRail } from "../components/play/ScoreRail"
import { Setup } from "../components/play/Setup"
import type { Contestant, Session } from "../types"
import "../styles/play.css"

function isContestant(value: unknown): value is Contestant {
  if (typeof value !== "object" || value === null) return false
  if (!("id" in value) || !("name" in value) || !("score" in value)) return false
  const candidate = value as { id: unknown; name: unknown; score: unknown }
  return (
    typeof candidate.id === "string" &&
    candidate.id.length > 0 &&
    typeof candidate.name === "string" &&
    typeof candidate.score === "number" &&
    Number.isFinite(candidate.score)
  )
}

function usableSession(session: Session | null): Session | null {
  if (session === null) return null
  if (session.contestants.length === 0) return null
  const ids = new Set<string>()
  for (const contestant of session.contestants) {
    if (!isContestant(contestant) || ids.has(contestant.id)) return null
    ids.add(contestant.id)
  }
  return session
}

function storedSession(next: Session, gameId: string): Session {
  const session: Session = {
    gameId,
    contestants: next.contestants,
    playedClueIds: next.playedClueIds,
    phase: next.phase,
  }
  if (next.openClueId !== undefined) session.openClueId = next.openClueId
  if (next.lockoutIds !== undefined) session.lockoutIds = next.lockoutIds
  if (next.clueRevealed !== undefined) session.clueRevealed = next.clueRevealed
  if (next.dailyDoubleContestantId !== undefined) {
    session.dailyDoubleContestantId = next.dailyDoubleContestantId
  }
  if (typeof next.dailyDoubleWager === "number" && Number.isFinite(next.dailyDoubleWager)) {
    session.dailyDoubleWager = next.dailyDoubleWager
  }
  if (
    next.finalStep === "category" ||
    next.finalStep === "wagers" ||
    next.finalStep === "clue" ||
    next.finalStep === "judge"
  ) {
    session.finalStep = next.finalStep
  }
  if (next.finalWagers !== undefined) session.finalWagers = next.finalWagers
  if (next.finalResolvedIds !== undefined) session.finalResolvedIds = next.finalResolvedIds
  return session
}

export function Play(props: { gameId: string; onExit: () => void }) {
  const game = getGame(props.gameId)
  const [session, setSession] = useState<Session | null>(() => usableSession(getSession(props.gameId)))

  function commit(next: Session) {
    const saved = storedSession(next, props.gameId)
    setSession(saved)
    saveSession(saved)
  }

  function dropSession() {
    clearSession(props.gameId)
    setSession(null)
  }

  if (game === null) {
    return (
      <div className="play">
        <div className="play-missing">
          <p>THIS BOARD IS GONE.</p>
          <button type="button" className="play-btn play-btn-ghost" onClick={props.onExit}>
            BOARD ROOM
          </button>
        </div>
      </div>
    )
  }

  if (session === null) {
    return (
      <Setup
        onExit={props.onExit}
        onStart={(contestants) => {
          clearSession(props.gameId)
          commit({
            gameId: props.gameId,
            contestants,
            playedClueIds: [],
            phase: "board",
          })
        }}
      />
    )
  }

  if (session.phase === "done") {
    return (
      <Podium contestants={session.contestants} onPlayAgain={dropSession} onExit={props.onExit} />
    )
  }

  const clueOpen = typeof session.openClueId === "string" && session.openClueId.length > 0
  const stage =
    session.phase === "final" ? (
      <FinalRound game={game} session={session} onCommit={commit} onExit={props.onExit} />
    ) : clueOpen ? (
      <ClueStage game={game} session={session} onCommit={commit} />
    ) : (
      <Board
        game={game}
        session={session}
        onCommit={commit}
        onExit={props.onExit}
        onStartOver={dropSession}
      />
    )

  return (
    <div className="play">
      <div className="play-stage">{stage}</div>
      <ScoreRail contestants={session.contestants} />
    </div>
  )
}
