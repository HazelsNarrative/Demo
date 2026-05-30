import type { DialogueConfig } from '../types/game'

interface TopicPanelProps {
  dialogue: DialogueConfig
  unlockedTopics: string[]
  readTopics: string[]
  completedTopics: string[]
  activeTopicId: string | null
  onSelectTopic: (topicId: string) => void
}

export function TopicPanel({
  dialogue,
  unlockedTopics,
  readTopics,
  completedTopics,
  activeTopicId,
  onSelectTopic,
}: TopicPanelProps) {
  if (unlockedTopics.length === 0) {
    return (
      <p className="text-sm text-white/35">发现剧情物品后，话题会出现在这里。</p>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {unlockedTopics.map((topicId) => {
        const title = dialogue.topics[topicId]?.title ?? topicId
        const isUnread = !readTopics.includes(topicId)
        const isCompleted = completedTopics.includes(topicId)
        const isActive = activeTopicId === topicId

        return (
          <button
            key={topicId}
            type="button"
            onClick={() => onSelectTopic(topicId)}
            className={`relative w-full rounded-full border px-6 py-3.5 text-left text-[15px] font-medium leading-snug transition ${
              isActive
                ? 'border-amber-400/50 bg-amber-800/55 text-amber-50 shadow-[0_0_12px_rgba(251,191,36,0.15)]'
                : isCompleted
                  ? 'border-white/8 bg-white/[0.03] text-white/45 hover:border-white/15 hover:bg-white/[0.05] hover:text-white/60'
                  : isUnread
                    ? 'border-rose-400/35 bg-rose-950/35 text-amber-100/95 hover:border-amber-400/40 hover:bg-amber-900/40'
                    : 'border-white/12 bg-black/45 text-white/70 hover:border-amber-500/30 hover:bg-amber-950/35 hover:text-amber-100/90'
            }`}
          >
            关于{title}……
            {isUnread && (
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-rose-400 ring-2 ring-[#100e14]" />
            )}
            {isCompleted && !isActive && (
              <span className="absolute right-5 top-1/2 -translate-y-1/2 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-white/30">
                已聊
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
