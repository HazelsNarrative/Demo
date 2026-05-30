import { useEffect, useRef } from 'react'
import { GameEngine, type DropTargets, type GameEngineInitState } from '../game/GameEngine'
import type { LevelConfig } from '../types/game'

interface GameCanvasProps {
  level: LevelConfig
  removedItemIds: string[]
  itemPositions: Record<string, { x: number; y: number }>
  zonesCleared: Record<string, boolean>
  trashBagRef: React.RefObject<HTMLDivElement | null>
  boxRef: React.RefObject<HTMLDivElement | null>
  onTrashCollected: (id: string) => void
  onBoyfriendCollected: (id: string) => void
  onStoryDiscovered: (topicId: string) => void
  onItemHover: (name: string | null) => void
  onZonesChanged: (zones: Record<string, boolean>) => void
  onZoneCleaned: (zoneId: string) => void
  onItemPlaced: (id: string, x: number, y: number) => void
}

export function GameCanvas({
  level,
  removedItemIds,
  itemPositions,
  zonesCleared,
  trashBagRef,
  boxRef,
  onTrashCollected,
  onBoyfriendCollected,
  onStoryDiscovered,
  onItemHover,
  onZonesChanged,
  onZoneCleaned,
  onItemPlaced,
}: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<GameEngine | null>(null)
  const initStateRef = useRef<GameEngineInitState>({
    removedItemIds,
    itemPositions,
    zonesCleared,
  })
  initStateRef.current = { removedItemIds, itemPositions, zonesCleared }
  const callbacksRef = useRef({
    onTrashCollected,
    onBoyfriendCollected,
    onStoryDiscovered,
    onItemHover,
    onZonesChanged,
    onZoneCleaned,
    onItemPlaced,
  })

  callbacksRef.current = {
    onTrashCollected,
    onBoyfriendCollected,
    onStoryDiscovered,
    onItemHover,
    onZonesChanged,
    onZoneCleaned,
    onItemPlaced,
  }

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let engine: GameEngine | null = null
    let mounted = true

    const init = async () => {
      const rect = container.getBoundingClientRect()
      engine = new GameEngine(level, {
        onTrashCollected: (id) => callbacksRef.current.onTrashCollected(id),
        onBoyfriendCollected: (id) => callbacksRef.current.onBoyfriendCollected(id),
        onStoryDiscovered: (id) => callbacksRef.current.onStoryDiscovered(id),
        onItemHover: (name) => callbacksRef.current.onItemHover(name),
        onZonesChanged: (zones) => callbacksRef.current.onZonesChanged(zones),
        onZoneCleaned: (zoneId) => callbacksRef.current.onZoneCleaned(zoneId),
        onItemPlaced: (id, x, y) => callbacksRef.current.onItemPlaced(id, x, y),
      })
      await engine.init(container, rect.width, rect.height, initStateRef.current)
      if (!mounted) {
        engine.destroy()
        return
      }
      engineRef.current = engine
    }

    void init()

    const ro = new ResizeObserver(() => {
      const el = containerRef.current
      if (!el || !engineRef.current) return
      const r = el.getBoundingClientRect()
      engineRef.current.resize(r.width, r.height)
    })
    ro.observe(container)

    return () => {
      mounted = false
      ro.disconnect()
      engineRef.current?.destroy()
      engineRef.current = null
      if (container) container.innerHTML = ''
    }
  }, [level])

  useEffect(() => {
    engineRef.current?.setRemovedItems(removedItemIds)
  }, [removedItemIds])

  useEffect(() => {
    if (Object.keys(itemPositions).length > 0) {
      engineRef.current?.setItemPositions(itemPositions)
    }
  }, [itemPositions])

  useEffect(() => {
    const updateTargets = () => {
      const targets: DropTargets = {
        trashBag: trashBagRef.current?.getBoundingClientRect() ?? null,
        cardboardBox: boxRef.current?.getBoundingClientRect() ?? null,
      }
      engineRef.current?.setDropTargets(targets)
    }
    updateTargets()
    window.addEventListener('resize', updateTargets)
    const interval = setInterval(updateTargets, 500)
    return () => {
      window.removeEventListener('resize', updateTargets)
      clearInterval(interval)
    }
  }, [trashBagRef, boxRef])

  return (
    <div
      ref={containerRef}
      className="h-full w-full"
      style={{ touchAction: 'none' }}
    />
  )
}
