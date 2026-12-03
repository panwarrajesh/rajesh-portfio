const SETTINGS_KEY = 'rajesh-tekken3d-audio'

let ctxRef = null
let unlocked = false
let bgmTimer = null
let bgmStep = 0

export function loadAudioSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (raw) return { sfx: true, music: true, voice: true, ...JSON.parse(raw) }
  } catch {}
  return { sfx: true, music: true, voice: true }
}

export function saveAudioSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {}
}

function getCtx() {
  if (typeof window === 'undefined') return null
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  if (!ctxRef) ctxRef = new AC()
  if (ctxRef.state === 'suspended') ctxRef.resume().catch(() => {})
  return ctxRef
}

export function unlockTekkenAudio() {
  try {
    const ctx = getCtx()
    if (!ctx) return false
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    if (!unlocked && ctx.createBuffer) {
      const buf = ctx.createBuffer(1, 1, 22050)
      const src = ctx.createBufferSource()
      src.buffer = buf
      src.connect(ctx.destination)
      src.start(0)
      unlocked = true
    }
    return true
  } catch {
    return false
  }
}

export function playCombatSfx(type, settings = loadAudioSettings()) {
  if (!settings.sfx) return
  const ctx = getCtx()
  if (!ctx) return
  try {
    const now = ctx.currentTime
    if (type === 'punch' || type === 'heavy') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type === 'heavy' ? 'sawtooth' : 'triangle'
      osc.frequency.setValueAtTime(type === 'heavy' ? 220 : 185, now)
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.11)
      gain.gain.setValueAtTime(type === 'heavy' ? 0.16 : 0.13, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.13)
    } else if (type === 'kick') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(270, now)
      osc.frequency.exponentialRampToValueAtTime(64, now + 0.14)
      gain.gain.setValueAtTime(0.14, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.16)
    } else if (type === 'block') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(520, now)
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.08)
      gain.gain.setValueAtTime(0.09, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.095)
    } else if (type === 'special') {
      ;[330, 495, 740, 980].forEach((freq, i) => {
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = 'sawtooth'
        o.frequency.setValueAtTime(freq, now + i * 0.04)
        o.frequency.exponentialRampToValueAtTime(freq * 1.4, now + i * 0.04 + 0.15)
        g.gain.setValueAtTime(0.09, now + i * 0.04)
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.17)
        o.connect(g)
        g.connect(ctx.destination)
        o.start(now + i * 0.04)
        o.stop(now + i * 0.04 + 0.18)
      })
    } else if (type === 'ko') {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(360, now)
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.45)
      gain.gain.setValueAtTime(0.18, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.5)
    } else if (type === 'win' || type === 'round') {
      const notes = type === 'win' ? [523.25, 659.25, 783.99, 1046.5] : [440, 587.33]
      notes.forEach((f, i) => {
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = 'triangle'
        o.frequency.setValueAtTime(f, now + i * 0.09)
        g.gain.setValueAtTime(0.1, now + i * 0.09)
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.2)
        o.connect(g)
        g.connect(ctx.destination)
        o.start(now + i * 0.09)
        o.stop(now + i * 0.09 + 0.22)
      })
    } else {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(560, now)
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.05)
      gain.gain.setValueAtTime(0.07, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.07)
    }
  } catch {}
}

export function startArcadeMusic(settings = loadAudioSettings()) {
  stopArcadeMusic()
  if (!settings.music || typeof window === 'undefined') return
  const bassNotes = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83]
  const leadNotes = [440, 0, 523.25, 493.88, 440, 0, 659.25, 587.33]
  bgmStep = 0
  bgmTimer = window.setInterval(() => {
    const ctx = getCtx()
    if (!ctx || ctx.state !== 'running') return
    try {
      const now = ctx.currentTime
      const bass = bassNotes[bgmStep % bassNotes.length]
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sawtooth'
      o.frequency.setValueAtTime(bass, now)
      g.gain.setValueAtTime(0.032, now)
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
      o.connect(g)
      g.connect(ctx.destination)
      o.start(now)
      o.stop(now + 0.17)

      const lead = leadNotes[bgmStep % leadNotes.length]
      if (lead > 0) {
        const l = ctx.createOscillator()
        const lg = ctx.createGain()
        l.type = 'triangle'
        l.frequency.setValueAtTime(lead, now)
        lg.gain.setValueAtTime(0.024, now)
        lg.gain.exponentialRampToValueAtTime(0.001, now + 0.15)
        l.connect(lg)
        lg.connect(ctx.destination)
        l.start(now)
        l.stop(now + 0.16)
      }
      bgmStep += 1
    } catch {}
  }, 215)
}

export function stopArcadeMusic() {
  if (bgmTimer) {
    clearInterval(bgmTimer)
    bgmTimer = null
  }
}

export function speakArcadeCue(text, settings = loadAudioSettings()) {
  if (!settings.voice || typeof window === 'undefined' || !window.speechSynthesis) return
  try {
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.rate = 1.08
    u.pitch = 0.85
    u.volume = 0.9
    window.speechSynthesis.speak(u)
  } catch {}
}
