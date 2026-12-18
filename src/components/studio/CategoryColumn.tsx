import { dollars } from "../../lib/format"
import type { Category, Clue } from "../../types"

function dollarLabel(value: number): string {
  if (!Number.isInteger(value)) return ""
  return dollars(value)
}

function categoryAriaLabel(name: string, index: number): string {
  const trimmed = name.trim()
  if (trimmed) return `Category ${trimmed}`
  return `Category ${index + 1}`
}

function readValue(raw: string, valueAsNumber: number): number {
  if (raw.trim() === "") return Number.NaN
  return valueAsNumber
}

function ClueCell(props: {
  clue: Clue
  onValue: (value: number) => void
  onClue: (text: string) => void
  onResponse: (text: string) => void
  onDailyDouble: () => void
}) {
  return (
    <div className="ed-clue">
      <div className="ed-value-row">
        <input
          className="ed-value"
          type="number"
          inputMode="numeric"
          step={1}
          autoComplete="off"
          aria-label="Value"
          value={Number.isFinite(props.clue.value) ? props.clue.value : ""}
          onChange={(event) => {
            props.onValue(readValue(event.target.value, event.target.valueAsNumber))
          }}
        />
        <span className="ed-dollars" aria-hidden="true">
          {dollarLabel(props.clue.value)}
        </span>
      </div>
      <textarea
        className="ed-prose"
        rows={3}
        autoComplete="off"
        aria-label="Clue"
        placeholder="CLUE"
        value={props.clue.clue}
        onChange={(event) => props.onClue(event.target.value)}
      />
      <textarea
        className="ed-response"
        rows={2}
        autoComplete="off"
        aria-label="Response"
        placeholder="RESPONSE"
        value={props.clue.response}
        onChange={(event) => props.onResponse(event.target.value)}
      />
      <button
        type="button"
        className="ed-dd"
        aria-pressed={props.clue.dailyDouble}
        aria-label="Daily double"
        onClick={props.onDailyDouble}
      >
        DD
      </button>
    </div>
  )
}

export function CategoryColumn(props: {
  category: Category
  index: number
  canDrop: boolean
  onName: (name: string) => void
  onDrop: () => void
  onValue: (clueId: string, value: number) => void
  onClue: (clueId: string, text: string) => void
  onResponse: (clueId: string, text: string) => void
  onDailyDouble: (clueId: string) => void
}) {
  const name = props.category.name.trim()
  return (
    <div className="ed-col">
      <div className="ed-cat">
        <input
          aria-label={categoryAriaLabel(props.category.name, props.index)}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="CATEGORY"
          value={props.category.name}
          onChange={(event) => props.onName(event.target.value)}
        />
        {props.canDrop ? (
          <button
            type="button"
            className="ghost ed-drop"
            aria-label={name ? `Drop ${name}` : `Drop category ${props.index + 1}`}
            onClick={props.onDrop}
          >
            DROP
          </button>
        ) : null}
      </div>
      {props.category.clues.map((clue) => (
        <ClueCell
          key={clue.id}
          clue={clue}
          onValue={(value) => props.onValue(clue.id, value)}
          onClue={(text) => props.onClue(clue.id, text)}
          onResponse={(text) => props.onResponse(clue.id, text)}
          onDailyDouble={() => props.onDailyDouble(clue.id)}
        />
      ))}
    </div>
  )
}
