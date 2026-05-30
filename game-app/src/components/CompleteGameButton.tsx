interface CompleteGameButtonProps {
  onClick: () => void
}

export function CompleteGameButton({ onClick }: CompleteGameButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border border-emerald-400/35 bg-emerald-900/45 px-5 py-2.5 text-sm font-medium text-emerald-100 shadow-[0_0_20px_rgba(52,211,153,0.12)] backdrop-blur-sm transition hover:border-emerald-300/50 hover:bg-emerald-800/55 hover:text-white"
    >
      大功告成
    </button>
  )
}
