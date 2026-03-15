export default function LoadingSpinner({ size = 'md' }) {
  const s = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' }
  return (
    <div className="flex items-center justify-center w-full h-full min-h-[120px]">
      <div className={`${s[size]} border-2 border-gray-200 border-t-primary-600 rounded-full animate-spin`} />
    </div>
  )
}