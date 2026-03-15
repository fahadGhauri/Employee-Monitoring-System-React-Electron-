import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import Topbar from '../../components/layout/Topbar'
import Badge from '../../components/ui/Badge'
import Avatar from '../../components/ui/Avatar'
import LoadingSpinner from '../../components/ui/LoadingSpinner'

const COLUMNS = [
  { key: 'assigned',    label: 'To Do',       color: 'border-t-blue-400' },
  { key: 'in_progress', label: 'In Progress',  color: 'border-t-yellow-400' },
  { key: 'submitted',   label: 'Submitted',    color: 'border-t-purple-400' },
  { key: 'approved',    label: 'Approved',     color: 'border-t-green-400' },
  { key: 'rejected',    label: 'Rejected',     color: 'border-t-red-400' },
]

export default function TaskBoard() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [dragging, setDragging] = useState(null)

  useEffect(() => { loadTasks() }, [])

  async function loadTasks() {
    const { data } = await supabase
      .from('tasks')
      .select(`
        *,
        profiles!tasks_assigned_to_fkey (full_name, avatar_url)
      `)
      .order('created_at', { ascending: false })
    setTasks(data || [])
    setLoading(false)
  }

  async function moveTask(taskId, newStatus) {
    setTasks(prev =>
      prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t)
    )
    await supabase
      .from('tasks')
      .update({ status: newStatus })
      .eq('id', taskId)
  }

  function onDragStart(e, task) {
    setDragging(task)
    e.dataTransfer.effectAllowed = 'move'
  }

  function onDragOver(e) {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  function onDrop(e, colKey) {
    e.preventDefault()
    if (dragging && dragging.status !== colKey) {
      moveTask(dragging.id, colKey)
    }
    setDragging(null)
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="Task Board" subtitle="Drag and drop to update task status" />
      <div className="p-6 overflow-x-auto">
        <div className="flex gap-4 min-w-max">
          {COLUMNS.map(col => {
            const colTasks = tasks.filter(t => t.status === col.key)
            return (
              <div key={col.key}
                className="flex flex-col w-64"
                onDragOver={onDragOver}
                onDrop={e => onDrop(e, col.key)}>

                {/* Column header */}
                <div className={`card border-t-4 ${col.color} mb-3 py-3`}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {col.label}
                    </span>
                    <span className="text-xs text-gray-400 bg-gray-100
                                     dark:bg-gray-800 px-2 py-0.5 rounded-full">
                      {colTasks.length}
                    </span>
                  </div>
                </div>

                {/* Task cards */}
                <div className="flex flex-col gap-2 min-h-[200px]">
                  {colTasks.map(task => (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={e => onDragStart(e, task)}
                      className={`card cursor-grab active:cursor-grabbing
                                  hover:shadow-md transition-all select-none ${
                        dragging?.id === task.id ? 'opacity-50 scale-95' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <p className="text-xs font-medium leading-snug text-gray-900 dark:text-white">
                          {task.title}
                        </p>
                        <div className={`w-2 h-2 rounded-full flex-shrink-0 mt-1 ${
                          task.priority === 'high'   ? 'bg-red-500' :
                          task.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                        }`} />
                      </div>

                      {task.description && (
                        <p className="text-[10px] text-gray-400 line-clamp-2 mb-2">
                          {task.description}
                        </p>
                      )}

                      <div className="flex items-center justify-between mt-1">
                        <div className="flex items-center gap-1.5">
                          <Avatar
                            name={task.profiles?.full_name || ''}
                            url={task.profiles?.avatar_url}
                            size="sm"
                          />
                          <span className="text-[10px] text-gray-400 truncate max-w-[80px]">
                            {task.profiles?.full_name?.split(' ')[0]}
                          </span>
                        </div>
                        {task.due_date && (
                          <span className="text-[10px] text-gray-400">
                            {new Date(task.due_date).toLocaleDateString('en-PK', {
                              month: 'short', day: 'numeric'
                            })}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}

                  {colTasks.length === 0 && (
                    <div className="flex items-center justify-center h-20 text-xs text-gray-400 border-2 border-gray-200 border-dashed dark:border-gray-700 rounded-xl">
                      Drop here
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
