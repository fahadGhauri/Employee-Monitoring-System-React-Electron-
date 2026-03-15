import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { Moon, Sun, Eye, EyeOff, LayoutGrid } from 'lucide-react'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'

export default function Login() {
  const { login } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [authError, setAuthError] = useState('')

  function validate() {
    const e = {}
    if (!form.email) e.email = 'Email required'
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email'
    if (!form.password) e.password = 'Password required'
    else if (form.password.length < 6) e.password = 'Min 6 characters'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const e2 = validate()
    if (Object.keys(e2).length) { setErrors(e2); return }
    setLoading(true)
    setAuthError('')
    const { data, error } = await login(form.email, form.password)
    setLoading(false)
    if (error) { setAuthError(error.message); return }
    const role = data.user?.user_metadata?.role
    navigate(role === 'admin' || role === 'manager' ? '/admin' : '/employee')
  }

  return (
    <div className="flex items-center justify-center min-h-screen p-4 transition-colors bg-gray-50 dark:bg-gray-950">
      <button
        onClick={toggleTheme}
        className="absolute flex items-center justify-center transition-colors bg-white border border-gray-200 rounded-lg top-4 right-4 w-9 h-9 dark:bg-gray-900 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-gray-800"
      >
        {theme === 'dark'
          ? <Sun size={15} className="text-yellow-400" />
          : <Moon size={15} className="text-gray-500" />}
      </button>

      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="flex items-center justify-center w-12 h-12 mb-4 shadow-lg bg-primary-600 rounded-xl">
            <LayoutGrid size={22} className="text-white" />
          </div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">WP-Dreams</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Employee Productivity System
          </p>
        </div>

        <div className="shadow-sm card">
          <h2 className="mb-5 text-base font-medium text-gray-800 dark:text-gray-200">
            Sign in to your account
          </h2>

          {authError && (
            <div className="p-3 mb-4 border border-red-200 rounded-lg bg-danger-50 dark:bg-red-900/20 dark:border-red-800">
              <p className="text-xs text-danger-600 dark:text-red-400">{authError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              label="Email address"
              type="email"
              value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
              placeholder="you@wpdreams.com"
              error={errors.email}
              required
            />

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  placeholder="••••••••"
                  className={`input pr-10 ${errors.password ? 'border-red-400' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(p => !p)}
                  className="absolute text-gray-400 -translate-y-1/2 right-3 top-1/2 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-500">{errors.password}</p>
              )}
            </div>

            <Button type="submit" disabled={loading} className="w-full mt-1">
              {loading ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>
        </div>

        <p className="mt-6 text-xs text-center text-gray-400 dark:text-gray-600">
          Accounts are created by your administrator
        </p>
      </div>
    </div>
  )
}