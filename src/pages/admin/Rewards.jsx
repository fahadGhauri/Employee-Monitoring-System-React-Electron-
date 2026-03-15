import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import Topbar from '../../components/layout/Topbar'
import Avatar from '../../components/ui/Avatar'
import Button from '../../components/ui/Button'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { Star, Award } from 'lucide-react'

export default function AdminRewards() {
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [awarding, setAwarding] = useState(null)
  const [points, setPoints] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => { loadEmployees() }, [])

  async function loadEmployees() {
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, department, avatar_url, reward_points')
      .eq('is_active', true)
      .in('role', ['employee', 'manager'])
      .order('reward_points', { ascending: false })
    setEmployees(data || [])
    setLoading(false)
  }

  async function awardPoints(empId) {
    if (!points || isNaN(points)) return
    setSaving(true)
    const emp = employees.find(e => e.id === empId)
    await supabase
      .from('profiles')
      .update({ reward_points: (emp.reward_points || 0) + parseInt(points) })
      .eq('id', empId)

    await supabase.from('notifications').insert({
      user_id: empId,
      title: 'Points awarded!',
      message: `You have been awarded ${points} reward points by admin.`,
      type: 'success',
    })

    setAwarding(null)
    setPoints('')
    setSaving(false)
    loadEmployees()
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="Rewards Management" subtitle="Manage employee reward points" />
      <div className="p-6">
        <div className="card p-0 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800
                          flex items-center gap-2">
            <Award size={16} className="text-yellow-500" />
            <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
              Employee leaderboard
            </p>
          </div>
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {employees.map((emp, i) => (
              <div key={emp.id}
                className="flex items-center gap-4 px-5 py-3
                           hover:bg-gray-50 dark:hover:bg-gray-800/30">
                <span className={`text-sm font-semibold w-6 text-center ${
                  i === 0 ? 'text-yellow-500' :
                  i === 1 ? 'text-gray-400' :
                  i === 2 ? 'text-orange-500' : 'text-gray-400'
                }`}>
                  {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}
                </span>
                <Avatar name={emp.full_name} url={emp.avatar_url} size="sm" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {emp.full_name}
                  </p>
                  <p className="text-xs text-gray-400">{emp.department}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Star size={13} className="text-yellow-500" />
                  <span className="text-sm font-semibold text-yellow-600">
                    {emp.reward_points || 0}
                  </span>
                </div>
                {awarding === emp.id ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={points}
                      onChange={e => setPoints(e.target.value)}
                      placeholder="pts"
                      className="input w-20 text-xs"
                    />
                    <Button size="sm" onClick={() => awardPoints(emp.id)} disabled={saving}>
                      Award
                    </Button>
                    <button
                      onClick={() => { setAwarding(null); setPoints('') }}
                      className="text-xs text-gray-400 hover:text-gray-600">
                      Cancel
                    </button>
                  </div>
                ) : (
                  <Button size="sm" variant="secondary"
                    onClick={() => setAwarding(emp.id)}>
                    + Points
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}