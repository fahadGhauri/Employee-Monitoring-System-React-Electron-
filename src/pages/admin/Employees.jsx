import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import Topbar from '../../components/layout/Topbar'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Avatar from '../../components/ui/Avatar'
import Badge from '../../components/ui/Badge'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { Plus, Search, Edit2, Trash2, X, Check } from 'lucide-react'

const DEPARTMENTS = ['Design', 'Development', 'HR', 'Sales', 'Marketing', 'Finance']
const ROLES = ['employee', 'manager']

export default function Employees() {
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    full_name: '', email: '', phone: '',
    department: '', role: 'employee', password: ''
  })
  const [errors, setErrors] = useState({})

  useEffect(() => { loadEmployees() }, [])

  async function loadEmployees() {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .in('role', ['employee', 'manager'])
      .order('created_at', { ascending: false })
    setEmployees(data || [])
    setLoading(false)
  }

  function openCreate() {
    setEditing(null)
    setForm({ full_name: '', email: '', phone: '', department: '', role: 'employee', password: '' })
    setErrors({})
    setShowModal(true)
  }

  function openEdit(emp) {
    setEditing(emp)
    setForm({
      full_name: emp.full_name,
      email: emp.email,
      phone: emp.phone || '',
      department: emp.department || '',
      role: emp.role,
      password: ''
    })
    setErrors({})
    setShowModal(true)
  }

  function validate() {
    const e = {}
    if (!form.full_name.trim()) e.full_name = 'Name required'
    if (!form.email.trim()) e.email = 'Email required'
    if (!editing && !form.password) e.password = 'Password required'
    if (!form.department) e.department = 'Department required'
    return e
  }

  async function handleSave() {
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }
    setSaving(true)

    if (editing) {
      await supabase
        .from('profiles')
        .update({
          full_name: form.full_name,
          phone: form.phone,
          department: form.department,
          role: form.role,
        })
        .eq('id', editing.id)
    } else {
      const { data: authData, error: authError } = await supabase.auth.admin
        ? await supabase.auth.signUp({
            email: form.email,
            password: form.password,
            options: {
              data: { full_name: form.full_name, role: form.role }
            }
          })
        : { data: null, error: new Error('Use Supabase dashboard to create users') }

      if (authError) {
        setErrors({ email: authError.message })
        setSaving(false)
        return
      }
    }

    setShowModal(false)
    setSaving(false)
    loadEmployees()
  }

  async function toggleActive(emp) {
    await supabase
      .from('profiles')
      .update({ is_active: !emp.is_active })
      .eq('id', emp.id)
    loadEmployees()
  }

  const filtered = employees.filter(e =>
    e.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    e.email?.toLowerCase().includes(search.toLowerCase()) ||
    e.department?.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <LoadingSpinner />

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="Employees" subtitle={`${employees.length} total employees`} />
      <div className="p-6">

        {/* Toolbar */}
        <div className="flex items-center gap-3 mb-5">
          <div className="relative flex-1 max-w-xs">
            <Search size={14} className="absolute text-gray-400 -translate-y-1/2 left-3 top-1/2" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search employees..."
              className="pl-8 input"
            />
          </div>
          <Button onClick={openCreate}>
            <Plus size={15} /> Add employee
          </Button>
        </div>

        {/* Table */}
        <div className="p-0 overflow-hidden card">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-800/50">
                <tr>
                  {['Employee', 'Department', 'Role', 'Joined', 'Status', 'Actions'].map(h => (
                    <th key={h}
                      className="px-4 py-3 text-xs font-medium text-left text-gray-500 // dark:text-gray-400">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filtered.map(emp => (
                  <tr key={emp.id}
                    className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={emp.full_name} url={emp.avatar_url} size="sm" />
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">
                            {emp.full_name}
                          </p>
                          <p className="text-xs text-gray-400">{emp.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {emp.department || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        label={emp.role}
                        variant={emp.role === 'manager' ? 'in_progress' : 'assigned'}
                      />
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400">
                      {emp.joining_date
                        ? new Date(emp.joining_date).toLocaleDateString('en-PK')
                        : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        label={emp.is_active ? 'Active' : 'Inactive'}
                        variant={emp.is_active ? 'active' : 'offline'}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEdit(emp)}
                          className="p-1.5 rounded-lg hover:bg-gray-100
                                     dark:hover:bg-gray-700 text-gray-500
                                     dark:text-gray-400 transition-colors"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          onClick={() => toggleActive(emp)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            emp.is_active
                              ? 'hover:bg-red-50 dark:hover:bg-red-900/20 text-red-400'
                              : 'hover:bg-green-50 dark:hover:bg-green-900/20 text-green-500'
                          }`}
                        >
                          {emp.is_active ? <Trash2 size={13} /> : <Check size={13} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 // bg-black/40 dark:bg-black/60">
          <div className="w-full max-w-md bg-white border border-gray-200 shadow-xl dark:bg-gray-900 rounded-2xl // dark:border-gray-800">
            <div className="flex items-center justify-between p-5 border-b border-gray-100 // dark:border-gray-800">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                {editing ? 'Edit employee' : 'Add employee'}
              </h3>
              <button onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg hover:bg-gray-100
                           dark:hover:bg-gray-800 text-gray-500">
                <X size={16} />
              </button>
            </div>
            <div className="flex flex-col gap-3 p-5">
              <Input label="Full name" value={form.full_name}
                onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))}
                error={errors.full_name} required />

              {!editing && (
                <>
                  <Input label="Email" type="email" value={form.email}
                    onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                    error={errors.email} required />
                  <Input label="Password" type="password" value={form.password}
                    onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                    error={errors.password} required />
                </>
              )}

              <Input label="Phone" value={form.phone}
                onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    Department <span className="text-red-500">*</span>
                  </label>
                  <select value={form.department}
                    onChange={e => setForm(p => ({ ...p, department: e.target.value }))}
                    className="input">
                    <option value="">Select...</option>
                    {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
                  </select>
                  {errors.department && (
                    <p className="text-xs text-red-500">{errors.department}</p>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    Role
                  </label>
                  <select value={form.role}
                    onChange={e => setForm(p => ({ ...p, role: e.target.value }))}
                    className="input">
                    {ROLES.map(r => <option key={r}>{r}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 px-5 pb-5">
              <Button variant="secondary" onClick={() => setShowModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Save changes' : 'Create employee'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
// import { useState, useEffect, useRef, useCallback } from 'react'
// import { useAuth } from '../../context/AuthContext'
// import { supabase } from '../../lib/supabase'
// import Topbar from '../../components/layout/Topbar'
// import Button from '../../components/ui/Button'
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
//   const [taskCounts, setTaskCounts] = useState({ pending: 0, approved: 0 })
//   const [todaySummary, setTodaySummary] = useState(null)

//   const workTimer = useTimer()
//   const breakTimer = useTimer()

//   // Activity tracking refs
//   const activityRef = useRef({ keyboard: 0, mouse: 0 })
//   const sessionRef = useRef(null)
//   const activityIntervalRef = useRef(null)
//   const statsRef = useRef({ keyboard: 0, mouse: 0, productivity: 0 })

//   // Realtime stats for display
//   const [displayStats, setDisplayStats] = useState({
//     totalWork: 0, totalBreak: 0, keyboard: 0, mouse: 0, productivity: 0
//   })

//   useEffect(() => {
//     if (profile?.id) {
//       loadTodaySession()
//       loadTaskCounts()
//       checkPendingTask()
//     }
//     return () => {
//       stopActivityTracking()
//     }
//   }, [profile])

//   // Update display stats every second from timer
//   useEffect(() => {
//     const interval = setInterval(() => {
//       if (sessionRef.current && !sessionRef.current.check_out) {
//         const workedMins = Math.floor(workTimer.seconds / 60)
//         const score = calcProductivity(
//           statsRef.current.keyboard,
//           statsRef.current.mouse,
//           workedMins
//         )
//         setDisplayStats(prev => ({
//           ...prev,
//           totalWork: workedMins,
//           productivity: score,
//         }))
//       }
//     }, 1000)
//     return () => clearInterval(interval)
//   }, [workTimer.seconds])

//   function startActivityTracking() {
//     const onKey = () => { activityRef.current.keyboard++ }
//     const onMouse = () => { activityRef.current.mouse++ }
//     window.addEventListener('keydown', onKey)
//     window.addEventListener('mousemove', onMouse)

//     // Save activity to DB every 30 seconds
//     activityIntervalRef.current = setInterval(async () => {
//       if (!sessionRef.current || !activityRef.current) return
//       const { keyboard, mouse } = activityRef.current

//       if (keyboard === 0 && mouse === 0) return

//       statsRef.current.keyboard += keyboard
//       statsRef.current.mouse += mouse
//       activityRef.current = { keyboard: 0, mouse: 0 }

//       const workedMins = Math.floor(workTimer.seconds / 60)
//       const score = calcProductivity(
//         statsRef.current.keyboard,
//         statsRef.current.mouse,
//         workedMins
//       )
//       statsRef.current.productivity = score

//       await supabase
//         .from('activity_logs')
//         .insert({
//           session_id: sessionRef.current.id,
//           employee_id: profile.id,
//           keyboard_count: keyboard,
//           mouse_count: mouse,
//           is_idle: false,
//         })

//       await supabase
//         .from('work_sessions')
//         .update({
//           keyboard_activity: statsRef.current.keyboard,
//           mouse_activity: statsRef.current.mouse,
//           productivity_score: score,
//           total_work_minutes: workedMins,
//         })
//         .eq('id', sessionRef.current.id)

//       setDisplayStats(prev => ({
//         ...prev,
//         keyboard: statsRef.current.keyboard,
//         mouse: statsRef.current.mouse,
//         productivity: score,
//       }))
//     }, 30000)

//     return () => {
//       window.removeEventListener('keydown', onKey)
//       window.removeEventListener('mousemove', onMouse)
//     }
//   }

//   function stopActivityTracking() {
//     if (activityIntervalRef.current) {
//       clearInterval(activityIntervalRef.current)
//       activityIntervalRef.current = null
//     }
//   }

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

//       statsRef.current = {
//         keyboard: data.keyboard_activity || 0,
//         mouse: data.mouse_activity || 0,
//         productivity: data.productivity_score || 0,
//       }

//       setDisplayStats({
//         totalWork: data.total_work_minutes || 0,
//         totalBreak: data.total_break_minutes || 0,
//         keyboard: data.keyboard_activity || 0,
//         mouse: data.mouse_activity || 0,
//         productivity: data.productivity_score || 0,
//       })

//       if (!data.check_out) {
//         // Calculate elapsed time since check-in minus breaks
//         const checkinTime = new Date(data.check_in).getTime()
//         const elapsedSecs = Math.floor((Date.now() - checkinTime) / 1000)
//         const breakSecs = (data.total_break_minutes || 0) * 60
//         const workSecs = Math.max(0, elapsedSecs - breakSecs)

//         workTimer.setInitial(workSecs)
//         workTimer.start()
//         startActivityTracking()

//         // Check for active break
//         const { data: brk } = await supabase
//           .from('breaks')
//           .select('*')
//           .eq('session_id', data.id)
//           .is('end_time', null)
//           .maybeSingle()

//         if (brk) {
//           setActiveBreak(brk)
//           workTimer.pause()
//           stopActivityTracking()
//           const brkElapsed = Math.floor(
//             (Date.now() - new Date(brk.start_time).getTime()) / 1000
//           )
//           breakTimer.setInitial(brkElapsed)
//           breakTimer.start()
//         }
//       } else {
//         // Already checked out — show summary
//         setTodaySummary(data)
//       }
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
//     const today = new Date().toISOString().split('T')[0]
//     const { data } = await supabase
//       .from('task_submissions')
//       .select('id')
//       .eq('employee_id', profile.id)
//       .eq('status', 'pending')
//       .lt('submitted_at', today)
//     setHasPendingTask(data && data.length > 0)
//   }

//   async function handleCheckIn() {
//     if (hasPendingTask || actionLoading) return
//     setActionLoading(true)

//     const { data, error } = await supabase
//       .from('work_sessions')
//       .insert({
//         employee_id: profile.id,
//         check_in: new Date().toISOString(),
//         date: new Date().toISOString().split('T')[0],
//         total_work_minutes: 0,
//         total_break_minutes: 0,
//         keyboard_activity: 0,
//         mouse_activity: 0,
//         productivity_score: 0,
//       })
//       .select()
//       .single()

//     if (!error && data) {
//       setSession(data)
//       sessionRef.current = data
//       workTimer.reset()
//       workTimer.start()
//       startActivityTracking()
//     }
//     setActionLoading(false)
//   }

//   async function handleBreakStart() {
//     if (actionLoading) return
//     setActionLoading(true)

//     workTimer.pause()
//     stopActivityTracking()

//     const { data } = await supabase
//       .from('breaks')
//       .insert({
//         session_id: session.id,
//         employee_id: profile.id,
//         start_time: new Date().toISOString(),
//       })
//       .select()
//       .single()

//     if (data) {
//       setActiveBreak(data)
//       breakTimer.reset()
//       breakTimer.start()
//     }
//     setActionLoading(false)
//   }

//   async function handleBreakEnd() {
//     if (actionLoading) return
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

//     const newBreakTotal = (session.total_break_minutes || 0) + duration
//     await supabase
//       .from('work_sessions')
//       .update({ total_break_minutes: newBreakTotal })
//       .eq('id', session.id)

//     setSession(prev => ({ ...prev, total_break_minutes: newBreakTotal }))
//     setDisplayStats(prev => ({ ...prev, totalBreak: newBreakTotal }))
//     setActiveBreak(null)

//     workTimer.start()
//     startActivityTracking()
//     setActionLoading(false)
//   }

//   async function handleCheckOut() {
//     if (actionLoading) return
//     setActionLoading(true)

//     workTimer.pause()
//     stopActivityTracking()

//     const workedMins = Math.floor(workTimer.seconds / 60)
//     const score = calcProductivity(
//       statsRef.current.keyboard,
//       statsRef.current.mouse,
//       workedMins
//     )

//     const { data: updated } = await supabase
//       .from('work_sessions')
//       .update({
//         check_out: new Date().toISOString(),
//         total_work_minutes: workedMins,
//         keyboard_activity: statsRef.current.keyboard,
//         mouse_activity: statsRef.current.mouse,
//         productivity_score: score,
//       })
//       .eq('id', session.id)
//       .select()
//       .single()

//     if (updated) {
//       setSession(updated)
//       setTodaySummary(updated)
//       setDisplayStats({
//         totalWork: workedMins,
//         totalBreak: updated.total_break_minutes || 0,
//         keyboard: statsRef.current.keyboard,
//         mouse: statsRef.current.mouse,
//         productivity: score,
//       })
//     }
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
//           <div className="flex items-start gap-3 p-4 border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 rounded-xl">
//             <AlertCircle size={18} className="text-red-500 flex-shrink-0 mt-0.5" />
//             <div>
//               <p className="text-sm font-medium text-red-600 dark:text-red-400">
//                 Check-in blocked
//               </p>
//               <p className="text-xs text-red-500 mt-0.5">
//                 You have a pending task from a previous day. Wait for manager review.
//               </p>
//             </div>
//           </div>
//         )}

//         {/* Timer bar */}
//         <div className="flex flex-col gap-4 card sm:flex-row sm:items-center">
//           <div className="flex flex-wrap items-center flex-1 gap-4">
//             <div>
//               <p className="mb-1 text-xs text-gray-400">Work timer</p>
//               <p className="font-mono text-3xl font-semibold tracking-tight text-gray-900 dark:text-white tabular-nums">
//                 {workTimer.format()}
//               </p>
//             </div>

//             <div className="w-px h-10 bg-gray-200 dark:bg-gray-700" />

//             <div>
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
//                 <p className="text-xs text-gray-400 mt-0.5">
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
//                   <p className="font-mono text-xl font-medium text-yellow-600 tabular-nums">
//                     {breakTimer.format()}
//                   </p>
//                 </div>
//               </>
//             )}
//           </div>

//           <div className="flex flex-wrap gap-2">
//             {!session && (
//               <Button onClick={handleCheckIn}
//                 disabled={actionLoading || hasPendingTask}>
//                 <Clock size={15} />
//                 {actionLoading ? 'Checking in...' : 'Check In'}
//               </Button>
//             )}
//             {isCheckedIn && !activeBreak && (
//               <>
//                 <Button variant="warning" onClick={handleBreakStart}
//                   disabled={actionLoading}>
//                   <Coffee size={15} /> Take Break
//                 </Button>
//                 <Button variant="danger" onClick={handleCheckOut}
//                   disabled={actionLoading}>
//                   <LogOut size={15} /> Check Out
//                 </Button>
//               </>
//             )}
//             {isCheckedIn && activeBreak && (
//               <Button onClick={handleBreakEnd} disabled={actionLoading}>
//                 <Clock size={15} /> End Break
//               </Button>
//             )}
//           </div>
//         </div>

//         {/* Checkout summary */}
//         {isCheckedOut && todaySummary && (
//           <div className="border-green-200 card dark:border-green-800 bg-green-50 dark:bg-green-900/10">
//             <p className="mb-3 text-sm font-medium text-green-700 dark:text-green-400">
//               ✅ Today's work summary
//             </p>
//             <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
//               {[
//                 {
//                   label: 'Total worked',
//                   value: formatMinutes(todaySummary.total_work_minutes)
//                 },
//                 {
//                   label: 'Break time',
//                   value: formatMinutes(todaySummary.total_break_minutes)
//                 },
//                 {
//                   label: 'Productivity',
//                   value: `${Math.round(todaySummary.productivity_score)}%`
//                 },
//                 {
//                   label: 'Check out',
//                   value: new Date(todaySummary.check_out).toLocaleTimeString('en-PK', {
//                     hour: '2-digit', minute: '2-digit'
//                   })
//                 },
//               ].map(({ label, value }) => (
//                 <div key={label}>
//                   <p className="text-xs text-green-600 dark:text-green-500 mb-0.5">
//                     {label}
//                   </p>
//                   <p className="text-lg font-semibold text-green-700 dark:text-green-300">
//                     {value}
//                   </p>
//                 </div>
//               ))}
//             </div>
//           </div>
//         )}

//         {/* Stats row */}
//         <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
//           <StatCard
//             label="Today's hours"
//             value={formatMinutes(displayStats.totalWork)}
//             sub="tracked today"
//             icon={<Clock size={16} className="text-primary-500" />}
//           />
//           <StatCard
//             label="Productivity"
//             value={`${Math.round(displayStats.productivity)}%`}
//             sub={displayStats.productivity >= 75 ? 'Great work!' : 'Keep going'}
//             icon={<TrendingUp size={16} className="text-green-500" />}
//             highlight={displayStats.productivity >= 75}
//           />
//           <StatCard
//             label="Break time"
//             value={formatMinutes(displayStats.totalBreak)}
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

//         {/* Productivity ring + Task counts */}
//         <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
//           <div className="card">
//             <p className="mb-4 text-sm font-medium text-gray-800 dark:text-gray-200">
//               Activity breakdown
//             </p>
//             <div className="flex items-center gap-4">
//               {/* Ring */}
//               <div className="relative flex-shrink-0 w-20 h-20">
//                 <svg viewBox="0 0 80 80" className="w-20 h-20 -rotate-90">
//                   <circle cx="40" cy="40" r="30" fill="none"
//                     className="text-gray-100 dark:text-gray-800"
//                     stroke="currentColor" strokeWidth="10" />
//                   <circle cx="40" cy="40" r="30" fill="none"
//                     stroke="#378ADD" strokeWidth="10"
//                     strokeDasharray={`${(Math.min(100, displayStats.productivity) / 100) * 188} 188`}
//                     strokeLinecap="round" />
//                 </svg>
//                 <div className="absolute inset-0 flex flex-col items-center justify-center">
//                   <span className="text-base font-semibold text-gray-900 dark:text-white">
//                     {Math.round(displayStats.productivity)}%
//                   </span>
//                   <span className="text-[9px] text-gray-400">active</span>
//                 </div>
//               </div>

//               <div className="flex-1 flex flex-col gap-2.5">
//                 {[
//                   {
//                     label: 'Keyboard',
//                     val: Math.min(100, displayStats.keyboard),
//                     color: 'bg-primary-500',
//                     display: displayStats.keyboard
//                   },
//                   {
//                     label: 'Mouse',
//                     val: Math.min(100, displayStats.mouse),
//                     color: 'bg-teal-500',
//                     display: displayStats.mouse
//                   },
//                   {
//                     label: 'Break',
//                     val: displayStats.totalWork > 0
//                       ? Math.round((displayStats.totalBreak / (displayStats.totalWork + displayStats.totalBreak)) * 100)
//                       : 0,
//                     color: 'bg-yellow-400',
//                     display: formatMinutes(displayStats.totalBreak)
//                   },
//                 ].map(({ label, val, color, display }) => (
//                   <div key={label} className="flex items-center gap-2">
//                     <span className="w-16 text-xs text-gray-500 dark:text-gray-400">
//                       {label}
//                     </span>
//                     <div className="flex-1 h-1.5 bg-gray-100 dark:bg-gray-800
//                                     rounded-full overflow-hidden">
//                       <div className={`h-full ${color} rounded-full transition-all duration-500`}
//                         style={{ width: `${Math.min(100, val)}%` }} />
//                     </div>
//                     <span className="w-10 text-xs text-right text-gray-500">
//                       {typeof display === 'number' ? display : display}
//                     </span>
//                   </div>
//                 ))}
//               </div>
//             </div>
//           </div>

//           <div className="card">
//             <p className="mb-4 text-sm font-medium text-gray-800 dark:text-gray-200">
//               Task summary
//             </p>
//             <div className="flex flex-col gap-3">
//               {[
//                 {
//                   label: 'Pending review',
//                   count: taskCounts.pending,
//                   icon: <ClipboardList size={15} />,
//                   color: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20'
//                 },
//                 {
//                   label: 'Approved',
//                   count: taskCounts.approved,
//                   icon: <CheckCircle size={15} />,
//                   color: 'text-green-600 bg-green-50 dark:bg-green-900/20'
//                 },
//               ].map(({ label, count, icon, color }) => (
//                 <div key={label}
//                   className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
//                   <div className={`w-8 h-8 rounded-lg flex items-center
//                                    justify-center ${color}`}>
//                     {icon}
//                   </div>
//                   <span className="flex-1 text-sm text-gray-600 dark:text-gray-400">
//                     {label}
//                   </span>
//                   <span className="text-lg font-semibold text-gray-900 dark:text-white">
//                     {count}
//                   </span>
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
//     <div className={`card flex flex-col gap-1 ${
//       highlight ? 'border-green-200 dark:border-green-800' : ''
//     }`}>
//       <div className="flex items-center justify-between mb-1">
//         <p className="text-xs text-gray-400 dark:text-gray-500">{label}</p>
//         {icon}
//       </div>
//       <p className={`text-2xl font-semibold tabular-nums ${
//         highlight
//           ? 'text-green-600 dark:text-green-400'
//           : 'text-gray-900 dark:text-white'
//       }`}>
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