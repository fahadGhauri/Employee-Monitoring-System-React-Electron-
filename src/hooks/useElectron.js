export const isElectron = () => {
  return typeof window !== 'undefined' && window.electron !== undefined
}

export async function startElectronTracking(employeeId, sessionId) {
  if (!isElectron()) return
  try {
    await window.electron.startTracking({ employeeId, sessionId })
  } catch (e) {
    console.error('Electron start error:', e)
  }
}

export async function stopElectronTracking() {
  if (!isElectron()) return
  try {
    await window.electron.stopTracking()
  } catch (e) {
    console.error('Electron stop error:', e)
  }
}