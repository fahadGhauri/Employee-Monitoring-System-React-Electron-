import clsx from 'clsx'

const styles = {
  pending:     'bg-warning-50 text-warning-600 dark:bg-yellow-900/20 dark:text-yellow-400',
  approved:    'bg-success-50 text-success-600 dark:bg-green-900/20 dark:text-green-400',
  rejected:    'bg-danger-50 text-danger-600 dark:bg-red-900/20 dark:text-red-400',
  active:      'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400',
  break:       'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400',
  offline:     'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400',
  assigned:    'bg-primary-50 text-primary-600 dark:bg-blue-900/20 dark:text-blue-400',
  in_progress: 'bg-purple-100 text-purple-700 dark:bg-purple-900/20 dark:text-purple-400',
  high:        'bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400',
  medium:      'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/20 dark:text-yellow-400',
  low:         'bg-green-100 text-green-600 dark:bg-green-900/20 dark:text-green-400',
}

export default function Badge({ label, variant = 'active' }) {
  return (
    <span className={clsx(
      'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
      styles[variant] ?? styles.active
    )}>
      {label}
    </span>
  )
}