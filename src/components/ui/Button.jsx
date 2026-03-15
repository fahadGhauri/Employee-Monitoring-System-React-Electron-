import clsx from 'clsx'

export default function Button({
  children, onClick, variant = 'primary',
  size = 'md', disabled = false, className = '', type = 'button'
}) {
  const base = 'inline-flex items-center justify-center font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed'

  const variants = {
    primary:   'bg-primary-600 hover:bg-primary-800 text-white focus:ring-primary-500',
    secondary: 'bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300',
    danger:    'bg-danger-50 hover:bg-red-100 text-danger-600 dark:bg-red-900/20 dark:text-red-400',
    warning:   'bg-warning-50 hover:bg-yellow-100 text-warning-600 dark:bg-yellow-900/20 dark:text-yellow-400',
    ghost:     'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400',
  }

  const sizes = {
    sm: 'px-3 py-1.5 text-xs gap-1.5',
    md: 'px-4 py-2 text-sm gap-2',
    lg: 'px-5 py-2.5 text-base gap-2',
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={clsx(base, variants[variant], sizes[size], className)}
    >
      {children}
    </button>
  )
}