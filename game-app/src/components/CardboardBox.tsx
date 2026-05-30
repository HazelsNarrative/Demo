export function CardboardBox() {
  return (
    <div className="pointer-events-none flex flex-col items-center">
      <div className="relative h-16 w-24 rounded-sm bg-amber-800/80 shadow-lg ring-2 ring-amber-600/40">
        <div className="absolute inset-x-2 top-1/2 h-0.5 bg-amber-950/40" />
        <div className="absolute inset-y-2 left-1/2 w-0.5 bg-amber-950/40" />
        <span className="absolute -right-1 -top-1 text-lg">📦</span>
      </div>
      <span className="mt-1 text-xs text-white/60">前男友物品箱</span>
    </div>
  )
}
