import { Container, Graphics } from 'pixi.js'
import type { Point, ZoneConfig } from '../types/game'

function zoneBounds(points: Point[]) {
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  }
}

export function playZoneCleanSweep(
  parent: Container,
  zone: ZoneConfig,
): Promise<void> {
  return new Promise((resolve) => {
    const { minX, maxX, minY, maxY } = zoneBounds(zone.points)
    const w = maxX - minX
    const h = maxY - minY
    const effect = new Container()
    effect.zIndex = 10000
    parent.addChild(effect)
    parent.sortableChildren = true

    const duration = 900
    const start = performance.now()

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 2)
      effect.removeChildren()

      const glow = new Graphics()
      glow.poly(zone.points)
      glow.fill({ color: 0xfff8e8, alpha: 0.12 + eased * 0.18 })
      effect.addChild(glow)

      const sweepX = minX + w * eased
      const bandW = Math.max(40, w * 0.18)
      const band = new Graphics()
      band.rect(sweepX - bandW / 2, minY - 4, bandW, h + 8)
      band.fill({ color: 0xffffff, alpha: 0.35 * (1 - Math.abs(eased - 0.5) * 1.2) })
      effect.addChild(band)

      const edge = new Graphics()
      edge.moveTo(sweepX, minY)
      edge.lineTo(sweepX, maxY)
      edge.stroke({ width: 2, color: 0xfffde0, alpha: 0.7 })
      effect.addChild(edge)

      if (t < 1) {
        requestAnimationFrame(tick)
      } else {
        const fadeStart = performance.now()
        const fade = (fadeNow: number) => {
          const ft = Math.min(1, (fadeNow - fadeStart) / 400)
          effect.alpha = 1 - ft
          if (ft < 1) {
            requestAnimationFrame(fade)
          } else {
            effect.destroy({ children: true })
            resolve()
          }
        }
        requestAnimationFrame(fade)
      }
    }

    requestAnimationFrame(tick)
  })
}
