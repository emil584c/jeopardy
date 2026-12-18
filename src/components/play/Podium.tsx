import { dollars } from "../../lib/format"
import type { Contestant } from "../../types"

function rankContestants(contestants: readonly Contestant[]): Contestant[] {
  return contestants
    .map((contestant, index) => ({ contestant, index }))
    .sort((a, b) => {
      if (a.contestant.score !== b.contestant.score) return b.contestant.score - a.contestant.score
      return a.index - b.index
    })
    .map((entry) => entry.contestant)
}

function placeNumber(ranked: readonly Contestant[], index: number): number {
  const score = ranked[index].score
  let place = index + 1
  for (let earlier = index - 1; earlier >= 0; earlier -= 1) {
    if (ranked[earlier].score !== score) break
    place = earlier + 1
  }
  return place
}

export function Podium(props: {
  contestants: Contestant[]
  onPlayAgain: () => void
  onExit: () => void
}) {
  const ranked = rankContestants(props.contestants)
  const topScore = ranked[0]?.score
  const leaders =
    topScore === undefined ? [] : ranked.filter((contestant) => contestant.score === topScore)

  return (
    <div className="play">
      <div className="play-podium">
        <div className="play-winners">
          {leaders.map((contestant) => (
            <div key={contestant.id} className="play-winner">
              <p className="play-winner-name">{contestant.name}</p>
              <p className="play-winner-score">{dollars(contestant.score)}</p>
            </div>
          ))}
        </div>
        <ol className="play-places">
          {ranked.map((contestant, index) => (
            <li key={contestant.id} className="play-place">
              <span className="play-place-number">{placeNumber(ranked, index)}</span>
              <span>{contestant.name}</span>
              <span className="play-place-score">{dollars(contestant.score)}</span>
            </li>
          ))}
        </ol>
        <div className="play-actions">
          <button type="button" className="play-btn play-btn-gold" onClick={props.onPlayAgain}>
            PLAY AGAIN
          </button>
          <button type="button" className="play-btn play-btn-ghost" onClick={props.onExit}>
            BOARD ROOM
          </button>
        </div>
      </div>
    </div>
  )
}
