import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import Topbar from '../../components/layout/Topbar'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import Avatar from '../../components/ui/Avatar'
import { X, Monitor } from 'lucide-react'

export default function Screenshots() {
  const [screenshots, setScreenshots] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [empFilter, setEmpFilter] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [preview, setPreview] = useState(null)

  useEffect(() => { loadEmployees() }, [])
  useEffect(() => { loadScreenshots() }, [empFilter, date])

  async function loadEmployees() {
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name')
      .eq('role', 'employee')
    setEmployees(data || [])
  }

  // async function loadScreenshots() {
  //   setLoading(true)
  //   let query = supabase
  //     .from('screenshots')
  //     .select(`
  //       *,
  //       profiles!screenshots_employee_id_fkey (full_name, avatar_url)
  //     `)
  //     .gte('captured_at', `${date}T00:00:00`)
  //     .lte('captured_at', `${date}T23:59:59`)
  //     .order('captured_at', { ascending: false })

  //   if (empFilter) query = query.eq('employee_id', empFilter)

  //   const { data } = await query
  //   setScreenshots(data || [])
  //   setLoading(false)
  // }
  async function loadScreenshots() {
  setLoading(true)

  let query = supabase
    .from('screenshots')
    .select(`
      id,
      file_url,
      file_path,
      captured_at,
      session_time_minutes,
      employee_id,
      profiles!screenshots_employee_id_fkey (
        full_name,
        avatar_url
      )
    `)
    .gte('captured_at', `${date}T00:00:00.000Z`)
    .lte('captured_at', `${date}T23:59:59.999Z`)
    .order('captured_at', { ascending: false })

  if (empFilter) {
    query = query.eq('employee_id', empFilter)
  }

  const { data, error } = await query

  if (error) {
    console.error('Screenshots load error:', error.message)
    setLoading(false)
    return
  }

  console.log('Screenshots loaded:', data?.length)
  setScreenshots(data || [])
  setLoading(false)
}

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="Screenshots" subtitle="Employee screen monitoring" />
      <div className="p-6">

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <input type="date" value={date}
            onChange={e => setDate(e.target.value)}
            className="w-auto input" />
          <select value={empFilter}
            onChange={e => setEmpFilter(e.target.value)}
            className="w-auto input">
            <option value="">All employees</option>
            {employees.map(e => (
              <option key={e.id} value={e.id}>{e.full_name}</option>
            ))}
          </select>
          <span className="ml-auto text-xs text-gray-400">
            {screenshots.length} screenshots
          </span>
        </div>

        {loading ? <LoadingSpinner /> : screenshots.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <Monitor size={48} className="mb-3 opacity-20" />
            <p className="text-sm">No screenshots found</p>
            <p className="mt-1 text-xs">Screenshots upload via the desktop app</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {screenshots.map(ss => (
              <div key={ss.id}
                className="p-0 overflow-hidden transition-shadow cursor-pointer card hover:shadow-md group"
                onClick={() => setPreview(ss)}>
                {/* Thumbnail */}
                <div className="relative overflow-hidden bg-gray-100 aspect-video dark:bg-gray-800">
                  {ss.file_url ? (
                    <img src={ss.file_url} alt="screenshot"
                      className="object-cover w-full h-full transition-transform duration-200 group-hover:scale-105" />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <Monitor size={24} className="text-gray-400" />
                    </div>
                  )}
                </div>
                {/* Info */}
                <div className="p-2.5">
                  <div className="flex items-center gap-1.5">
                    <Avatar
                      name={ss.profiles?.full_name || ''}
                      url={ss.profiles?.avatar_url}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-gray-800 truncate dark:text-gray-200">
                        {ss.profiles?.full_name}
                      </p>
                      <p className="text-[10px] text-gray-400">
                        {new Date(ss.captured_at).toLocaleTimeString('en-PK', {
                          hour: '2-digit', minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
          onClick={() => setPreview(null)}>
          <div className="relative w-full max-w-3xl"
            onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setPreview(null)}
              className="absolute right-0 -top-10 text-white/70 hover:text-white">
              <X size={20} />
            </button>
            {preview.file_url
              ? <img src={preview.file_url} alt="screenshot"
                  className="w-full shadow-2xl rounded-xl" />
              : <div className="flex items-center justify-center text-gray-500 bg-gray-800 aspect-video rounded-xl">
                  No image available
                </div>
            }
            <div className="flex items-center gap-3 mt-3">
              <Avatar name={preview.profiles?.full_name || ''} size="sm" />
              <div>
                <p className="text-sm font-medium text-white">
                  {preview.profiles?.full_name}
                </p>
                <p className="text-xs text-gray-400">
                  {new Date(preview.captured_at).toLocaleString('en-PK')}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}