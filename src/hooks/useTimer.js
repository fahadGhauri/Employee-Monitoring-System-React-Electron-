import { useState, useEffect, useRef, useCallback } from 'react'

export default function useTimer(initialSeconds = 0) {
  const [seconds, setSeconds] = useState(initialSeconds)
  const [running, setRunning] = useState(false)
  const startTimeRef = useRef(null)
  const baseSecondsRef = useRef(initialSeconds)
  const rafRef = useRef(null)

  const tick = useCallback(() => {
    if (startTimeRef.current) {
      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000)
      setSeconds(baseSecondsRef.current + elapsed)
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [])

  useEffect(() => {
    if (running) {
      startTimeRef.current = Date.now()
      rafRef.current = requestAnimationFrame(tick)
    } else {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      if (startTimeRef.current) {
        const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000)
        baseSecondsRef.current = baseSecondsRef.current + elapsed
        startTimeRef.current = null
      }
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [running, tick])

  function start() { setRunning(true) }

  function pause() { setRunning(false) }

  function reset() {
    setRunning(false)
    baseSecondsRef.current = 0
    startTimeRef.current = null
    setSeconds(0)
  }

  function setInitial(s) {
    baseSecondsRef.current = s
    setSeconds(s)
  }

  function format(s = seconds) {
    const h = String(Math.floor(s / 3600)).padStart(2, '0')
    const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
    const sec = String(s % 60).padStart(2, '0')
    return `${h}:${m}:${sec}`
  }

  return { seconds, running, start, pause, reset, format, setInitial }
}