import { Bell } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import ThemeToggle from '../shared/ThemeToggle'
import Avatar from '../ui/Avatar'

export default function Topbar({ title, subtitle }) {
  return (
    <header className="flex items-center justify-between px-6 py-4 bg-white
                       dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800
                       sticky top-0 z-10 transition-colors">
      <div>
        <h1 className="text-base font-semibold text-gray-900 dark:text-white">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{subtitle}</p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <button className="relative w-8 h-8 flex items-center justify-center rounded-lg
                           bg-gray-100 dark:bg-gray-800 hover:bg-gray-200
                           dark:hover:bg-gray-700 transition-colors">
          <Bell size={15} className="text-gray-600 dark:text-gray-400" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full" />
        </button>
      </div>
    </header>
  )
}