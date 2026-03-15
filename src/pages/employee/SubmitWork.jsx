import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import Topbar from '../../components/layout/Topbar'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { Upload, CheckCircle } from 'lucide-react'

export default function SubmitWork() {
  const { profile } = useAuth()
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [files, setFiles] = useState([])
  const [form, setForm] = useState({
    task_id: '', title: '', description: '',
    time_spent_minutes: '', notes: ''
  })
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (profile?.id) loadAssignedTasks()
  }, [profile])

  async function loadAssignedTasks() {
    const { data } = await supabase
      .from('tasks')
      .select('id, title')
      .eq('assigned_to', profile.id)
      .in('status', ['assigned', 'in_progress', 'rejected'])
    setTasks(data || [])
    setLoading(false)
  }

  function validate() {
    const e = {}
    if (!form.task_id) e.task_id = 'Select a task'
    if (!form.title.trim()) e.title = 'Title required'
    if (!form.description.trim()) e.description = 'Description required'
    if (!form.time_spent_minutes) e.time_spent_minutes = 'Time spent required'
    return e
  }

  async function handleSubmit() {
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }
    setSubmitting(true)

    // 1. Insert submission
    const { data: sub, error } = await supabase
      .from('task_submissions')
      .insert({
        task_id: form.task_id,
        employee_id: profile.id,
        title: form.title,
        description: form.description,
        time_spent_minutes: parseInt(form.time_spent_minutes),
        notes: form.notes,
        status: 'pending',
      })
      .select()
      .single()

    if (error) { setSubmitting(false); return }

    // 2. Upload files
    for (const file of files) {
      const path = `${profile.id}/${sub.id}/${file.name}`
      const { data: uploaded } = await supabase.storage
        .from('task-files')
        .upload(path, file)

      if (uploaded) {
        const { data: { publicUrl } } = supabase.storage
          .from('task-files')
          .getPublicUrl(path)

        await supabase.from('submission_files').insert({
          submission_id: sub.id,
          file_name: file.name,
          file_path: path,
          file_url: publicUrl,
          file_size: file.size,
        })
      }
    }

    // 3. Update task status → submitted
    await supabase
      .from('tasks')
      .update({ status: 'submitted' })
      .eq('id', form.task_id)

    // 4. Notify admin
    await supabase.from('notifications').insert({
      user_id: profile.id,
      title: 'Work submitted',
      message: `Your submission "${form.title}" is pending review.`,
      type: 'info',
    })

    setSuccess(true)
    setSubmitting(false)
    setForm({ task_id: '', title: '', description: '', time_spent_minutes: '', notes: '' })
    setFiles([])
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="Submit Work" subtitle="Submit your completed task for review" />
      <div className="p-6 max-w-2xl">
        {success && (
          <div className="flex items-center gap-3 mb-5 p-4 bg-success-50
                          dark:bg-green-900/20 border border-green-200
                          dark:border-green-800 rounded-xl">
            <CheckCircle size={18} className="text-success-600 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-success-600 dark:text-green-400">
                Work submitted successfully!
              </p>
              <p className="text-xs text-green-500 mt-0.5">
                Your manager will review and respond soon.
              </p>
            </div>
          </div>
        )}

        <div className="card flex flex-col gap-4">
          {/* Task select */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
              Select task <span className="text-red-500">*</span>
            </label>
            <select
              value={form.task_id}
              onChange={e => setForm(p => ({ ...p, task_id: e.target.value }))}
              className="input"
            >
              <option value="">Choose a task...</option>
              {tasks.map(t => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
            {errors.task_id && <p className="text-xs text-red-500">{errors.task_id}</p>}
          </div>

          <Input
            label="Submission title"
            value={form.title}
            onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
            placeholder="e.g. Completed homepage redesign"
            error={errors.title}
            required
          />

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
              What did you do? <span className="text-red-500">*</span>
            </label>
            <textarea
              value={form.description}
              onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              rows={4}
              placeholder="Describe the work you completed..."
              className="input resize-none"
            />
            {errors.description && (
              <p className="text-xs text-red-500">{errors.description}</p>
            )}
          </div>

          <Input
            label="Time spent (minutes)"
            type="number"
            value={form.time_spent_minutes}
            onChange={e => setForm(p => ({ ...p, time_spent_minutes: e.target.value }))}
            placeholder="e.g. 120"
            error={errors.time_spent_minutes}
            required
          />

          {/* File upload */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
              Attach files (optional)
            </label>
            <label className="flex flex-col items-center justify-center gap-2 p-6
                               border-2 border-dashed border-gray-200 dark:border-gray-700
                               rounded-lg cursor-pointer hover:border-primary-400
                               dark:hover:border-primary-600 transition-colors">
              <Upload size={20} className="text-gray-400" />
              <span className="text-xs text-gray-400">
                Click to upload or drag & drop
              </span>
              <input
                type="file"
                multiple
                className="hidden"
                onChange={e => setFiles(Array.from(e.target.files))}
              />
            </label>
            {files.length > 0 && (
              <div className="flex flex-col gap-1 mt-1">
                {files.map((f, i) => (
                  <span key={i} className="text-xs text-gray-500 dark:text-gray-400">
                    {f.name} ({(f.size / 1024).toFixed(1)} KB)
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
              Additional notes
            </label>
            <textarea
              value={form.notes}
              onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
              rows={2}
              placeholder="Any extra info for your manager..."
              className="input resize-none"
            />
          </div>

          <Button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full mt-1"
          >
            {submitting ? 'Submitting...' : 'Submit work'}
          </Button>
        </div>
      </div>
    </div>
  )
}