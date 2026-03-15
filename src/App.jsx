import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'

import ProtectedRoute from './components/shared/ProtectedRoute'
import EmployeeLayout from './components/layout/EmployeeLayout'
import AdminLayout from './components/layout/AdminLayout'
import LoadingSpinner from './components/ui/LoadingSpinner'

import Login from './pages/auth/Login'

// Employee pages
import EmployeeDashboard from './pages/employee/Dashboard'
import EmployeeTasks from './pages/employee/Tasks'
import SubmitWork from './pages/employee/SubmitWork'
import Productivity from './pages/employee/Productivity'
import Chat from './pages/employee/Chat'
import Rewards from './pages/employee/Rewards'
import Profile from './pages/employee/Profile'

// Admin pages
import AdminDashboard from './pages/admin/Dashboard'
import Employees from './pages/admin/Employees'
import Attendance from './pages/admin/Attendance'
import Screenshots from './pages/admin/Screenshots'
import AdminTasks from './pages/admin/Tasks'
import TaskBoard from './pages/admin/TaskBoard'
import AdminProductivity from './pages/admin/Productivity'
import AdminRewards from './pages/admin/Rewards'
import AdminSettings from './pages/admin/Settings'
import AdminChat from './pages/admin/Chat'




// function RootRedirect() {
//   const { user, profile, loading } = useAuth()

//   if (loading) return <LoadingSpinner />
//   if (!user) return <Navigate to="/login" replace />
//   if (!profile) return <Navigate to="/login" replace />

//   if (profile.role === 'admin' || profile.role === 'manager') {
//     return <Navigate to="/admin" replace />
//   }

//   return <Navigate to="/employee" replace />
// }
function RootRedirect() {
  const { user, profile, loading } = useAuth()

  if (loading) return <LoadingSpinner />
  if (!user || !profile) return <Navigate to="/login" replace />

  if (profile.role === 'admin' || profile.role === 'manager') {
    return <Navigate to="/admin" replace />
  }

  return <Navigate to="/employee" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<Login />} />

        {/* Employee routes */}
        <Route
          path="/employee"
          element={
            <ProtectedRoute allowedRoles={['employee', 'manager']}>
              <EmployeeLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<EmployeeDashboard />} />
          <Route path="profile" element={<Profile />} />
          <Route path="tasks" element={<EmployeeTasks />} />
          <Route path="submit" element={<SubmitWork />} />
          <Route path="productivity" element={<Productivity />} />
          <Route path="chat" element={<Chat />} />
          <Route path="rewards" element={<Rewards />} />
        </Route>

        {/* Admin routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin', 'manager']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="employees" element={<Employees />} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="chat" element={<AdminChat />} />
          <Route path="screenshots" element={<Screenshots />} />
          <Route path="tasks" element={<AdminTasks />} />
          <Route path="taskboard" element={<TaskBoard />} />
          <Route path="productivity" element={<AdminProductivity />} />
          <Route path="rewards" element={<AdminRewards />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}