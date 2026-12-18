import { dollars } from "../../lib/format"
import type { Contestant } from "../../types"

const PLATE_COUNT = 6

export function ScoreRail(props: { contestants: Contestant[] }) {
  const columns = Math.max(props.contestants.length, 1)
  return (
    <div
      className="play-rail"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {props.contestants.map((contestant, index) => (
        <div key={contestant.id} className={`play-plate play-plate-${index % PLATE_COUNT}`}>
          <div className="play-plate-name">{contestant.name}</div>
          <div className="play-plate-score">{dollars(contestant.score)}</div>
        </div>
      ))}
    </div>
  )
}
