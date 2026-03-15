import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  return (
    <button
      onClick={toggleTheme}
      className="w-8 h-8 flex items-center justify-center rounded-lg
                 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200
                 dark:hover:bg-gray-700 transition-colors"
    >
      {theme === 'dark'
        ? <Sun size={15} className="text-yellow-500" />
        : <Moon size={15} className="text-gray-600" />}
    </button>
  )
}