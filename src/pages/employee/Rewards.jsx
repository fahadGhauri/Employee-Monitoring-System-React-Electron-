import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import Topbar from '../../components/layout/Topbar'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { Star, Award, TrendingUp, Lock } from 'lucide-react'

const BADGES = [
  { id: 'bronze',   label: 'Bronze Badge',   icon: '🥉', threshold: 60, pts: 50,  desc: '60%+ productivity' },
  { id: 'silver',   label: 'Silver Badge',   icon: '🥈', threshold: 75, pts: 100, desc: '75%+ productivity' },
  { id: 'gold',     label: 'Gold Badge',     icon: '🥇', threshold: 90, pts: 200, desc: '90%+ productivity' },
  { id: 'streak5',  label: 'On Target',      icon: '🎯', threshold: 0,  pts: 75,  desc: '5-day streak' },
  { id: 'speed',    label: 'Speed Demon',    icon: '⚡', threshold: 0,  pts: 50,  desc: '3 tasks before noon' },
  { id: 'perfect',  label: 'Perfect Week',   icon: '🌟', threshold: 0,  pts: 150, desc: '7-day 80%+ streak' },
]

export default function Rewards() {
  const { profile } = useAuth()
  const [earned, setEarned] = useState([])
  const [avgProductivity, setAvgProductivity] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (profile?.id) {
      loadRewards()
      loadAvgProductivity()
    }
  }, [profile])

  async function loadRewards() {
    const { data } = await supabase
      .from('employee_badges')
      .select('*, badges(*)')
      .eq('employee_id', profile.id)
    setEarned(data || [])
    setLoading(false)
  }

  async function loadAvgProductivity() {
    const { data } = await supabase
      .from('work_sessions')
      .select('productivity_score')
      .eq('employee_id', profile.id)
      .not('check_out', 'is', null)
    if (data && data.length > 0) {
      const avg = data.reduce((a, s) => a + Number(s.productivity_score), 0) / data.length
      setAvgProductivity(Math.round(avg))
    }
  }

  if (loading) return <LoadingSpinner />

  const totalPts = profile?.reward_points || 0

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="Rewards & Badges" subtitle="Your achievements and points" />
      <div className="p-6 flex flex-col gap-5">

        {/* Points summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'Total points', value: totalPts, icon: <Star size={18} className="text-yellow-500" />, color: 'text-yellow-600' },
            { label: 'Badges earned', value: earned.length, icon: <Award size={18} className="text-purple-500" />, color: 'text-purple-600' },
            { label: 'Avg productivity', value: `${avgProductivity}%`, icon: <TrendingUp size={18} className="text-green-500" />, color: 'text-green-600' },
          ].map(({ label, value, icon, color }) => (
            <div key={label} className="card flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-800
                              flex items-center justify-center flex-shrink-0">
                {icon}
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">{label}</p>
                <p className={`text-2xl font-semibold ${color}`}>{value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Badges grid */}
        <div>
          <h2 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
            All badges
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {BADGES.map(badge => {
              const isEarned = earned.some(e => e.badges?.name === badge.label)
              const isUnlocked = badge.threshold === 0 || avgProductivity >= badge.threshold

              return (
                <div key={badge.id}
                  className={`card flex items-center gap-4 transition-all ${
                    isEarned
                      ? 'border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-900/10'
                      : isUnlocked
                      ? ''
                      : 'opacity-50'
                  }`}>
                  <div className="text-3xl w-12 h-12 flex items-center justify-center
                                  bg-gray-50 dark:bg-gray-800 rounded-xl flex-shrink-0">
                    {isEarned || isUnlocked ? badge.icon : <Lock size={20} className="text-gray-400" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {badge.label}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">{badge.desc}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs font-medium text-yellow-600">
                        +{badge.pts} pts
                      </span>
                      {isEarned && (
                        <span className="text-xs text-green-500 font-medium">✓ Earned</span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}