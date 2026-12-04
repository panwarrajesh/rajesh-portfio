import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowDownRight,
  Download,
  Mail,
  Github,
  Linkedin,
  ChevronDown,
  Sparkles,
  Bot,
  Briefcase,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  MapPin,
  Eye,
  EyeOff,
  MessageSquare,
  Copy,
  Check,
  SlidersHorizontal,
} from 'lucide-react'
import { trackSpotlight } from '../data/portfolioData.js'
import EditableText from './EditableText.jsx'
import { PORTFOLIO_COMMAND_EVENT, dispatchPortfolioCommand, tryHandleAiPortfolioCommand } from '../utils/aiPortfolioController.js'
import { HIRE_CONFIG, isConfiguredSocialUrl } from '../config/hireConfig.js'
import { OWNER_SESSION_EVENT, getStoredOwnerSession } from '../utils/ownerSession.js'
import {
  UNCLEAR_VOICE_REPLY,
  askRajeshAI,
  buildEchoMirrorReply,
  copyTextToClipboard,
  getSavedRealVoiceUrl,
  isVoiceEcho,
  loadChatHistory,
  playRealVoiceAudio,
  saveChatHistory,
  speakRajeshText,
  startPatientVoiceRecognition,
  stopRajeshSpeech,
} from '../utils/rajeshVoiceAI.js'
import { MagneticButton } from './Reveal.jsx'

const TYPING_PHRASES = [
  'Building scalable React.js & Angular frontends.',
  'Architecting Node.js, Express & RESTful APIs.',
  'Engineering HRMS, CRM & SFA business systems.',
  'Designing responsive, accessible web experiences.',
]

/* -------------------------------------------------------------
 * Ambient Animated Background Particles Canvas
 * ----------------------------------------------------------- */
function ParticleBackdrop() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    let w = (canvas.width = canvas.offsetWidth || 1200)
    let h = (canvas.height = canvas.offsetHeight || 720)

    const onResize = () => {
      if (!canvas) return
      w = canvas.width = canvas.offsetWidth || 1200
      h = canvas.height = canvas.offsetHeight || 720
    }
    window.addEventListener('resize', onResize)

    const count = 46
    const pts = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      r: 1.2 + Math.random() * 1.4,
    }))

    let raf
    const render = () => {
      ctx.clearRect(0, 0, w, h)
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]
        if (!reduced) {
          p.x += p.vx
          p.y += p.vy
          if (p.x < 0 || p.x > w) p.vx *= -1
          if (p.y < 0 || p.y > h) p.vy *= -1
        }
        ctx.fillStyle = 'rgba(56, 189, 248, 0.45)'
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()

        for (let j = i + 1; j < pts.length; j++) {
          const q = pts[j]
          const dist = Math.hypot(p.x - q.x, p.y - q.y)
          if (dist < 135) {
            ctx.strokeStyle = `rgba(139, 92, 246, ${(1 - dist / 135) * 0.24})`
            ctx.lineWidth = 0.85
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(q.x, q.y)
            ctx.stroke()
          }
        }
      }
      if (!reduced) raf = requestAnimationFrame(render)
    }
    render()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full opacity-80"
    />
  )
}

/* -------------------------------------------------------------
 * True 3D Projected Wireframe + Dual Orbital Rings + Talking Voice AI Core
 * ----------------------------------------------------------- */
function Hero3DVisual({ profile, portfolioData = {}, theme = 'dark' }) {
  const name = profile.name
  const canvasRef = useRef(null)
  const pointer = useRef({ rx: 0, ry: 0 })
  const pulseRef = useRef(0)
  const recognitionRef = useRef(null)
  const [imgError, setImgError] = useState(false)

  const [listening, setListening] = useState(false)
  const [heardLive, setHeardLive] = useState('')
  const [thinking, setThinking] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [muted, setMuted] = useState(false)
  const [liveTalk, setLiveTalk] = useState(true)
  const [echoMode, setEchoMode] = useState(false)
  const [micLang, setMicLang] = useState('hi-IN') // 'hi-IN' (understands Hindi + English) | 'en-IN'
  const [replyDisplayMode, setReplyDisplayMode] = useState('speak') // 'speak' | 'always' | 'hidden'
  const [heroReply, setHeroReply] = useState(null)
  const [heroCopied, setHeroCopied] = useState(false)
  const [ownerSession, setOwnerSession] = useState(getStoredOwnerSession)
  const voiceStateRef = useRef('idle') // 'idle' | 'listening' | 'thinking' | 'speaking'
  const micLangRef = useRef('hi-IN')
  const mutedRef = useRef(false)
  const liveTalkRef = useRef(true)
  const echoModeRef = useRef(false)
  const lastBotTextRef = useRef('')

  useEffect(() => {
    mutedRef.current = muted
  }, [muted])

  useEffect(() => {
    liveTalkRef.current = liveTalk
  }, [liveTalk])

  useEffect(() => {
    echoModeRef.current = echoMode
  }, [echoMode])

  useEffect(() => {
    const onVoiceCmd = (e) => {
      if (e.detail?.type === 'ai-echo-mode') {
        const nextEcho = Boolean(e.detail.value)
        setEchoMode(nextEcho)
        echoModeRef.current = nextEcho
        return
      }
      if (e.detail?.type !== 'ai-voice-control') return
      if (e.detail.mode === 'mute') {
        stopRajeshSpeech(() => setSpeaking(false))
        setMuted(true)
        mutedRef.current = true
        setLiveTalk(false)
        liveTalkRef.current = false
      } else if (e.detail.mode === 'unmute') {
        setMuted(false)
        mutedRef.current = false
        setLiveTalk(true)
        liveTalkRef.current = true
      }
    }
    window.addEventListener(PORTFOLIO_COMMAND_EVENT, onVoiceCmd)
    return () => window.removeEventListener(PORTFOLIO_COMMAND_EVENT, onVoiceCmd)
  }, [])

  useEffect(() => {
    const syncOwner = () => setOwnerSession(getStoredOwnerSession())
    window.addEventListener(OWNER_SESSION_EVENT, syncOwner)
    const id = setInterval(syncOwner, 15000)
    return () => {
      window.removeEventListener(OWNER_SESSION_EVENT, syncOwner)
      clearInterval(id)
    }
  }, [])

  const isOwnerVerified = Boolean(ownerSession?.token && ownerSession.expiresAt > Date.now())

  useEffect(() => {
    micLangRef.current = micLang
  }, [micLang])

  useEffect(() => {
    voiceStateRef.current = listening
      ? 'listening'
      : thinking
        ? 'thinking'
        : speaking
          ? 'speaking'
          : 'idle'
  }, [listening, thinking, speaking])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const W = 420
    const H = 420
    canvas.width = W
    canvas.height = H

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const phi = (1 + Math.sqrt(5)) / 2
    const rawVerts = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
    ].map(([x, y, z]) => {
      const len = Math.hypot(x, y, z)
      return [x / len, y / len, z / len]
    })

    const edges = []
    for (let i = 0; i < rawVerts.length; i++) {
      for (let j = i + 1; j < rawVerts.length; j++) {
        const d = Math.hypot(
          rawVerts[i][0] - rawVerts[j][0],
          rawVerts[i][1] - rawVerts[j][1],
          rawVerts[i][2] - rawVerts[j][2]
        )
        if (d < 1.2) edges.push([i, j])
      }
    }

    // Two tilted orbital rings in 3D space
    const ringPts = (tiltX, tiltZ, radius) =>
      Array.from({ length: 48 }, (_, i) => {
        const a = (i / 48) * Math.PI * 2
        const x0 = Math.cos(a) * radius
        const y0 = Math.sin(a) * radius * Math.cos(tiltX)
        const z0 = Math.sin(a) * radius * Math.sin(tiltX)
        const xr = x0 * Math.cos(tiltZ) - y0 * Math.sin(tiltZ)
        const yr = x0 * Math.sin(tiltZ) + y0 * Math.cos(tiltZ)
        return [xr, yr, z0]
      })

    const ringA = ringPts(1.05, 0.45, 1.32)
    const ringB = ringPts(-0.95, -0.5, 1.44)

    let ay = 0.4
    let ax = 0.25
    let phase = 0
    let raf

    const project = ([x, y, z], rx, ry) => {
      const cy = Math.cos(ry), sy = Math.sin(ry)
      const x1 = x * cy - z * sy
      const z1 = x * sy + z * cy
      const cx = Math.cos(rx), sx = Math.sin(rx)
      const y2 = y * cx - z1 * sx
      const z2 = y * sx + z1 * cx

      const scale = 290 / (3.3 - z2)
      return [W / 2 + x1 * scale, H / 2 + y2 * scale, z2]
    }

    const drawRing = (pts, color) => {
      const proj = pts.map((p) => project(p, ax * 0.7, ay * 1.15))
      ctx.strokeStyle = color
      ctx.lineWidth = 1.1
      ctx.beginPath()
      proj.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)))
      ctx.closePath()
      ctx.stroke()
    }

    const draw = () => {
      const vState = voiceStateRef.current
      const isLive = vState !== 'idle'
      const boost = pulseRef.current
      if (pulseRef.current > 0.01) pulseRef.current *= 0.94
      else pulseRef.current = 0

      if (!reduced) {
        const spinMul = vState === 'speaking' ? 2.1 : vState === 'listening' ? 1.5 : 1
        ay += (0.007 + pointer.current.rx * 0.015) * spinMul + boost * 0.06
        ax += (0.004 + pointer.current.ry * 0.015) * spinMul + boost * 0.04
        phase += vState === 'speaking' ? 0.16 : 0.08
      }
      ctx.clearRect(0, 0, W, H)

      const grad = ctx.createRadialGradient(W / 2, H / 2, 24, W / 2, H / 2, 200)
      if (vState === 'speaking') {
        grad.addColorStop(0, 'rgba(16, 185, 129, 0.36)')
        grad.addColorStop(0.55, 'rgba(56, 189, 248, 0.2)')
      } else if (vState === 'listening') {
        grad.addColorStop(0, 'rgba(244, 63, 94, 0.32)')
        grad.addColorStop(0.55, 'rgba(139, 92, 246, 0.18)')
      } else {
        grad.addColorStop(0, `rgba(59, 130, 246, ${0.24 + boost * 0.25})`)
        grad.addColorStop(0.55, 'rgba(139, 92, 246, 0.12)')
      }
      grad.addColorStop(1, 'rgba(6, 182, 212, 0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, W, H)

      // Voice-reactive radial soundwave & sonar aura around center avatar
      if (isLive && !reduced) {
        const bars = 36
        const baseR = 78
        for (let b = 0; b < bars; b++) {
          const ang = (b / bars) * Math.PI * 2 + phase * 0.25
          const amp =
            vState === 'speaking'
              ? 8 + Math.sin(phase * 1.9 + b * 0.9) * 11 + Math.cos(phase * 1.1 + b * 0.4) * 6
              : vState === 'listening'
                ? 5 + Math.sin(phase + b * 0.5) * 6
                : 4 + Math.sin(phase * 1.4 + b * 0.6) * 4
          const x1 = W / 2 + Math.cos(ang) * baseR
          const y1 = H / 2 + Math.sin(ang) * baseR
          const x2 = W / 2 + Math.cos(ang) * (baseR + Math.max(3, amp))
          const y2 = H / 2 + Math.sin(ang) * (baseR + Math.max(3, amp))
          ctx.strokeStyle =
            vState === 'speaking'
              ? 'rgba(52, 211, 153, 0.78)'
              : vState === 'listening'
                ? 'rgba(251, 113, 133, 0.75)'
                : 'rgba(167, 139, 250, 0.75)'
          ctx.lineWidth = 2.4
          ctx.lineCap = 'round'
          ctx.beginPath()
          ctx.moveTo(x1, y1)
          ctx.lineTo(x2, y2)
          ctx.stroke()
        }

        const waveR = 92 + ((phase * 18) % 90)
        const waveAlpha = Math.max(0, 0.48 - ((waveR - 92) / 90) * 0.48)
        ctx.strokeStyle =
          vState === 'speaking'
            ? `rgba(52, 211, 153, ${waveAlpha})`
            : vState === 'listening'
              ? `rgba(244, 63, 94, ${waveAlpha})`
              : `rgba(139, 92, 246, ${waveAlpha})`
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.arc(W / 2, H / 2, waveR, 0, Math.PI * 2)
        ctx.stroke()
      }

      if (boost > 0.05) {
        ctx.strokeStyle = `rgba(56, 189, 248, ${boost * 0.5})`
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(W / 2, H / 2, 70 + (1 - boost) * 120, 0, Math.PI * 2)
        ctx.stroke()
      }

      drawRing(
        ringA,
        vState === 'speaking' ? 'rgba(52, 211, 153, 0.48)' : 'rgba(56, 189, 248, 0.35)'
      )
      drawRing(
        ringB,
        vState === 'listening' ? 'rgba(251, 113, 133, 0.42)' : 'rgba(139, 92, 246, 0.3)'
      )

      const projected = rawVerts.map((v) => project(v, ax, ay))
      edges.forEach(([i, j]) => {
        const a = projected[i], b = projected[j]
        const depth = (a[2] + b[2]) / 2
        ctx.strokeStyle = depth > 0 ? 'rgba(56, 189, 248, 0.72)' : 'rgba(139, 92, 246, 0.3)'
        ctx.lineWidth = depth > 0 ? 1.6 : 0.9
        ctx.beginPath()
        ctx.moveTo(a[0], a[1])
        ctx.lineTo(b[0], b[1])
        ctx.stroke()
      })

      projected.forEach(([px, py, pz]) => {
        ctx.fillStyle = pz > 0 ? '#38BDF8' : '#A78BFA'
        ctx.beginPath()
        ctx.arc(px, py, pz > 0 ? 3.5 : 2.2, 0, Math.PI * 2)
        ctx.fill()
      })

      // Orbiting glowing holographic light sparks
      for (let s = 0; s < 14; s++) {
        const a = phase * 0.45 + (s / 14) * Math.PI * 2
        const r = 132 + Math.sin(phase * 1.2 + s) * 24
        const sx = W / 2 + Math.cos(a) * r
        const sy = H / 2 + Math.sin(a * 1.15 + s * 0.3) * r * 0.78
        const alpha = 0.35 + Math.abs(Math.sin(phase * 1.6 + s)) * 0.55
        ctx.fillStyle =
          vState === 'speaking'
            ? `rgba(52, 211, 153, ${alpha})`
            : vState === 'listening'
              ? `rgba(251, 113, 133, ${alpha})`
              : `rgba(56, 189, 248, ${alpha})`
        ctx.beginPath()
        ctx.arc(sx, sy, vState === 'idle' ? 1.8 : 2.6, 0, Math.PI * 2)
        ctx.fill()
      }

      if (!reduced) raf = requestAnimationFrame(draw)
    }
    draw()
    return () => {
      cancelAnimationFrame(raf)
      recognitionRef.current?.stop?.()
      stopRajeshSpeech()
    }
  }, [])

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    pointer.current.rx = ((e.clientX - r.left) / r.width - 0.5) * 1.4
    pointer.current.ry = ((e.clientY - r.top) / r.height - 0.5) * 1.4
  }

  const runCorePrompt = async (questionText, fromMic = false) => {
    const clean = questionText.trim()
    if (!clean || thinking) return
    pulseRef.current = 1
    setThinking(true)
    stopRajeshSpeech(() => setSpeaking(false))

    const ownerFlag = Boolean(getStoredOwnerSession()?.token)
    const cmdReply = tryHandleAiPortfolioCommand(clean, {
      portfolioData,
      theme,
      isOwnerAuthenticated: ownerFlag,
    })
    if (cmdReply) {
      setThinking(false)
      pulseRef.current = 1
      setHeroCopied(false)
      lastBotTextRef.current = cmdReply.text || ''
      setHeroReply({
        question: clean,
        answer: cmdReply.text,
        sources: [],
        images: [],
        videos: [],
        audioTracks: [],
      })
      if (cmdReply.voiceAction === 'mute' || cmdReply.silentAck) {
        stopRajeshSpeech(() => setSpeaking(false))
        setMuted(true)
        mutedRef.current = true
        setLiveTalk(false)
        liveTalkRef.current = false
        return
      }
      if (cmdReply.voiceAction === 'unmute') {
        setMuted(false)
        mutedRef.current = false
        setLiveTalk(true)
        liveTalkRef.current = true
      }
      if (typeof cmdReply.echoAction === 'boolean') {
        setEchoMode(cmdReply.echoAction)
        echoModeRef.current = cmdReply.echoAction
      }
      if (!mutedRef.current) {
        speakRajeshText(cmdReply.text, {
          pitch: cmdReply.echoAction ? 1.24 : undefined,
          onStart: () => setSpeaking(true),
          onEnd: () => {
            setSpeaking(false)
            if (fromMic && liveTalkRef.current && !mutedRef.current) {
              setTimeout(() => beginRecognition(), 750)
            }
          },
        })
      }
      return
    }

    if (echoModeRef.current) {
      const mirror = buildEchoMirrorReply(clean)
      setThinking(false)
      pulseRef.current = 1
      setHeroCopied(false)
      lastBotTextRef.current = mirror
      setHeroReply({
        question: clean,
        answer: mirror,
        sources: [],
        images: [],
        videos: [],
        audioTracks: [],
      })
      if (!mutedRef.current) {
        speakRajeshText(mirror, {
          pitch: 1.24,
          rate: 0.96,
          onStart: () => setSpeaking(true),
          onEnd: () => {
            setSpeaking(false)
            if (fromMic && liveTalkRef.current && !mutedRef.current) {
              setTimeout(() => beginRecognition(), 650)
            }
          },
        })
      }
      return
    }

    const historySnapshot = loadChatHistory(ownerFlag).slice(-10)
    const res = await askRajeshAI({
      message: clean,
      history: historySnapshot,
      profile,
      isPersonalUnlocked: ownerFlag,
    })
    const updatedHistory = [...loadChatHistory(ownerFlag), { role: 'user', text: clean }, { role: 'bot', text: res.text }].slice(-24)
    saveChatHistory(updatedHistory, ownerFlag)
    setThinking(false)
    pulseRef.current = 1
    setHeroCopied(false)
    lastBotTextRef.current = res.text || ''
    setHeroReply({
      question: clean,
      answer: res.text,
      sources: res.sources || [],
      images: res.images || [],
      videos: res.videos || [],
      audioTracks: res.audioTracks || [],
    })

    if (res.audioTracks?.length > 0 || mutedRef.current) {
      return
    }

    speakRajeshText(res.text, {
      onStart: () => setSpeaking(true),
      onEnd: () => {
        setSpeaking(false)
        if (fromMic && liveTalkRef.current && !mutedRef.current) {
          setTimeout(() => beginRecognition(), 750)
        }
      },
    })
  }

  const playHeroIntro = () => {
    pulseRef.current = 1
    const realVoice = getSavedRealVoiceUrl()
    if (realVoice && !mutedRef.current) {
      playRealVoiceAudio(realVoice, {
        onStart: () => setSpeaking(true),
        onEnd: () => setSpeaking(false),
        onFallback: () => runCorePrompt(micLangRef.current === 'hi-IN' ? 'राजेश कौन है?' : 'Who is Rajesh?', false),
      })
      return
    }
    runCorePrompt(micLangRef.current === 'hi-IN' ? 'राजेश कौन है?' : 'Who is Rajesh?', false)
  }

  const beginRecognition = () => {
    if (typeof window === 'undefined') return
    stopRajeshSpeech(() => setSpeaking(false))
    try {
      recognitionRef.current?.stop?.()
    } catch {}
    const handle = startPatientVoiceRecognition({
      lang: micLangRef.current,
      silenceMs: 2300,
      onStart: () => {
        setHeardLive('')
        setListening(true)
      },
      onInterim: (combined) => setHeardLive(combined),
      onUnclear: (_reason, spoken) => {
        setListening(false)
        setHeardLive('')
        setHeroReply({ question: spoken || '(Voice unclear)', answer: UNCLEAR_VOICE_REPLY, sources: [], images: [] })
        speakRajeshText(UNCLEAR_VOICE_REPLY, {
          onStart: () => setSpeaking(true),
          onEnd: () => setSpeaking(false),
        })
      },
      onError: () => {
        setListening(false)
        setHeardLive('')
      },
      onResult: (spoken) => {
        setListening(false)
        setHeardLive('')
        if (spoken && !isVoiceEcho(spoken, lastBotTextRef.current)) {
          runCorePrompt(spoken, true)
        }
      },
    })
    if (!handle) {
      playHeroIntro()
      return
    }
    recognitionRef.current = handle
  }

  const startCoreMic = (e) => {
    e?.stopPropagation?.()
    pulseRef.current = 1

    if (speaking) {
      stopRajeshSpeech(() => setSpeaking(false))
      beginRecognition()
      return
    }
    if (listening) {
      recognitionRef.current?.stop?.()
      setListening(false)
      return
    }
    beginRecognition()
  }

  const showHeroBubble =
    replyDisplayMode === 'hidden'
      ? false
      : replyDisplayMode === 'always'
        ? Boolean(heroReply || thinking)
        : Boolean((speaking || thinking || heroReply?.audioTracks?.length > 0) && (heroReply || thinking))

  const locationLabel = profile.location || 'Badli, Palwal, Haryana'

  return (
    <div
      onClick={startCoreMic}
      onMouseMove={(e) => { onMove(e); trackSpotlight(e) }}
      onMouseLeave={() => { pointer.current = { rx: 0, ry: 0 } }}
      className="relative cursor-pointer glass-card glass-card-hover spotlight-card p-3.5 sm:p-5 flex flex-col items-center justify-between gap-2 overflow-hidden select-none min-h-[340px] sm:min-h-[430px]"
    >
      {/* Clean Location + Best Friend Identity Strip */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full flex flex-wrap items-center justify-between gap-2 px-1"
      >
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-paper-200 dark:border-white/10 bg-white/80 dark:bg-white/5 font-mono text-[10px] text-ink-600 dark:text-slate-300 shadow-xs">
          <MapPin size={11} className="text-sky-400 shrink-0" />
          <span className="truncate max-w-[165px] sm:max-w-[210px]">{locationLabel}</span>
        </div>

        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-violet-400/30 bg-violet-500/10 font-mono text-[10px] text-violet-600 dark:text-violet-300">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              listening ? 'bg-rose-400 animate-ping' : speaking ? 'bg-emerald-400 animate-ping' : 'bg-sky-400'
            }`}
          />
          <span>
            {listening ? '🎧 सुन रही हूँ...' : speaking ? '💬 बोल रही हूँ...' : isOwnerVerified ? 'Owner Verified' : 'Visitor Mode'}
          </span>
        </div>
      </div>

      {/* Pure Holographic Light Aura Backdrop */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
          speaking
            ? 'opacity-100 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.22),transparent_68%)]'
            : listening
              ? 'opacity-100 bg-[radial-gradient(circle_at_center,rgba(244,63,94,0.2),transparent_68%)]'
              : 'opacity-70 bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.14),transparent_68%)]'
        }`}
      />

      <div className="relative w-full max-w-[260px] sm:max-w-[335px] aspect-square flex items-center justify-center my-auto">
        <canvas ref={canvasRef} className="w-full h-full block" aria-label="Interactive 3D voice hologram" />

        {/* Interactive Center Photo Avatar — tap to start/stop voice */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <button
            type="button"
            onClick={startCoreMic}
            aria-label={listening ? 'Stop listening' : speaking ? 'Stop speaking' : 'Tap photo to talk with Rajesh AI'}
            className={`pointer-events-auto group relative w-24 h-24 sm:w-32 sm:h-32 rounded-full p-1 transition-all duration-300 ${
              listening
                ? 'bg-gradient-to-tr from-rose-500 via-sky-500 to-cyan-400 shadow-[0_0_56px_rgba(244,63,94,0.75)] scale-105'
                : speaking
                  ? 'bg-gradient-to-tr from-emerald-400 via-sky-400 to-cyan-300 shadow-[0_0_56px_rgba(52,211,153,0.75)] scale-105'
                  : thinking
                    ? 'bg-gradient-to-tr from-violet-500 via-sky-400 to-cyan-300 shadow-[0_0_50px_rgba(139,92,246,0.7)] animate-pulse'
                    : 'bg-gradient-to-tr from-sky-500 via-violet-500 to-cyan-400 shadow-[0_0_44px_rgba(56,189,248,0.55)] hover:scale-105'
            }`}
          >
            {(listening || speaking || thinking) && (
              <span
                aria-hidden="true"
                className={`absolute -inset-3 rounded-full animate-ping opacity-35 ${
                  listening ? 'bg-rose-400' : speaking ? 'bg-emerald-400' : 'bg-violet-400'
                }`}
              />
            )}
            <div className="relative w-full h-full rounded-full overflow-hidden bg-[#050814] flex items-center justify-center">
              {!imgError ? (
                <img
                  src="/images/profile.jpg"
                  alt={name}
                  className="w-full h-full object-cover"
                  onError={() => setImgError(true)}
                />
              ) : (
                <span className="font-display font-bold text-2xl gradient-text">RP</span>
              )}
              <span
                className={`absolute bottom-1.5 right-1.5 w-7 h-7 rounded-full flex items-center justify-center text-white shadow-lg transition-colors ${
                  listening
                    ? 'bg-rose-500 animate-pulse'
                    : speaking
                      ? 'bg-emerald-500'
                      : 'bg-sky-500/90 group-hover:bg-sky-400'
                }`}
              >
                {listening ? <MicOff size={13} /> : speaking ? <Volume2 size={13} /> : <Mic size={13} />}
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* Live Reply Bubble: appears ONLY when AI speaks/thinks (or always if pinned, never if hidden) */}
      {(showHeroBubble || (listening && heardLive)) && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative z-10 w-full rounded-xl border border-sky-400/30 bg-white/90 dark:bg-[#050814]/90 backdrop-blur-xl px-3 py-2 text-[11px] leading-snug shadow-lg max-h-28 overflow-y-auto"
        >
          {listening && heardLive ? (
            <div className="font-mono text-rose-500 dark:text-rose-300 animate-pulse">
              सुन रही हूँ: "{heardLive}"
            </div>
          ) : thinking ? (
            <div className="font-mono text-sky-500 dark:text-sky-300 animate-pulse">सोच रही हूँ पंवार जी...</div>
          ) : (
            <>
              {heroReply?.answer && (
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <div className="font-mono text-[9.5px] text-ink-400 truncate">
                    {heroReply.question ? `You: ${heroReply.question}` : 'Rajesh AI'}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyTextToClipboard(heroReply.answer)
                      if (ok) {
                        setHeroCopied(true)
                        setTimeout(() => setHeroCopied(false), 1800)
                      }
                    }}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-500/10 hover:bg-sky-500/20 font-mono text-[9px] text-sky-500 dark:text-sky-300 shrink-0"
                  >
                    {heroCopied ? <Check size={9} className="text-emerald-400" /> : <Copy size={9} />}
                    <span>{heroCopied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              )}
              <div className="text-ink-800 dark:text-slate-100">{heroReply?.answer}</div>
              {Array.isArray(heroReply?.images) && heroReply.images.length > 0 && (
                <img
                  src={heroReply.images[0].url}
                  alt={heroReply.images[0].title || 'Photo'}
                  className="mt-1.5 w-full max-h-24 object-cover rounded-lg border border-paper-200 dark:border-white/10"
                />
              )}
              {Array.isArray(heroReply?.audioTracks) && heroReply.audioTracks.length > 0 && (
                <div className="mt-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/10 p-1.5 space-y-1">
                  <div className="flex items-center gap-2">
                    {heroReply.audioTracks[0].artwork && (
                      <img
                        src={heroReply.audioTracks[0].artwork}
                        alt={heroReply.audioTracks[0].title}
                        className="w-8 h-8 rounded object-cover shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold text-ink-900 dark:text-white truncate">
                        {heroReply.audioTracks[0].title}
                      </div>
                      <div className="font-mono text-[8.5px] text-emerald-400 truncate">
                        {heroReply.audioTracks[0].artist}
                      </div>
                    </div>
                  </div>
                  <audio controls autoPlay src={heroReply.audioTracks[0].previewUrl} className="w-full h-7" />
                </div>
              )}
              {Array.isArray(heroReply?.videos) && heroReply.videos.length > 0 && (
                <a
                  href={heroReply.videos[0].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 flex items-center gap-2 rounded-lg border border-rose-400/30 bg-rose-500/10 p-1.5 hover:bg-rose-500/15"
                >
                  <img
                    src={heroReply.videos[0].thumbnail}
                    alt={heroReply.videos[0].title || 'YouTube'}
                    className="w-16 h-10 object-cover rounded shrink-0"
                  />
                  <span className="text-[10px] font-medium text-ink-800 dark:text-slate-100 line-clamp-2">
                    ▶ {heroReply.videos[0].title}
                  </span>
                </a>
              )}
            </>
          )}
        </div>
      )}

      {/* Sleek Voice Control Capsule — adaptive crisp Light & Dark UI */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-3 py-1.5 rounded-2xl sm:rounded-full border border-slate-200/90 dark:border-white/15 bg-white/95 dark:bg-[#050814]/88 backdrop-blur-xl shadow-[0_10px_28px_rgba(15,23,42,0.12)] dark:shadow-[0_0_24px_rgba(56,189,248,0.22)] max-w-full"
      >
        <span
          className={`w-2 h-2 rounded-full shrink-0 transition-all ${
            listening
              ? 'bg-rose-500 shadow-[0_0_12px_#f43f5e] animate-ping'
              : speaking
                ? 'bg-emerald-400 shadow-[0_0_12px_#34d399] animate-pulse'
                : thinking
                  ? 'bg-violet-400 shadow-[0_0_12px_#a78bfa] animate-pulse'
                  : 'bg-sky-400 shadow-[0_0_10px_#38bdf8] animate-pulse'
          }`}
        />

        <div className="flex items-end gap-1 h-3.5 shrink-0" aria-hidden="true">
          {[45, 85, 60, 100, 70, 90, 50].map((pct, i) => (
            <span
              key={i}
              style={{
                height: speaking || listening ? `${pct}%` : `${Math.round(pct * 0.42)}%`,
                animationDelay: `${i * 75}ms`,
              }}
              className={`w-0.5 rounded-full transition-all duration-200 ${
                listening
                  ? 'bg-rose-400 animate-pulse'
                  : speaking
                    ? 'bg-gradient-to-t from-sky-400 via-cyan-300 to-emerald-400 animate-bounce'
                    : thinking
                      ? 'bg-violet-400 animate-pulse'
                      : 'bg-sky-400/70 animate-pulse'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            if (!muted) {
              stopRajeshSpeech(() => setSpeaking(false))
              setMuted(true)
              setLiveTalk(false)
            } else {
              setMuted(false)
              setLiveTalk(true)
            }
          }}
          aria-label={muted ? 'Unmute AI voice' : 'Mute AI voice'}
          title={muted ? 'Muted (tap to Unmute)' : 'Sound ON (tap to Mute)'}
          className={`focus-ring inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[9.5px] transition-colors ${
            muted
              ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300 border border-rose-400/40'
              : 'bg-slate-100 dark:bg-white/10 text-sky-600 dark:text-sky-300 hover:bg-sky-500/20'
          }`}
        >
          {muted ? <VolumeX size={11} /> : <Volume2 size={11} />}
          <span>{muted ? 'Muted' : 'Mute'}</span>
        </button>

        <button
          type="button"
          onClick={() => setLiveTalk((v) => !v)}
          title={liveTalk ? 'Live Suno-Bolo Call ON (tap for 1-Tap)' : '1-Tap Mic (tap for Live Call loop)'}
          className={`focus-ring inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[9.5px] transition-colors ${
            liveTalk
              ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-400/40'
              : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'
          }`}
        >
          <span>{liveTalk ? 'Live Call' : '1-Tap'}</span>
        </button>

        <button
          type="button"
          onClick={() => setEchoMode((e) => !e)}
          title="Kids / Echo Mirror Mode: jaisa bachcha bolega waisa hi bolegi"
          className={`focus-ring inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[9.5px] transition-colors ${
            echoMode
              ? 'bg-amber-500/25 text-amber-600 dark:text-amber-300 border border-amber-400/50 font-bold'
              : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:bg-amber-500/15'
          }`}
        >
          <span>🐥 {echoMode ? 'Echo ON' : 'Echo'}</span>
        </button>

        <button
          type="button"
          onClick={() => setMicLang((l) => (l === 'hi-IN' ? 'en-IN' : 'hi-IN'))}
          aria-label="Toggle voice language Hindi or English"
          title="Switch mic language: Hindi / English"
          className="focus-ring px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 hover:bg-sky-500/20 font-mono text-[9.5px] font-bold text-sky-600 dark:text-sky-300 transition-colors"
        >
          {micLang === 'hi-IN' ? 'हिं' : 'EN'}
        </button>

        <button
          type="button"
          onClick={() =>
            setReplyDisplayMode((m) => (m === 'speak' ? 'always' : m === 'always' ? 'hidden' : 'speak'))
          }
          title={
            replyDisplayMode === 'speak'
              ? 'AI bole tabhi reply dikhega (tap to change)'
              : replyDisplayMode === 'always'
                ? 'Reply hamesha dikhega (tap to hide)'
                : 'Text hidden — Voice only (tap to show on speak)'
          }
          className={`focus-ring inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[9.5px] transition-colors ${
            replyDisplayMode === 'hidden'
              ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
              : replyDisplayMode === 'always'
                ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-sky-500/20'
          }`}
        >
          {replyDisplayMode === 'hidden' ? <EyeOff size={10} /> : <Eye size={10} />}
          <span>
            {replyDisplayMode === 'speak' ? 'Speak' : replyDisplayMode === 'always' ? 'Show' : 'Hide'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('open-rajesh-ai'))}
          title="Open full Rajesh AI Chat & Notes"
          className="focus-ring inline-flex items-center gap-1 px-2 py-0.5 rounded-full pro-gradient-bg font-mono text-[9.5px] text-white transition-opacity hover:opacity-90"
        >
          <MessageSquare size={10} />
          <span>Chat</span>
        </button>
      </div>
    </div>
  )
}

export default function Hero({
  profile,
  hero = {},
  portfolioData = {},
  theme = 'dark',
  editMode = false,
  onPatchProfile,
  onPatchHero,
  onOpenEditStudio,
  onOpenResume,
}) {
  const phrases =
    Array.isArray(hero.typingPhrases) && hero.typingPhrases.length > 0
      ? hero.typingPhrases
      : TYPING_PHRASES

  const [phraseIdx, setPhraseIdx] = useState(0)
  const [charCount, setCharCount] = useState(0)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const safeIdx = phraseIdx % phrases.length
    const current = phrases[safeIdx] || ''
    const delay = deleting ? 24 : charCount === current.length ? 1500 : 40

    const t = setTimeout(() => {
      if (!deleting && charCount < current.length) setCharCount((c) => c + 1)
      else if (!deleting && charCount === current.length) setDeleting(true)
      else if (deleting && charCount > 0) setCharCount((c) => c - 1)
      else {
        setDeleting(false)
        setPhraseIdx((i) => (i + 1) % phrases.length)
      }
    }, delay)

    return () => clearTimeout(t)
  }, [phraseIdx, charCount, deleting, phrases])

  const activePhrase = phrases[phraseIdx % phrases.length] || ''
  const highlights = Array.isArray(hero.highlights) ? hero.highlights : []

  return (
    <section
      id="top"
      className="relative lg:min-h-screen flex flex-col justify-center py-8 sm:py-14 overflow-hidden"
    >

      {/* Aurora Mesh Glows driven by Pro UI Engine */}
      <div
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full blur-[120px] opacity-25"
        style={{ backgroundColor: 'rgb(var(--accent-rgb))' }}
      />
      <div
        className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 w-[500px] h-[220px] rounded-full blur-[120px] opacity-15"
        style={{ backgroundColor: 'rgb(var(--accent-rgb))' }}
      />
      <div
        className="pointer-events-none absolute bottom-0 right-0 w-[440px] h-[440px] rounded-full blur-[130px] opacity-25"
        style={{ backgroundColor: 'rgb(var(--accent2-rgb))' }}
      />

      <div className="relative dev-container grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-7 space-y-5 reveal-in">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-sky-400/35 bg-sky-500/10 text-sky-600 dark:text-sky-300 font-mono text-[11px] uppercase tracking-wider shadow-[0_0_20px_rgba(56,189,248,0.18)]">
              {hero.showAvatarInHero !== false && profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  className="w-5 h-5 rounded-full object-cover border border-sky-400/50 shrink-0"
                />
              ) : (
                <Sparkles size={12} className="text-sky-400 shrink-0" />
              )}
              <EditableText
                editMode={editMode}
                value={profile.name}
                onSave={(v) => onPatchProfile?.('name', v)}
              />
            </div>

            <a
              href="#contact"
              className="focus-ring inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-400/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 font-mono text-[11px] shadow-[0_0_20px_rgba(16,185,129,0.2)] hover:bg-emerald-500/20 transition-colors"
            >
              <span className="relative flex h-2 w-2">
                {profile.isAvailable !== false && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex rounded-full h-2 w-2 ${
                    profile.isAvailable !== false ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-amber-400'
                  }`}
                />
              </span>
              <EditableText
                editMode={editMode}
                value={profile.availabilityStatus || HIRE_CONFIG.availability.status}
                onSave={(v) => onPatchProfile?.('availabilityStatus', v)}
              />
            </a>
          </div>

          <div className="space-y-2.5">
            <p className="font-mono text-xs sm:text-sm text-violet-500 dark:text-violet-300 font-medium">
              <EditableText
                editMode={editMode}
                value={profile.roleLine}
                onSave={(v) => onPatchProfile?.('roleLine', v)}
              />
            </p>
            <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-[2.95rem] leading-[1.1] tracking-tight text-ink-900 dark:text-paper-50">
              <EditableText
                editMode={editMode}
                value={hero.headlinePrefix || 'Turning Ideas Into'}
                onSave={(v) => onPatchHero?.('headlinePrefix', v)}
              />{' '}
              <span className="gradient-text">
                <EditableText
                  editMode={editMode}
                  value={hero.headlineAccent || 'Powerful Digital Experiences.'}
                  onSave={(v) => onPatchHero?.('headlineAccent', v)}
                />
              </span>
            </h1>
          </div>

          <p className="text-sm sm:text-base text-ink-500 dark:text-ink-300 max-w-xl leading-relaxed">
            <EditableText
              editMode={editMode}
              multiline
              value={profile.supporting}
              onSave={(v) => onPatchProfile?.('supporting', v)}
            />
          </p>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-paper-200 dark:border-white/10 bg-white/75 dark:bg-white/5 backdrop-blur-md font-mono text-xs text-ink-700 dark:text-cyan-200 max-w-full">
            <span className="text-sky-400 shrink-0">&gt;_</span>
            <span className="truncate">{activePhrase.slice(0, charCount)}</span>
            <span className="inline-block w-1.5 h-4 bg-sky-400 animate-blink shrink-0" />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <MagneticButton
              as="a"
              href="#contact"
              onClick={(e) => {
                if (editMode) {
                  e.preventDefault()
                  return
                }
                e.preventDefault()
                document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })
              }}
              className="focus-ring inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-gradient-to-r from-emerald-500 via-sky-500 to-violet-600 text-white text-xs sm:text-sm font-bold tracking-wide shadow-[0_0_26px_rgba(16,185,129,0.38)] hover:scale-[1.03]"
            >
              <Briefcase size={15} />
              <EditableText
                editMode={editMode}
                value={hero.hireCtaLabel || 'HIRE RAJESH'}
                onSave={(v) => onPatchHero?.('hireCtaLabel', v)}
              />
            </MagneticButton>

            <MagneticButton
              as="a"
              href="#projects"
              onClick={(e) => { if (editMode) e.preventDefault() }}
              className="focus-ring inline-flex items-center gap-2 px-5 h-10 rounded-xl pro-gradient-bg text-white text-xs sm:text-sm font-semibold shadow-[0_0_28px_rgba(56,189,248,0.35)] hover:opacity-95"
            >
              <EditableText
                editMode={editMode}
                value={hero.projectsCtaLabel || 'View My Projects'}
                onSave={(v) => onPatchHero?.('projectsCtaLabel', v)}
              />
              <ArrowDownRight size={16} />
            </MagneticButton>

            <MagneticButton
              type="button"
              onClick={() => { if (!editMode) onOpenResume?.() }}
              className="focus-ring inline-flex items-center gap-2 px-4 h-10 rounded-xl border border-paper-200 dark:border-white/15 bg-white/80 dark:bg-white/5 text-xs sm:text-sm font-medium text-ink-800 dark:text-paper-50 hover:border-sky-400/60"
            >
              <Download size={15} className="text-sky-400" />
              <EditableText
                editMode={editMode}
                value={hero.resumeCtaLabel || 'Download Resume'}
                onSave={(v) => onPatchHero?.('resumeCtaLabel', v)}
              />
            </MagneticButton>

            <MagneticButton
              as="a"
              href="#contact"
              onClick={(e) => { if (editMode) e.preventDefault() }}
              className="focus-ring inline-flex items-center gap-2 px-4 h-10 rounded-xl border border-paper-200 dark:border-white/15 bg-white/80 dark:bg-white/5 text-xs sm:text-sm font-medium text-ink-800 dark:text-paper-50 hover:border-violet-400/60"
            >
              <Mail size={15} className="text-violet-400" />
              <EditableText
                editMode={editMode}
                value={hero.contactCtaLabel || 'Contact Me'}
                onSave={(v) => onPatchHero?.('contactCtaLabel', v)}
              />
            </MagneticButton>
          </div>

          {highlights.length > 0 && (
            <div className="grid grid-cols-3 gap-2.5 max-w-xl pt-1">
              {highlights.map((h, i) => (
                <div
                  key={h.id || i}
                  className="rounded-xl border border-paper-200/80 dark:border-white/10 bg-white/75 dark:bg-white/[0.04] backdrop-blur-md px-3 py-2"
                >
                  <div className="font-mono text-[9.5px] uppercase tracking-wider text-ink-400 truncate">
                    <EditableText
                      editMode={editMode}
                      value={h.label}
                      onSave={(v) => {
                        const next = [...highlights]
                        next[i] = { ...next[i], label: v }
                        onPatchHero?.('highlights', next)
                      }}
                    />
                  </div>
                  <div className="font-display font-bold text-xs sm:text-sm text-ink-900 dark:text-paper-50 truncate">
                    <EditableText
                      editMode={editMode}
                      value={h.value}
                      onSave={(v) => {
                        const next = [...highlights]
                        next[i] = { ...next[i], value: v }
                        onPatchHero?.('highlights', next)
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {isConfiguredSocialUrl(profile.githubUrl) && (
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub profile"
                className="focus-ring w-9 h-9 rounded-xl border border-paper-200 dark:border-white/10 bg-white/80 dark:bg-white/5 flex items-center justify-center text-ink-600 dark:text-ink-200 hover:border-sky-400/60 hover:text-sky-400 transition-colors"
              >
                <Github size={16} />
              </a>
            )}
            {isConfiguredSocialUrl(profile.linkedinUrl) && (
              <a
                href={profile.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn profile"
                className="focus-ring w-9 h-9 rounded-xl border border-paper-200 dark:border-white/10 bg-white/80 dark:bg-white/5 flex items-center justify-center text-ink-600 dark:text-ink-200 hover:border-violet-400/60 hover:text-violet-400 transition-colors"
              >
                <Linkedin size={16} />
              </a>
            )}
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('open-rajesh-ai'))}
              className="focus-ring inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-violet-400/35 bg-violet-500/10 font-mono text-xs text-violet-500 dark:text-violet-300 hover:bg-violet-500/20 transition-colors"
            >
              <Bot size={14} />
              <span>{hero.aiCtaLabel || 'Ask Rajesh AI'}</span>
            </button>
            <button
              type="button"
              onClick={() => dispatchPortfolioCommand({ type: 'open-ui-modal' })}
              className="focus-ring inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-sky-400/40 bg-sky-500/10 font-mono text-[11px] font-semibold text-sky-600 dark:text-sky-300 hover:bg-sky-500/20 transition-colors"
            >
              <Sparkles size={12} className="text-sky-400" />
              <span>UI Engine</span>
            </button>
            <button
              type="button"
              onClick={onOpenEditStudio}
              className="focus-ring inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-paper-200 dark:border-white/10 bg-white/80 dark:bg-white/5 font-mono text-[11px] text-ink-600 dark:text-ink-300 hover:border-sky-400/50 transition-colors"
            >
              <SlidersHorizontal size={12} className="text-sky-400" />
              <span>Edit Hero</span>
            </button>
            <span className="text-xs font-mono text-ink-400">
              <EditableText
                editMode={editMode}
                value={profile.education}
                onSave={(v) => onPatchProfile?.('education', v)}
              />
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 reveal-in">
          <Hero3DVisual profile={profile} portfolioData={portfolioData} theme={theme} />
        </div>
      </div>

      <div className="relative mt-8 flex justify-center">
        <a
          href="#about"
          aria-label="Scroll to About section"
          className="focus-ring inline-flex flex-col items-center gap-1 text-[10px] font-mono uppercase tracking-widest text-ink-400 hover:text-sky-400 transition-colors"
        >
          <span>Scroll</span>
          <ChevronDown size={16} className="animate-bounce text-sky-400" />
        </a>
      </div>
    </section>
  )
}
