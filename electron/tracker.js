const { uIOhook } = require('uiohook-napi')

let keyboardTotal = 0
let mouseTotal = 0
let keyboardBatch = 0
let mouseBatch = 0
let lastActivity = Date.now()
let tracking = false
const IDLE_MS = (parseInt(process.env.IDLE_THRESHOLD_SECONDS) || 120) * 1000

function start() {
  if (tracking) return
  tracking = true

  uIOhook.on('keydown', () => {
    keyboardTotal++
    keyboardBatch++
    lastActivity = Date.now()
  })

  uIOhook.on('mousemove', () => {
    mouseTotal++
    mouseBatch++
    lastActivity = Date.now()
  })

  uIOhook.on('mouseclick', () => {
    mouseTotal += 2
    mouseBatch += 2
    lastActivity = Date.now()
  })

  uIOhook.start()
}

function stop() {
  if (!tracking) return
  tracking = false
  try { uIOhook.stop() } catch (e) {}
}

function getBatch() {
  const b = { keyboard: keyboardBatch, mouse: mouseBatch }
  keyboardBatch = 0
  mouseBatch = 0
  return b
}

function getTotals() {
  return { keyboard: keyboardTotal, mouse: mouseTotal }
}

function isIdle() {
  return (Date.now() - lastActivity) > IDLE_MS
}

function reset() {
  keyboardTotal = 0
  mouseTotal = 0
  keyboardBatch = 0
  mouseBatch = 0
  lastActivity = Date.now()
}

module.exports = { start, stop, getBatch, getTotals, isIdle, reset }