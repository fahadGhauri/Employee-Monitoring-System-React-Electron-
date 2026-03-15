import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import Topbar from '../../components/layout/Topbar'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Badge from '../../components/ui/Badge'
import Avatar from '../../components/ui/Avatar'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { Plus, X, Check, XCircle, ChevronDown, ChevronUp } from 'lucide-react'

const PRIORITIES = ['low', 'medium', 'high']
const STATUSES = ['all', 'assigned', 'in_progress', 'submitted', 'approved', 'rejected']

export default function AdminTasks() {
  const { profile } = useAuth()
  const [tasks, setTasks] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [showCreate, setShowCreate] = useState(false)
  const [expanded, setExpanded] = useState(null)
  const [saving, setSaving] = useState(false)
  const [reviewingId, setReviewingId] = useState(null)
  const [comment, setComment] = useState('')
  const [form, setForm] = useState({
    title: '', description: '', assigned_to: '',
    priority: 'medium', due_date: '', estimated_hours: '', notes: ''
  })
  const [errors, setErrors] = useState({})

  useEffect(() => {
    loadTasks()
    loadEmployees()
  }, [])

  async function loadTasks() {
    const { data } = await supabase
      .from('tasks')
      .select(`
        *,
        profiles!tasks_assigned_to_fkey (full_name, avatar_url, department),
        task_submissions (id, title, status, submitted_at, reviewer_comment, notes, description)
      `)
      .order('created_at', { ascending: false })
    setTasks(data || [])
    setLoading(false)
  }

  async function loadEmployees() {
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, department')
      .eq('is_active', true)
      .in('role', ['employee', 'manager'])
    setEmployees(data || [])
  }

  function validate() {
    const e = {}
    if (!form.title.trim()) e.title = 'Title required'
    if (!form.assigned_to) e.assigned_to = 'Assign to someone'
    if (!form.due_date) e.due_date = 'Due date required'
    return e
  }

  async function createTask() {
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }
    setSaving(true)
    await supabase.from('tasks').insert({
      title: form.title,
      description: form.description,
      assigned_to: form.assigned_to,
      assigned_by: profile.id,
      priority: form.priority,
      due_date: form.due_date,
      estimated_hours: form.estimated_hours || null,
      notes: form.notes,
      status: 'assigned',
    })

    await supabase.from('notifications').insert({
      user_id: form.assigned_to,
      title: 'New task assigned',
      message: `You have been assigned: "${form.title}"`,
      type: 'info',
    })

    setShowCreate(false)
    setSaving(false)
    setForm({ title: '', description: '', assigned_to: '',
      priority: 'medium', due_date: '', estimated_hours: '', notes: '' })
    loadTasks()
  }

  async function reviewTask(submissionId, action) {
    if (action === 'rejected' && !comment.trim()) return
    setSaving(true)

    await supabase
      .from('task_submissions')
      .update({
        status: action,
        reviewer_comment: comment,
        reviewed_by: profile.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', submissionId)

    const submission = tasks
      .flatMap(t => t.task_submissions || [])
      .find(s => s.id === submissionId)

    const task = tasks.find(t =>
      t.task_submissions?.some(s => s.id === submissionId)
    )

    if (task) {
      await supabase
        .from('tasks')
        .update({ status: action === 'approved' ? 'completed' : 'rejected' })
        .eq('id', task.id)
    }

    setReviewingId(null)
    setComment('')
    setSaving(false)
    loadTasks()
  }

  const filtered = filter === 'all'
    ? tasks
    : tasks.filter(t => t.status === filter)

  if (loading) return <LoadingSpinner />

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="Task Management" subtitle="Create, assign and review tasks" />
      <div className="p-6">

        {/* Toolbar */}
        <div className="flex items-center gap-3 mb-5 flex-wrap">
          <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg flex-wrap">
            {STATUSES.map(s => (
              <button key={s}
                onClick={() => setFilter(s)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                  filter === s
                    ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                    : 'text-gray-500 dark:text-gray-400'
                }`}>
                {s}
              </button>
            ))}
          </div>
          <Button onClick={() => setShowCreate(true)} className="ml-auto">
            <Plus size={15} /> Create task
          </Button>
        </div>

        {/* Task list */}
        <div className="flex flex-col gap-3">
          {filtered.length === 0 ? (
            <div className="flex items-center justify-center py-16 text-gray-400 text-sm">
              No tasks found
            </div>
          ) : filtered.map(task => {
            const latestSub = task.task_submissions?.[task.task_submissions.length - 1]
            const isExpanded = expanded === task.id

            return (
              <div key={task.id} className="card">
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
                      <div className="flex gap-2 items-center flex-wrap">
                        <Badge label={task.priority} variant={task.priority} />
                        <Badge
                          label={task.status.replace('_', ' ')}
                          variant={task.status}
                        />
                        <button
                          onClick={() => setExpanded(isExpanded ? null : task.id)}
                          className="p-1 text-gray-400 hover:text-gray-600">
                          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <Avatar
                          name={task.profiles?.full_name || ''}
                          url={task.profiles?.avatar_url}
                          size="sm"
                        />
                        <span className="text-xs text-gray-500">
                          {task.profiles?.full_name}
                        </span>
                      </div>
                      {task.due_date && (
                        <span className="text-xs text-gray-400">
                          Due {new Date(task.due_date).toLocaleDateString('en-PK')}
                        </span>
                      )}
                    </div>

                    {/* Expanded: submission review */}
                    {isExpanded && latestSub && (
                      <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-800/50
                                      rounded-lg border border-gray-100 dark:border-gray-800">
                        <p className="text-xs font-medium text-gray-700
                                      dark:text-gray-300 mb-1">
                          Latest submission
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                          {latestSub.description}
                        </p>

                        {latestSub.status === 'pending' && (
                          reviewingId === latestSub.id ? (
                            <div className="flex flex-col gap-2">
                              <textarea
                                value={comment}
                                onChange={e => setComment(e.target.value)}
                                placeholder="Add comment (required for rejection)..."
                                rows={2}
                                className="input text-xs resize-none"
                              />
                              <div className="flex gap-2">
                                <button
                                  onClick={() => reviewTask(latestSub.id, 'approved')}
                                  disabled={saving}
                                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs
                                             font-medium bg-green-50 dark:bg-green-900/20
                                             text-green-700 dark:text-green-400 rounded-lg
                                             hover:bg-green-100 transition-colors">
                                  <Check size={12} /> Approve
                                </button>
                                <button
                                  onClick={() => reviewTask(latestSub.id, 'rejected')}
                                  disabled={saving || !comment.trim()}
                                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs
                                             font-medium bg-red-50 dark:bg-red-900/20
                                             text-red-700 dark:text-red-400 rounded-lg
                                             hover:bg-red-100 transition-colors
                                             disabled:opacity-50">
                                  <XCircle size={12} /> Reject
                                </button>
                                <button
                                  onClick={() => { setReviewingId(null); setComment('') }}
                                  className="text-xs text-gray-400 hover:text-gray-600 ml-auto">
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => setReviewingId(latestSub.id)}>
                              Review submission
                            </Button>
                          )
                        )}

                        {latestSub.reviewer_comment && (
                          <div className="mt-2 text-xs text-gray-500">
                            <span className="font-medium">Your comment: </span>
                            {latestSub.reviewer_comment}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Create Task Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4
                        bg-black/40 dark:bg-black/60 overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl
                          w-full max-w-lg border border-gray-200 dark:border-gray-800
                          my-4">
            <div className="flex items-center justify-between p-5 border-b
                            border-gray-100 dark:border-gray-800">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                Create task
              </h3>
              <button onClick={() => setShowCreate(false)}
                className="p-1.5 rounded-lg hover:bg-gray-100
                           dark:hover:bg-gray-800 text-gray-500">
                <X size={16} />
              </button>
            </div>
            <div className="p-5 flex flex-col gap-3 max-h-[70vh] overflow-y-auto">
              <Input label="Task title" value={form.title}
                onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                error={errors.title} required />

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  Description
                </label>
                <textarea value={form.description}
                  onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  rows={3} className="input resize-none"
                  placeholder="Task details..." />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  Assign to <span className="text-red-500">*</span>
                </label>
                <select value={form.assigned_to}
                  onChange={e => setForm(p => ({ ...p, assigned_to: e.target.value }))}
                  className="input">
                  <option value="">Select employee...</option>
                  {employees.map(e => (
                    <option key={e.id} value={e.id}>
                      {e.full_name} ({e.department})
                    </option>
                  ))}
                </select>
                {errors.assigned_to && (
                  <p className="text-xs text-red-500">{errors.assigned_to}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    Priority
                  </label>
                  <select value={form.priority}
                    onChange={e => setForm(p => ({ ...p, priority: e.target.value }))}
                    className="input capitalize">
                    {PRIORITIES.map(p => <option key={p}>{p}</option>)}
                  </select>
                </div>
                <Input label="Est. hours" type="number"
                  value={form.estimated_hours}
                  onChange={e => setForm(p => ({ ...p, estimated_hours: e.target.value }))}
                  placeholder="e.g. 4" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input label="Due date" type="date"
                  value={form.due_date}
                  onChange={e => setForm(p => ({ ...p, due_date: e.target.value }))}
                  error={errors.due_date} required />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  Notes / Instructions
                </label>
                <textarea value={form.notes}
                  onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                  rows={2} className="input resize-none"
                  placeholder="Special instructions..." />
              </div>
            </div>
            <div className="flex gap-2 justify-end px-5 pb-5 pt-3 border-t
                            border-gray-100 dark:border-gray-800">
              <Button variant="secondary" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button onClick={createTask} disabled={saving}>
                {saving ? 'Creating...' : 'Create task'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}