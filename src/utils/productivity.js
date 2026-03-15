// export function calcProductivity(keyboardCount, mouseCount, totalMinutes) {
//   if (!totalMinutes || totalMinutes === 0) return 0
//   const activeMinutes = Math.min(
//     totalMinutes,
//     (keyboardCount + mouseCount) / 10
//   )
//   const score = (activeMinutes / totalMinutes) * 100
//   return Math.min(100, Math.round(score * 10) / 10)
// }

// export function formatMinutes(minutes) {
//   const h = Math.floor(minutes / 60)
//   const m = minutes % 60
//   if (h === 0) return `${m}m`
//   return `${h}h ${m}m`
// }

// export function formatSeconds(seconds) {
//   const h = String(Math.floor(seconds / 3600)).padStart(2, '0')
//   const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')
//   const s = String(seconds % 60).padStart(2, '0')
//   return `${h}:${m}:${s}`
// }

// export function getBadgeFromScore(score) {
//   if (score >= 90) return { label: 'Gold', color: 'text-yellow-500' }
//   if (score >= 75) return { label: 'Silver', color: 'text-gray-400' }
//   if (score >= 60) return { label: 'Bronze', color: 'text-orange-500' }
//   return { label: 'None', color: 'text-gray-300' }
// }
export function calcProductivity(keyboardCount, mouseCount, totalMinutes) {
  if (!totalMinutes || totalMinutes === 0) return 0
  // Har minute mein average 20 keystrokes/mouse events active maana jayega
  const activeMinutes = Math.min(totalMinutes, (keyboardCount + mouseCount) / 20)
  const score = (activeMinutes / totalMinutes) * 100
  return Math.min(100, Math.max(0, Math.round(score * 10) / 10))
}

export function formatMinutes(minutes) {
  if (!minutes || minutes === 0) return '0m'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

export function formatSeconds(seconds) {
  const h = String(Math.floor(seconds / 3600)).padStart(2, '0')
  const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')
  const s = String(seconds % 60).padStart(2, '0')
  return `${h}:${m}:${s}`
}

export function secondsToMinutes(seconds) {
  return Math.floor(seconds / 60)
}