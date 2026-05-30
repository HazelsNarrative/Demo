import { Container, Graphics } from 'pixi.js'
import type { LevelConfig } from '../types/game'

/** 沙发区域（左上角） */
export const SOFA_BOUNDS = { x: 70, y: 120, w: 300, h: 140 }

/** 地毯区域（中间，不含右侧柜区） */
export const RUG_BOUNDS = { x: 225, y: 279, w: 450, h: 217 }

export function createRoomScene(level: LevelConfig): Container {
  const room = new Container()
  room.sortableChildren = true
  const { width, height, backgroundColor } = level.room

  const floor = new Graphics()
  floor.rect(0, 0, width, height)
  floor.fill(backgroundColor)
  room.addChild(floor)

  drawWall(room, width, height)
  drawWindow(room, width)
  drawRug(room)
  drawSofa(room)
  drawCoffeeTable(room)
  drawTvStand(room, width)
  drawSideTable(room)
  drawCabinets(room, width, height)

  return room
}

function drawWall(room: Container, width: number, height: number) {
  const wall = new Graphics()
  wall.poly([
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: 90 },
    { x: 0, y: 90 },
  ])
  wall.fill(0xe8ddd0)
  wall.poly([
    { x: 0, y: 0 },
    { x: 60, y: 40 },
    { x: 60, y: height },
    { x: 0, y: height - 40 },
  ])
  wall.fill(0xd4c8bc)
  room.addChild(wall)
}

function drawWindow(room: Container, width: number) {
  const windowFrame = new Graphics()
  windowFrame.rect(width - 180, 20, 120, 60)
  windowFrame.fill(0xa8d8ea)
  windowFrame.stroke({ width: 3, color: 0x8a7a6a })
  windowFrame.moveTo(width - 120, 20)
  windowFrame.lineTo(width - 120, 80)
  windowFrame.moveTo(width - 180, 50)
  windowFrame.lineTo(width - 60, 50)
  windowFrame.stroke({ width: 2, color: 0x8a7a6a })
  room.addChild(windowFrame)
}

function drawRug(room: Container) {
  const { x, y, w, h } = RUG_BOUNDS
  const rug = new Graphics()
  rug.roundRect(x, y, w, h, 8)
  rug.fill(0xb8907a)
  rug.stroke({ width: 2, color: 0x9a7060 })
  room.addChild(rug)
}

function drawSofa(room: Container) {
  const { x, y } = SOFA_BOUNDS
  const sofa = new Graphics()
  sofa.roundRect(x + 20, y + 20, 260, 100, 12)
  sofa.fill(0x7a9a8a)
  sofa.stroke({ width: 2, color: 0x5a7a6a })
  sofa.roundRect(x + 20, y, 260, 30, 8)
  sofa.fill(0x6a8a7a)
  sofa.roundRect(x, y + 30, 30, 90, 6)
  sofa.fill(0x6a8a7a)
  sofa.roundRect(x + 270, y + 30, 30, 90, 6)
  sofa.fill(0x6a8a7a)
  room.addChild(sofa)
}

function drawCoffeeTable(room: Container) {
  const table = new Graphics()
  table.roundRect(280, 300, 160, 80, 6)
  table.fill(0xc4a882)
  table.stroke({ width: 2, color: 0x9a7858 })
  table.rect(300, 378, 8, 40)
  table.rect(412, 378, 8, 40)
  table.fill(0x9a7858)
  room.addChild(table)
}

function drawTvStand(room: Container, width: number) {
  const stand = new Graphics()
  stand.roundRect(width - 280, 100, 200, 50, 4)
  stand.fill(0x6a5a4a)
  stand.rect(width - 230, 60, 100, 45)
  stand.fill(0x3a3a4a)
  stand.stroke({ width: 2, color: 0x2a2a3a })
  room.addChild(stand)
}

function drawSideTable(room: Container) {
  const side = new Graphics()
  side.roundRect(420, 160, 60, 60, 4)
  side.fill(0xc4a882)
  side.rect(445, 218, 10, 35)
  side.fill(0x9a7858)
  room.addChild(side)
}

function drawCabinets(room: Container, width: number, height: number) {
  const cabinetA = new Graphics()
  cabinetA.roundRect(width - 195, height - 260, 85, 130, 4)
  cabinetA.fill(0x8a7058)
  cabinetA.stroke({ width: 2, color: 0x6a5040 })
  cabinetA.rect(width - 180, height - 240, 55, 3)
  cabinetA.rect(width - 180, height - 200, 55, 3)
  cabinetA.fill(0x6a5040)
  room.addChild(cabinetA)

  const cabinetB = new Graphics()
  cabinetB.roundRect(width - 100, height - 280, 80, 150, 4)
  cabinetB.fill(0x7a6550)
  cabinetB.stroke({ width: 2, color: 0x5a4538 })
  cabinetB.rect(width - 85, height - 255, 50, 3)
  cabinetB.rect(width - 85, height - 210, 50, 3)
  cabinetB.fill(0x5a4538)
  room.addChild(cabinetB)
}

export const FURNITURE_BLOCKERS = [
  SOFA_BOUNDS,
  { x: 280, y: 300, w: 160, h: 120 },
  { x: 420, y: 160, w: 60, h: 95 },
  { x: 620, y: 60, w: 200, h: 95 },
  { x: 705, y: 360, w: 85, h: 130 },
  { x: 800, y: 340, w: 80, h: 150 },
]

export function isBlockedByFurniture(x: number, y: number): boolean {
  return FURNITURE_BLOCKERS.some(
    (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h,
  )
}
