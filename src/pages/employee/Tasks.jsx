import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import Topbar from '../../components/layout/Topbar'
import Badge from '../../components/ui/Badge'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { Calendar, Clock, AlertCircle } from 'lucide-react'

export default function Tasks() {
  const { profile } = useAuth()
  const [tasks, setTasks] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (profile?.id) loadTasks()
  }, [profile])

  async function loadTasks() {
    const { data } = await supabase
      .from('tasks')
      .select(`
        *,
        task_submissions (id, status, reviewer_comment, submitted_at)
      `)
      .eq('assigned_to', profile.id)
      .order('created_at', { ascending: false })
    setTasks(data || [])
    setLoading(false)
  }

  const filtered = filter === 'all'
    ? tasks
    : tasks.filter(t => t.status === filter)

  const tabs = [
    { key: 'all', label: 'All' },
    { key: 'assigned', label: 'Assigned' },
    { key: 'in_progress', label: 'In Progress' },
    { key: 'submitted', label: 'Submitted' },
    { key: 'approved', label: 'Approved' },
    { key: 'rejected', label: 'Rejected' },
  ]

  if (loading) return <LoadingSpinner />

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="My Tasks" subtitle="All tasks assigned to you" />
      <div className="p-6">
        {/* Filter tabs */}
        <div className="flex gap-1 mb-5 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg w-fit flex-wrap">
          {tabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                filter === tab.key
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <AlertCircle size={40} className="mb-3 opacity-30" />
            <p className="text-sm">No tasks found</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filtered.map(task => {
              const lastSub = task.task_submissions?.[task.task_submissions.length - 1]
              return (
                <div key={task.id} className="card hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-3">
                    <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
                      task.priority === 'high'   ? 'bg-red-500' :
                      task.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                    }`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <h3 className="text-sm font-medium text-gray-900 dark:text-white">
                          {task.title}
                        </h3>
                        <div className="flex gap-2 flex-wrap">
                          <Badge
                            label={task.priority}
                            variant={task.priority}
                          />
                          <Badge
                            label={task.status.replace('_', ' ')}
                            variant={task.status}
                          />
                        </div>
                      </div>

                      {task.description && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                          {task.description}
                        </p>
                      )}

                      <div className="flex gap-4 mt-2 flex-wrap">
                        {task.due_date && (
                          <span className="flex items-center gap-1 text-xs text-gray-400">
                            <Calendar size={12} />
                            Due {new Date(task.due_date).toLocaleDateString('en-PK')}
                          </span>
                        )}
                        {task.estimated_hours && (
                          <span className="flex items-center gap-1 text-xs text-gray-400">
                            <Clock size={12} />
                            {task.estimated_hours}h estimated
                          </span>
                        )}
                      </div>

                      {lastSub?.reviewer_comment && (
                        <div className="mt-2 p-2.5 bg-yellow-50 dark:bg-yellow-900/20
                                        border border-yellow-200 dark:border-yellow-800
                                        rounded-lg">
                          <p className="text-xs font-medium text-yellow-700 dark:text-yellow-400">
                            Manager feedback:
                          </p>
                          <p className="text-xs text-yellow-600 dark:text-yellow-500 mt-0.5">
                            {lastSub.reviewer_comment}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}