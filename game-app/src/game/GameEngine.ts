import {
  Application,
  Container,
  FederatedPointerEvent,
  Graphics,
  Rectangle,
  Text,
  TextStyle,
} from 'pixi.js'
import type { GameItem, LevelConfig, Point, ZoneConfig } from '../types/game'
import { createRoomScene, isBlockedByFurniture } from './roomRenderer'
import { playZoneCleanSweep } from './zoneEffects'
import {
  getItemTypes,
  hasItemType,
  ITEM_BORDER,
  ITEM_COLORS,
  playDropSound,
  playTrashSound,
  pointInPolygon,
  primaryItemType,
} from './utils'

export interface DropTargets {
  trashBag: DOMRect | null
  cardboardBox: DOMRect | null
}

export interface GameEngineInitState {
  removedItemIds?: string[]
  itemPositions?: Record<string, { x: number; y: number }>
  zonesCleared?: Record<string, boolean>
}

export interface GameEngineCallbacks {
  onTrashCollected: (itemId: string) => void
  onBoyfriendCollected: (itemId: string) => void
  onStoryDiscovered: (topicId: string) => void
  onItemHover: (name: string | null) => void
  onZonesChanged: (zones: Record<string, boolean>) => void
  onZoneCleaned: (zoneId: string) => void
  onItemPlaced: (itemId: string, x: number, y: number) => void
}

interface ItemSprite {
  item: GameItem
  container: Container
  body: Graphics
  removed: boolean
}

export class GameEngine {
  private app: Application | null = null
  private roomContainer: Container | null = null
  private itemsLayer: Container | null = null
  private itemSprites = new Map<string, ItemSprite>()
  private level: LevelConfig
  private callbacks: GameEngineCallbacks
  private dropTargets: DropTargets = { trashBag: null, cardboardBox: null }
  private removedIds = new Set<string>()
  private pickedItemId: string | null = null
  private dragOffset = { x: 0, y: 0 }
  private pointerMoved = false
  private pickPointerStart: Point | null = null
  private zoneClearedState: Record<string, boolean> = {}
  private effectsLayer: Container | null = null
  private onCanvasPointerUp = (e: PointerEvent) => {
    this.finishPointerUp(e.clientX, e.clientY)
  }
  private onCanvasPointerMove = (e: PointerEvent) => {
    if (!this.pickedItemId || !this.app || e.buttons === 0) return
    this.movePickedItemAtClient(e.clientX, e.clientY)
  }
  private scale = 1
  private offset = { x: 0, y: 0 }

  constructor(level: LevelConfig, callbacks: GameEngineCallbacks) {
    this.level = level
    this.callbacks = callbacks
  }

  async init(
    container: HTMLElement,
    width: number,
    height: number,
    initialState?: GameEngineInitState,
  ) {
    const app = new Application()
    await app.init({
      width,
      height,
      backgroundAlpha: 0,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    })
    container.appendChild(app.canvas)
    this.app = app

    const root = new Container()
    app.stage.addChild(root)

    this.roomContainer = createRoomScene(this.level)
    this.fitRoomToCanvas(width, height)
    root.addChild(this.roomContainer)

    this.itemsLayer = new Container()
    this.itemsLayer.sortableChildren = true
    this.roomContainer.addChild(this.itemsLayer)

    this.effectsLayer = new Container()
    this.effectsLayer.sortableChildren = true
    this.effectsLayer.zIndex = 10000
    this.roomContainer.addChild(this.effectsLayer)

    for (const zone of this.level.zones) {
      this.zoneClearedState[zone.id] =
        initialState?.zonesCleared?.[zone.id] === true
    }

    this.spawnItems()

    if (initialState?.itemPositions && Object.keys(initialState.itemPositions).length > 0) {
      this.setItemPositions(initialState.itemPositions)
    }
    if (initialState?.removedItemIds && initialState.removedItemIds.length > 0) {
      this.setRemovedItems(initialState.removedItemIds)
    } else if (
      !initialState?.itemPositions ||
      Object.keys(initialState.itemPositions).length === 0
    ) {
      this.updateZones()
    }

    this.setupStageEvents()
    this.app.canvas.addEventListener('pointerup', this.onCanvasPointerUp)
    this.app.canvas.addEventListener('pointermove', this.onCanvasPointerMove)
  }

  setDropTargets(targets: DropTargets) {
    this.dropTargets = targets
  }

  setRemovedItems(ids: string[]) {
    this.removedIds = new Set(ids)
    for (const id of ids) {
      const sprite = this.itemSprites.get(id)
      if (sprite) {
        sprite.removed = true
        sprite.container.visible = false
      }
    }
    this.updateZones()
  }

  setItemPositions(positions: Record<string, { x: number; y: number }>) {
    for (const [id, pos] of Object.entries(positions)) {
      if (id === this.pickedItemId) continue
      const sprite = this.itemSprites.get(id)
      if (sprite && !sprite.removed) {
        sprite.container.position.set(pos.x, pos.y)
        sprite.item.x = pos.x
        sprite.item.y = pos.y
      }
    }
    this.sortItemsByZIndex()
    this.updateZones()
  }

  resize(width: number, height: number) {
    if (!this.app || !this.roomContainer) return
    this.app.renderer.resize(width, height)
    this.fitRoomToCanvas(width, height)
  }

  destroy() {
    this.app?.canvas.removeEventListener('pointerup', this.onCanvasPointerUp)
    this.app?.canvas.removeEventListener('pointermove', this.onCanvasPointerMove)
    this.app?.destroy(true, { children: true })
    this.app = null
  }

  getLevel(): LevelConfig {
    return this.level
  }

  updateLevel(level: LevelConfig) {
    this.level = level
    if (!this.app || !this.roomContainer || !this.itemsLayer) return

    this.roomContainer.removeChildren()
    const newRoom = createRoomScene(level)
    this.roomContainer.addChild(newRoom.children[0])
    // Rebuild room - simpler to recreate
    this.app.stage.removeChildren()
    const root = new Container()
    this.app.stage.addChild(root)
    this.roomContainer = createRoomScene(level)
    this.fitRoomToCanvas(this.app.screen.width, this.app.screen.height)
    root.addChild(this.roomContainer)
    this.itemsLayer = new Container()
    this.roomContainer.addChild(this.itemsLayer)
    this.itemSprites.clear()
    this.spawnItems()
    this.updateZones()
  }

  private fitRoomToCanvas(canvasW: number, canvasH: number) {
    if (!this.roomContainer || !this.app) return
    const { width, height } = this.level.room
    const padding = 16
    const scaleX = (canvasW - padding * 2) / width
    const scaleY = (canvasH - padding * 2) / height
    this.scale = Math.min(scaleX, scaleY)
    this.offset = {
      x: (canvasW - width * this.scale) / 2,
      y: (canvasH - height * this.scale) / 2,
    }
    this.roomContainer.scale.set(this.scale)
    this.roomContainer.position.set(this.offset.x, this.offset.y)
  }

  private spawnItems() {
    if (!this.itemsLayer) return
    for (const item of this.level.items) {
      if (this.removedIds.has(item.id)) continue
      this.createItemSprite(item)
    }
    this.sortItemsByZIndex()
  }

  private createItemSprite(item: GameItem) {
    if (!this.itemsLayer) return

    const container = new Container()
    container.position.set(item.x, item.y)
    container.eventMode = 'static'
    container.cursor = 'pointer'
    container.zIndex = item.zIndex

    const w = item.width ?? 44
    const h = item.height ?? 36
    container.hitArea = new Rectangle(-w / 2, -h / 2, w, h)

    const pType = primaryItemType(item.type)
    const body = new Graphics()
    body.eventMode = 'none'
    body.roundRect(-w / 2, -h / 2, w, h, 6)
    body.fill(ITEM_COLORS[pType])
    body.stroke({ width: 2, color: ITEM_BORDER[pType] })

    if (hasItemType(item.type, 'story')) {
      body.star(0, -h / 2 - 4, 5, 5, 2)
      body.fill(0xffe066)
    }

    const label = new Text({
      text: item.name.slice(0, 2),
      style: new TextStyle({
        fontSize: 10,
        fill: 0xffffff,
        fontFamily: 'PingFang SC, sans-serif',
      }),
    })
    label.anchor.set(0.5)
    label.alpha = 0.85
    label.eventMode = 'none'

    container.addChild(body)
    container.addChild(label)

    container.on('pointerover', () => {
      if (!this.itemSprites.get(item.id)?.removed) {
        this.callbacks.onItemHover(item.name)
      }
    })
    container.on('pointerout', () => this.callbacks.onItemHover(null))
    container.on('pointerdown', (e: FederatedPointerEvent) => {
      e.stopPropagation()
      this.handleItemClick(item.id, e)
    })

    this.itemsLayer.addChild(container)
    this.itemSprites.set(item.id, { item, container, body, removed: false })
  }

  private sortItemsByZIndex() {
    if (!this.itemsLayer) return
    this.itemsLayer.children.sort((a, b) => a.zIndex - b.zIndex)
  }

  private setupStageEvents() {
    if (!this.app) return
    this.app.stage.eventMode = 'static'
    this.app.stage.hitArea = this.app.screen
    this.app.stage.on('pointermove', (e) => this.handlePointerMove(e))
    this.app.stage.on('pointerup', (e) => this.handlePointerUp(e))
    this.app.stage.on('pointerupoutside', (e) => this.handlePointerUp(e))
    this.app.stage.on('pointerdown', (e) => this.handleStageClick(e))
  }

  private screenToRoom(global: Point): Point {
    if (!this.roomContainer) return global
    const local = this.roomContainer.toLocal(global)
    return { x: local.x, y: local.y }
  }

  private clientToRoom(clientX: number, clientY: number): Point {
    if (!this.app || !this.roomContainer) return { x: 0, y: 0 }
    const rect = this.app.canvas.getBoundingClientRect()
    const scaleX = this.app.canvas.width / rect.width
    const scaleY = this.app.canvas.height / rect.height
    return this.screenToRoom({
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    })
  }

  private handleItemClick(itemId: string, e: FederatedPointerEvent) {
    const sprite = this.itemSprites.get(itemId)
    if (!sprite || sprite.removed) return

    const types = getItemTypes(sprite.item.type)

    if (types.includes('trash')) {
      void this.collectTrash(itemId)
      return
    }

    if (types.includes('story') && sprite.item.storyTopicId) {
      this.callbacks.onStoryDiscovered(sprite.item.storyTopicId)
    }

    if (!this.isMovable(types)) return

    if (this.pickedItemId === itemId) {
      this.refreshPickDrag(e, sprite)
      return
    }

    if (this.pickedItemId && this.pickedItemId !== itemId) {
      this.commitPickedItem()
    }

    this.pickUpItem(itemId, e)
  }

  private isMovable(types: ReturnType<typeof getItemTypes>): boolean {
    return (
      types.includes('placeable') ||
      types.includes('story') ||
      types.includes('boyfriend')
    )
  }

  private refreshPickDrag(e: FederatedPointerEvent, sprite: ItemSprite) {
    const roomPos = this.screenToRoom(e.global)
    this.dragOffset = {
      x: roomPos.x - sprite.container.x,
      y: roomPos.y - sprite.container.y,
    }
    this.pickPointerStart = { x: e.clientX, y: e.clientY }
    this.pointerMoved = false
  }

  private pickUpItem(itemId: string, e: FederatedPointerEvent) {
    const sprite = this.itemSprites.get(itemId)
    if (!sprite) return

    this.pickedItemId = itemId
    this.pointerMoved = false
    this.pickPointerStart = { x: e.clientX, y: e.clientY }
    sprite.body.alpha = 0.75
    sprite.container.zIndex = 999
    this.sortItemsByZIndex()

    const roomPos = this.screenToRoom(e.global)
    this.dragOffset = {
      x: roomPos.x - sprite.container.x,
      y: roomPos.y - sprite.container.y,
    }
  }

  /** 放下当前拿起的物品（供统一保存位置） */
  private commitPickedItem(): boolean {
    if (!this.pickedItemId) return false

    const id = this.pickedItemId
    const sprite = this.itemSprites.get(id)
    if (!sprite) {
      this.pickedItemId = null
      return false
    }

    const x = sprite.container.x
    const y = sprite.container.y

    if (isBlockedByFurniture(x, y)) {
      sprite.container.position.set(sprite.item.x, sprite.item.y)
      this.pointerMoved = false
      this.pickPointerStart = null
      return false
    }

    sprite.item.x = x
    sprite.item.y = y
    sprite.body.alpha = 1
    sprite.container.zIndex = sprite.item.zIndex
    this.sortItemsByZIndex()
    this.callbacks.onItemPlaced(id, x, y)
    this.pickedItemId = null
    this.pointerMoved = false
    this.pickPointerStart = null
    this.updateZones()
    playDropSound()
    return true
  }

  private movePickedItemAtClient(clientX: number, clientY: number) {
    if (!this.pickedItemId) return

    const sprite = this.itemSprites.get(this.pickedItemId)
    if (!sprite) return

    const roomPos = this.clientToRoom(clientX, clientY)
    sprite.container.position.set(
      roomPos.x - this.dragOffset.x,
      roomPos.y - this.dragOffset.y,
    )

    if (this.pickPointerStart) {
      const dx = clientX - this.pickPointerStart.x
      const dy = clientY - this.pickPointerStart.y
      if (dx * dx + dy * dy > 25) {
        this.pointerMoved = true
      }
    }
  }

  private movePickedItem(e: FederatedPointerEvent) {
    if (e.buttons === 0) return
    this.movePickedItemAtClient(e.clientX, e.clientY)
  }

  private handlePointerMove(e: FederatedPointerEvent) {
    if (this.pickedItemId) {
      this.movePickedItem(e)
    }
  }

  private handlePointerUp(e: FederatedPointerEvent) {
    this.finishPointerUp(e.clientX, e.clientY)
  }

  private finishPointerUp(clientX: number, clientY: number) {
    if (!this.pickedItemId) return

    const sprite = this.itemSprites.get(this.pickedItemId)
    if (!sprite) return

    const types = getItemTypes(sprite.item.type)

    if (types.includes('boyfriend') && this.isOverCardboardBox(clientX, clientY)) {
      const id = this.pickedItemId
      this.pickedItemId = null
      this.pointerMoved = false
      this.pickPointerStart = null
      sprite.body.alpha = 1
      sprite.container.zIndex = sprite.item.zIndex
      void this.collectBoyfriend(id)
      return
    }

    if (this.pointerMoved) {
      this.commitPickedItem()
    }
  }

  private handleStageClick(e: FederatedPointerEvent) {
    if (!this.pickedItemId) return

    const roomPos = this.screenToRoom(e.global)
    const sprite = this.itemSprites.get(this.pickedItemId)
    if (!sprite) return

    sprite.container.position.set(roomPos.x, roomPos.y)
    this.commitPickedItem()
  }

  private isOverCardboardBox(clientX: number, clientY: number): boolean {
    const box = this.dropTargets.cardboardBox
    if (!box) return false
    return (
      clientX >= box.left &&
      clientX <= box.right &&
      clientY >= box.top &&
      clientY <= box.bottom
    )
  }

  private async collectTrash(itemId: string) {
    const sprite = this.itemSprites.get(itemId)
    if (!sprite || sprite.removed) return

    playTrashSound()
    const target = this.dropTargets.trashBag
    if (target && this.app) {
      const canvasRect = this.app.canvas.getBoundingClientRect()
      const targetX =
        ((target.left + target.width / 2 - canvasRect.left) / canvasRect.width) *
          this.level.room.width *
          this.scale +
        this.offset.x
      const targetY =
        ((target.top + target.height / 2 - canvasRect.top) / canvasRect.height) *
          this.level.room.height *
          this.scale +
        this.offset.y

      await this.animateTo(sprite.container, targetX / this.scale, targetY / this.scale)
    }

    sprite.removed = true
    sprite.container.visible = false
    this.callbacks.onTrashCollected(itemId)
    this.updateZones()
  }

  private async collectBoyfriend(itemId: string) {
    const sprite = this.itemSprites.get(itemId)
    if (!sprite || sprite.removed) return

    playDropSound()
    const target = this.dropTargets.cardboardBox
    if (target && this.app) {
      const canvasRect = this.app.canvas.getBoundingClientRect()
      const targetX =
        ((target.left + target.width / 2 - canvasRect.left) / canvasRect.width) *
          this.level.room.width *
          this.scale +
        this.offset.x
      const targetY =
        ((target.top + target.height / 2 - canvasRect.top) / canvasRect.height) *
          this.level.room.height *
          this.scale +
        this.offset.y

      await this.animateTo(sprite.container, targetX / this.scale, targetY / this.scale)
    }

    sprite.removed = true
    sprite.container.visible = false
    this.callbacks.onBoyfriendCollected(itemId)
    this.updateZones()
  }

  private animateTo(container: Container, tx: number, ty: number): Promise<void> {
    return new Promise((resolve) => {
      const sx = container.x
      const sy = container.y
      const duration = 350
      const start = performance.now()
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration)
        const eased = 1 - Math.pow(1 - t, 3)
        container.position.set(sx + (tx - sx) * eased, sy + (ty - sy) * eased)
        container.scale.set(1 - eased * 0.4)
        container.alpha = 1 - eased * 0.5
        if (t < 1) {
          requestAnimationFrame(tick)
        } else {
          resolve()
        }
      }
      requestAnimationFrame(tick)
    })
  }

  private updateZones() {
    const result: Record<string, boolean> = {}
    for (const zone of this.level.zones) {
      const clean = this.isZoneClean(zone)
      result[zone.id] = clean

      if (clean && !this.zoneClearedState[zone.id]) {
        this.zoneClearedState[zone.id] = true
        this.callbacks.onZoneCleaned(zone.id)
        if (this.effectsLayer) {
          void playZoneCleanSweep(this.effectsLayer, zone)
        }
      }
    }
    this.callbacks.onZonesChanged(result)
  }

  private isZoneClean(zone: ZoneConfig): boolean {
    for (const [, sprite] of this.itemSprites) {
      if (sprite.removed) continue
      const point = { x: sprite.container.x, y: sprite.container.y }
      if (pointInPolygon(point, zone.points)) {
        return false
      }
    }
    return true
  }
}
