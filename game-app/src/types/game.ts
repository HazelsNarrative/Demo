export type ItemType = 'trash' | 'placeable' | 'boyfriend' | 'story'

export interface GameItem {
  id: string
  name: string
  type: ItemType | ItemType[]
  x: number
  y: number
  zIndex: number
  rotation?: number
  width?: number
  height?: number
  storyTopicId?: string
}

export interface ZoneConfig {
  id: string
  name: string
  label: string
  points: { x: number; y: number }[]
  cleanCondition: 'noItems'
}

export interface LevelTaskConfig {
  key: string
  type: 'trash' | 'zone' | 'boyfriend'
  icon: string
  label: string
  zoneId?: string
}

export interface LevelUIConfig {
  gameTitle: string
  subtitle: string
  introText: string
  introTips: string[]
  startButtonText: string
  taskPanelTitle: string
}

export interface LevelConfig {
  id: string
  name: string
  ui: LevelUIConfig
  room: {
    width: number
    height: number
    backgroundColor: string
  }
  objectives: {
    trash: number
    boyfriend: number
    zones: string[]
  }
  tasks: LevelTaskConfig[]
  zones: ZoneConfig[]
  items: GameItem[]
  npc: {
    name: string
    mood: string
  }
}

export interface ChatMessage {
  id: string
  kind: 'npc' | 'player'
  speaker?: string
  text: string
  topicId: string
}

export interface DialogueChoice {
  id: string
  text: string
  nextNodeId?: string
  endingFlag?: string
}

export interface DialogueNode {
  id: string
  speaker: string
  text: string
  choices?: DialogueChoice[]
  topicId?: string
}

export interface DialogueConfig {
  /** 物品 ID → 话题 ID 映射（点击 story 物品时解锁） */
  itemTriggers?: Record<string, { topicId: string; note?: string }>
  topics: Record<string, { title: string; startNodeId: string }>
  nodes: Record<string, DialogueNode>
  endings: Record<
    string,
    { title: string; text: string; condition?: { flag: string; value?: string } }
  >
}

export interface GameProgress {
  trashCollected: number
  boyfriendCollected: number
  zonesCleared: Record<string, boolean>
  unlockedTopics: string[]
  readTopics: string[]
  completedTopics: string[]
  dialogueFlags: Record<string, string>
  removedItemIds: string[]
  itemPositions: Record<string, { x: number; y: number }>
  endingId: string | null
  gameComplete: boolean
}

export interface Point {
  x: number
  y: number
}
