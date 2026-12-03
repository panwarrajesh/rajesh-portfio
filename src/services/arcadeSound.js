/**
 * Zero-dependency Web Audio synthesizer for Rajesh Arcade SFX.
 */

const SOUND_KEY = 'rajesh-arcade-sound-enabled'

let audioCtx = null
let audioUnlocked = false

function getCtx() {
  if (typeof window === 'undefined') return null
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  if (!audioCtx) audioCtx = new AC()
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {})
  return audioCtx
}

/**
 * Synchronously unlocks Web Audio on iOS/Android mobile browsers inside a tap gesture.
 */
export function unlockArcadeAudio() {
  try {
    const ctx = getCtx()
    if (!ctx) return false
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    if (!audioUnlocked && ctx.createBuffer) {
      const buf = ctx.createBuffer(1, 1, 22050)
      const src = ctx.createBufferSource()
      src.buffer = buf
      src.connect(ctx.destination)
      src.start(0)
      audioUnlocked = true
    }
    return true
  } catch {
    return false
  }
}

if (typeof window !== 'undefined') {
  const autoUnlock = () => unlockArcadeAudio()
  window.addEventListener('pointerdown', autoUnlock, { once: true, passive: true })
  window.addEventListener('touchstart', autoUnlock, { once: true, passive: true })
}

export function isSoundEnabled() {
  if (typeof window === 'undefined') return true
  try {
    const v = window.localStorage.getItem(SOUND_KEY)
    return v === null ? true : v === 'true'
  } catch {
    return true
  }
}

export function setSoundEnabled(enabled) {
  try {
    window.localStorage.setItem(SOUND_KEY, String(Boolean(enabled)))
  } catch {}
}

export function playSfx(type = 'click') {
  if (!isSoundEnabled()) return
  const ctx = getCtx()
  if (!ctx) return

  try {
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)

    if (type === 'click') {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(520, now)
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.06)
      gain.gain.setValueAtTime(0.06, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07)
      osc.start(now)
      osc.stop(now + 0.075)
    } else if (type === 'score') {
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(580, now)
      osc.frequency.exponentialRampToValueAtTime(940, now + 0.11)
      gain.gain.setValueAtTime(0.08, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13)
      osc.start(now)
      osc.stop(now + 0.14)
    } else if (type === 'hit') {
      osc.type = 'square'
      osc.frequency.setValueAtTime(220, now)
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.08)
      gain.gain.setValueAtTime(0.06, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
      osc.start(now)
      osc.stop(now + 0.095)
    } else if (type === 'tick') {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(440, now)
      gain.gain.setValueAtTime(0.05, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08)
      osc.start(now)
      osc.stop(now + 0.085)
    } else if (type === 'win') {
      ;[523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = 'triangle'
        o.frequency.setValueAtTime(freq, now + i * 0.09)
        g.gain.setValueAtTime(0.08, now + i * 0.09)
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.22)
        o.connect(g)
        g.connect(ctx.destination)
        o.start(now + i * 0.09)
        o.stop(now + i * 0.09 + 0.24)
      })
    } else if (type === 'punch') {
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(195, now)
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.085)
      gain.gain.setValueAtTime(0.11, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
      osc.start(now)
      osc.stop(now + 0.095)
    } else if (type === 'kick') {
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(240, now)
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.12)
      gain.gain.setValueAtTime(0.11, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13)
      osc.start(now)
      osc.stop(now + 0.14)
    } else if (type === 'block') {
      osc.type = 'square'
      osc.frequency.setValueAtTime(420, now)
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.06)
      gain.gain.setValueAtTime(0.07, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065)
      osc.start(now)
      osc.stop(now + 0.07)
    } else if (type === 'special') {
      ;[330, 520, 780].forEach((freq, i) => {
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = 'sawtooth'
        o.frequency.setValueAtTime(freq, now + i * 0.04)
        o.frequency.exponentialRampToValueAtTime(freq * 1.45, now + i * 0.04 + 0.14)
        g.gain.setValueAtTime(0.085, now + i * 0.04)
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.16)
        o.connect(g)
        g.connect(ctx.destination)
        o.start(now + i * 0.04)
        o.stop(now + i * 0.04 + 0.17)
      })
    } else if (type === 'ko') {
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(320, now)
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.42)
      gain.gain.setValueAtTime(0.13, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45)
      osc.start(now)
      osc.stop(now + 0.46)
    } else if (type === 'lose') {
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(280, now)
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.3)
      gain.gain.setValueAtTime(0.07, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32)
      osc.start(now)
      osc.stop(now + 0.34)
    }
  } catch {}
}
