import type { FinalJeopardy } from "../../types"

export function FinalPanel(props: {
  finalJeopardy: FinalJeopardy | null
  onAdd: () => void
  onRemove: () => void
  onCategory: (value: string) => void
  onClue: (value: string) => void
  onResponse: (value: string) => void
}) {
  const finalJeopardy = props.finalJeopardy
  return (
    <section className="ed-final" aria-labelledby="final-jeopardy-heading">
      <h2 id="final-jeopardy-heading">FINAL JEOPARDY</h2>
      {finalJeopardy ? (
        <>
          <label className="ed-field">
            <span>Category</span>
            <input
              className="ed-final-category"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              value={finalJeopardy.category}
              onChange={(event) => props.onCategory(event.target.value)}
            />
          </label>
          <label className="ed-field">
            <span>Clue</span>
            <textarea
              className="ed-prose"
              rows={3}
              autoComplete="off"
              value={finalJeopardy.clue}
              onChange={(event) => props.onClue(event.target.value)}
            />
          </label>
          <label className="ed-field">
            <span>Response</span>
            <textarea
              className="ed-response"
              rows={2}
              autoComplete="off"
              value={finalJeopardy.response}
              onChange={(event) => props.onResponse(event.target.value)}
            />
          </label>
          <button type="button" className="ghost" onClick={props.onRemove}>
            REMOVE FINAL
          </button>
        </>
      ) : (
        <button type="button" className="ghost" onClick={props.onAdd}>
          ADD FINAL JEOPARDY
        </button>
      )}
    </section>
  )
}
