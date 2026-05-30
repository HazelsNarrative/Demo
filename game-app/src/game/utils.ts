import type { ItemType, Point } from '../types/game'

export function getItemTypes(type: ItemType | ItemType[]): ItemType[] {
  return Array.isArray(type) ? type : [type]
}

export function hasItemType(type: ItemType | ItemType[], target: ItemType): boolean {
  return getItemTypes(type).includes(target)
}

export function pointInPolygon(point: Point, polygon: Point[]): boolean {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x
    const yi = polygon[i].y
    const xj = polygon[j].x
    const yj = polygon[j].y
    const intersect =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi
    if (intersect) inside = !inside
  }
  return inside
}

export function playTrashSound() {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(520, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.12)
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.15)
    setTimeout(() => void ctx.close(), 300)
  } catch {
    // Audio may be blocked until user interaction
  }
}

export function playDropSound() {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(240, ctx.currentTime)
    gain.gain.setValueAtTime(0.06, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.1)
    setTimeout(() => void ctx.close(), 250)
  } catch {
    // ignore
  }
}

export const ITEM_COLORS: Record<ItemType, number> = {
  trash: 0x8b7355,
  placeable: 0x6b8cae,
  boyfriend: 0xb56b7a,
  story: 0xd4a843,
}

export const ITEM_BORDER: Record<ItemType, number> = {
  trash: 0x5c4a32,
  placeable: 0x4a6a8a,
  boyfriend: 0x8a4050,
  story: 0xa07820,
}

export function primaryItemType(type: ItemType | ItemType[]): ItemType {
  const types = getItemTypes(type)
  if (types.includes('story')) return 'story'
  if (types.includes('boyfriend')) return 'boyfriend'
  if (types.includes('trash')) return 'trash'
  return 'placeable'
}
