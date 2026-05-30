import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { CompleteGameButton } from './components/CompleteGameButton'
import { CardboardBox } from './components/CardboardBox'
import { ChatSidebar } from './components/ChatSidebar'
import { EndingOverlay } from './components/EndingOverlay'
import { GameCanvas } from './components/GameCanvas'
import { HoverTooltip } from './components/HoverTooltip'
import { IntroOverlay } from './components/IntroOverlay'
import { NpcAvatar } from './components/NpcAvatar'
import { TaskPanel } from './components/TaskPanel'
import { TrashBag } from './components/TrashBag'
import { useGameState } from './hooks/useGameState'

export default function App() {
  const trashBagRef = useRef<HTMLDivElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)

  const {
    level,
    dialogue,
    progress,
    chatOpen,
    setChatOpen,
    activeTopicId,
    currentNode,
    activeChatLog,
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
    onTrashCollected,
    onBoyfriendCollected,
    onStoryDiscovered,
    onZonesChanged,
    onZoneCleaned,
    onItemPlaced,
  } = useGameState()

  const handleCloseChat = () => {
    setChatOpen(false)
  }

  const handleAvatarClick = () => {
    if (progress.unlockedTopics.length === 0) return
    openChat()
  }

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-[#1a1520]">
      <header className="relative z-20 flex shrink-0 items-center justify-between border-b border-white/5 px-4 py-2">
        <div className="text-sm text-white/50">
          断舍离 · {level.name}
        </div>
        <Link
          to="/editor"
          className="rounded px-2 py-1 text-xs text-white/40 hover:bg-white/10 hover:text-white/70"
        >
          关卡编辑器
        </Link>
      </header>

      <div className="relative flex min-h-0 flex-1">
        <div className="relative min-w-0 flex-1">
          <HoverTooltip name={hoverName} />

          <div className="absolute left-3 top-3 z-20">
            <TaskPanel
              title={level.ui.taskPanelTitle}
              tasks={level.tasks}
              trashCollected={progress.trashCollected}
              trashTotal={trashTotal}
              boyfriendCollected={progress.boyfriendCollected}
              boyfriendTotal={boyfriendTotal}
              zonesCleared={progress.zonesCleared}
            />
          </div>

          <div className="absolute right-3 top-3 z-20">
            <NpcAvatar
              name={level.npc.name}
              mood={level.npc.mood}
              newTopicCount={newTopicCount}
              onClick={handleAvatarClick}
            />
          </div>

          <div className="absolute bottom-4 left-4 z-20" ref={trashBagRef}>
            <TrashBag visible={trashRemaining > 0} />
          </div>

          <div className="absolute bottom-4 left-36 z-20" ref={boxRef}>
            <CardboardBox />
          </div>

          <GameCanvas
            level={level}
            removedItemIds={progress.removedItemIds}
            itemPositions={progress.itemPositions}
            zonesCleared={progress.zonesCleared}
            trashBagRef={trashBagRef}
            boxRef={boxRef}
            onTrashCollected={onTrashCollected}
            onBoyfriendCollected={onBoyfriendCollected}
            onStoryDiscovered={onStoryDiscovered}
            onItemHover={setHoverName}
            onZonesChanged={onZonesChanged}
            onZoneCleaned={onZoneCleaned}
            onItemPlaced={onItemPlaced}
          />

          <ChatSidebar
            open={chatOpen}
            onClose={handleCloseChat}
            npcName={level.npc.name}
            dialogue={dialogue}
            unlockedTopics={progress.unlockedTopics}
            readTopics={progress.readTopics}
            completedTopics={progress.completedTopics}
            activeTopicId={activeTopicId}
            messages={activeChatLog}
            currentNode={currentNode}
            onSelectTopic={selectTopic}
            onFinishTopic={finishTopic}
            onChoose={chooseDialogue}
          />

          {objectivesComplete && !progress.gameComplete && !showIntro && (
            <div className="absolute bottom-4 right-4 z-20">
              <CompleteGameButton onClick={completeGame} />
            </div>
          )}
        </div>
      </div>

      {showIntro && (
        <IntroOverlay ui={level.ui} onStart={() => setShowIntro(false)} />
      )}

      {progress.gameComplete && ending && (
        <EndingOverlay
          title={ending.title}
          text={ending.text}
          onRestart={resetGame}
        />
      )}
    </div>
  )
}
