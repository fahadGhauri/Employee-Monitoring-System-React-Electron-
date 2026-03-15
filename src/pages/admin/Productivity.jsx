import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import Topbar from '../../components/layout/Topbar'
import Avatar from '../../components/ui/Avatar'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, LineChart, Line
} from 'recharts'
import { formatMinutes } from '../../utils/productivity'

export default function AdminProductivity() {
  const [data, setData] = useState([])
  const [trend, setTrend] = useState([])
  const [loading, setLoading] = useState(true)
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 7)
    return d.toISOString().split('T')[0]
  })
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0])
  const [dept, setDept] = useState('')
  const [departments, setDepartments] = useState([])

  useEffect(() => { loadDepts() }, [])
  useEffect(() => { loadData() }, [dateFrom, dateTo, dept])

  async function loadDepts() {
    const { data } = await supabase
      .from('profiles')
      .select('department')
      .not('department', 'is', null)
    const unique = [...new Set(data?.map(p => p.department).filter(Boolean))]
    setDepartments(unique)
  }

  async function loadData() {
    setLoading(true)
    let query = supabase
      .from('work_sessions')
      .select(`
        productivity_score, total_work_minutes, date,
        profiles!work_sessions_employee_id_fkey (
          id, full_name, department, avatar_url
        )
      `)
      .gte('date', dateFrom)
      .lte('date', dateTo)
      .not('check_out', 'is', null)

    const { data: sessions } = await query
    let rows = sessions || []
    if (dept) rows = rows.filter(s => s.profiles?.department === dept)

    // Per employee averages
    const byEmployee = {}
    rows.forEach(s => {
      const id = s.profiles?.id
      if (!id) return
      if (!byEmployee[id]) {
        byEmployee[id] = {
          name: s.profiles.full_name,
          department: s.profiles.department,
          avatar: s.profiles.avatar_url,
          scores: [], minutes: 0
        }
      }
      byEmployee[id].scores.push(Number(s.productivity_score))
      byEmployee[id].minutes += s.total_work_minutes
    })

    const empData = Object.values(byEmployee).map(e => ({
      name: e.name,
      department: e.department,
      avatar: e.avatar,
      avg: Math.round(e.scores.reduce((a, b) => a + b, 0) / e.scores.length),
      hours: formatMinutes(e.minutes),
      days: e.scores.length,
    })).sort((a, b) => b.avg - a.avg)

    setData(empData)

    // Trend by date
    const byDate = {}
    rows.forEach(s => {
      if (!byDate[s.date]) byDate[s.date] = []
      byDate[s.date].push(Number(s.productivity_score))
    })
    const trendData = Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, scores]) => ({
        date: new Date(date).toLocaleDateString('en-PK', { month: 'short', day: 'numeric' }),
        avg: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
      }))
    setTrend(trendData)
    setLoading(false)
  }

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="Productivity Reports" subtitle="Team performance analytics" />
      <div className="p-6 flex flex-col gap-5">

        {/* Filters */}
        <div className="flex gap-3 flex-wrap items-center">
          <input type="date" value={dateFrom}
            onChange={e => setDateFrom(e.target.value)}
            className="input w-auto" />
          <span className="text-gray-400 text-sm">to</span>
          <input type="date" value={dateTo}
            onChange={e => setDateTo(e.target.value)}
            className="input w-auto" />
          <select value={dept}
            onChange={e => setDept(e.target.value)}
            className="input w-auto">
            <option value="">All departments</option>
            {departments.map(d => <option key={d}>{d}</option>)}
          </select>
        </div>

        {loading ? <LoadingSpinner /> : (
          <>
            {/* Trend chart */}
            <div className="card">
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200 mb-4">
                Team productivity trend
              </p>
              {trend.length === 0 ? (
                <div className="h-40 flex items-center justify-center text-gray-400 text-sm">
                  No data for selected range
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={180}>
                  <LineChart data={trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }}
                      tickFormatter={v => `${v}%`} />
                    <Tooltip formatter={v => [`${v}%`, 'Avg productivity']} />
                    <Line type="monotone" dataKey="avg" stroke="#378ADD"
                      strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Per employee table */}
            <div className="card p-0 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                  Employee breakdown
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 dark:bg-gray-800/50">
                    <tr>
                      {['#', 'Employee', 'Department', 'Avg Productivity',
                        'Total Hours', 'Days Worked'].map(h => (
                        <th key={h}
                          className="text-left px-4 py-3 text-xs font-medium
                                     text-gray-500 dark:text-gray-400">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {data.length === 0 ? (
                      <tr>
                        <td colSpan={6}
                          className="px-4 py-12 text-center text-sm text-gray-400">
                          No data found
                        </td>
                      </tr>
                    ) : data.map((emp, i) => (
                      <tr key={emp.name}
                        className="hover:bg-gray-50 dark:hover:bg-gray-800/30">
                        <td className="px-4 py-3 text-xs text-gray-400 font-medium">
                          {i + 1}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Avatar name={emp.name} url={emp.avatar} size="sm" />
                            <span className="text-sm text-gray-900 dark:text-white">
                              {emp.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-400">
                          {emp.department}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex-1 max-w-[120px] h-1.5 bg-gray-100
                                            dark:bg-gray-800 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full ${
                                emp.avg >= 75 ? 'bg-green-500' :
                                emp.avg >= 50 ? 'bg-yellow-500' : 'bg-red-400'
                              }`} style={{ width: `${emp.avg}%` }} />
                            </div>
                            <span className={`text-xs font-medium ${
                              emp.avg >= 75 ? 'text-green-600' :
                              emp.avg >= 50 ? 'text-yellow-600' : 'text-red-500'
                            }`}>
                              {emp.avg}%
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-600 dark:text-gray-400">
                          {emp.hours}
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-600 dark:text-gray-400">
                          {emp.days}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}