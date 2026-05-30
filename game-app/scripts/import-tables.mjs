/**
 * 配表导入脚本
 * 读取 tables/*.csv → 生成 src/data/generated/*.json
 *
 * 用法: npm run import-tables
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const TABLES_DIR = join(ROOT, 'tables')
const OUT_DIR = join(ROOT, 'src/data/generated')

function parseCSV(text) {
  const rows = []
  let row = []
  let cell = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const next = text[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        cell += ch
      }
      continue
    }

    if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i++
      row.push(cell)
      cell = ''
      if (row.some((c) => c.trim() !== '') || row.length > 1) {
        rows.push(row)
      }
      row = []
    } else {
      cell += ch
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }

  if (rows.length === 0) return []

  const headers = rows[0].map((h) => h.trim())
  return rows.slice(1).map((cells) => {
    const obj = {}
    headers.forEach((header, idx) => {
      obj[header] = (cells[idx] ?? '').trim()
    })
    return obj
  })
}

function readTable(filename) {
  const path = join(TABLES_DIR, filename)
  const raw = readFileSync(path, 'utf-8').replace(/^\uFEFF/, '')
  return parseCSV(raw)
}

function parsePoints(raw) {
  if (!raw) return []
  return raw.split('|').map((pair) => {
    const [x, y] = pair.split(',').map(Number)
    return { x, y }
  })
}

function parseTypes(raw) {
  if (!raw) return ['placeable']
  if (raw.includes('|')) return raw.split('|').map((t) => t.trim())
  if (raw.includes(',')) return raw.split(',').map((t) => t.trim())
  return [raw.trim()]
}

function parseMultiline(raw) {
  if (!raw) return []
  return raw.split('|').map((s) => s.trim()).filter(Boolean)
}

function num(raw, fallback = 0) {
  const n = Number(raw)
  return Number.isFinite(n) ? n : fallback
}

function buildLevels() {
  const levels = readTable('Level.csv')
  const tasks = readTable('LevelTasks.csv')
  const zones = readTable('LevelZones.csv')
  const items = readTable('LevelItems.csv')

  const result = {}

  for (const row of levels) {
    const id = row.level_id
    if (!id) continue

    const levelTasks = tasks
      .filter((t) => t.level_id === id)
      .sort((a, b) => num(a.sort_order) - num(b.sort_order))

    const zoneIds = levelTasks
      .filter((t) => t.task_type === 'zone')
      .map((t) => t.zone_id)
      .filter(Boolean)

    const levelZones = zones
      .filter((z) => z.level_id === id)
      .map((z) => ({
        id: z.zone_id,
        name: z.zone_id,
        label: z.zone_label,
        cleanCondition: z.clean_condition || 'noItems',
        points: parsePoints(z.points),
      }))

    const levelItems = items
      .filter((it) => it.level_id === id)
      .map((it) => {
        const item = {
          id: it.item_id,
          name: it.item_name,
          type: parseTypes(it.item_type),
          x: num(it.x),
          y: num(it.y),
          zIndex: num(it.z_index, 5),
        }
        if (it.rotation) item.rotation = num(it.rotation)
        if (it.width) item.width = num(it.width)
        if (it.height) item.height = num(it.height)
        if (it.story_topic_id) item.storyTopicId = it.story_topic_id
        return item
      })

    result[id] = {
      id,
      name: row.level_name,
      ui: {
        gameTitle: row.game_title || '断舍离',
        subtitle: row.subtitle || '',
        introText: row.intro_text || '',
        introTips: parseMultiline(row.intro_tips),
        startButtonText: row.start_button || '开始整理',
        taskPanelTitle: row.task_panel_title || '今日整理目标',
      },
      room: {
        width: num(row.room_width, 900),
        height: num(row.room_height, 620),
        backgroundColor: row.bg_color || '#c8b8a8',
      },
      objectives: {
        trash: num(row.trash_target),
        boyfriend: num(row.boyfriend_target),
        zones: zoneIds,
      },
      npc: {
        name: row.npc_name,
        mood: row.npc_mood,
      },
      tasks: levelTasks.map((t) => ({
        key: t.task_key,
        type: t.task_type,
        icon: t.icon,
        label: t.display_label,
        zoneId: t.zone_id || undefined,
      })),
      zones: levelZones,
      items: levelItems,
    }
  }

  return result
}

function buildDialogue() {
  const rows = readTable('Dialogue.csv')

  const choicesByNode = {}
  const nodesMap = {}
  const topicsMap = {}
  const itemTriggers = {}
  const endingsMap = {}

  for (const row of rows) {
    const type = row.record_type
    if (!type) continue

    switch (type) {
      case 'topic': {
        if (!row.topic_id) break
        topicsMap[row.topic_id] = {
          title: row.title,
          startNodeId: row.start_node_id,
        }
        break
      }
      case 'node': {
        if (!row.node_id) break
        const node = {
          id: row.node_id,
          speaker: row.speaker,
          text: row.text,
        }
        if (row.topic_id) node.topicId = row.topic_id
        nodesMap[row.node_id] = node
        break
      }
      case 'choice': {
        if (!row.node_id || !row.choice_id) break
        if (!choicesByNode[row.node_id]) choicesByNode[row.node_id] = []
        choicesByNode[row.node_id].push({
          id: row.choice_id,
          text: row.text,
          ...(row.next_node_id ? { nextNodeId: row.next_node_id } : {}),
          ...(row.ending_flag ? { endingFlag: row.ending_flag } : {}),
        })
        break
      }
      case 'trigger': {
        if (!row.item_id) break
        itemTriggers[row.item_id] = {
          topicId: row.topic_id,
          ...(row.note ? { note: row.note } : {}),
        }
        break
      }
      case 'ending': {
        if (!row.ending_id) break
        const ending = {
          title: row.title,
          text: row.text,
        }
        if (row.condition_flag) {
          ending.condition = { flag: row.condition_flag }
        }
        endingsMap[row.ending_id] = ending
        break
      }
    }
  }

  for (const [nodeId, node] of Object.entries(nodesMap)) {
    if (choicesByNode[nodeId]?.length) {
      node.choices = choicesByNode[nodeId]
    }
  }

  return {
    itemTriggers,
    topics: topicsMap,
    nodes: nodesMap,
    endings: endingsMap,
  }
}

function main() {
  mkdirSync(OUT_DIR, { recursive: true })

  const levels = buildLevels()
  const dialogue = buildDialogue()

  for (const [id, level] of Object.entries(levels)) {
    const outPath = join(OUT_DIR, `${id}.json`)
    writeFileSync(outPath, JSON.stringify(level, null, 2) + '\n', 'utf-8')
    console.log(`✓ ${outPath}`)
  }

  const dialoguePath = join(OUT_DIR, 'dialogue.json')
  writeFileSync(dialoguePath, JSON.stringify(dialogue, null, 2) + '\n', 'utf-8')
  console.log(`✓ ${dialoguePath}`)

  const manifest = {
    defaultLevelId: Object.keys(levels)[0] ?? 'level1',
    levels: Object.keys(levels),
  }
  writeFileSync(
    join(OUT_DIR, 'manifest.json'),
    JSON.stringify(manifest, null, 2) + '\n',
    'utf-8',
  )
  console.log(`✓ ${join(OUT_DIR, 'manifest.json')}`)

  const tableFiles = readdirSync(TABLES_DIR).filter((f) => f.endsWith('.csv'))
  console.log(`\n已从 ${tableFiles.length} 张配表导入 ${Object.keys(levels).length} 个关卡。`)
}

main()
