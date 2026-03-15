import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, User, ClipboardList, Upload,
  BarChart2, MessageSquare, Star, LogOut
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import Avatar from '../ui/Avatar'
import clsx from 'clsx'

const links = [
  { to: '/employee',            label: 'Dashboard',    icon: LayoutDashboard, end: true },
  { to: '/employee/profile',    label: 'My Profile',   icon: User },
  { to: '/employee/tasks',      label: 'My Tasks',     icon: ClipboardList },
  { to: '/employee/submit',     label: 'Submit Work',  icon: Upload },
  { to: '/employee/productivity', label: 'Productivity', icon: BarChart2 },
  { to: '/employee/chat',       label: 'Chat',         icon: MessageSquare },
  { to: '/employee/rewards',    label: 'Rewards',      icon: Star },
]

export default function EmployeeSidebar() {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  return (
    <aside className="w-52 flex-shrink-0 bg-white dark:bg-gray-900 border-r
                      border-gray-200 dark:border-gray-800 flex flex-col h-screen
                      sticky top-0 transition-colors">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 py-4 border-b
                      border-gray-200 dark:border-gray-800">
        <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center
                        justify-center flex-shrink-0">
          <LayoutDashboard size={15} className="text-white" />
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900 dark:text-white leading-none">
            WPDreams
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5">Employee Portal</p>
        </div>
      </div>

      {/* Employee card */}
      <div className="mx-3 my-3 p-3 bg-primary-50 dark:bg-primary-800/20 rounded-xl">
        <Avatar name={profile?.full_name || 'User'} url={profile?.avatar_url} />
        <p className="text-xs font-medium text-primary-800 dark:text-primary-300 mt-2 leading-tight">
          {profile?.full_name || 'Loading...'}
        </p>
        <p className="text-[10px] text-primary-600 dark:text-primary-400 mt-0.5">
          {profile?.role?.charAt(0).toUpperCase() + profile?.role?.slice(1)}
        </p>
        <p className="text-[10px] text-primary-500 dark:text-primary-500">
          {profile?.department || '—'}
        </p>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-1 overflow-y-auto">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              clsx('sidebar-item mb-0.5', isActive && 'active')
            }
          >
            <Icon size={15} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="p-2 border-t border-gray-200 dark:border-gray-800">
        <button
          onClick={handleLogout}
          className="sidebar-item w-full text-red-500 hover:bg-red-50
                     dark:hover:bg-red-900/20 hover:text-red-600"
        >
          <LogOut size={15} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  )
}