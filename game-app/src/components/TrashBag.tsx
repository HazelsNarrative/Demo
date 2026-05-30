interface TrashBagProps {
  visible: boolean
}

export function TrashBag({ visible }: TrashBagProps) {
  if (!visible) return null

  return (
    <div className="pointer-events-none flex flex-col items-center">
      <div className="relative flex h-20 w-16 items-end justify-center">
        <div className="absolute bottom-0 h-14 w-14 rounded-b-2xl rounded-t-lg bg-neutral-700/90 shadow-lg ring-2 ring-neutral-500/50" />
        <div className="absolute bottom-12 h-3 w-12 rounded-full bg-neutral-600/90" />
        <span className="absolute -top-1 text-2xl">🗑️</span>
      </div>
      <span className="mt-1 text-xs text-white/60">垃圾袋</span>
    </div>
  )
}
