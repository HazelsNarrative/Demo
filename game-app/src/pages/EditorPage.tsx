import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Application, Container, FederatedPointerEvent, Graphics, Text, TextStyle } from 'pixi.js'
import level1 from '../data/generated/level1.json'
import { createRoomScene } from '../game/roomRenderer'
import {
  getItemTypes,
  ITEM_BORDER,
  ITEM_COLORS,
  primaryItemType,
} from '../game/utils'
import type { GameItem, ItemType, LevelConfig, ZoneConfig } from '../types/game'

const ALL_TYPES: ItemType[] = ['trash', 'placeable', 'boyfriend', 'story']

function cloneLevel(level: LevelConfig): LevelConfig {
  return JSON.parse(JSON.stringify(level)) as LevelConfig
}

export function EditorPage() {
  const [level, setLevel] = useState<LevelConfig>(() => cloneLevel(level1 as LevelConfig))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null)
  const [mode, setMode] = useState<'items' | 'zones'>('items')
  const canvasHostRef = useRef<HTMLDivElement>(null)
  const appRef = useRef<Application | null>(null)
  const itemsLayerRef = useRef<Container | null>(null)
  const zonesLayerRef = useRef<Container | null>(null)
  const draggingRef = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null)
  const zoneDrawingRef = useRef<Point[]>([])

  const selectedItem = level.items.find((i) => i.id === selectedId) ?? null
  const selectedZone = level.zones.find((z) => z.id === selectedZoneId) ?? null

  const redrawItems = useCallback(
    (layer: Container, items: GameItem[], selected: string | null) => {
      layer.removeChildren()
      const sorted = [...items].sort((a, b) => a.zIndex - b.zIndex)
      for (const item of sorted) {
        const c = new Container()
        c.position.set(item.x, item.y)
        c.rotation = ((item.rotation ?? 0) * Math.PI) / 180
        c.eventMode = 'static'
        c.cursor = 'grab'
        c.zIndex = item.zIndex

        const w = item.width ?? 44
        const h = item.height ?? 36
        const pType = primaryItemType(item.type)
        const body = new Graphics()
        body.roundRect(-w / 2, -h / 2, w, h, 6)
        body.fill(ITEM_COLORS[pType])
        body.stroke({
          width: selected === item.id ? 3 : 2,
          color: selected === item.id ? 0xffffff : ITEM_BORDER[pType],
        })

        const label = new Text({
          text: item.name,
          style: new TextStyle({ fontSize: 9, fill: 0xffffff, fontFamily: 'sans-serif' }),
        })
        label.anchor.set(0.5, 1.6)

        c.addChild(body)
        c.addChild(label)

        c.on('pointerdown', (e: FederatedPointerEvent) => {
          e.stopPropagation()
          setSelectedId(item.id)
          const local = c.parent?.toLocal(e.global) ?? { x: item.x, y: item.y }
          draggingRef.current = {
            id: item.id,
            offsetX: local.x - item.x,
            offsetY: local.y - item.y,
          }
        })

        layer.addChild(c)
      }
    },
    [],
  )

  const redrawZones = useCallback((layer: Container, zones: ZoneConfig[], selected: string | null) => {
    layer.removeChildren()
    for (const zone of zones) {
      const g = new Graphics()
      const pts = zone.points.flatMap((p) => [p.x, p.y])
      if (pts.length >= 6) {
        g.poly(zone.points)
        g.fill({ color: selected === zone.id ? 0x88ffaa : 0x44aa66, alpha: 0.15 })
        g.stroke({ width: 2, color: selected === zone.id ? 0xaaffcc : 0x66cc88, alpha: 0.8 })
      }
      for (const p of zone.points) {
        g.circle(p.x, p.y, 5)
        g.fill(0xffffff)
      }
      layer.addChild(g)
    }
  }, [])

  useEffect(() => {
    const host = canvasHostRef.current
    if (!host) return

    let mounted = true

    const init = async () => {
      const app = new Application()
      await app.init({
        width: level.room.width,
        height: level.room.height,
        backgroundAlpha: 0,
        antialias: true,
      })
      if (!mounted) {
        app.destroy(true)
        return
      }

      host.innerHTML = ''
      host.appendChild(app.canvas)
      appRef.current = app

      const room = createRoomScene(level)
      app.stage.addChild(room)

      const zonesLayer = new Container()
      const itemsLayer = new Container()
      room.addChild(zonesLayer)
      room.addChild(itemsLayer)
      zonesLayerRef.current = zonesLayer
      itemsLayerRef.current = itemsLayer

      redrawZones(zonesLayer, level.zones, selectedZoneId)
      redrawItems(itemsLayer, level.items, selectedId)

      app.stage.eventMode = 'static'
      app.stage.hitArea = app.screen
      app.stage.on('pointermove', (e) => {
        const drag = draggingRef.current
        if (!drag || !itemsLayerRef.current) return
        const local = itemsLayerRef.current.toLocal(e.global)
        setLevel((prev) => ({
          ...prev,
          items: prev.items.map((it) =>
            it.id === drag.id
              ? { ...it, x: local.x - drag.offsetX, y: local.y - drag.offsetY }
              : it,
          ),
        }))
      })
      app.stage.on('pointerup', () => {
        draggingRef.current = null
      })
      app.stage.on('pointerdown', (e) => {
        if (mode === 'zones') {
          const local = itemsLayerRef.current?.toLocal(e.global)
          if (!local) return
          zoneDrawingRef.current.push({ x: Math.round(local.x), y: Math.round(local.y) })
          if (zoneDrawingRef.current.length >= 3 && selectedZoneId) {
            setLevel((prev) => ({
              ...prev,
              zones: prev.zones.map((z) =>
                z.id === selectedZoneId
                  ? { ...z, points: [...zoneDrawingRef.current] }
                  : z,
              ),
            }))
          }
        }
      })
    }

    void init()

    return () => {
      mounted = false
      appRef.current?.destroy(true)
      appRef.current = null
    }
  }, [])

  useEffect(() => {
    if (itemsLayerRef.current) {
      redrawItems(itemsLayerRef.current, level.items, selectedId)
    }
  }, [level.items, selectedId, redrawItems])

  useEffect(() => {
    if (zonesLayerRef.current) {
      redrawZones(zonesLayerRef.current, level.zones, selectedZoneId)
    }
  }, [level.zones, selectedZoneId, redrawZones])

  const updateItem = (patch: Partial<GameItem>) => {
    if (!selectedId) return
    setLevel((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === selectedId ? { ...it, ...patch } : it)),
    }))
  }

  const toggleItemType = (type: ItemType) => {
    if (!selectedItem) return
    const types = getItemTypes(selectedItem.type)
    const next = types.includes(type)
      ? types.filter((t) => t !== type)
      : [...types, type]
    updateItem({ type: next.length === 1 ? next[0] : next })
  }

  const addItem = () => {
    const id = `new_${Date.now()}`
    const item: GameItem = {
      id,
      name: '新物品',
      type: 'placeable',
      x: level.room.width / 2,
      y: level.room.height / 2,
      zIndex: 5,
    }
    setLevel((prev) => ({ ...prev, items: [...prev.items, item] }))
    setSelectedId(id)
  }

  const deleteItem = () => {
    if (!selectedId) return
    setLevel((prev) => ({
      ...prev,
      items: prev.items.filter((it) => it.id !== selectedId),
    }))
    setSelectedId(null)
  }

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(level, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${level.id}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const importJson = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string) as LevelConfig
        setLevel(data)
      } catch {
        alert('JSON 格式无效')
      }
    }
    reader.readAsText(file)
  }

  const importBackground = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const color = typeof reader.result === 'string' ? reader.result : '#c8b8a8'
      setLevel((prev) => ({
        ...prev,
        room: { ...prev.room, backgroundColor: color.slice(0, 7) },
      }))
    }
    if (file.type.startsWith('image/')) {
      alert('背景图片导入：当前 Demo 使用程序绘制房间。已记录文件名，可替换 roomRenderer 贴图。')
    } else {
      reader.readAsText(file)
    }
  }

  return (
    <div className="flex h-full flex-col bg-[#121018] text-white">
      <header className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-2">
        <div className="flex items-center gap-4">
          <Link to="/" className="text-sm text-amber-300/80 hover:text-amber-200">
            ← 返回游戏
          </Link>
          <h1 className="text-sm font-medium">关卡编辑器</h1>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode('items')}
            className={`rounded px-3 py-1 text-xs ${mode === 'items' ? 'bg-amber-700/60' : 'bg-white/5'}`}
          >
            物品模式
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('zones')
              zoneDrawingRef.current = []
            }}
            className={`rounded px-3 py-1 text-xs ${mode === 'zones' ? 'bg-emerald-700/60' : 'bg-white/5'}`}
          >
            区域模式
          </button>
          <label className="cursor-pointer rounded bg-white/5 px-3 py-1 text-xs hover:bg-white/10">
            导入 JSON
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])}
            />
          </label>
          <button
            type="button"
            onClick={exportJson}
            className="rounded bg-amber-700/60 px-3 py-1 text-xs hover:bg-amber-600/60"
          >
            导出 JSON
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="w-64 shrink-0 overflow-y-auto border-r border-white/10 p-3">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs text-white/50">物品列表</span>
            <button
              type="button"
              onClick={addItem}
              className="rounded bg-white/10 px-2 py-0.5 text-xs hover:bg-white/15"
            >
              + 添加
            </button>
          </div>
          <ul className="space-y-1">
            {level.items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full rounded px-2 py-1 text-left text-xs ${
                    selectedId === item.id ? 'bg-amber-800/40' : 'hover:bg-white/5'
                  }`}
                >
                  {item.name}
                  <span className="ml-1 text-white/30">
                    ({getItemTypes(item.type).join(',')})
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-6 mb-2 text-xs text-white/50">区域列表</div>
          <ul className="space-y-1">
            {level.zones.map((zone) => (
              <li key={zone.id}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedZoneId(zone.id)
                    zoneDrawingRef.current = []
                  }}
                  className={`w-full rounded px-2 py-1 text-left text-xs ${
                    selectedZoneId === zone.id ? 'bg-emerald-800/40' : 'hover:bg-white/5'
                  }`}
                >
                  {zone.label}
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <main className="flex min-w-0 flex-1 items-center justify-center overflow-auto bg-[#0a080c] p-4">
          <div
            ref={canvasHostRef}
            className="rounded-lg shadow-2xl ring-1 ring-white/10"
            style={{ width: level.room.width, height: level.room.height }}
          />
        </main>

        <aside className="w-72 shrink-0 overflow-y-auto border-l border-white/10 p-4">
          {selectedItem && mode === 'items' && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-amber-100">物品属性</h3>
              <label className="block text-xs text-white/50">
                名称
                <input
                  className="mt-1 w-full rounded bg-white/5 px-2 py-1 text-sm"
                  value={selectedItem.name}
                  onChange={(e) => updateItem({ name: e.target.value })}
                />
              </label>
              <label className="block text-xs text-white/50">
                X
                <input
                  type="number"
                  className="mt-1 w-full rounded bg-white/5 px-2 py-1 text-sm"
                  value={Math.round(selectedItem.x)}
                  onChange={(e) => updateItem({ x: Number(e.target.value) })}
                />
              </label>
              <label className="block text-xs text-white/50">
                Y
                <input
                  type="number"
                  className="mt-1 w-full rounded bg-white/5 px-2 py-1 text-sm"
                  value={Math.round(selectedItem.y)}
                  onChange={(e) => updateItem({ y: Number(e.target.value) })}
                />
              </label>
              <label className="block text-xs text-white/50">
                层级 zIndex
                <input
                  type="number"
                  className="mt-1 w-full rounded bg-white/5 px-2 py-1 text-sm"
                  value={selectedItem.zIndex}
                  onChange={(e) => updateItem({ zIndex: Number(e.target.value) })}
                />
              </label>
              <label className="block text-xs text-white/50">
                旋转（度）
                <input
                  type="number"
                  className="mt-1 w-full rounded bg-white/5 px-2 py-1 text-sm"
                  value={selectedItem.rotation ?? 0}
                  onChange={(e) => updateItem({ rotation: Number(e.target.value) })}
                />
              </label>
              <div>
                <div className="mb-1 text-xs text-white/50">类型标签</div>
                <div className="flex flex-wrap gap-1">
                  {ALL_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => toggleItemType(t)}
                      className={`rounded px-2 py-0.5 text-xs ${
                        getItemTypes(selectedItem.type).includes(t)
                          ? 'bg-amber-700/60'
                          : 'bg-white/5'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              {getItemTypes(selectedItem.type).includes('story') && (
                <label className="block text-xs text-white/50">
                  话题 ID
                  <input
                    className="mt-1 w-full rounded bg-white/5 px-2 py-1 text-sm"
                    value={selectedItem.storyTopicId ?? ''}
                    onChange={(e) => updateItem({ storyTopicId: e.target.value })}
                  />
                </label>
              )}
              <button
                type="button"
                onClick={deleteItem}
                className="w-full rounded bg-rose-900/40 py-1.5 text-xs text-rose-200 hover:bg-rose-900/60"
              >
                删除物品
              </button>
            </div>
          )}

          {selectedZone && mode === 'zones' && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-emerald-100">区域编辑</h3>
              <p className="text-xs text-white/50">
                在画布上点击添加多边形顶点（至少3点）。当前 {selectedZone.points.length} 个顶点。
              </p>
              <label className="block text-xs text-white/50">
                区域名称
                <input
                  className="mt-1 w-full rounded bg-white/5 px-2 py-1 text-sm"
                  value={selectedZone.label}
                  onChange={(e) =>
                    setLevel((prev) => ({
                      ...prev,
                      zones: prev.zones.map((z) =>
                        z.id === selectedZone.id ? { ...z, label: e.target.value } : z,
                      ),
                    }))
                  }
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  zoneDrawingRef.current = []
                  setLevel((prev) => ({
                    ...prev,
                    zones: prev.zones.map((z) =>
                      z.id === selectedZone.id ? { ...z, points: [] } : z,
                    ),
                  }))
                }}
                className="w-full rounded bg-white/5 py-1.5 text-xs hover:bg-white/10"
              >
                清空顶点
              </button>
            </div>
          )}

          <div className="mt-8 space-y-2 border-t border-white/10 pt-4">
            <div className="text-xs text-white/50">素材导入</div>
            <label className="block cursor-pointer rounded bg-white/5 px-3 py-2 text-xs hover:bg-white/10">
              导入背景/配置
              <input
                type="file"
                accept="image/*,.json"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && importBackground(e.target.files[0])}
              />
            </label>
          </div>
        </aside>
      </div>
    </div>
  )
}

interface Point {
  x: number
  y: number
}
