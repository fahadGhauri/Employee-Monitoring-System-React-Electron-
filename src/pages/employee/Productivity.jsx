import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import Topbar from '../../components/layout/Topbar'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { formatMinutes } from '../../utils/productivity'

export default function Productivity() {
  const { profile } = useAuth()
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (profile?.id) loadSessions()
  }, [profile])

  async function loadSessions() {
    const { data } = await supabase
      .from('work_sessions')
      .select('*')
      .eq('employee_id', profile.id)
      .not('check_out', 'is', null)
      .order('date', { ascending: false })
      .limit(14)
    setSessions(data || [])
    setLoading(false)
  }

  const chartData = [...sessions].reverse().map(s => ({
    date: new Date(s.date).toLocaleDateString('en-PK', { month: 'short', day: 'numeric' }),
    productivity: Math.round(Number(s.productivity_score)),
    hours: Math.round((s.total_work_minutes / 60) * 10) / 10,
  }))

  const avg = sessions.length
    ? Math.round(sessions.reduce((a, s) => a + Number(s.productivity_score), 0) / sessions.length)
    : 0

  const totalHours = sessions.reduce((a, s) => a + s.total_work_minutes, 0)

  if (loading) return <LoadingSpinner />

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="Productivity" subtitle="Your work performance over time" />
      <div className="p-6 flex flex-col gap-5">

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Avg productivity', value: `${avg}%`, color: avg >= 75 ? 'text-green-600' : 'text-yellow-600' },
            { label: 'Total hours logged', value: formatMinutes(totalHours) },
            { label: 'Days tracked', value: sessions.length },
          ].map(({ label, value, color }) => (
            <div key={label} className="card">
              <p className="text-xs text-gray-400 mb-1">{label}</p>
              <p className={`text-2xl font-semibold ${color || 'text-gray-900 dark:text-white'}`}>
                {value}
              </p>
            </div>
          ))}
        </div>

        {/* Chart */}
        <div className="card">
          <p className="text-sm font-medium text-gray-800 dark:text-gray-200 mb-4">
            Productivity — last 14 days
          </p>
          {chartData.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-gray-400 text-sm">
              No data yet — complete a work session first
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="prodGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#378ADD" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#378ADD" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }}
                  tickFormatter={v => `${v}%`} />
                <Tooltip formatter={v => [`${v}%`, 'Productivity']} />
                <Area
                  type="monotone"
                  dataKey="productivity"
                  stroke="#378ADD"
                  strokeWidth={2}
                  fill="url(#prodGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Session history table */}
        <div className="card">
          <p className="text-sm font-medium text-gray-800 dark:text-gray-200 mb-4">
            Recent sessions
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  {['Date', 'Check In', 'Check Out', 'Work Hours', 'Break', 'Productivity'].map(h => (
                    <th key={h} className="text-left pb-2 text-xs font-medium
                                          text-gray-500 dark:text-gray-400 pr-4">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sessions.map(s => (
                  <tr key={s.id}
                    className="border-b border-gray-50 dark:border-gray-800/50
                               hover:bg-gray-50 dark:hover:bg-gray-800/30">
                    <td className="py-2.5 pr-4 text-xs text-gray-700 dark:text-gray-300">
                      {new Date(s.date).toLocaleDateString('en-PK', { month: 'short', day: 'numeric' })}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-gray-500">
                      {new Date(s.check_in).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-gray-500">
                      {s.check_out ? new Date(s.check_out).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' }) : '—'}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-gray-700 dark:text-gray-300">
                      {formatMinutes(s.total_work_minutes)}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-gray-500">
                      {formatMinutes(s.total_break_minutes)}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span className={`text-xs font-medium ${
                        s.productivity_score >= 75 ? 'text-green-600' :
                        s.productivity_score >= 50 ? 'text-yellow-600' : 'text-red-500'
                      }`}>
                        {Math.round(s.productivity_score)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}