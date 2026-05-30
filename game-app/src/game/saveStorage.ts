import type { ChatMessage, GameProgress } from '../types/game'

const SAVE_KEY = 'danshari-demo-save-v1'

export interface GameSaveData {
  version: 1
  levelId: string
  progress: GameProgress
  chatLogByTopic: Record<string, ChatMessage[]>
  nodeByTopic: Record<string, string>
  introSeen: boolean
}

export function loadGameSave(levelId: string): GameSaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as GameSaveData
    if (data.version !== 1 || data.levelId !== levelId) return null
    return data
  } catch {
    return null
  }
}

export function saveGameSave(data: GameSaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data))
  } catch {
    // ignore quota / private mode errors
  }
}

export function clearGameSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY)
  } catch {
    // ignore
  }
}
