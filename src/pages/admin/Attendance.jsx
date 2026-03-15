import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import Topbar from '../../components/layout/Topbar'
import Avatar from '../../components/ui/Avatar'
import Badge from '../../components/ui/Badge'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { Download, Filter } from 'lucide-react'
import { formatMinutes } from '../../utils/productivity'

export default function Attendance() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [dept, setDept] = useState('')
  const [departments, setDepartments] = useState([])

  useEffect(() => { loadDepts() }, [])
  useEffect(() => { loadSessions() }, [date, dept])

  async function loadDepts() {
    const { data } = await supabase
      .from('profiles')
      .select('department')
      .not('department', 'is', null)
    const unique = [...new Set(data?.map(p => p.department).filter(Boolean))]
    setDepartments(unique)
  }

  async function loadSessions() {
    setLoading(true)
    let query = supabase
      .from('work_sessions')
      .select(`
        *,
        profiles!work_sessions_employee_id_fkey (
          full_name, department, avatar_url, role
        )
      `)
      .eq('date', date)
      .order('check_in', { ascending: false })

    const { data } = await query
    let result = data || []
    if (dept) result = result.filter(s => s.profiles?.department === dept)
    setSessions(result)
    setLoading(false)
  }

  function exportCSV() {
    const headers = ['Name', 'Department', 'Check In', 'Check Out',
      'Work Hours', 'Break', 'Productivity']
    const rows = sessions.map(s => [
      s.profiles?.full_name,
      s.profiles?.department,
      s.check_in ? new Date(s.check_in).toLocaleTimeString() : '',
      s.check_out ? new Date(s.check_out).toLocaleTimeString() : '',
      formatMinutes(s.total_work_minutes),
      formatMinutes(s.total_break_minutes),
      `${Math.round(s.productivity_score)}%`
    ])
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `attendance_${date}.csv`
    a.click()
  }

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="Attendance" subtitle="Daily attendance records" />
      <div className="p-6">

        {/* Filters */}
        <div className="flex items-center gap-3 mb-5 flex-wrap">
          <div className="flex items-center gap-2">
            <Filter size={14} className="text-gray-400" />
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="input w-auto"
            />
          </div>
          <select
            value={dept}
            onChange={e => setDept(e.target.value)}
            className="input w-auto"
          >
            <option value="">All departments</option>
            {departments.map(d => <option key={d}>{d}</option>)}
          </select>
          <button
            onClick={exportCSV}
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium
                       text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-900
                       border border-gray-200 dark:border-gray-700 rounded-lg
                       hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors ml-auto"
          >
            <Download size={13} /> Export CSV
          </button>
        </div>

        {loading ? <LoadingSpinner /> : (
          <div className="card p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-800/50">
                  <tr>
                    {['Employee', 'Dept', 'Check In', 'Check Out',
                      'Work Hours', 'Break', 'Idle', 'Productivity', 'Status'].map(h => (
                      <th key={h}
                        className="text-left px-4 py-3 text-xs font-medium
                                   text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {sessions.length === 0 ? (
                    <tr>
                      <td colSpan={9}
                        className="px-4 py-12 text-center text-sm text-gray-400">
                        No attendance records for this date
                      </td>
                    </tr>
                  ) : sessions.map(s => (
                    <tr key={s.id}
                      className="hover:bg-gray-50 dark:hover:bg-gray-800/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar name={s.profiles?.full_name || ''} size="sm" />
                          <span className="text-sm text-gray-900 dark:text-white">
                            {s.profiles?.full_name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400">
                        {s.profiles?.department}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600 dark:text-gray-400">
                        {new Date(s.check_in).toLocaleTimeString('en-PK', {
                          hour: '2-digit', minute: '2-digit'
                        })}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600 dark:text-gray-400">
                        {s.check_out
                          ? new Date(s.check_out).toLocaleTimeString('en-PK', {
                              hour: '2-digit', minute: '2-digit'
                            })
                          : <Badge label="Active" variant="active" />}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium
                                     text-gray-700 dark:text-gray-300">
                        {formatMinutes(s.total_work_minutes)}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400">
                        {formatMinutes(s.total_break_minutes)}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400">
                        {formatMinutes(s.total_idle_minutes)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-medium ${
                          s.productivity_score >= 75 ? 'text-green-600' :
                          s.productivity_score >= 50 ? 'text-yellow-600' : 'text-red-500'
                        }`}>
                          {Math.round(s.productivity_score)}%
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          label={s.check_out ? 'Done' : 'Active'}
                          variant={s.check_out ? 'approved' : 'active'}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}