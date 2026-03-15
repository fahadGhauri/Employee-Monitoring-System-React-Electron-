import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Users, CalendarCheck, Monitor,
  ClipboardList, BarChart2, Star, Settings,
  Kanban, LogOut, ShieldCheck, MessageSquare
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import Avatar from '../ui/Avatar'
import clsx from 'clsx'


const links = [
  { to: '/admin',                  label: 'Dashboard',    icon: LayoutDashboard, end: true },
  { to: '/admin/employees',        label: 'Employees',    icon: Users },
  { to: '/admin/attendance',       label: 'Attendance',   icon: CalendarCheck },
  { to: '/admin/screenshots',      label: 'Screenshots',  icon: Monitor },
  { to: '/admin/tasks',            label: 'Tasks',        icon: ClipboardList },
  { to: '/admin/taskboard',        label: 'Task Board',   icon: Kanban },
  { to: '/admin/productivity',     label: 'Productivity', icon: BarChart2 },
  { to: '/admin/chat',             label: 'Chat',         icon: MessageSquare },
  { to: '/admin/rewards',          label: 'Rewards',      icon: Star },
  { to: '/admin/settings',         label: 'Settings',     icon: Settings },
]

export default function AdminSidebar() {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  return (
    <aside className="sticky top-0 flex flex-col flex-shrink-0 h-screen transition-colors bg-white border-r border-gray-200 w-52 dark:bg-gray-900 dark:border-gray-800">
      <div className="flex items-center gap-2.5 px-4 py-4 border-b
                      border-gray-200 dark:border-gray-800">
        <div className="flex items-center justify-center flex-shrink-0 w-8 h-8 rounded-lg bg-primary-600">
          <ShieldCheck size={15} className="text-white" />
        </div>
        <div>
          <p className="text-sm font-semibold leading-none text-gray-900 dark:text-white">
            WPDreams
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5">Admin Panel</p>
        </div>
      </div>

      <div className="p-3 mx-3 my-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
        <Avatar name={profile?.full_name || 'Admin'} url={profile?.avatar_url} />
        <p className="mt-2 text-xs font-medium leading-tight text-gray-800 dark:text-gray-200">
          {profile?.full_name || 'Admin'}
        </p>
        <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 capitalize">
          {profile?.role}
        </p>
      </div>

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

      <div className="p-2 border-t border-gray-200 dark:border-gray-800">
        <button
          onClick={handleLogout}
          className="w-full text-red-500 sidebar-item hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600"
        >
          <LogOut size={15} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  )
}