interface EndingOverlayProps {
  title: string
  text: string
  onRestart: () => void
}

export function EndingOverlay({ title, text, onRestart }: EndingOverlayProps) {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="mx-4 max-w-md rounded-2xl border border-amber-500/20 bg-[#1a1520] p-8 text-center shadow-2xl">
        <div className="mb-2 text-xs tracking-widest text-amber-400/70">— 结局 —</div>
        <h2 className="mb-4 text-2xl font-medium text-amber-100">{title}</h2>
        <p className="mb-8 text-sm leading-relaxed text-white/70">{text}</p>
        <button
          type="button"
          onClick={onRestart}
          className="rounded-lg bg-amber-700/80 px-6 py-2 text-sm text-white transition hover:bg-amber-600"
        >
          再玩一次
        </button>
      </div>
    </div>
  )
}
