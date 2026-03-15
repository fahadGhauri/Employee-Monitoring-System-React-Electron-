require('dotenv').config()
const { app, BrowserWindow, ipcMain, screen } = require('electron')
const path = require('path')

let floatWin = null
let mainWin = null
let trackingActive = false
let workStartTime = null
let screenshotTimer = null
let activityTimer = null
let statsTimer = null
let tickTimer = null

const SCREENSHOT_MS =
  (parseInt(process.env.SCREENSHOT_INTERVAL_MINUTES) || 10) * 60 * 1000

let tracker, uploader, screenshotLib

try {
  tracker = require('./tracker')
} catch (e) {
  console.error('tracker load error:', e.message)
}

try {
  uploader = require('./uploader')
} catch (e) {
  console.error('uploader load error:', e.message)
}

try {
  screenshotLib = require('screenshot-desktop')
} catch (e) {
  console.error('screenshot-desktop load error:', e.message)
}

function calcProductivity(keyboard, mouse, minutes) {
  if (!minutes) return 0
  const active = Math.min(minutes, (keyboard + mouse) / 20)
  return Math.min(100, Math.round((active / minutes) * 1000) / 10)
}

function createFloatingTimer() {
  if (floatWin && !floatWin.isDestroyed()) return

  const { width } = screen.getPrimaryDisplay().workAreaSize

  floatWin = new BrowserWindow({
    width: 130,
    height: 44,
    x: width - 150,
    y: 10,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    focusable: true,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  floatWin.loadFile(path.join(__dirname, 'timer.html'))
  floatWin.on('closed', () => { floatWin = null })
  console.log('Floating timer created')
}

function startAllTimers() {
  workStartTime = Date.now()

  // Timer tick — har second
  tickTimer = setInterval(() => {
    if (!floatWin || floatWin.isDestroyed() || !workStartTime) return
    const elapsed = Math.floor((Date.now() - workStartTime) / 1000)
    try {
      floatWin.webContents.send('tick', { seconds: elapsed })
    } catch (e) {}
  }, 1000)

  // Activity — har 60s
  if (tracker) {
    activityTimer = setInterval(async () => {
      try {
        const batch = tracker.getBatch()
        if (batch.keyboard > 0 || batch.mouse > 0) {
          await uploader?.saveActivity(batch.keyboard, batch.mouse, tracker.isIdle())
        }
      } catch (e) {
        console.error('Activity error:', e.message)
      }
    }, 60000)

    // Stats — har 2 min
    statsTimer = setInterval(async () => {
      try {
        const totals = tracker.getTotals()
        const workMins = Math.floor((Date.now() - workStartTime) / 60000)
        const prod = calcProductivity(totals.keyboard, totals.mouse, workMins)
        await uploader?.updateStats(workMins, totals.keyboard, totals.mouse, prod)
        console.log(`Stats updated — ${workMins}min, ${prod}% productivity`)
      } catch (e) {
        console.error('Stats error:', e.message)
      }
    }, 120000)

    tracker.start()
    console.log('Activity tracker started')
  }

  // Screenshot — pehla 15s baad
  if (screenshotLib) {
    setTimeout(async () => {
      try {
        console.log('Taking first screenshot...')
        const img = await screenshotLib({ format: 'png' })
        console.log('Screenshot captured, size:', img.length)
        const url = await uploader?.uploadScreenshot(img, 0)
        console.log('First screenshot done:', url ? 'SUCCESS' : 'FAILED')
      } catch (e) {
        console.error('First screenshot error:', e.message)
      }
    }, 15000)

    // Phir har 10 min
    screenshotTimer = setInterval(async () => {
      try {
        console.log('Taking scheduled screenshot...')
        const img = await screenshotLib({ format: 'png' })
        const sessionMins = Math.floor((Date.now() - workStartTime) / 60000)
        const url = await uploader?.uploadScreenshot(img, sessionMins)
        console.log('Screenshot at', new Date().toLocaleTimeString(), url ? 'OK' : 'FAILED')
      } catch (e) {
        console.error('Screenshot error:', e.message)
      }
    }, SCREENSHOT_MS)
  }

  trackingActive = true
  console.log('All timers started successfully')
}

function stopAllTimers() {
  clearInterval(tickTimer)
  clearInterval(activityTimer)
  clearInterval(statsTimer)
  clearInterval(screenshotTimer)
  tickTimer = activityTimer = statsTimer = screenshotTimer = null
  tracker?.stop()
  tracker?.reset()
  trackingActive = false
  console.log('All timers stopped')
}

// IPC handlers
ipcMain.handle('start-tracking', async (_, { employeeId, sessionId }) => {
  try {
    console.log('START TRACKING CALLED:', employeeId, sessionId)
    if (trackingActive) {
      console.log('Already tracking')
      return { success: true }
    }
    await uploader?.init(employeeId, sessionId)
    createFloatingTimer()
    startAllTimers()
    return { success: true }
  } catch (e) {
    console.error('start-tracking error:', e.message)
    return { success: false, error: e.message }
  }
})

ipcMain.handle('stop-tracking', async () => {
  try {
    console.log('STOP TRACKING CALLED')
    stopAllTimers()
    const totals = tracker?.getTotals() || { keyboard: 0, mouse: 0 }
    const workMins = workStartTime
      ? Math.floor((Date.now() - workStartTime) / 60000)
      : 0
    const prod = calcProductivity(totals.keyboard, totals.mouse, workMins)
    await uploader?.checkOut(workMins, totals.keyboard, totals.mouse, prod)
    workStartTime = null
    if (floatWin && !floatWin.isDestroyed()) {
      floatWin.close()
    }
    return { success: true }
  } catch (e) {
    console.error('stop-tracking error:', e.message)
    return { success: false, error: e.message }
  }
})

app.whenReady().then(() => {
  console.log('Electron ready — loading React app...')

  mainWin = new BrowserWindow({
    width: 1280,
    height: 800,
    show: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  // React dev server load karo
  mainWin.loadURL('http://localhost:5173')

  mainWin.webContents.on('did-finish-load', () => {
    console.log('React app loaded in Electron')
  })

  mainWin.webContents.on('did-fail-load', (e, code, desc) => {
    console.error('Failed to load React app:', desc)
    console.log('Make sure npm run dev is running on port 5173')
    // Retry after 3 seconds
    setTimeout(() => {
      mainWin?.loadURL('http://localhost:5173')
    }, 3000)
  })

  mainWin.on('closed', () => {
    mainWin = null
  })
})

app.on('window-all-closed', (e) => {
  e.preventDefault()
})

app.on('before-quit', async () => {
  if (trackingActive) {
    stopAllTimers()
    const totals = tracker?.getTotals() || { keyboard: 0, mouse: 0 }
    const workMins = workStartTime
      ? Math.floor((Date.now() - workStartTime) / 60000)
      : 0
    await uploader?.checkOut(workMins, totals.keyboard, totals.mouse, 0)
  }
})

app.whenReady().then(() => {
  console.log('Electron ready — loading React app...')

  mainWin = new BrowserWindow({
    width: 1280,
    height: 800,
    show: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  mainWin.loadURL('http://localhost:5173')

  mainWin.webContents.on('did-finish-load', () => {
    console.log('React app loaded in Electron')
    // Test: automatically start tracking after 3s
    setTimeout(() => {
      mainWin.webContents.executeJavaScript(`
        console.log('window.electron available:', typeof window.electron)
        console.log('electron object:', JSON.stringify(Object.keys(window.electron || {})))
      `)
    }, 3000)
  })

  mainWin.webContents.on('did-fail-load', (e, code, desc) => {
    console.error('Failed to load:', desc)
    setTimeout(() => mainWin?.loadURL('http://localhost:5173'), 3000)
  })

  mainWin.on('closed', () => { mainWin = null })
})