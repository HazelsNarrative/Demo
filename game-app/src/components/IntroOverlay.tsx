import type { LevelUIConfig } from '../types/game'

interface IntroOverlayProps {
  ui: LevelUIConfig
  onStart: () => void
}

export function IntroOverlay({ ui, onStart }: IntroOverlayProps) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className="mx-4 max-w-lg rounded-2xl border border-white/10 bg-[#1a1520] p-8">
        <h1 className="mb-2 text-2xl font-medium text-amber-100">{ui.gameTitle}</h1>
        {ui.subtitle && (
          <p className="mb-4 text-sm text-white/50">{ui.subtitle}</p>
        )}
        <p className="mb-6 whitespace-pre-line text-sm leading-relaxed text-white/75">
          {ui.introText}
        </p>
        {ui.introTips.length > 0 && (
          <ul className="mb-8 space-y-1 text-xs text-white/45">
            {ui.introTips.map((tip) => (
              <li key={tip}>· {tip}</li>
            ))}
          </ul>
        )}
        <button
          type="button"
          onClick={onStart}
          className="w-full rounded-lg bg-amber-700/80 py-2.5 text-sm text-white transition hover:bg-amber-600"
        >
          {ui.startButtonText}
        </button>
      </div>
    </div>
  )
}
