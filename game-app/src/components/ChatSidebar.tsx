import { useEffect, useRef } from 'react'
import type { ChatMessage, DialogueConfig, DialogueNode } from '../types/game'
import { TopicPanel } from './TopicPanel'

interface ChatSidebarProps {
  open: boolean
  onClose: () => void
  npcName: string
  dialogue: DialogueConfig
  unlockedTopics: string[]
  readTopics: string[]
  completedTopics: string[]
  activeTopicId: string | null
  messages: ChatMessage[]
  currentNode: DialogueNode | null
  onSelectTopic: (topicId: string) => void
  onFinishTopic: () => void
  onChoose: (choiceId: string) => void
}

export function ChatSidebar({
  open,
  onClose,
  npcName,
  dialogue,
  unlockedTopics,
  readTopics,
  completedTopics,
  activeTopicId,
  messages,
  currentNode,
  onSelectTopic,
  onFinishTopic,
  onChoose,
}: ChatSidebarProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const showTopicPicker = !activeTopicId
  const choices = currentNode?.choices ?? []
  const topicEnded =
    !!activeTopicId && !!currentNode && choices.length === 0 && messages.length > 0

  useEffect(() => {
    const el = scrollRef.current
    if (!el || showTopicPicker) return
    el.scrollTop = el.scrollHeight
  }, [messages, currentNode?.id, open, showTopicPicker])

  if (!open) return null

  return (
    <div className="pointer-events-none absolute inset-0 z-30">
      <button
        type="button"
        aria-label="关闭对话"
        className="pointer-events-auto absolute inset-0 bg-black/15"
        onClick={onClose}
      />
      <div className="pointer-events-auto absolute inset-y-0 right-0 flex w-[min(360px,92vw)] flex-col border-l border-amber-900/30 bg-[#100e14]/94 shadow-[-8px_0_32px_rgba(0,0,0,0.45)] backdrop-blur-md">
        <div className="flex shrink-0 items-center justify-between border-b border-white/8 px-4 py-3">
          <div>
            <h2 className="text-sm font-medium text-amber-100/95">
              {showTopicPicker
                ? npcName
                : `关于${dialogue.topics[activeTopicId!]?.title ?? activeTopicId}……`}
            </h2>
            <p className="text-[11px] text-white/35">
              {showTopicPicker ? '选择话题' : '对话记录'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-xs text-white/45 hover:bg-white/8 hover:text-white/80"
          >
            关闭
          </button>
        </div>

        <div
          ref={scrollRef}
          className="min-h-0 flex-1 overflow-y-auto px-4 py-4 scroll-smooth"
        >
          {showTopicPicker ? (
            <TopicPanel
              dialogue={dialogue}
              unlockedTopics={unlockedTopics}
              readTopics={readTopics}
              completedTopics={completedTopics}
              activeTopicId={activeTopicId}
              onSelectTopic={onSelectTopic}
            />
          ) : (
            <>
              {messages.map((msg) =>
                msg.kind === 'player' ? (
                  <div key={msg.id} className="mb-4 border-l-2 border-amber-700/40 pl-3">
                    <p className="text-[11px] text-white/35">你</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-white/55 italic">
                      {msg.text}
                    </p>
                  </div>
                ) : (
                  <div key={msg.id} className="mb-4">
                    <p className="text-[11px] font-medium tracking-wide text-amber-400/85">
                      {msg.speaker ?? npcName}
                    </p>
                    <p className="mt-1 text-sm leading-[1.65] text-white/88">{msg.text}</p>
                  </div>
                ),
              )}

              {choices.length > 0 && (
                <div className="mt-1 mb-2">
                  <div className="space-y-1.5">
                    {choices.map((choice) => (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => onChoose(choice.id)}
                        className="group block w-full border-l-2 border-transparent px-2 py-1.5 text-left transition hover:border-amber-500/60 hover:bg-amber-950/30"
                      >
                        <span className="text-sm leading-snug text-amber-100/75 group-hover:text-amber-50">
                          {choice.text}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {topicEnded && (
                <div className="mt-4 border-t border-white/8 pt-4">
                  <button
                    type="button"
                    onClick={onFinishTopic}
                    className="w-full rounded-full border border-amber-500/35 bg-amber-900/35 px-6 py-3 text-sm font-medium text-amber-100/90 transition hover:border-amber-400/50 hover:bg-amber-800/45 hover:text-amber-50"
                  >
                    结束
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
