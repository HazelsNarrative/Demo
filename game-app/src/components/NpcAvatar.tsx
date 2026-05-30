interface NpcAvatarProps {
  name: string
  mood: string
  newTopicCount: number
  onClick: () => void
}

export function NpcAvatar({ name, mood, newTopicCount, onClick }: NpcAvatarProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center gap-3 rounded-xl border border-white/10 bg-black/50 px-3 py-2 backdrop-blur-md transition hover:border-amber-300/30 hover:bg-black/60"
    >
      <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-rose-300/80 to-amber-200/60 text-lg shadow-inner">
        🧑
        {newTopicCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {newTopicCount}
          </span>
        )}
      </div>
      <div className="text-left">
        <div className="text-sm font-medium">{name}</div>
        <div className="text-xs text-white/50">心情：{mood}</div>
        {newTopicCount > 0 && (
          <div className="text-xs text-amber-300">💬 新话题（{newTopicCount}）</div>
        )}
      </div>
    </button>
  )
}
