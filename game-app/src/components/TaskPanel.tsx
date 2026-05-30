import { useEffect, useMemo, useRef, useState } from 'react'
import type { LevelTaskConfig } from '../types/game'

interface TaskPanelProps {
  title: string
  tasks: LevelTaskConfig[]
  trashCollected: number
  trashTotal: number
  boyfriendCollected: number
  boyfriendTotal: number
  zonesCleared: Record<string, boolean>
}

export function TaskPanel({
  title,
  tasks,
  trashCollected,
  trashTotal,
  boyfriendCollected,
  boyfriendTotal,
  zonesCleared,
}: TaskPanelProps) {
  const doneMap = useMemo(
    () => ({
      trash: trashCollected >= trashTotal,
      boyfriend: boyfriendCollected >= boyfriendTotal,
    }),
    [trashCollected, trashTotal, boyfriendCollected, boyfriendTotal],
  )

  const renderLabel = (task: LevelTaskConfig) => {
    if (task.type === 'trash') {
      return `${task.label}（${trashCollected}/${trashTotal}）`
    }
    if (task.type === 'boyfriend') {
      return `${task.label}（${boyfriendCollected}/${boyfriendTotal}）`
    }
    if (task.type === 'zone' && task.zoneId) {
      const cleared = zonesCleared[task.zoneId] === true
      return cleared ? `${task.label}（完成）` : task.label
    }
    return task.label
  }

  const isDone = (task: LevelTaskConfig) => {
    if (task.type === 'trash') return doneMap.trash
    if (task.type === 'boyfriend') return doneMap.boyfriend
    if (task.type === 'zone' && task.zoneId) {
      return zonesCleared[task.zoneId] === true
    }
    return false
  }

  return (
    <div className="rounded-xl border border-white/10 bg-black/50 px-4 py-3 backdrop-blur-md">
      <h2 className="mb-2 text-xs font-medium tracking-wide text-amber-200/80">
        {title}
      </h2>
      <ul className="space-y-1.5 text-sm">
        {tasks.map((task) => (
          <TaskLine
            key={task.key}
            icon={task.icon}
            label={renderLabel(task)}
            done={isDone(task)}
          />
        ))}
      </ul>
    </div>
  )
}

interface TaskLineProps {
  icon: string
  label: string
  done: boolean
}

function TaskLine({ icon, label, done }: TaskLineProps) {
  const [playAnimation, setPlayAnimation] = useState(false)
  const prevDone = useRef<boolean | null>(null)

  useEffect(() => {
    if (prevDone.current === null) {
      prevDone.current = done
      return
    }
    if (done && !prevDone.current) {
      setPlayAnimation(true)
    }
    if (!done) {
      setPlayAnimation(false)
    }
    prevDone.current = done
  }, [done])

  return (
    <li
      className={`flex items-center gap-2 transition-colors duration-500 ${
        done ? 'text-white/35' : ''
      }`}
    >
      <span>{icon}</span>
      <span className="relative inline-block">
        <span className={done ? 'task-done-text' : ''}>{label}</span>
        {done && (
          <span
            className={
              playAnimation
                ? 'task-strike-line'
                : 'task-strike-line task-strike-line--static'
            }
            aria-hidden="true"
          />
        )}
      </span>
    </li>
  )
}
