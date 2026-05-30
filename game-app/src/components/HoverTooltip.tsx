interface HoverTooltipProps {
  name: string | null
}

export function HoverTooltip({ name }: HoverTooltipProps) {
  if (!name) return null

  return (
    <div className="pointer-events-none absolute left-1/2 top-3 z-30 -translate-x-1/2 rounded-full border border-white/15 bg-black/60 px-4 py-1.5 text-sm text-white/90 backdrop-blur-sm">
      「{name}」
    </div>
  )
}
