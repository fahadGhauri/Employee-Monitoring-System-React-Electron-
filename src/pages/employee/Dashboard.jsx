// import { useState, useEffect, useRef } from 'react'
// import { useAuth } from '../../context/AuthContext'
// import { supabase } from '../../lib/supabase'
// import Topbar from '../../components/layout/Topbar'
// import Button from '../../components/ui/Button'
// import Badge from '../../components/ui/Badge'
// import LoadingSpinner from '../../components/ui/LoadingSpinner'
// import {
//   Clock, Coffee, LogOut, TrendingUp,
//   ClipboardList, CheckCircle, Star, AlertCircle
// } from 'lucide-react'
// import { formatMinutes, calcProductivity } from '../../utils/productivity'
// import useTimer from '../../hooks/useTimer'

// export default function EmployeeDashboard() {
//   const { profile } = useAuth()
//   const [session, setSession] = useState(null)
//   const [activeBreak, setActiveBreak] = useState(null)
//   const [loading, setLoading] = useState(true)
//   const [actionLoading, setActionLoading] = useState(false)
//   const [hasPendingTask, setHasPendingTask] = useState(false)
//   const [stats, setStats] = useState({
//     totalWork: 0, totalBreak: 0,
//     keyboard: 0, mouse: 0, productivity: 0
//   })
//   const [taskCounts, setTaskCounts] = useState({ pending: 0, approved: 0 })

//   const workTimer = useTimer()
//   const breakTimer = useTimer()
//   const activityRef = useRef({ keyboard: 0, mouse: 0 })
//   const sessionRef = useRef(null)

//   useEffect(() => {
//     if (profile?.id) {
//       loadTodaySession()
//       loadTaskCounts()
//       checkPendingTask()
//     }
//   }, [profile])

//   // Activity tracking
//   useEffect(() => {
//     if (!session || activeBreak) return
//     const onKey = () => { activityRef.current.keyboard++ }
//     const onMouse = () => { activityRef.current.mouse++ }
//     window.addEventListener('keydown', onKey)
//     window.addEventListener('mousemove', onMouse)
//     return () => {
//       window.removeEventListener('keydown', onKey)
//       window.removeEventListener('mousemove', onMouse)
//     }
//   }, [session, activeBreak])

//   // Save activity every 60s
//   useEffect(() => {
//     if (!session) return
//     const interval = setInterval(async () => {
//       const { keyboard, mouse } = activityRef.current
//       if (keyboard === 0 && mouse === 0) return
//       await supabase.from('activity_logs').insert({
//         session_id: session.id,
//         employee_id: profile.id,
//         keyboard_count: keyboard,
//         mouse_count: mouse,
//         is_idle: false,
//       })
//       activityRef.current = { keyboard: 0, mouse: 0 }
//       updateProductivity()
//     }, 60000)
//     return () => clearInterval(interval)
//   }, [session])

//   async function loadTodaySession() {
//     const today = new Date().toISOString().split('T')[0]
//     const { data } = await supabase
//       .from('work_sessions')
//       .select('*')
//       .eq('employee_id', profile.id)
//       .eq('date', today)
//       .maybeSingle()

//     if (data) {
//       setSession(data)
//       sessionRef.current = data
//       if (!data.check_out) {
//         const elapsed = Math.floor(
//           (Date.now() - new Date(data.check_in).getTime()) / 1000
//         )
//         workTimer.start()
//         // load active break
//         const { data: brk } = await supabase
//           .from('breaks')
//           .select('*')
//           .eq('session_id', data.id)
//           .is('end_time', null)
//           .maybeSingle()
//         if (brk) {
//           setActiveBreak(brk)
//           workTimer.pause()
//           const brkElapsed = Math.floor(
//             (Date.now() - new Date(brk.start_time).getTime()) / 1000
//           )
//           breakTimer.start()
//         }
//       }
//       setStats({
//         totalWork: data.total_work_minutes,
//         totalBreak: data.total_break_minutes,
//         keyboard: data.keyboard_activity,
//         mouse: data.mouse_activity,
//         productivity: data.productivity_score,
//       })
//     }
//     setLoading(false)
//   }

//   async function loadTaskCounts() {
//     const { data } = await supabase
//       .from('task_submissions')
//       .select('status')
//       .eq('employee_id', profile.id)
//     if (data) {
//       setTaskCounts({
//         pending: data.filter(t => t.status === 'pending').length,
//         approved: data.filter(t => t.status === 'approved').length,
//       })
//     }
//   }

//   async function checkPendingTask() {
//     const yesterday = new Date()
//     yesterday.setDate(yesterday.getDate() - 1)
//     const { data } = await supabase
//       .from('task_submissions')
//       .select('id')
//       .eq('employee_id', profile.id)
//       .eq('status', 'pending')
//       .lt('submitted_at', new Date().toISOString().split('T')[0])
//     setHasPendingTask(data && data.length > 0)
//   }

//   async function updateProductivity() {
//     if (!sessionRef.current) return
//     const { data: logs } = await supabase
//       .from('activity_logs')
//       .select('keyboard_count, mouse_count')
//       .eq('session_id', sessionRef.current.id)

//     const totalK = logs?.reduce((a, l) => a + l.keyboard_count, 0) || 0
//     const totalM = logs?.reduce((a, l) => a + l.mouse_count, 0) || 0
//     const workedMins = Math.floor(workTimer.seconds / 60)
//     const score = calcProductivity(totalK, totalM, workedMins)

//     await supabase
//       .from('work_sessions')
//       .update({
//         keyboard_activity: totalK,
//         mouse_activity: totalM,
//         productivity_score: score,
//         total_work_minutes: workedMins,
//       })
//       .eq('id', sessionRef.current.id)

//     setStats(p => ({ ...p, keyboard: totalK, mouse: totalM, productivity: score }))
//   }

//   async function handleCheckIn() {
//     if (hasPendingTask) return
//     setActionLoading(true)
//     const { data, error } = await supabase
//       .from('work_sessions')
//       .insert({
//         employee_id: profile.id,
//         check_in: new Date().toISOString(),
//         date: new Date().toISOString().split('T')[0],
//       })
//       .select()
//       .single()

//     if (!error) {
//       setSession(data)
//       sessionRef.current = data
//       workTimer.start()
//     }
//     setActionLoading(false)
//   }

//   async function handleBreakStart() {
//     setActionLoading(true)
//     workTimer.pause()
//     const { data } = await supabase
//       .from('breaks')
//       .insert({
//         session_id: session.id,
//         employee_id: profile.id,
//         start_time: new Date().toISOString(),
//       })
//       .select()
//       .single()
//     setActiveBreak(data)
//     breakTimer.start()
//     setActionLoading(false)
//   }

//   async function handleBreakEnd() {
//     setActionLoading(true)
//     breakTimer.pause()
//     const duration = Math.floor(breakTimer.seconds / 60)
//     await supabase
//       .from('breaks')
//       .update({
//         end_time: new Date().toISOString(),
//         duration_minutes: duration,
//       })
//       .eq('id', activeBreak.id)

//     await supabase
//       .from('work_sessions')
//       .update({ total_break_minutes: (session.total_break_minutes || 0) + duration })
//       .eq('id', session.id)

//     setActiveBreak(null)
//     workTimer.start()
//     setActionLoading(false)
//   }

//   async function handleCheckOut() {
//     setActionLoading(true)
//     await updateProductivity()
//     const workedMins = Math.floor(workTimer.seconds / 60)
//     await supabase
//       .from('work_sessions')
//       .update({
//         check_out: new Date().toISOString(),
//         total_work_minutes: workedMins,
//       })
//       .eq('id', session.id)

//     workTimer.pause()
//     setSession(p => ({ ...p, check_out: new Date().toISOString() }))
//     setActionLoading(false)
//   }

//   const isCheckedIn = session && !session.check_out
//   const isCheckedOut = session && session.check_out
//   const today = new Date().toLocaleDateString('en-PK', {
//     weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
//   })

//   if (loading) return <LoadingSpinner />

//   return (
//     <div className="flex flex-col min-h-full">
//       <Topbar
//         title={`Good ${getGreeting()}, ${profile?.full_name?.split(' ')[0] || 'there'} 👋`}
//         subtitle={today}
//       />

//       <div className="flex flex-col gap-5 p-6">

//         {/* Pending task warning */}
//         {hasPendingTask && (
//           <div className="flex items-start gap-3 p-4 border border-red-200 bg-danger-50 dark:bg-red-900/20 // dark:border-red-800 rounded-xl">
//             <AlertCircle size={18} className="text-danger-600 flex-shrink-0 mt-0.5" />
//             <div>
//               <p className="text-sm font-medium text-danger-600 dark:text-red-400">
//                 Check-in blocked
//               </p>
//               <p className="text-xs text-red-500 dark:text-red-400 mt-0.5">
//                 You have a pending task submission from a previous day.
//                 Wait for your manager to review it before checking in.
//               </p>
//             </div>
//           </div>
//         )}

//         {/* Check-in / Timer bar */}
//         <div className="flex flex-col gap-4 card sm:flex-row sm:items-center">
//           <div className="flex items-center flex-1 gap-4">
//             <div>
//               <p className="mb-1 text-xs text-gray-400 dark:text-gray-500">Work timer</p>
//               <p className="font-mono text-3xl font-semibold tracking-tight text-gray-900 // dark:text-white">
//                 {workTimer.format()}
//               </p>
//             </div>

//             <div className="w-px h-10 bg-gray-200 dark:bg-gray-700" />

//             <div className="flex flex-col gap-1">
//               <div className="flex items-center gap-2">
//                 <span className={`w-2 h-2 rounded-full ${
//                   isCheckedOut ? 'bg-gray-400' :
//                   activeBreak  ? 'bg-yellow-500' :
//                   isCheckedIn  ? 'bg-green-500 animate-pulse' :
//                   'bg-gray-300'
//                 }`} />
//                 <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
//                   {isCheckedOut ? 'Checked out' :
//                    activeBreak  ? 'On break' :
//                    isCheckedIn  ? 'Active' : 'Not checked in'}
//                 </span>
//               </div>
//               {isCheckedIn && (
//                 <p className="text-xs text-gray-400">
//                   Since {new Date(session.check_in).toLocaleTimeString('en-PK', {
//                     hour: '2-digit', minute: '2-digit'
//                   })}
//                 </p>
//               )}
//             </div>

//             {activeBreak && (
//               <>
//                 <div className="w-px h-10 bg-gray-200 dark:bg-gray-700" />
//                 <div>
//                   <p className="mb-1 text-xs text-gray-400">Break timer</p>
//                   <p className="font-mono text-xl font-medium text-yellow-600">
//                     {breakTimer.format()}
//                   </p>
//                 </div>
//               </>
//             )}
//           </div>

//           <div className="flex flex-wrap gap-2">
//             {!session && (
//               <Button
//                 onClick={handleCheckIn}
//                 disabled={actionLoading || hasPendingTask}
//               >
//                 <Clock size={15} /> Check In
//               </Button>
//             )}
//             {isCheckedIn && !activeBreak && (
//               <>
//                 <Button variant="warning" onClick={handleBreakStart} disabled={actionLoading}>
//                   <Coffee size={15} /> Take Break
//                 </Button>
//                 <Button variant="danger" onClick={handleCheckOut} disabled={actionLoading}>
//                   <LogOut size={15} /> Check Out
//                 </Button>
//               </>
//             )}
//             {isCheckedIn && activeBreak && (
//               <Button onClick={handleBreakEnd} disabled={actionLoading}>
//                 <Clock size={15} /> End Break
//               </Button>
//             )}
//             {isCheckedOut && (
//               <span className="self-center text-sm text-gray-400 dark:text-gray-500">
//                 Checked out at {new Date(session.check_out).toLocaleTimeString('en-PK', {
//                   hour: '2-digit', minute: '2-digit'
//                 })}
//               </span>
//             )}
//           </div>
//         </div>

//         {/* Stats row */}
//         <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
//           <StatCard
//             label="Today's hours"
//             value={formatMinutes(stats.totalWork)}
//             sub="of 8h target"
//             icon={<Clock size={16} className="text-primary-500" />}
//           />
//           <StatCard
//             label="Productivity"
//             value={`${stats.productivity}%`}
//             sub={stats.productivity >= 75 ? 'Above average' : 'Keep going'}
//             icon={<TrendingUp size={16} className="text-green-500" />}
//             highlight={stats.productivity >= 75}
//           />
//           <StatCard
//             label="Break time"
//             value={formatMinutes(stats.totalBreak)}
//             sub="total today"
//             icon={<Coffee size={16} className="text-yellow-500" />}
//           />
//           <StatCard
//             label="Reward points"
//             value={profile?.reward_points || 0}
//             sub="earned so far"
//             icon={<Star size={16} className="text-orange-400" />}
//           />
//         </div>

//         {/* Productivity bar + Task counts */}
//         <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

//           {/* Productivity breakdown */}
//           <div className="card">
//             <p className="mb-4 text-sm font-medium text-gray-800 dark:text-gray-200">
//               Productivity breakdown
//             </p>
//             <div className="flex items-center gap-4">
//               {/* Ring */}
//               <div className="relative flex-shrink-0 w-20 h-20">
//                 <svg viewBox="0 0 80 80" className="w-20 h-20 -rotate-90">
//                   <circle cx="40" cy="40" r="30" fill="none"
//                     stroke="currentColor"
//                     className="text-gray-100 dark:text-gray-800"
//                     strokeWidth="10" />
//                   <circle cx="40" cy="40" r="30" fill="none"
//                     stroke="#378ADD"
//                     strokeWidth="10"
//                     strokeDasharray={`${(stats.productivity / 100) * 188} 188`}
//                     strokeLinecap="round" />
//                 </svg>
//                 <div className="absolute inset-0 flex flex-col items-center justify-center">
//                   <span className="text-base font-semibold text-gray-900 dark:text-white">
//                     {Math.round(stats.productivity)}%
//                   </span>
//                   <span className="text-[9px] text-gray-400">active</span>
//                 </div>
//               </div>

//               <div className="flex-1 flex flex-col gap-2.5">
//                 {[
//                   { label: 'Keyboard', val: Math.min(100, Math.round(stats.keyboard / 10)), color: 'bg-primary-500' },
//                   { label: 'Mouse', val: Math.min(100, Math.round(stats.mouse / 8)), color: 'bg-teal-500' },
//                   { label: 'Idle', val: Math.max(0, 100 - Math.round(stats.productivity)), color: 'bg-yellow-400' },
//                 ].map(({ label, val, color }) => (
//                   <div key={label} className="flex items-center gap-2">
//                     <span className="w-16 text-xs text-gray-500 dark:text-gray-400">{label}</span>
//                     <div className="flex-1 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
//                       <div className={`h-full ${color} rounded-full transition-all duration-500`}
//                         style={{ width: `${val}%` }} />
//                     </div>
//                     <span className="w-8 text-xs text-right text-gray-500">{val}%</span>
//                   </div>
//                 ))}
//               </div>
//             </div>
//           </div>

//           {/* Task summary */}
//           <div className="card">
//             <p className="mb-4 text-sm font-medium text-gray-800 dark:text-gray-200">
//               Task summary
//             </p>
//             <div className="flex flex-col gap-3">
//               {[
//                 { label: 'Pending review', count: taskCounts.pending, icon: <ClipboardList size={15} />, color: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20' },
//                 { label: 'Approved', count: taskCounts.approved, icon: <CheckCircle size={15} />, color: 'text-green-600 bg-green-50 dark:bg-green-900/20' },
//               ].map(({ label, count, icon, color }) => (
//                 <div key={label}
//                   className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
//                   <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${color}`}>
//                     {icon}
//                   </div>
//                   <span className="flex-1 text-sm text-gray-600 dark:text-gray-400">{label}</span>
//                   <span className="text-lg font-semibold text-gray-900 dark:text-white">{count}</span>
//                 </div>
//               ))}
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   )
// }

// function StatCard({ label, value, sub, icon, highlight }) {
//   return (
//     <div className={`card flex flex-col gap-1 ${highlight ? 'border-green-200 dark:border-green-800' : ''}`}>
//       <div className="flex items-center justify-between mb-1">
//         <p className="text-xs text-gray-400 dark:text-gray-500">{label}</p>
//         {icon}
//       </div>
//       <p className={`text-2xl font-semibold ${highlight ? 'text-green-600 dark:text-green-400' : 'text-gray-900 dark:text-white'}`}>
//         {value}
//       </p>
//       <p className="text-xs text-gray-400 dark:text-gray-500">{sub}</p>
//     </div>
//   )
// }

// function getGreeting() {
//   const h = new Date().getHours()
//   if (h < 12) return 'morning'
//   if (h < 17) return 'afternoon'
//   return 'evening'
// }

import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import Topbar from '../../components/layout/Topbar'
import Button from '../../components/ui/Button'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import {
  Clock, Coffee, LogOut, TrendingUp,
  ClipboardList, CheckCircle, Star, AlertCircle
} from 'lucide-react'
import { formatMinutes, calcProductivity } from '../../utils/productivity'
import useTimer from '../../hooks/useTimer'
import { startElectronTracking, stopElectronTracking } from '../../hooks/useElectron'

export default function EmployeeDashboard() {
  const { profile } = useAuth()
  const [session, setSession] = useState(null)
  const [activeBreak, setActiveBreak] = useState(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [hasPendingTask, setHasPendingTask] = useState(false)
  const [taskCounts, setTaskCounts] = useState({ pending: 0, approved: 0 })
  const [todaySummary, setTodaySummary] = useState(null)
  const [displayStats, setDisplayStats] = useState({
    totalWork: 0, totalBreak: 0, keyboard: 0, mouse: 0, productivity: 0
  })

  const workTimer = useTimer()
  const breakTimer = useTimer()
  const activityRef = useRef({ keyboard: 0, mouse: 0 })
  const sessionRef = useRef(null)
  const activityIntervalRef = useRef(null)
  const statsRef = useRef({ keyboard: 0, mouse: 0, productivity: 0 })

  useEffect(() => {
    if (profile?.id) {
      loadTodaySession()
      loadTaskCounts()
      checkPendingTask()
    }
    return () => stopActivityTracking()
  }, [profile])

  useEffect(() => {
    const interval = setInterval(() => {
      if (sessionRef.current && !sessionRef.current.check_out) {
        const workedMins = Math.floor(workTimer.seconds / 60)
        const score = calcProductivity(
          statsRef.current.keyboard,
          statsRef.current.mouse,
          workedMins
        )
        setDisplayStats(prev => ({ ...prev, totalWork: workedMins, productivity: score }))
      }
    }, 1000)
    return () => clearInterval(interval)
  }, [workTimer.seconds])

  function startActivityTracking() {
    const onKey = () => { activityRef.current.keyboard++ }
    const onMouse = () => { activityRef.current.mouse++ }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousemove', onMouse)

    activityIntervalRef.current = setInterval(async () => {
      if (!sessionRef.current) return
      const { keyboard, mouse } = activityRef.current
      if (keyboard === 0 && mouse === 0) return

      statsRef.current.keyboard += keyboard
      statsRef.current.mouse += mouse
      activityRef.current = { keyboard: 0, mouse: 0 }

      const workedMins = Math.floor(workTimer.seconds / 60)
      const score = calcProductivity(statsRef.current.keyboard, statsRef.current.mouse, workedMins)
      statsRef.current.productivity = score

      await supabase.from('activity_logs').insert({
        session_id: sessionRef.current.id,
        employee_id: profile.id,
        keyboard_count: keyboard,
        mouse_count: mouse,
        is_idle: false,
      })

      await supabase.from('work_sessions').update({
        keyboard_activity: statsRef.current.keyboard,
        mouse_activity: statsRef.current.mouse,
        productivity_score: score,
        total_work_minutes: workedMins,
      }).eq('id', sessionRef.current.id)

      setDisplayStats(prev => ({
        ...prev,
        keyboard: statsRef.current.keyboard,
        mouse: statsRef.current.mouse,
        productivity: score,
      }))
    }, 30000)

    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousemove', onMouse)
    }
  }

  function stopActivityTracking() {
    if (activityIntervalRef.current) {
      clearInterval(activityIntervalRef.current)
      activityIntervalRef.current = null
    }
  }

  async function loadTodaySession() {
    const today = new Date().toISOString().split('T')[0]
    const { data, error } = await supabase
      .from('work_sessions')
      .select('*')
      .eq('employee_id', profile.id)
      .eq('date', today)
      .maybeSingle()

    if (error) {
      console.error('Session load error:', error.message)
      setLoading(false)
      return
    }

    if (data) {
      setSession(data)
      sessionRef.current = data
      statsRef.current = {
        keyboard: data.keyboard_activity || 0,
        mouse: data.mouse_activity || 0,
        productivity: Number(data.productivity_score) || 0,
      }
      setDisplayStats({
        totalWork: data.total_work_minutes || 0,
        totalBreak: data.total_break_minutes || 0,
        keyboard: data.keyboard_activity || 0,
        mouse: data.mouse_activity || 0,
        productivity: Number(data.productivity_score) || 0,
      })

      if (!data.check_out) {
        const checkinTime = new Date(data.check_in).getTime()
        const elapsedSecs = Math.floor((Date.now() - checkinTime) / 1000)
        const breakSecs = (data.total_break_minutes || 0) * 60
        const workSecs = Math.max(0, elapsedSecs - breakSecs)
        workTimer.setInitial(workSecs)
        workTimer.start()
        startActivityTracking()

        // Electron tracking resume karo
        await startElectronTracking(profile.id, data.id)

        const { data: brk } = await supabase
          .from('breaks')
          .select('*')
          .eq('session_id', data.id)
          .is('end_time', null)
          .maybeSingle()

        if (brk) {
          setActiveBreak(brk)
          workTimer.pause()
          stopActivityTracking()
          const brkElapsed = Math.floor(
            (Date.now() - new Date(brk.start_time).getTime()) / 1000
          )
          breakTimer.setInitial(brkElapsed)
          breakTimer.start()
        }
      } else {
        setTodaySummary(data)
      }
    }
    setLoading(false)
  }

  async function loadTaskCounts() {
    const { data } = await supabase
      .from('task_submissions')
      .select('status')
      .eq('employee_id', profile.id)
    if (data) {
      setTaskCounts({
        pending: data.filter(t => t.status === 'pending').length,
        approved: data.filter(t => t.status === 'approved').length,
      })
    }
  }

  async function checkPendingTask() {
    const today = new Date().toISOString().split('T')[0]
    const { data } = await supabase
      .from('task_submissions')
      .select('id')
      .eq('employee_id', profile.id)
      .eq('status', 'pending')
      .lt('submitted_at', today)
    setHasPendingTask(data && data.length > 0)
  }

  async function handleCheckIn() {
    console.log('handleCheckIn called')
    if (hasPendingTask || actionLoading) return
    setActionLoading(true)

    const { data, error } = await supabase
      .from('work_sessions')
      .insert({
        employee_id: profile.id,
        check_in: new Date().toISOString(),
        date: new Date().toISOString().split('T')[0],
        total_work_minutes: 0,
        total_break_minutes: 0,
        keyboard_activity: 0,
        mouse_activity: 0,
        productivity_score: 0,
      })
      .select()
      .single()

    console.log('Session insert:', data ? 'SUCCESS' : 'FAILED', error?.message)

    if (!error && data) {
      setSession(data)
      sessionRef.current = data
      workTimer.reset()
      workTimer.start()
      startActivityTracking()

      console.log('Calling startElectronTracking:', profile.id, data.id)
      await startElectronTracking(profile.id, data.id)
      console.log('startElectronTracking done')
    } else {
      console.error('Check in error:', error?.message, error?.code, error?.details)
    }
    setActionLoading(false)
  }

  async function handleBreakStart() {
    if (actionLoading) return
    setActionLoading(true)
    workTimer.pause()
    stopActivityTracking()

    const { data } = await supabase
      .from('breaks')
      .insert({
        session_id: session.id,
        employee_id: profile.id,
        start_time: new Date().toISOString(),
      })
      .select()
      .single()

    if (data) {
      setActiveBreak(data)
      breakTimer.reset()
      breakTimer.start()
    }
    setActionLoading(false)
  }

  async function handleBreakEnd() {
    if (actionLoading) return
    setActionLoading(true)
    breakTimer.pause()
    const duration = Math.floor(breakTimer.seconds / 60)

    await supabase.from('breaks').update({
      end_time: new Date().toISOString(),
      duration_minutes: duration,
    }).eq('id', activeBreak.id)

    const newBreakTotal = (session.total_break_minutes || 0) + duration
    await supabase.from('work_sessions')
      .update({ total_break_minutes: newBreakTotal })
      .eq('id', session.id)

    setSession(prev => ({ ...prev, total_break_minutes: newBreakTotal }))
    setDisplayStats(prev => ({ ...prev, totalBreak: newBreakTotal }))
    setActiveBreak(null)
    workTimer.start()
    startActivityTracking()
    setActionLoading(false)
  }

  async function handleCheckOut() {
    if (actionLoading) return
    setActionLoading(true)
    workTimer.pause()
    stopActivityTracking()

    const workedMins = Math.floor(workTimer.seconds / 60)
    const score = calcProductivity(
      statsRef.current.keyboard,
      statsRef.current.mouse,
      workedMins
    )

    const { data: updated } = await supabase
      .from('work_sessions')
      .update({
        check_out: new Date().toISOString(),
        total_work_minutes: workedMins,
        keyboard_activity: statsRef.current.keyboard,
        mouse_activity: statsRef.current.mouse,
        productivity_score: score,
      })
      .eq('id', session.id)
      .select()
      .single()

    await stopElectronTracking()

    if (updated) {
      setSession(updated)
      setTodaySummary(updated)
      setDisplayStats({
        totalWork: workedMins,
        totalBreak: updated.total_break_minutes || 0,
        keyboard: statsRef.current.keyboard,
        mouse: statsRef.current.mouse,
        productivity: score,
      })
    }
    setActionLoading(false)
  }

  const isCheckedIn = session && !session.check_out
  const isCheckedOut = session && session.check_out
  const today = new Date().toLocaleDateString('en-PK', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  })

  if (loading) return <LoadingSpinner />

  return (
    <div className="flex flex-col min-h-full">
      <Topbar
        title={`Good ${getGreeting()}, ${profile?.full_name?.split(' ')[0] || 'there'} 👋`}
        subtitle={today}
      />

      <div className="flex flex-col gap-5 p-6">

        {hasPendingTask && (
          <div className="flex items-start gap-3 p-4 border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 rounded-xl">
            <AlertCircle size={18} className="text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-600 dark:text-red-400">
                Check-in blocked
              </p>
              <p className="text-xs text-red-500 mt-0.5">
                You have a pending task from a previous day. Wait for manager review.
              </p>
            </div>
          </div>
        )}

        {/* Timer bar */}
        <div className="flex flex-col gap-4 card sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center flex-1 gap-4">
            <div>
              <p className="mb-1 text-xs text-gray-400">Work timer</p>
              <p className="font-mono text-3xl font-semibold tracking-tight text-gray-900 dark:text-white tabular-nums">
                {workTimer.format()}
              </p>
            </div>

            <div className="w-px h-10 bg-gray-200 dark:bg-gray-700" />

            <div>
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${
                  isCheckedOut ? 'bg-gray-400' :
                  activeBreak  ? 'bg-yellow-500' :
                  isCheckedIn  ? 'bg-green-500 animate-pulse' :
                  'bg-gray-300'
                }`} />
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {isCheckedOut ? 'Checked out' :
                   activeBreak  ? 'On break' :
                   isCheckedIn  ? 'Active' : 'Not checked in'}
                </span>
              </div>
              {isCheckedIn && (
                <p className="text-xs text-gray-400 mt-0.5">
                  Since {new Date(session.check_in).toLocaleTimeString('en-PK', {
                    hour: '2-digit', minute: '2-digit'
                  })}
                </p>
              )}
            </div>

            {activeBreak && (
              <>
                <div className="w-px h-10 bg-gray-200 dark:bg-gray-700" />
                <div>
                  <p className="mb-1 text-xs text-gray-400">Break timer</p>
                  <p className="font-mono text-xl font-medium text-yellow-600 tabular-nums">
                    {breakTimer.format()}
                  </p>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {!session && (
              <Button onClick={handleCheckIn} disabled={actionLoading || hasPendingTask}>
                <Clock size={15} />
                {actionLoading ? 'Checking in...' : 'Check In'}
              </Button>
            )}
            {isCheckedIn && !activeBreak && (
              <>
                <Button variant="warning" onClick={handleBreakStart} disabled={actionLoading}>
                  <Coffee size={15} /> Take Break
                </Button>
                <Button variant="danger" onClick={handleCheckOut} disabled={actionLoading}>
                  <LogOut size={15} /> Check Out
                </Button>
              </>
            )}
            {isCheckedIn && activeBreak && (
              <Button onClick={handleBreakEnd} disabled={actionLoading}>
                <Clock size={15} /> End Break
              </Button>
            )}
          </div>
        </div>

        {/* Checkout summary */}
        {isCheckedOut && todaySummary && (
          <div className="border-green-200 card dark:border-green-800 bg-green-50 dark:bg-green-900/10">
            <p className="mb-3 text-sm font-medium text-green-700 dark:text-green-400">
              ✅ Today's work summary
            </p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { label: 'Total worked', value: formatMinutes(todaySummary.total_work_minutes) },
                { label: 'Break time', value: formatMinutes(todaySummary.total_break_minutes) },
                { label: 'Productivity', value: `${Math.round(todaySummary.productivity_score)}%` },
                { label: 'Check out', value: new Date(todaySummary.check_out).toLocaleTimeString('en-PK', {
                    hour: '2-digit', minute: '2-digit'
                  })
                },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-xs text-green-600 dark:text-green-500 mb-0.5">{label}</p>
                  <p className="text-lg font-semibold text-green-700 dark:text-green-300">{value}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Stats row */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard
            label="Today's hours"
            value={formatMinutes(displayStats.totalWork)}
            sub="tracked today"
            icon={<Clock size={16} className="text-primary-500" />}
          />
          <StatCard
            label="Productivity"
            value={`${Math.round(displayStats.productivity)}%`}
            sub={displayStats.productivity >= 75 ? 'Great work!' : 'Keep going'}
            icon={<TrendingUp size={16} className="text-green-500" />}
            highlight={displayStats.productivity >= 75}
          />
          <StatCard
            label="Break time"
            value={formatMinutes(displayStats.totalBreak)}
            sub="total today"
            icon={<Coffee size={16} className="text-yellow-500" />}
          />
          <StatCard
            label="Reward points"
            value={profile?.reward_points || 0}
            sub="earned so far"
            icon={<Star size={16} className="text-orange-400" />}
          />
        </div>

        {/* Productivity + Tasks */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="card">
            <p className="mb-4 text-sm font-medium text-gray-800 dark:text-gray-200">
              Activity breakdown
            </p>
            <div className="flex items-center gap-4">
              <div className="relative flex-shrink-0 w-20 h-20">
                <svg viewBox="0 0 80 80" className="w-20 h-20 -rotate-90">
                  <circle cx="40" cy="40" r="30" fill="none"
                    className="text-gray-100 dark:text-gray-800"
                    stroke="currentColor" strokeWidth="10" />
                  <circle cx="40" cy="40" r="30" fill="none"
                    stroke="#378ADD" strokeWidth="10"
                    strokeDasharray={`${(Math.min(100, displayStats.productivity) / 100) * 188} 188`}
                    strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-base font-semibold text-gray-900 dark:text-white">
                    {Math.round(displayStats.productivity)}%
                  </span>
                  <span className="text-[9px] text-gray-400">active</span>
                </div>
              </div>

              <div className="flex flex-col flex-1 gap-2.5">
                {[
                  { label: 'Keyboard', val: Math.min(100, displayStats.keyboard), color: 'bg-primary-500', display: displayStats.keyboard },
                  { label: 'Mouse', val: Math.min(100, displayStats.mouse), color: 'bg-teal-500', display: displayStats.mouse },
                  { label: 'Break', val: displayStats.totalWork > 0
                      ? Math.round((displayStats.totalBreak / (displayStats.totalWork + displayStats.totalBreak)) * 100)
                      : 0, color: 'bg-yellow-400', display: formatMinutes(displayStats.totalBreak)
                  },
                ].map(({ label, val, color, display }) => (
                  <div key={label} className="flex items-center gap-2">
                    <span className="w-16 text-xs text-gray-500 dark:text-gray-400">{label}</span>
                    <div className="flex-1 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                      <div className={`h-full ${color} rounded-full transition-all duration-500`}
                        style={{ width: `${Math.min(100, val)}%` }} />
                    </div>
                    <span className="w-10 text-xs text-right text-gray-500">{display}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <p className="mb-4 text-sm font-medium text-gray-800 dark:text-gray-200">
              Task summary
            </p>
            <div className="flex flex-col gap-3">
              {[
                { label: 'Pending review', count: taskCounts.pending, icon: <ClipboardList size={15} />, color: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20' },
                { label: 'Approved', count: taskCounts.approved, icon: <CheckCircle size={15} />, color: 'text-green-600 bg-green-50 dark:bg-green-900/20' },
              ].map(({ label, count, icon, color }) => (
                <div key={label} className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${color}`}>
                    {icon}
                  </div>
                  <span className="flex-1 text-sm text-gray-600 dark:text-gray-400">{label}</span>
                  <span className="text-lg font-semibold text-gray-900 dark:text-white">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value, sub, icon, highlight }) {
  return (
    <div className={`card flex flex-col gap-1 ${highlight ? 'border-green-200 dark:border-green-800' : ''}`}>
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs text-gray-400 dark:text-gray-500">{label}</p>
        {icon}
      </div>
      <p className={`text-2xl font-semibold tabular-nums ${
        highlight ? 'text-green-600 dark:text-green-400' : 'text-gray-900 dark:text-white'
      }`}>
        {value}
      </p>
      <p className="text-xs text-gray-400 dark:text-gray-500">{sub}</p>
    </div>
  )
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}
