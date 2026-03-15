import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import Topbar from '../../components/layout/Topbar'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Avatar from '../../components/ui/Avatar'
import { CheckCircle } from 'lucide-react'

export default function Profile() {
  const { profile } = useAuth()
  const [form, setForm] = useState({
    phone: profile?.phone || '',
    password: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  function validate() {
    const e = {}
    if (form.password && form.password.length < 6)
      e.password = 'Min 6 characters'
    if (form.password && form.password !== form.confirmPassword)
      e.confirmPassword = 'Passwords do not match'
    return e
  }

  async function handleSave() {
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }
    setSaving(true)

    await supabase
      .from('profiles')
      .update({ phone: form.phone })
      .eq('id', profile.id)

    if (form.password) {
      await supabase.auth.updateUser({ password: form.password })
    }

    setSaved(true)
    setSaving(false)
    setTimeout(() => setSaved(false), 3000)
  }

  const nonEditable = [
    { label: 'Employee ID', value: profile?.employee_id || '—' },
    { label: 'Role', value: profile?.role },
    { label: 'Department', value: profile?.department || '—' },
    { label: 'Joining Date', value: profile?.joining_date
        ? new Date(profile.joining_date).toLocaleDateString('en-PK') : '—' },
  ]

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="My Profile" subtitle="Manage your personal information" />
      <div className="p-6 max-w-xl">
        <div className="card flex flex-col gap-6">

          {/* Avatar + name */}
          <div className="flex items-center gap-4">
            <Avatar name={profile?.full_name || ''} url={profile?.avatar_url} size="lg" />
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                {profile?.full_name}
              </h2>
              <p className="text-sm text-gray-400">{profile?.email}</p>
            </div>
          </div>

          {/* Non-editable info */}
          <div className="grid grid-cols-2 gap-3 p-4 bg-gray-50 dark:bg-gray-800/50
                          rounded-xl border border-gray-100 dark:border-gray-800">
            {nonEditable.map(({ label, value }) => (
              <div key={label}>
                <p className="text-xs text-gray-400 mb-0.5">{label}</p>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 capitalize">
                  {value}
                </p>
              </div>
            ))}
          </div>

          {/* Editable */}
          <Input
            label="Phone number"
            value={form.phone}
            onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
            placeholder="+92 300 0000000"
          />

          <div className="border-t border-gray-100 dark:border-gray-800 pt-4">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-3">
              Change password (leave blank to keep current)
            </p>
            <div className="flex flex-col gap-3">
              <Input
                label="New password"
                type="password"
                value={form.password}
                onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                placeholder="••••••••"
                error={errors.password}
              />
              <Input
                label="Confirm new password"
                type="password"
                value={form.confirmPassword}
                onChange={e => setForm(p => ({ ...p, confirmPassword: e.target.value }))}
                placeholder="••••••••"
                error={errors.confirmPassword}
              />
            </div>
          </div>

          {saved && (
            <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
              <CheckCircle size={15} />
              <span className="text-sm">Profile updated successfully</span>
            </div>
          )}

          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save changes'}
          </Button>
        </div>
      </div>
    </div>
  )
}