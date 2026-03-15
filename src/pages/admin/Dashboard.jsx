import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import Topbar from '../../components/layout/Topbar'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import Badge from '../../components/ui/Badge'
import Avatar from '../../components/ui/Avatar'
import {
  Users, UserCheck, Coffee, UserX,
  ClipboardList, TrendingUp, Clock, AlertCircle
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid
} from 'recharts'

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    total: 0, active: 0, onBreak: 0, offline: 0, pending: 0
  })
  const [liveSessions, setLiveSessions] = useState([])
  const [pendingTasks, setPendingTasks] = useState([])
  const [chartData, setChartData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadAll()
    const interval = setInterval(loadLiveSessions, 30000)
    return () => clearInterval(interval)
  }, [])

  async function loadAll() {
    await Promise.all([
      loadStats(),
      loadLiveSessions(),
      loadPendingTasks(),
      loadChartData(),
    ])
    setLoading(false)
  }

  async function loadStats() {
    const { data: employees } = await supabase
      .from('profiles')
      .select('id')
      .eq('role', 'employee')
      .eq('is_active', true)

    const today = new Date().toISOString().split('T')[0]
    const { data: sessions } = await supabase
      .from('work_sessions')
      .select('id, check_out, employee_id')
      .eq('date', today)
      .is('check_out', null)

    const { data: breaks } = await supabase
      .from('breaks')
      .select('session_id')
      .is('end_time', null)

    const activeBreakSessionIds = new Set(breaks?.map(b => b.session_id) || [])
    const activeSessions = sessions?.filter(s => !activeBreakSessionIds.has(s.id)) || []
    const onBreakSessions = sessions?.filter(s => activeBreakSessionIds.has(s.id)) || []

    const { data: pending } = await supabase
      .from('task_submissions')
      .select('id')
      .eq('status', 'pending')

    setStats({
      total: employees?.length || 0,
      active: activeSessions.length,
      onBreak: onBreakSessions.length,
      offline: (employees?.length || 0) - (sessions?.length || 0),
      pending: pending?.length || 0,
    })
  }

  async function loadLiveSessions() {
    const today = new Date().toISOString().split('T')[0]
    const { data } = await supabase
      .from('work_sessions')
      .select(`
        id, check_in, productivity_score, total_work_minutes,
        profiles!work_sessions_employee_id_fkey (
          id, full_name, department, avatar_url
        ),
        breaks!breaks_session_id_fkey (id, end_time)
      `)
      .eq('date', today)
      .is('check_out', null)
      .order('check_in', { ascending: false })
      .limit(8)

    setLiveSessions(data || [])
  }

  async function loadPendingTasks() {
    const { data } = await supabase
      .from('task_submissions')
      .select(`
        id, title, submitted_at, status,
        profiles!task_submissions_employee_id_fkey (full_name, department)
      `)
      .eq('status', 'pending')
      .order('submitted_at', { ascending: true })
      .limit(5)
    setPendingTasks(data || [])
  }

  async function loadChartData() {
    const days = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      days.push(d.toISOString().split('T')[0])
    }

    const { data } = await supabase
      .from('work_sessions')
      .select('date, productivity_score')
      .in('date', days)
      .not('check_out', 'is', null)

    const grouped = days.map(day => {
      const daySessions = data?.filter(s => s.date === day) || []
      const avg = daySessions.length
        ? Math.round(daySessions.reduce((a, s) => a + Number(s.productivity_score), 0) / daySessions.length)
        : 0
      return {
        day: new Date(day).toLocaleDateString('en-PK', { weekday: 'short' }),
        productivity: avg,
        count: daySessions.length,
      }
    })
    setChartData(grouped)
  }

  if (loading) return <LoadingSpinner />

  const today = new Date().toLocaleDateString('en-PK', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  })

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="Admin Dashboard" subtitle={today} />
      <div className="p-6 flex flex-col gap-5">

        {/* Stat cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Total employees', value: stats.total, icon: <Users size={16} />, color: 'text-primary-600' },
            { label: 'Active now', value: stats.active, icon: <UserCheck size={16} />, color: 'text-green-600' },
            { label: 'On break', value: stats.onBreak, icon: <Coffee size={16} />, color: 'text-yellow-600' },
            { label: 'Offline', value: stats.offline, icon: <UserX size={16} />, color: 'text-gray-400' },
            { label: 'Pending approvals', value: stats.pending, icon: <AlertCircle size={16} />, color: 'text-red-500' },
          ].map(({ label, value, icon, color }) => (
            <div key={label} className="card">
              <div className={`flex items-center gap-1.5 mb-2 ${color}`}>
                {icon}
                <span className="text-xs text-gray-400">{label}</span>
              </div>
              <p className={`text-2xl font-semibold ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* Chart + Live sessions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* Productivity chart */}
          <div className="card">
            <p className="text-sm font-medium text-gray-800 dark:text-gray-200 mb-4">
              Team productivity — last 7 days
            </p>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }}
                  tickFormatter={v => `${v}%`} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v, n) => [n === 'productivity' ? `${v}%` : v, n === 'productivity' ? 'Avg productivity' : 'Sessions']}
                />
                <Bar dataKey="productivity" fill="#378ADD" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Live sessions */}
          <div className="card">
            <p className="text-sm font-medium text-gray-800 dark:text-gray-200 mb-3">
              Live sessions today
            </p>
            {liveSessions.length === 0 ? (
              <div className="flex items-center justify-center h-32 text-gray-400 text-sm">
                No active sessions right now
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {liveSessions.map(s => {
                  const hasActiveBreak = s.breaks?.some(b => !b.end_time)
                  return (
                    <div key={s.id}
                      className="flex items-center gap-3 p-2.5 bg-gray-50
                                 dark:bg-gray-800/50 rounded-lg">
                      <Avatar
                        name={s.profiles?.full_name || ''}
                        url={s.profiles?.avatar_url}
                        size="sm"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-gray-900 dark:text-white truncate">
                          {s.profiles?.full_name}
                        </p>
                        <p className="text-[10px] text-gray-400">
                          {s.profiles?.department}
                        </p>
                      </div>
                      <Badge
                        label={hasActiveBreak ? 'Break' : 'Active'}
                        variant={hasActiveBreak ? 'break' : 'active'}
                      />
                      <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                        {Math.round(Number(s.productivity_score))}%
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Pending tasks */}
        <div className="card">
          <p className="text-sm font-medium text-gray-800 dark:text-gray-200 mb-3">
            Pending task approvals
          </p>
          {pendingTasks.length === 0 ? (
            <div className="flex items-center justify-center h-20 text-gray-400 text-sm">
              No pending approvals
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-800">
                    {['Employee', 'Task', 'Department', 'Submitted', 'Status'].map(h => (
                      <th key={h}
                        className="text-left pb-2 text-xs font-medium
                                   text-gray-500 dark:text-gray-400 pr-4">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pendingTasks.map(t => (
                    <tr key={t.id}
                      className="border-b border-gray-50 dark:border-gray-800/50">
                      <td className="py-2.5 pr-4">
                        <div className="flex items-center gap-2">
                          <Avatar name={t.profiles?.full_name || ''} size="sm" />
                          <span className="text-xs text-gray-700 dark:text-gray-300">
                            {t.profiles?.full_name}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-gray-700 dark:text-gray-300 max-w-[180px] truncate">
                        {t.title}
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-gray-400">
                        {t.profiles?.department || '—'}
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-gray-400">
                        {new Date(t.submitted_at).toLocaleDateString('en-PK')}
                      </td>
                      <td className="py-2.5">
                        <Badge label="Pending" variant="pending" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}