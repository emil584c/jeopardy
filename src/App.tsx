import { useState } from "react"
import { listGames, saveGame } from "./api/storage"
import { sampleGame } from "./data/sample"
import { Editor } from "./screens/Editor"
import { Library } from "./screens/Library"
import { Play } from "./screens/Play"
import type { View } from "./types"

function seedLibrary(): boolean {
  if (listGames().length === 0) saveGame(sampleGame())
  return true
}

export function App() {
  const [view, setView] = useState<View>({ name: "library" })
  useState(seedLibrary)

  if (view.name === "editor") {
    return <Editor gameId={view.gameId} onBack={() => setView({ name: "library" })} />
  }

  if (view.name === "play") {
    return <Play gameId={view.gameId} onExit={() => setView({ name: "library" })} />
  }

  return (
    <Library
      onEdit={(gameId) => setView({ name: "editor", gameId })}
      onPlay={(gameId) => setView({ name: "play", gameId })}
    />
  )
}
