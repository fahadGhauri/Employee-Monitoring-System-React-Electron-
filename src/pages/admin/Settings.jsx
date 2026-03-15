import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import Topbar from '../../components/layout/Topbar'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import { CheckCircle } from 'lucide-react'

export default function AdminSettings() {
  const [settings, setSettings] = useState({
    screenshot_interval_minutes: '10',
    idle_detection_seconds: '120',
    gold_badge_threshold: '90',
    silver_badge_threshold: '75',
  })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => { loadSettings() }, [])

  async function loadSettings() {
    const { data } = await supabase.from('system_settings').select('*')
    if (data) {
      const obj = {}
      data.forEach(s => { obj[s.key] = s.value })
      setSettings(p => ({ ...p, ...obj }))
    }
  }

  async function handleSave() {
    setSaving(true)
    for (const [key, value] of Object.entries(settings)) {
      await supabase
        .from('system_settings')
        .upsert({ key, value, updated_at: new Date().toISOString() })
        .eq('key', key)
    }
    setSaved(true)
    setSaving(false)
    setTimeout(() => setSaved(false), 3000)
  }

  const groups = [
    {
      title: 'Tracking settings',
      fields: [
        { key: 'screenshot_interval_minutes', label: 'Screenshot interval (minutes)', type: 'number', hint: 'How often screenshots are captured' },
        { key: 'idle_detection_seconds', label: 'Idle detection threshold (seconds)', type: 'number', hint: 'Seconds of inactivity before marking as idle' },
      ]
    },
    {
      title: 'Reward thresholds',
      fields: [
        { key: 'gold_badge_threshold', label: 'Gold badge — min productivity %', type: 'number', hint: 'e.g. 90 means 90% productivity for gold' },
        { key: 'silver_badge_threshold', label: 'Silver badge — min productivity %', type: 'number', hint: 'e.g. 75 means 75% productivity for silver' },
      ]
    }
  ]

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="System Settings" subtitle="Configure system-wide preferences" />
      <div className="p-6 max-w-xl flex flex-col gap-5">
        {groups.map(group => (
          <div key={group.title} className="card flex flex-col gap-4">
            <h2 className="text-sm font-medium text-gray-800 dark:text-gray-200 pb-2
                           border-b border-gray-100 dark:border-gray-800">
              {group.title}
            </h2>
            {group.fields.map(f => (
              <div key={f.key} className="flex flex-col gap-1">
                <Input
                  label={f.label}
                  type={f.type}
                  value={settings[f.key] || ''}
                  onChange={e => setSettings(p => ({ ...p, [f.key]: e.target.value }))}
                />
                <p className="text-xs text-gray-400">{f.hint}</p>
              </div>
            ))}
          </div>
        ))}

        {saved && (
          <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
            <CheckCircle size={15} />
            <span className="text-sm">Settings saved successfully</span>
          </div>
        )}

        <Button onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save settings'}
        </Button>
      </div>
    </div>
  )
}