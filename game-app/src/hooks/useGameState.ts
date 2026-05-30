import { useCallback, useEffect, useMemo, useState } from 'react'
import manifest from '../data/generated/manifest.json'
import level1 from '../data/generated/level1.json'
import dialogueData from '../data/generated/dialogue.json'
import type {
  ChatMessage,
  DialogueConfig,
  DialogueNode,
  GameProgress,
  LevelConfig,
} from '../types/game'
import { getItemTypes } from '../game/utils'
import { clearGameSave, loadGameSave, saveGameSave } from '../game/saveStorage'

const initialProgress = (): GameProgress => ({
  trashCollected: 0,
  boyfriendCollected: 0,
  zonesCleared: {},
  unlockedTopics: [],
  readTopics: [],
  completedTopics: [],
  dialogueFlags: {},
  removedItemIds: [],
  itemPositions: {},
  endingId: null,
  gameComplete: false,
})

export function useGameState(levelId: string = manifest.defaultLevelId) {
  const saved = useMemo(() => loadGameSave(levelId), [levelId])

  const [level] = useState<LevelConfig>(() => {
    if (levelId === 'level1') return level1 as LevelConfig
    return level1 as LevelConfig
  })
  const [dialogue] = useState<DialogueConfig>(dialogueData as DialogueConfig)
  const [progress, setProgress] = useState<GameProgress>(
    () => saved?.progress ?? initialProgress(),
  )
  const [chatOpen, setChatOpen] = useState(false)
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null)
  const [currentNodeId, setCurrentNodeId] = useState<string | null>(null)
  const [chatLogByTopic, setChatLogByTopic] = useState<Record<string, ChatMessage[]>>(
    () => saved?.chatLogByTopic ?? {},
  )
  const [nodeByTopic, setNodeByTopic] = useState<Record<string, string>>(
    () => saved?.nodeByTopic ?? {},
  )
  const [hoverName, setHoverName] = useState<string | null>(null)
  const [showIntro, setShowIntro] = useState(() => !(saved?.introSeen ?? false))

  useEffect(() => {
    saveGameSave({
      version: 1,
      levelId,
      progress,
      chatLogByTopic,
      nodeByTopic,
      introSeen: !showIntro,
    })
  }, [levelId, progress, chatLogByTopic, nodeByTopic, showIntro])

  const trashTotal = useMemo(
    () => level.items.filter((i) => getItemTypes(i.type).includes('trash')).length,
    [level.items],
  )

  const boyfriendTotal = useMemo(
    () => level.items.filter((i) => getItemTypes(i.type).includes('boyfriend')).length,
    [level.items],
  )

  const newTopicCount = progress.unlockedTopics.filter(
    (t) => !progress.readTopics.includes(t),
  ).length

  const objectivesComplete = useMemo(() => {
    const trashDone = progress.trashCollected >= trashTotal
    const boyfriendDone = progress.boyfriendCollected >= boyfriendTotal
    const zonesDone = level.objectives.zones.every(
      (z) => progress.zonesCleared[z] === true,
    )
    return trashDone && boyfriendDone && zonesDone
  }, [progress, trashTotal, boyfriendTotal, level.objectives.zones])

  const resolveEnding = useCallback((flags: Record<string, string>): string => {
    const values = Object.values(flags)
    if (values.includes('understanding')) return 'new_beginning'
    if (values.includes('decisive')) return 'quiet_closure'
    return 'default'
  }, [])

  const onTrashCollected = useCallback(
    (itemId: string) => {
      setProgress((prev) => {
        if (prev.removedItemIds.includes(itemId)) return prev
        return {
          ...prev,
          trashCollected: prev.trashCollected + 1,
          removedItemIds: [...prev.removedItemIds, itemId],
        }
      })
    },
    [],
  )

  const onBoyfriendCollected = useCallback(
    (itemId: string) => {
      setProgress((prev) => {
        if (prev.removedItemIds.includes(itemId)) return prev
        return {
          ...prev,
          boyfriendCollected: prev.boyfriendCollected + 1,
          removedItemIds: [...prev.removedItemIds, itemId],
        }
      })
    },
    [],
  )

  const onStoryDiscovered = useCallback((topicId: string) => {
    setProgress((prev) => {
      if (prev.unlockedTopics.includes(topicId)) return prev
      return {
        ...prev,
        unlockedTopics: [...prev.unlockedTopics, topicId],
      }
    })
  }, [])

  const onZoneCleaned = useCallback((_zoneId: string) => {
    // 区域扫光动效在 GameEngine 内播放；任务划线由 TaskPanel 监听 cleared 状态触发
  }, [])

  const onZonesChanged = useCallback((zones: Record<string, boolean>) => {
    setProgress((prev) => ({ ...prev, zonesCleared: zones }))
  }, [])

  const onItemPlaced = useCallback((itemId: string, x: number, y: number) => {
    setProgress((prev) => ({
      ...prev,
      itemPositions: { ...prev.itemPositions, [itemId]: { x, y } },
    }))
  }, [])

  const appendChatMessage = useCallback(
    (topicId: string, message: Omit<ChatMessage, 'id' | 'topicId'>) => {
      setChatLogByTopic((prev) => ({
        ...prev,
        [topicId]: [
          ...(prev[topicId] ?? []),
          {
            ...message,
            topicId,
            id: `${topicId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          },
        ],
      }))
    },
    [],
  )

  const activateTopic = useCallback(
    (topicId: string) => {
      const startNodeId = dialogue.topics[topicId]?.startNodeId
      if (!startNodeId) return

      setActiveTopicId(topicId)

      setNodeByTopic((prev) => {
        const nodeId = prev[topicId] ?? startNodeId
        setCurrentNodeId(nodeId)

        if (prev[topicId]) return prev

        setChatLogByTopic((logPrev) => {
          if (logPrev[topicId]?.length) return logPrev
          const node = dialogue.nodes[startNodeId]
          if (!node) return logPrev
          return {
            ...logPrev,
            [topicId]: [
              {
                id: `${topicId}-start`,
                kind: 'npc',
                speaker: node.speaker,
                text: node.text,
                topicId,
              },
            ],
          }
        })

        return { ...prev, [topicId]: startNodeId }
      })
    },
    [dialogue.nodes, dialogue.topics],
  )

  const openChat = useCallback(() => {
    setChatOpen(true)
    setActiveTopicId(null)
    setCurrentNodeId(null)
  }, [])

  const selectTopic = useCallback(
    (topicId: string) => {
      activateTopic(topicId)
      setProgress((prev) => ({
        ...prev,
        readTopics: prev.readTopics.includes(topicId)
          ? prev.readTopics
          : [...prev.readTopics, topicId],
      }))
    },
    [activateTopic],
  )

  const finishTopic = useCallback(() => {
    if (!activeTopicId) return
    const topicId = activeTopicId
    setProgress((prev) => ({
      ...prev,
      completedTopics: prev.completedTopics.includes(topicId)
        ? prev.completedTopics
        : [...prev.completedTopics, topicId],
    }))
    setActiveTopicId(null)
    setCurrentNodeId(null)
  }, [activeTopicId])

  const chooseDialogue = useCallback(
    (choiceId: string) => {
      if (!currentNodeId || !activeTopicId) return
      const node = dialogue.nodes[currentNodeId]
      const choice = node?.choices?.find((c) => c.id === choiceId)
      if (!choice) return

      appendChatMessage(activeTopicId, { kind: 'player', text: choice.text })

      setProgress((prev) => {
        const flags = { ...prev.dialogueFlags }
        if (choice.endingFlag) {
          flags[choice.endingFlag] = choice.endingFlag
        }
        return { ...prev, dialogueFlags: flags }
      })

      if (choice.nextNodeId) {
        const nextNode = dialogue.nodes[choice.nextNodeId]
        if (nextNode) {
          appendChatMessage(activeTopicId, {
            kind: 'npc',
            speaker: nextNode.speaker,
            text: nextNode.text,
          })
          setNodeByTopic((prev) => ({ ...prev, [activeTopicId]: nextNode.id }))
          setCurrentNodeId(nextNode.id)
        }
      }
    },
    [activeTopicId, appendChatMessage, currentNodeId, dialogue.nodes],
  )

  const resetGame = useCallback(() => {
    clearGameSave()
    window.location.reload()
  }, [])

  const completeGame = useCallback(() => {
    if (progress.gameComplete || !objectivesComplete) return
    setChatOpen(false)
    setActiveTopicId(null)
    setCurrentNodeId(null)
    setProgress((prev) => ({
      ...prev,
      gameComplete: true,
      endingId: resolveEnding(prev.dialogueFlags),
    }))
  }, [objectivesComplete, progress.gameComplete, resolveEnding])

  const currentNode: DialogueNode | null = currentNodeId
    ? (dialogue.nodes[currentNodeId] ?? null)
    : null

  const activeChatLog = activeTopicId ? (chatLogByTopic[activeTopicId] ?? []) : []

  const ending = progress.endingId
    ? dialogue.endings[progress.endingId]
    : null

  const trashRemaining = trashTotal - progress.trashCollected

  return {
    level,
    dialogue,
    progress,
    chatOpen,
    setChatOpen,
    activeTopicId,
    currentNode,
    hoverName,
    setHoverName,
    showIntro,
    setShowIntro,
    trashTotal,
    boyfriendTotal,
    trashRemaining,
    newTopicCount,
    objectivesComplete,
    ending,
    openChat,
    selectTopic,
    finishTopic,
    resetGame,
    completeGame,
    chooseDialogue,
    activeChatLog,
    onTrashCollected,
    onBoyfriendCollected,
    onStoryDiscovered,
    onZonesChanged,
    onZoneCleaned,
    onItemPlaced,
  }
}
