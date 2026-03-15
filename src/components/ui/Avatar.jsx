export default function Avatar({ name = '', size = 'md', url = null }) {
  const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  const sizes = { sm: 'w-7 h-7 text-xs', md: 'w-9 h-9 text-sm', lg: 'w-12 h-12 text-base' }

  if (url) return (
    <img src={url} alt={name}
      className={`${sizes[size]} rounded-full object-cover flex-shrink-0`} />
  )

  return (
    <div className={`${sizes[size]} rounded-full bg-primary-50 dark:bg-primary-800/30
      text-primary-600 dark:text-primary-400 font-medium flex items-center
      justify-center flex-shrink-0`}>
      {initials}
    </div>
  )
}