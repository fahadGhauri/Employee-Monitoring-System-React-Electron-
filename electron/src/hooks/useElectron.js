// export const isElectron = () => {
//   return typeof window !== 'undefined' && window.electron !== undefined
// }

// export async function startElectronTracking(employeeId, sessionId) {
//   if (!isElectron()) {
//     console.log('Electron not available — browser mode')
//     return
//   }
//   try {
//     const result = await window.electron.startTracking({ employeeId, sessionId })
//     console.log('Electron tracking started:', result)
//   } catch (e) {
//     console.error('Electron start error:', e)
//   }
// }

// export async function stopElectronTracking() {
//   if (!isElectron()) {
//     console.log('Electron not available — browser mode')
//     return
//   }
//   try {
//     const result = await window.electron.stopTracking()
//     console.log('Electron tracking stopped:', result)
//   } catch (e) {
//     console.error('Electron stop error:', e)
//   }
// }




// export const isElectron = () => {
//   const result = typeof window !== 'undefined' && window.electron !== undefined
//   console.log('isElectron check:', result)
//   return result
// }

// export async function startElectronTracking(employeeId, sessionId) {
//   console.log('startElectronTracking called:', employeeId, sessionId)
//   if (!isElectron()) {
//     console.log('NOT in Electron — skipping')
//     return
//   }
//   try {
//     console.log('Calling window.electron.startTracking...')
//     const result = await window.electron.startTracking({ employeeId, sessionId })
//     console.log('Electron tracking result:', result)
//   } catch (e) {
//     console.error('Electron start error:', e)
//   }
// }

// export async function stopElectronTracking() {
//   console.log('stopElectronTracking called')
//   if (!isElectron()) return
//   try {
//     const result = await window.electron.stopTracking()
//     console.log('Electron stop result:', result)
//   } catch (e) {
//     console.error('Electron stop error:', e)
//   }
// }



export const isElectron = () => {
  const result = typeof window !== 'undefined' && window.electron !== undefined
  console.log('isElectron:', result, typeof window.electron)
  return result
}

export async function startElectronTracking(employeeId, sessionId) {
  console.log('=== startElectronTracking ===', employeeId, sessionId)
  
  if (!isElectron()) {
    console.log('Not in Electron')
    return
  }

  try {
    console.log('Calling window.electron.startTracking...')
    const result = await window.electron.startTracking({ 
      employeeId, 
      sessionId 
    })
    console.log('Result:', JSON.stringify(result))
  } catch (e) {
    console.error('Error:', e.message)
  }
}

export async function stopElectronTracking() {
  console.log('=== stopElectronTracking ===')
  if (!isElectron()) return
  try {
    const result = await window.electron.stopTracking()
    console.log('Stop result:', JSON.stringify(result))
  } catch (e) {
    console.error('Stop error:', e.message)
  }
}