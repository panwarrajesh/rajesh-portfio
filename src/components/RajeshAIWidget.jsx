import React, { useEffect, useRef, useState } from 'react'
import {
  Bot,
  X,
  Send,
  Sparkles,
  ArrowRight,
  Loader2,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Square,
  Play,
  Trash2,
  Repeat,
  Bookmark,
  Plus,
  Download,
  Check,
  RotateCcw,
  Lock,
  Unlock,
  ExternalLink,
  Eye,
  EyeOff,
  Upload,
  Copy,
  Camera,
  ShieldCheck,
  KeyRound,
  Fingerprint,
  LogOut,
  Palette,
} from 'lucide-react'
import CameraPresenceGuard from './CameraPresenceGuard.jsx'
import { PORTFOLIO_COMMAND_EVENT, dispatchPortfolioCommand, tryHandleAiPortfolioCommand } from '../utils/aiPortfolioController.js'
import {
  OWNER_SESSION_EVENT,
  fetchOwnerStatus,
  getStoredOwnerSession,
  loginOwnerWithPasskey,
  loginOwnerWithPin,
  logoutOwnerSession,
  registerOwnerPasskey,
  setupOwnerPin,
} from '../utils/ownerSession.js'
import {
  OWNER_GREETING,
  UNCLEAR_VOICE_REPLY,
  VISITOR_GREETING,
  VOICE_INTRO_STORAGE_KEY,
  askRajeshAI,
  buildEchoMirrorReply,
  clearChatHistory,
  clearPrivacyPin,
  copyTextToClipboard,
  deleteAllMemories,
  deleteMemoryNote,
  exportMemoriesJson,
  getSavedRealVoiceUrl,
  hasPrivacyPin,
  importMemoriesJson,
  isVoiceEcho,
  loadChatHistory,
  loadMemories,
  playRealVoiceAudio,
  saveChatHistory,
  saveMemoryNote,
  setPrivacyPin,
  speakRajeshText,
  startPatientVoiceRecognition,
  stopRajeshSpeech,
  summarizeFinanceLedger,
  toggleMemoryDone,
  verifyPrivacyPin,
} from '../utils/rajeshVoiceAI.js'

const DEFAULT_WELCOME_MSG = {
  role: 'bot',
  text: `अरे पंवार जी! 😂 मैं आपकी दोस्त Rajesh AI हूँ। बताओ आज क्या नया चल रहा है? कोई बात, कोडिंग, हिसाब, दुनिया की खबर या किसी चीज़ की असली फोटो देखनी हो — बस बोल दीजिए!`,
}

const SUGGESTIONS = [
  'Mera bacha baat karna chahta hai',
  'Mujhe rona aa raha hai',
  'UI change kar do',
  'Background cybergrid lagao',
  'Chess kholo',
  'Sidhu song sunao',
]

export default function RajeshAIWidget({ data, theme = 'dark', onOpenResume, onOpenGames }) {
  const aiTheme = data?.ui?.aiTheme || 'aurora-glass'
  const aiPosition = data?.ui?.aiPosition || 'bottom-right'
  const aiFloatingLabel = data?.ui?.aiFloatingLabel || 'Ask Rajesh AI'

  const modalShellCls =
    aiTheme === 'neon-cyber'
      ? 'border-sky-400/60 bg-slate-950/95 text-slate-50 shadow-[0_0_40px_rgba(var(--accent-rgb),0.32)]'
      : aiTheme === 'minimal-clean'
        ? 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1024] shadow-2xl'
        : aiTheme === 'royal-obsidian'
          ? 'border-amber-400/50 bg-stone-950/95 text-amber-50 shadow-[0_0_36px_rgba(245,158,11,0.22)]'
          : 'border-paper-200 dark:border-white/15 bg-white/95 dark:bg-[#0B1024]/95 backdrop-blur-xl shadow-2xl'

  const modalHeaderCls =
    aiTheme === 'neon-cyber'
      ? 'border-sky-400/30 pro-gradient-bg text-white'
      : aiTheme === 'minimal-clean'
        ? 'border-slate-200 dark:border-white/10 bg-paper-50 dark:bg-white/[0.03]'
        : aiTheme === 'royal-obsidian'
          ? 'border-amber-400/30 bg-gradient-to-r from-amber-500/20 via-rose-500/15 to-transparent'
          : 'border-paper-200 dark:border-white/10 bg-gradient-to-r from-sky-500/15 via-violet-500/15 to-cyan-500/15'
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const [aiMode, setAiMode] = useState('local') // 'gemini' | 'local'
  const [voiceOn, setVoiceOn] = useState(true)
  const [textDisplayMode, setTextDisplayMode] = useState('all') // 'all' | 'speak' | 'hidden'
  const [continuousTalk, setContinuousTalk] = useState(true)
  const [micLang, setMicLang] = useState('hi-IN') // 'hi-IN' | 'en-IN'
  const [listening, setListening] = useState(false)
  const [speakingIdx, setSpeakingIdx] = useState(null)
  const [playingVideoId, setPlayingVideoId] = useState(null)
  const [showVoiceStudio, setShowVoiceStudio] = useState(false)
  const [showMemories, setShowMemories] = useState(false)
  const [rememberMode, setRememberMode] = useState(false)
  const [memories, setMemories] = useState(loadMemories)
  const [memoryTab, setMemoryTab] = useState('all') // 'all' | 'pending' | 'finance' | 'timeline'
  const [pinProtected, setPinProtected] = useState(hasPrivacyPin)
  const [pinUnlocked, setPinUnlocked] = useState(() => !hasPrivacyPin())
  const [pinInput, setPinInput] = useState('')
  const [newMemoryText, setNewMemoryText] = useState('')
  const [memoryError, setMemoryError] = useState('')
  const [recordingIntro, setRecordingIntro] = useState(false)
  const [savedVoiceUrl, setSavedVoiceUrl] = useState(getSavedRealVoiceUrl)
  const [voiceStatus, setVoiceStatus] = useState('')
  const [copiedMsgIdx, setCopiedMsgIdx] = useState(null)
  const [ownerSession, setOwnerSession] = useState(getStoredOwnerSession)
  const [ownerStatusInfo, setOwnerStatusInfo] = useState({ pinConfigured: true, webauthnCount: 0 })
  const [showOwnerAuth, setShowOwnerAuth] = useState(false)
  const [showCameraPanel, setShowCameraPanel] = useState(false)
  const [authPinInput, setAuthPinInput] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState('')
  const [authSuccessMsg, setAuthSuccessMsg] = useState('')
  const [nowTick, setNowTick] = useState(Date.now)
  const [echoMode, setEchoMode] = useState(false)
  const continuousRef = useRef(true)
  const echoModeRef = useRef(false)

  const isOwnerAuthenticated = Boolean(ownerSession?.token && Number(ownerSession.expiresAt || 0) > nowTick)

  useEffect(() => {
    continuousRef.current = continuousTalk
  }, [continuousTalk])

  useEffect(() => {
    echoModeRef.current = echoMode
  }, [echoMode])

  useEffect(() => {
    const onCmd = (e) => {
      if (e.detail?.type === 'ai-echo-mode') {
        const nextEcho = Boolean(e.detail.value)
        setEchoMode(nextEcho)
        echoModeRef.current = nextEcho
      }
    }
    window.addEventListener(PORTFOLIO_COMMAND_EVENT, onCmd)
    return () => window.removeEventListener(PORTFOLIO_COMMAND_EVENT, onCmd)
  }, [])

  useEffect(() => {
    const syncSession = () => setOwnerSession(getStoredOwnerSession())
    window.addEventListener(OWNER_SESSION_EVENT, syncSession)
    const tickId = setInterval(() => {
      const curNow = Date.now()
      setNowTick(curNow)
      const stored = getStoredOwnerSession()
      if (!stored) syncSession()
    }, 1000)
    return () => {
      window.removeEventListener(OWNER_SESSION_EVENT, syncSession)
      clearInterval(tickId)
    }
  }, [])

  const getWelcomeMsg = (ownerFlag) => ({
    role: 'bot',
    text: ownerFlag ? OWNER_GREETING : VISITOR_GREETING,
  })

  const [msgs, setMsgs] = useState(() => {
    const ownerFlag = Boolean(getStoredOwnerSession()?.token)
    const saved = loadChatHistory(ownerFlag)
    return saved.length > 0 ? saved : [getWelcomeMsg(ownerFlag)]
  })

  const prevOwnerModeRef = useRef(isOwnerAuthenticated)
  useEffect(() => {
    if (prevOwnerModeRef.current !== isOwnerAuthenticated) {
      prevOwnerModeRef.current = isOwnerAuthenticated
      const nextSaved = loadChatHistory(isOwnerAuthenticated)
      setMsgs(nextSaved.length > 0 ? nextSaved : [getWelcomeMsg(isOwnerAuthenticated)])
    }
  }, [isOwnerAuthenticated])

  useEffect(() => {
    saveChatHistory(msgs, isOwnerAuthenticated)
  }, [msgs, isOwnerAuthenticated])

  const endRef = useRef(null)
  const recognitionRef = useRef(null)
  const mediaRecorderRef = useRef(null)
  const audioChunksRef = useRef([])
  const restoreInputRef = useRef(null)

  const stopSpeaking = () => stopRajeshSpeech(() => setSpeakingIdx(null))

  const speakText = (rawText, idx = null, forceSpeak = false, afterSpeakMic = false, playful = false) => {
    if (!forceSpeak && !voiceOn) return
    speakRajeshText(rawText, {
      pitch: playful ? 1.24 : undefined,
      rate: playful ? 0.96 : undefined,
      onStart: () => setSpeakingIdx(idx),
      onEnd: () => {
        setSpeakingIdx(null)
        if (afterSpeakMic && continuousRef.current && open) {
          setTimeout(() => beginWidgetRecognition(), 950)
        }
      },
    })
  }

  useEffect(() => {
    const onOpen = () => setOpen(true)
    const onMemUpdate = () => setMemories(loadMemories())
    window.addEventListener('open-rajesh-ai', onOpen)
    window.addEventListener('rajesh-memory-updated', onMemUpdate)
    return () => {
      window.removeEventListener('open-rajesh-ai', onOpen)
      window.removeEventListener('rajesh-memory-updated', onMemUpdate)
    }
  }, [])

  useEffect(() => {
    if (!open) {
      stopSpeaking()
      recognitionRef.current?.stop?.()
      setListening(false)
      return
    }
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((info) => {
        if (info?.aiConfigured) setAiMode('gemini')
      })
      .catch(() => {})
    fetchOwnerStatus()
      .then((st) => {
        if (st?.ok) {
          setOwnerStatusInfo({
            pinConfigured: Boolean(st.pinConfigured),
            webauthnCount: Number(st.webauthnCount || 0),
          })
        }
      })
      .catch(() => {})
  }, [open])

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [msgs, open, thinking])

  useEffect(() => {
    return () => {
      stopSpeaking()
      recognitionRef.current?.stop?.()
    }
  }, [])

  const pushBotReply = (msgObj, autoSpeak = true, afterSpeakMic = false, playful = false) => {
    setMsgs((prev) => {
      const idx = prev.length
      if (autoSpeak) setTimeout(() => speakText(msgObj.text, idx, false, afterSpeakMic, playful), 40)
      return [...prev, { role: 'bot', ...msgObj }]
    })
  }

  const send = async (text, fromMic = false) => {
    const clean = text.trim()
    if (!clean || thinking) return

    const nextHistory = msgs.slice(-6)
    setMsgs((prev) => [...prev, { role: 'user', text: clean }])
    setInput('')

    const cmdResult = tryHandleAiPortfolioCommand(clean, {
      portfolioData: data,
      theme,
      isOwnerAuthenticated,
    })
    if (cmdResult) {
      if (cmdResult.voiceAction === 'mute') {
        stopSpeaking()
        setVoiceOn(false)
        setContinuousTalk(false)
        pushBotReply({ text: cmdResult.text }, false, false)
        return
      }
      if (cmdResult.voiceAction === 'unmute') {
        setVoiceOn(true)
        setContinuousTalk(true)
        pushBotReply({ text: cmdResult.text }, true, fromMic)
        return
      }
      if (typeof cmdResult.echoAction === 'boolean') {
        setEchoMode(cmdResult.echoAction)
        echoModeRef.current = cmdResult.echoAction
        pushBotReply({ text: cmdResult.text }, voiceOn, fromMic, Boolean(cmdResult.echoAction))
        return
      }
      pushBotReply({ text: cmdResult.text }, voiceOn && !cmdResult.silentAck, fromMic)
      return
    }

    if (echoModeRef.current) {
      const mirror = buildEchoMirrorReply(clean)
      pushBotReply({ text: mirror }, voiceOn, fromMic, true)
      return
    }

    setThinking(true)
    const res = await askRajeshAI({
      message: clean,
      history: nextHistory,
      profile: data.profile,
      projects: data.projects,
      onOpenGames,
      onOpenResume,
      forceRemember: rememberMode && isOwnerAuthenticated,
      isPersonalUnlocked: isOwnerAuthenticated,
    })
    if (res.mode === 'gemini' || res.mode === 'gemini-search' || res.mode === 'web') {
      setAiMode('gemini')
    }

    const textOut = res.text

    if (res.clearedAllMemories) {
      clearChatHistory(isOwnerAuthenticated)
      setMsgs([getWelcomeMsg(isOwnerAuthenticated), { role: 'user', text: clean }, { role: 'bot', text: textOut }])
      if (voiceOn) setTimeout(() => speakText(textOut, 2, false, fromMic), 40)
      setThinking(false)
      return
    }

    if (res.forgottenTopic) {
      const topicTokens = String(res.forgottenTopic)
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length >= 3)
      if (topicTokens.length > 0) {
        setMsgs((prev) => {
          const pruned = prev.filter((m) => {
            if (m.text === clean) return true
            const lower = String(m.text || '').toLowerCase()
            return !topicTokens.some((t) => lower.includes(t))
          })
          const idx = pruned.length
          if (voiceOn) setTimeout(() => speakText(textOut, idx, false, fromMic), 40)
          return [...pruned, { role: 'bot', text: textOut }]
        })
        setThinking(false)
        return
      }
    }

    const hasMedia = (res.audioTracks?.length || 0) > 0 || (res.videos?.length || 0) > 0
    if (hasMedia) stopSpeaking()

    pushBotReply(
      {
        text: textOut,
        sources: res.sources || [],
        images: res.images || [],
        videos: res.videos || [],
        audioTracks: res.audioTracks || [],
        autoPlayAudio: (res.audioTracks?.length || 0) > 0,
        action: res.action,
        actionLabel: res.actionLabel,
      },
      !hasMedia,
      fromMic
    )
    setThinking(false)
  }

  const playVoiceIntro = () => {
    stopSpeaking()
    if (savedVoiceUrl) {
      playRealVoiceAudio(savedVoiceUrl, {
        onStart: () => setSpeakingIdx('custom'),
        onEnd: () => setSpeakingIdx(null),
        onFallback: () => send(micLang === 'hi-IN' ? 'राजेश कौन है?' : 'Who is Rajesh?'),
      })
      return
    }
    send(micLang === 'hi-IN' ? 'राजेश कौन है?' : 'Who is Rajesh?')
  }

  const beginWidgetRecognition = () => {
    if (typeof window === 'undefined') return
    stopSpeaking()
    try {
      recognitionRef.current?.stop?.()
    } catch {}
    setVoiceStatus('')
    const handle = startPatientVoiceRecognition({
      lang: micLang,
      silenceMs: 2300,
      onStart: () => setListening(true),
      onInterim: (combined) => setInput(combined),
      onUnclear: (reason, spokenText) => {
        setListening(false)
        if (reason === 'low-confidence' && spokenText) {
          setMsgs((prev) => [...prev, { role: 'user', text: spokenText }])
          setInput('')
          pushBotReply({ text: UNCLEAR_VOICE_REPLY }, true, false)
        } else {
          pushBotReply({ text: UNCLEAR_VOICE_REPLY }, true, false)
        }
      },
      onError: () => {
        setListening(false)
        setVoiceStatus('Mic permission denied ya audio nahi mila.')
      },
      onResult: (spokenText) => {
        setListening(false)
        const lastBot = [...msgs].reverse().find((m) => m.role === 'bot')?.text || ''
        if (spokenText && !isVoiceEcho(spokenText, lastBot)) {
          send(spokenText, true)
        }
      },
    })
    if (!handle) {
      setVoiceStatus('Voice mic input works in Chrome, Edge, or Android browsers.')
      return
    }
    recognitionRef.current = handle
  }

  const toggleVoiceInput = () => {
    if (listening) {
      recognitionRef.current?.stop?.()
      setListening(false)
      return
    }
    beginWidgetRecognition()
  }

  const toggleRecordRealVoice = async () => {
    if (recordingIntro) {
      mediaRecorderRef.current?.stop?.()
      setRecordingIntro(false)
      return
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setVoiceStatus('Audio recording requires microphone support over HTTPS/localhost.')
      return
    }
    try {
      stopSpeaking()
      setVoiceStatus('')
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      audioChunksRef.current = []
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data)
      }
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        const reader = new FileReader()
        reader.onloadend = () => {
          const dataUrl = String(reader.result || '')
          if (dataUrl.length > 2_500_000) {
            setVoiceStatus('Recording 20 sec se chhoti rakhein taaki save ho sake.')
            return
          }
          try {
            window.localStorage.setItem(VOICE_INTRO_STORAGE_KEY, dataUrl)
            setSavedVoiceUrl(dataUrl)
            setVoiceStatus('Aapki real voice intro save ho gayi! Ab Hero card & AI chat dono me chalegi.')
          } catch {
            setVoiceStatus('Storage full — thodi chhoti clip record karein.')
          }
        }
        reader.readAsDataURL(blob)
      }
      mediaRecorderRef.current = recorder
      recorder.start()
      setRecordingIntro(true)
    } catch {
      setVoiceStatus('Microphone access allow karein apni real voice record karne ke liye.')
    }
  }

  const clearSavedVoice = () => {
    stopSpeaking()
    try {
      window.localStorage.removeItem(VOICE_INTRO_STORAGE_KEY)
    } catch {}
    setSavedVoiceUrl('')
    setVoiceStatus('Custom voice intro removed — AI voice active.')
  }

  return (
    <div
      className={`fixed bottom-2 sm:bottom-5 z-[60] pointer-events-none flex flex-col ${
        aiPosition === 'bottom-left'
          ? 'inset-x-2 sm:inset-x-auto sm:left-5 items-start'
          : 'inset-x-2 sm:inset-x-auto sm:right-5 items-end'
      }`}
    >
      {open && (
        <div className={`pointer-events-auto mb-2 w-full sm:w-[405px] h-[84dvh] max-h-[640px] sm:h-auto sm:max-h-[84vh] rounded-2xl border overflow-hidden flex flex-col ${modalShellCls}`}>
          <div className={`px-3 sm:px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 shrink-0 ${modalHeaderCls}`}>
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-sky-500 to-violet-500 text-white flex items-center justify-center shrink-0">
                <Bot size={15} />
              </div>
              <div className="min-w-0">
                <div className="font-display font-bold text-xs text-ink-900 dark:text-paper-50 truncate">
                  Rajesh AI · पंवार जी
                </div>
                <div className="flex items-center gap-1.5 font-mono text-[9.5px] text-sky-400 truncate">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      listening
                        ? 'bg-rose-400 animate-ping'
                        : speakingIdx !== null
                          ? 'bg-emerald-400 animate-ping'
                          : aiMode === 'gemini'
                            ? 'bg-emerald-400 animate-pulse'
                            : 'bg-sky-400'
                    }`}
                  />
                  <span>
                    {listening
                      ? '🎧 सुन रही हूँ... बोलिए'
                      : speakingIdx !== null
                        ? '💬 बोल रही हूँ...'
                        : isOwnerAuthenticated
                          ? `Owner Verified · ${Math.max(1, Math.ceil((ownerSession.expiresAt - nowTick) / 60000))}m`
                          : aiMode === 'gemini'
                            ? 'Live AI · Best Friend Mode'
                            : 'Live Voice · Safe Shield'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0 ml-auto">
              <button
                type="button"
                onClick={() => dispatchPortfolioCommand({ type: 'open-ui-modal' })}
                title="Change UI, Background, Sidebar & AI Style"
                className="focus-ring inline-flex items-center gap-1 px-1.5 py-1 rounded-lg border border-paper-200 dark:border-white/15 text-ink-500 dark:text-slate-200 hover:text-sky-400 font-mono text-[9.5px]"
              >
                <Palette size={11} />
                <span className="hidden sm:inline">UI</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowOwnerAuth((a) => !a)
                  setShowMemories(false)
                  setShowVoiceStudio(false)
                }}
                title={isOwnerAuthenticated ? 'Owner Authenticated Session & Logout' : 'Owner Verification (PIN / WebAuthn)'}
                className={`focus-ring inline-flex items-center gap-1 px-1.5 py-1 rounded-lg border font-mono text-[9.5px] transition-colors ${
                  isOwnerAuthenticated
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-400'
                    : 'border-amber-400/40 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'
                }`}
              >
                {isOwnerAuthenticated ? <ShieldCheck size={11} /> : <KeyRound size={11} />}
                <span>{isOwnerAuthenticated ? 'Owner' : 'Login'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowCameraPanel((c) => !c)}
                title="Camera Presence Detection (On-Device Privacy)"
                className={`focus-ring inline-flex items-center gap-1 px-1.5 py-1 rounded-lg border font-mono text-[9.5px] transition-colors ${
                  showCameraPanel
                    ? 'border-sky-400/50 bg-sky-500/15 text-sky-400'
                    : 'border-paper-200 dark:border-white/10 text-ink-400 hover:text-sky-400'
                }`}
              >
                <Camera size={11} />
                <span className="hidden sm:inline">Cam</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setTextDisplayMode((m) => (m === 'all' ? 'speak' : m === 'speak' ? 'hidden' : 'all'))
                }
                title={
                  textDisplayMode === 'all'
                    ? 'Chat always visible (tap for Speak-Only or Hide Text)'
                    : textDisplayMode === 'speak'
                      ? 'Show text ONLY when AI speaks'
                      : 'Voice-Only Mode (Text Hidden)'
                }
                className={`focus-ring inline-flex items-center gap-1 px-1.5 py-1 rounded-lg border font-mono text-[9.5px] transition-colors ${
                  textDisplayMode === 'hidden'
                    ? 'border-rose-400/40 bg-rose-500/15 text-rose-400'
                    : textDisplayMode === 'speak'
                      ? 'border-amber-400/40 bg-amber-500/15 text-amber-400'
                      : 'border-paper-200 dark:border-white/10 text-ink-400 hover:text-sky-400'
                }`}
              >
                {textDisplayMode === 'hidden' ? <EyeOff size={11} /> : <Eye size={11} />}
                <span>
                  {textDisplayMode === 'all' ? 'All' : textDisplayMode === 'speak' ? 'Speak' : 'Hide'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setEchoMode((e) => !e)}
                title="Kids / Echo Mirror Mode: jaisa bachcha bolega waisa hi bolegi"
                className={`focus-ring inline-flex items-center gap-1 px-1.5 py-1 rounded-lg border font-mono text-[10px] transition-colors ${
                  echoMode
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-500 dark:text-amber-300 font-bold'
                    : 'border-paper-200 dark:border-white/10 text-ink-400 hover:text-amber-400'
                }`}
              >
                <span>🐥</span>
                <span className="hidden sm:inline">{echoMode ? 'Echo ON' : 'Echo'}</span>
              </button>

              <button
                type="button"
                onClick={() => setContinuousTalk((c) => !c)}
                title="Continuous voice conversation loop"
                className={`focus-ring inline-flex items-center gap-1 px-1.5 py-1 rounded-lg border font-mono text-[10px] transition-colors ${
                  continuousTalk
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-500 dark:text-emerald-300'
                    : 'border-paper-200 dark:border-white/10 text-ink-400'
                }`}
              >
                <Repeat size={11} />
                <span className="hidden sm:inline">Loop</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  stopSpeaking()
                  setVoiceOn((v) => !v)
                }}
                aria-label={voiceOn ? 'Mute AI voice' : 'Unmute AI voice'}
                title={voiceOn ? 'Sound ON (tap to Mute)' : 'Muted (tap to Unmute)'}
                className={`focus-ring inline-flex items-center gap-1 px-1.5 py-1 rounded-lg border font-mono text-[9.5px] transition-colors ${
                  voiceOn
                    ? 'border-sky-400/40 bg-sky-500/15 text-sky-400'
                    : 'border-rose-400/50 bg-rose-500/20 text-rose-400'
                }`}
              >
                {voiceOn ? <Volume2 size={13} /> : <VolumeX size={13} />}
                <span>{voiceOn ? 'Sound' : 'Muted'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowMemories((m) => !m)
                  setShowVoiceStudio(false)
                }}
                title="Rajesh Personal Dated Notes"
                className={`focus-ring inline-flex items-center gap-1 px-2 py-1 rounded-lg border font-mono text-[10px] transition-colors ${
                  showMemories
                    ? 'border-amber-400 bg-amber-500/15 text-amber-400'
                    : 'border-paper-200 dark:border-white/10 text-ink-400 hover:text-amber-400'
                }`}
              >
                <Bookmark size={10} />
                <span>{memories.length}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowVoiceStudio((s) => !s)
                  setShowMemories(false)
                }}
                title="Record my real voice intro"
                className={`focus-ring px-2 py-1 rounded-lg border font-mono text-[10px] transition-colors ${
                  showVoiceStudio
                    ? 'border-violet-400 bg-violet-500/15 text-violet-300'
                    : 'border-paper-200 dark:border-white/10 text-ink-400 hover:text-sky-400'
                }`}
              >
                Voice
              </button>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Rajesh AI"
                className="focus-ring p-1 rounded text-ink-400 hover:text-ink-900 dark:hover:text-paper-50"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {showCameraPanel && (
            <CameraPresenceGuard
              isOwnerAuthenticated={isOwnerAuthenticated}
              ownerToken={ownerSession?.token || ''}
              onPresenceEvent={({ event, visualMatch }) => {
                if (event === 'identified' && visualMatch) {
                  const visualGreet = visualMatch.matchesOwner
                    ? isOwnerAuthenticated
                      ? OWNER_GREETING
                      : 'Namaste Panwar ji! Aapka chehra pehchan liya — aapka swagat hai! Private details ya face settings kholne ke liye upar Login se PIN ya Phone Face verify kar lijiye.'
                    : 'Namaste! Camera par naye visitor dikh rahe hain (Unknown Visitor). Welcome to Rajesh Panwar’s portfolio — main aapki kya help kar sakti hoon?'
                  setMsgs((prev) => {
                    const last = prev[prev.length - 1]
                    if (last?.text === visualGreet) return prev
                    return [...prev, { role: 'bot', text: visualGreet }]
                  })
                  if (voiceOn) speakText(visualGreet, msgs.length, false, false)
                  return
                }
                if (event === 'entered' && isOwnerAuthenticated) {
                  setMsgs((prev) => {
                    const last = prev[prev.length - 1]
                    if (last?.text === OWNER_GREETING) return prev
                    return [...prev, { role: 'bot', text: OWNER_GREETING }]
                  })
                  if (voiceOn) speakText(OWNER_GREETING, msgs.length, false, false)
                }
              }}
            />
          )}

          {showOwnerAuth && (
            <div className="px-3.5 py-2.5 border-b border-paper-200 dark:border-white/10 bg-sky-500/10 space-y-2 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold text-sky-500 dark:text-sky-300">
                  <ShieldCheck size={12} />
                  {isOwnerAuthenticated
                    ? `Owner Verified (${ownerSession?.authMethod?.toUpperCase()})`
                    : 'Owner Authentication (Rajesh Panwar)'}
                </span>
                {isOwnerAuthenticated && (
                  <button
                    type="button"
                    onClick={async () => {
                      await logoutOwnerSession()
                      setShowOwnerAuth(false)
                      setAuthSuccessMsg('')
                    }}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 font-mono text-[10px] text-rose-400"
                  >
                    <LogOut size={10} /> Logout
                  </button>
                )}
              </div>

              {isOwnerAuthenticated ? (
                <div className="space-y-2">
                  <p className="font-mono text-[10px] text-emerald-500 dark:text-emerald-300">
                    Session expires in {Math.max(1, Math.ceil((ownerSession.expiresAt - nowTick) / 60000))} min. Private memories & Owner conversation isolated safely.
                  </p>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={async () => {
                      setAuthBusy(true)
                      setAuthError('')
                      setAuthSuccessMsg('')
                      const r = await registerOwnerPasskey('Owner Device Passkey')
                      setAuthBusy(false)
                      if (!r.ok) setAuthError(r.error)
                      else setAuthSuccessMsg('Phone Face / Fingerprint Passkey device par save ho gayi! Agli baar seedhe usse unlock karein.')
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-lg border border-violet-400/40 bg-violet-500/15 font-mono text-[10px] text-violet-400"
                  >
                    <Fingerprint size={12} />
                    <span>Register Phone Face / Fingerprint</span>
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    if (!authPinInput.trim()) return
                    setAuthBusy(true)
                    setAuthError('')
                    setAuthSuccessMsg('')
                    const res = ownerStatusInfo.pinConfigured
                      ? await loginOwnerWithPin(authPinInput.trim())
                      : await setupOwnerPin(authPinInput.trim())
                    setAuthBusy(false)
                    if (!res.ok) {
                      setAuthError(res.error)
                      if (res.code === 'PIN_NOT_SETUP') {
                        setOwnerStatusInfo((s) => ({ ...s, pinConfigured: false }))
                      }
                      return
                    }
                    setOwnerStatusInfo((s) => ({ ...s, pinConfigured: true }))
                    setAuthPinInput('')
                    setAuthSuccessMsg(OWNER_GREETING)
                  }}
                  className="space-y-1.5"
                >
                  <p className="font-mono text-[10px] text-ink-500 dark:text-slate-300">
                    {ownerStatusInfo.pinConfigured
                      ? 'Owner PIN dalein ya registered Phone Face / Fingerprint use karein (Visitor mode private details protect karti hai):'
                      : 'First-time setup: 4+ digit secret Owner PIN set karein:'}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="password"
                      value={authPinInput}
                      onChange={(e) => setAuthPinInput(e.target.value)}
                      placeholder={ownerStatusInfo.pinConfigured ? 'Owner PIN...' : 'Set 4+ digit PIN'}
                      className="flex-1 min-w-[120px] h-7 px-2 rounded-lg border border-paper-200 dark:border-white/15 bg-white/85 dark:bg-[#050814]/85 text-[11px] text-ink-900 dark:text-paper-50"
                    />
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="px-2.5 h-7 rounded-lg bg-gradient-to-r from-sky-500 to-violet-500 text-white font-mono text-[10px] font-semibold"
                    >
                      {ownerStatusInfo.pinConfigured ? 'Verify PIN' : 'Set & Login'}
                    </button>
                    {ownerStatusInfo.webauthnCount > 0 && (
                      <button
                        type="button"
                        disabled={authBusy}
                        onClick={async () => {
                          setAuthBusy(true)
                          setAuthError('')
                          const r = await loginOwnerWithPasskey()
                          setAuthBusy(false)
                          if (!r.ok) setAuthError(r.error)
                          else setAuthSuccessMsg(OWNER_GREETING)
                        }}
                        className="inline-flex items-center gap-1 px-2 h-7 rounded-lg border border-emerald-400/40 bg-emerald-500/15 font-mono text-[10px] text-emerald-400"
                      >
                        <Fingerprint size={11} /> Phone Face / Passkey
                      </button>
                    )}
                  </div>
                </form>
              )}
              {authError && <p className="font-mono text-[10px] text-rose-400">{authError}</p>}
              {authSuccessMsg && <p className="font-mono text-[10px] text-emerald-400">{authSuccessMsg}</p>}
            </div>
          )}

          {showMemories && (
            <div className="px-3.5 py-2.5 border-b border-paper-200 dark:border-white/10 bg-amber-500/10 space-y-2 shrink-0 max-h-[38dvh] sm:max-h-56 overflow-y-auto">
              {!isOwnerAuthenticated ? (
                <div className="space-y-1.5 font-mono text-[10.5px] text-amber-500 dark:text-amber-300">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Lock size={12} /> Privacy Firewall Active (Visitor Mode)
                  </div>
                  <p className="text-[10px] text-ink-600 dark:text-slate-300">
                    Owner Personal Memory sirf verified Owner Login (PIN / Passkey) ke baad hi dikhti hai.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMemories(false)
                      setShowOwnerAuth(true)
                    }}
                    className="px-2.5 h-7 rounded-lg bg-gradient-to-r from-sky-500 to-violet-500 text-white text-[10px] font-semibold"
                  >
                    Open Owner Login
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10.5px] font-semibold text-amber-500 dark:text-amber-300">
                  Rajesh Life Memory ({memories.length}/300)
                </span>
                <div className="flex items-center gap-2">
                  {pinProtected && (
                    <button
                      type="button"
                      onClick={() => {
                        if (pinUnlocked) {
                          setPinUnlocked(false)
                        }
                      }}
                      title={pinUnlocked ? 'Tap to Lock private notes' : 'Locked with PIN'}
                      className="inline-flex items-center gap-1 font-mono text-[10px] text-violet-400 hover:underline"
                    >
                      {pinUnlocked ? <Unlock size={10} /> : <Lock size={10} />}
                      <span>{pinUnlocked ? 'Lock' : 'Locked'}</span>
                    </button>
                  )}
                  {pinUnlocked && (
                    <>
                      <input
                        ref={restoreInputRef}
                        type="file"
                        accept=".json,application/json"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0]
                          e.target.value = ''
                          if (!file) return
                          const txt = await file.text()
                          const res = importMemoriesJson(txt)
                          if (!res.ok) setMemoryError(res.errorReason)
                          else setMemoryError('')
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => restoreInputRef.current?.click()}
                        title="Laptop se export kiya .json Backup phone par Restore karein"
                        className="inline-flex items-center gap-1 font-mono text-[10px] text-amber-400 hover:underline"
                      >
                        <Upload size={10} /> Restore
                      </button>
                    </>
                  )}
                  {pinUnlocked && memories.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={exportMemoriesJson}
                        title="Download notes backup JSON"
                        className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-400 hover:underline"
                      >
                        <Download size={10} /> Backup
                      </button>
                      <button
                        type="button"
                        onClick={() => send('Meri yaad ki hui baatein bata')}
                        className="font-mono text-[10px] text-sky-400 hover:underline"
                      >
                        Hear All 🔊
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = deleteAllMemories()
                          if (!res.ok) setMemoryError(res.errorReason || 'Clear All failed.')
                          else setMemoryError('')
                        }}
                        title="Puri saved Memory delete karein"
                        className="font-mono text-[10px] text-rose-400 hover:underline"
                      >
                        Clear All
                      </button>
                    </>
                  )}
                </div>
              </div>

              {pinProtected && !pinUnlocked ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (verifyPrivacyPin(pinInput)) {
                      setPinUnlocked(true)
                      setPinInput('')
                      setMemoryError('')
                    } else {
                      setMemoryError('Galat PIN — dobara koshish karein.')
                    }
                  }}
                  className="space-y-1.5"
                >
                  <p className="font-mono text-[10px] text-ink-500 dark:text-slate-300">
                    Privacy Lock ON hai. Apne private/hisab records dekhne ke liye PIN dalein:
                  </p>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="password"
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="PIN dalein..."
                      className="flex-1 min-w-0 h-7 px-2 rounded-lg border border-paper-200 dark:border-white/15 bg-white/80 dark:bg-[#050814]/80 text-[11px] text-ink-900 dark:text-paper-50"
                    />
                    <button
                      type="submit"
                      className="px-2.5 h-7 rounded-lg bg-violet-500 text-white font-mono text-[10px]"
                    >
                      Unlock
                    </button>
                  </div>
                  {memoryError && <p className="font-mono text-[10px] text-rose-400">{memoryError}</p>}
                </form>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-1 flex-wrap">
                    <div className="flex items-center gap-1">
                      {[
                        ['all', 'All'],
                        ['pending', 'Pending'],
                        ['finance', 'Hisab ₹'],
                        ['timeline', 'Timeline'],
                      ].map(([k, label]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setMemoryTab(k)}
                          className={`px-1.5 py-0.5 rounded font-mono text-[9.5px] border transition-colors ${
                            memoryTab === k
                              ? 'border-amber-400 bg-amber-500/20 text-amber-400'
                              : 'border-paper-200 dark:border-white/10 text-ink-400'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    {!pinProtected ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          const res = setPrivacyPin(pinInput)
                          if (!res.ok) {
                            setMemoryError(res.errorReason)
                            return
                          }
                          setPinProtected(true)
                          setPinUnlocked(true)
                          setPinInput('')
                          setMemoryError('')
                        }}
                        className="flex items-center gap-1"
                      >
                        <input
                          type="password"
                          value={pinInput}
                          onChange={(e) => setPinInput(e.target.value)}
                          placeholder="4+ digit PIN"
                          className="w-20 h-6 px-1.5 rounded border border-paper-200 dark:border-white/15 bg-white/70 dark:bg-[#050814]/70 font-mono text-[9.5px] text-ink-900 dark:text-paper-50"
                        />
                        <button
                          type="submit"
                          title="Private notes par PIN lagayein"
                          className="px-1.5 h-6 rounded bg-violet-500/20 border border-violet-400/40 font-mono text-[9.5px] text-violet-300"
                        >
                          Set PIN
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          clearPrivacyPin()
                          setPinProtected(false)
                          setPinUnlocked(true)
                        }}
                        className="font-mono text-[9.5px] text-rose-400 hover:underline"
                      >
                        Remove PIN
                      </button>
                    )}
                  </div>

                  {memoryTab === 'finance' && (() => {
                    const { sums, unverifiedCount } = summarizeFinanceLedger(memories)
                    return (
                      <div className="rounded-lg bg-emerald-500/10 border border-emerald-400/30 px-2.5 py-1.5 font-mono text-[9.5px] text-emerald-300 space-y-0.5">
                        <div className="flex flex-wrap gap-2">
                          <span>Lena: ₹{sums.receivable}</span>
                          <span>Dena: ₹{sums.payable}</span>
                          <span>EMI: ₹{sums.emi}</span>
                          <span>Kharch: ₹{sums.expense}</span>
                          <span>Kamai: ₹{sums.income}</span>
                        </div>
                        {unverifiedCount > 0 && (
                          <div className="text-[9px] text-amber-300">
                            {unverifiedCount} record bina ₹ rakam ke alag rakhe hain (bina proof nahi jode).
                          </div>
                        )}
                      </div>
                    )
                  })()}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (!newMemoryText.trim()) return
                      const saved = saveMemoryNote(newMemoryText.trim())
                      if (saved && !saved.ok) {
                        setMemoryError(saved.errorReason || 'Memory save nahi ho payi.')
                        return
                      }
                      setMemoryError('')
                      setNewMemoryText('')
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={newMemoryText}
                      onChange={(e) => setNewMemoryText(e.target.value)}
                      placeholder="Yaad rakhne ke liye baat, hisab (₹) ya plan likhein..."
                      className="flex-1 min-w-0 h-7 px-2 rounded-lg border border-paper-200 dark:border-white/15 bg-white/80 dark:bg-[#050814]/80 text-[11px] text-ink-900 dark:text-paper-50"
                    />
                    <button
                      type="submit"
                      aria-label="Save note"
                      className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0"
                    >
                      <Plus size={12} />
                    </button>
                  </form>

                  {memoryError && <p className="font-mono text-[10px] text-rose-400">{memoryError}</p>}

                  {(() => {
                    const base = memoryTab === 'timeline' ? [...memories].reverse() : memories
                    const shown =
                      memoryTab === 'pending'
                        ? base.filter((m) => !m.done && (m.category === 'task' || m.category === 'goal' || m.category === 'finance'))
                        : memoryTab === 'finance'
                          ? base.filter((m) => m.category === 'finance')
                          : base

                    if (!shown.length) {
                      return (
                        <p className="font-mono text-[10px] text-ink-400">
                          Is view mein abhi koi entry nahi hai — bol kar ya likh kar add karein!
                        </p>
                      )
                    }
                    return (
                      <div className="space-y-1.5">
                        {shown.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-start justify-between gap-2 rounded-lg bg-white/70 dark:bg-[#050814]/70 border border-paper-200 dark:border-white/10 px-2.5 py-1.5 text-[11px]"
                          >
                            <button
                              type="button"
                              onClick={() => toggleMemoryDone(m.id)}
                              title={m.done ? 'Mark as pending' : 'Mark as completed/settled'}
                              aria-label={m.done ? 'Mark as pending' : 'Mark as completed'}
                              className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                m.done
                                  ? 'bg-emerald-500 border-emerald-500 text-white'
                                  : 'border-amber-400/50 text-transparent hover:border-amber-400'
                              }`}
                            >
                              <Check size={10} />
                            </button>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 font-mono text-[9.5px] text-amber-500 dark:text-amber-300 flex-wrap">
                                <span>{m.dateStr} · {m.timeStr}</span>
                                {m.category && (
                                  <span className="px-1 rounded bg-amber-500/15 text-[8.5px] uppercase">
                                    {m.category}
                                  </span>
                                )}
                                {typeof m.amount === 'number' && (
                                  <span className="px-1 rounded bg-emerald-500/15 text-emerald-400 text-[8.5px]">
                                    ₹{m.amount}
                                  </span>
                                )}
                              </div>
                              <div
                                className={`break-words ${
                                  m.done
                                    ? 'line-through text-ink-400 dark:text-slate-500'
                                    : 'text-ink-800 dark:text-slate-200'
                                }`}
                              >
                                {m.text}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => deleteMemoryNote(m.id)}
                              aria-label="Delete note"
                              className="text-rose-400 hover:text-rose-300 p-0.5 shrink-0"
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )
                  })()}
                </>
              )}
                </>
              )}
            </div>
          )}

          {showVoiceStudio && (
            <div className="px-3.5 py-2.5 border-b border-paper-200 dark:border-white/10 bg-violet-500/10 space-y-2 shrink-0">
              <p className="font-mono text-[10.5px] text-ink-600 dark:text-slate-300 leading-snug">
                Apni asli awaaz mein 10–20 sec ka intro record karein — visitors &quot;Rajesh Kaun Hai?&quot; sun payenge:
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleRecordRealVoice}
                  className={`focus-ring inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold ${
                    recordingIntro
                      ? 'bg-rose-500 text-white animate-pulse'
                      : 'bg-gradient-to-r from-sky-500 to-violet-500 text-white'
                  }`}
                >
                  {recordingIntro ? <Square size={11} /> : <Mic size={11} />}
                  <span>{recordingIntro ? 'Stop Recording' : savedVoiceUrl ? 'Re-record Voice' : 'Record My Voice'}</span>
                </button>

                {savedVoiceUrl && (
                  <>
                    <button
                      type="button"
                      onClick={playVoiceIntro}
                      className="focus-ring inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 text-emerald-300 font-mono text-[11px]"
                    >
                      <Play size={11} /> Play Saved
                    </button>
                    <button
                      type="button"
                      onClick={clearSavedVoice}
                      aria-label="Delete saved voice"
                      className="focus-ring p-1 rounded-lg text-rose-400 hover:bg-rose-500/15"
                    >
                      <Trash2 size={12} />
                    </button>
                  </>
                )}
              </div>
              {voiceStatus && <p className="font-mono text-[10px] text-sky-400">{voiceStatus}</p>}
            </div>
          )}

          <div className="px-3.5 pt-2.5 flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={speakingIdx === 'custom' ? stopSpeaking : playVoiceIntro}
              className="focus-ring w-full inline-flex items-center justify-center gap-2 py-1.5 px-3 rounded-xl border border-sky-400/35 bg-gradient-to-r from-sky-500/10 to-violet-500/10 font-mono text-[11px] text-sky-500 dark:text-sky-300 hover:border-sky-400/70 transition-colors"
            >
              {speakingIdx === 'custom' ? <Square size={12} /> : <Play size={12} />}
              <span>
                {speakingIdx === 'custom'
                  ? 'Stop Intro Audio'
                  : savedVoiceUrl
                    ? 'Hear Rajesh in Real Voice (Intro)'
                    : 'Hear AI Voice Intro: Rajesh Kaun Hai?'}
              </span>
            </button>
          </div>

          <div className="p-3.5 space-y-2.5 flex-1 min-h-[120px] sm:max-h-72 overflow-y-auto text-xs">
            {textDisplayMode === 'hidden' || (textDisplayMode === 'speak' && speakingIdx === null && !thinking) ? (
              <div className="h-full min-h-[100px] flex flex-col items-center justify-center text-center gap-2 py-4 px-3">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center border ${
                    speakingIdx !== null
                      ? 'border-emerald-400 bg-emerald-500/15 text-emerald-400 animate-pulse'
                      : 'border-sky-400/35 bg-sky-500/10 text-sky-400'
                  }`}
                >
                  {textDisplayMode === 'hidden' ? <EyeOff size={20} /> : <Volume2 size={20} />}
                </div>
                <p className="font-mono text-[10.5px] text-ink-500 dark:text-slate-300 max-w-[260px]">
                  {textDisplayMode === 'hidden'
                    ? 'Voice-Only Mode ON — text chhupa hai, sirf awaaz mein baat ho rahi hai.'
                    : 'Speak-Only Mode ON — AI jab bolegi tabhi reply dikhega.'}
                </p>
                <button
                  type="button"
                  onClick={() => setTextDisplayMode('all')}
                  className="px-2.5 py-1 rounded-lg border border-sky-400/30 bg-sky-500/10 font-mono text-[10px] text-sky-400 hover:bg-sky-500/20"
                >
                  Show All Messages
                </button>
              </div>
            ) : (
              (textDisplayMode === 'speak' ? msgs.slice(-2) : msgs).map((m, idxOffset, arr) => {
                const i = textDisplayMode === 'speak' ? msgs.length - arr.length + idxOffset : idxOffset
                return (
                  <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`max-w-[90%] rounded-xl px-3 py-2 leading-relaxed whitespace-pre-wrap ${
                        m.role === 'user'
                          ? 'bg-gradient-to-r from-sky-500 to-violet-500 text-white'
                          : 'bg-paper-100 dark:bg-white/5 border border-paper-200 dark:border-white/10 text-ink-700 dark:text-ink-200'
                      }`}
                    >
                      {m.text}
                      {m.role === 'bot' && Array.isArray(m.audioTracks) && m.audioTracks.length > 0 && (
                        <div className="mt-2 space-y-2">
                          {m.audioTracks.map((track, ti) => (
                            <div
                              key={ti}
                              className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 p-2 space-y-1.5"
                            >
                              <div className="flex items-center gap-2">
                                {track.artwork && (
                                  <img
                                    src={track.artwork}
                                    alt={track.title}
                                    className="w-10 h-10 rounded-md object-cover shrink-0 border border-white/10"
                                  />
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="font-semibold text-[11px] text-ink-900 dark:text-white truncate">
                                    {track.title}
                                  </div>
                                  <div className="font-mono text-[9.5px] text-emerald-500 dark:text-emerald-300 truncate">
                                    {track.artist} · Direct Audio
                                  </div>
                                </div>
                                <a
                                  href={track.youtubeSearchUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-400/30 font-mono text-[9px] text-rose-400 hover:underline"
                                >
                                  <span>Full YT</span>
                                  <ExternalLink size={8} />
                                </a>
                              </div>
                              <audio
                                controls
                                autoPlay={Boolean(m.autoPlayAudio && ti === 0)}
                                preload="metadata"
                                onPlay={() => stopSpeaking()}
                                src={track.previewUrl}
                                className="w-full h-8"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                      {m.role === 'bot' && Array.isArray(m.videos) && m.videos.length > 0 && (
                        <div className="mt-2 space-y-2">
                          {m.videos.map((v, vi) => {
                            const isPlaying = playingVideoId === `${i}-${v.videoId}`
                            return (
                              <div
                                key={vi}
                                className="rounded-lg overflow-hidden border border-rose-400/25 bg-black/10 dark:bg-black/40"
                              >
                                {isPlaying ? (
                                  <div className="relative w-full aspect-video bg-black">
                                    <iframe
                                      src={`https://www.youtube.com/embed/${v.videoId}?autoplay=1&rel=0`}
                                      title={v.title || 'YouTube Video'}
                                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                      allowFullScreen
                                      className="w-full h-full border-0"
                                    />
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      stopSpeaking()
                                      setPlayingVideoId(`${i}-${v.videoId}`)
                                    }}
                                    className="group relative w-full block text-left"
                                  >
                                    <img
                                      src={v.thumbnail}
                                      alt={v.title || 'YouTube thumbnail'}
                                      loading="lazy"
                                      className="w-full max-h-40 object-cover"
                                    />
                                    <span className="absolute inset-0 bg-black/35 group-hover:bg-black/20 flex items-center justify-center transition-colors">
                                      <span className="w-11 h-11 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                        <Play size={18} className="ml-0.5" />
                                      </span>
                                    </span>
                                    {v.duration && (
                                      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 font-mono text-[9.5px] text-white">
                                        {v.duration}
                                      </span>
                                    )}
                                  </button>
                                )}
                                <div className="px-2 py-1.5 flex items-center justify-between gap-2 text-[10px]">
                                  <div className="min-w-0">
                                    <div className="font-semibold text-ink-900 dark:text-white truncate">{v.title}</div>
                                    <div className="font-mono text-[9px] text-ink-500 dark:text-slate-400 truncate">
                                      {v.channel} · Tap ▶ to play sound
                                    </div>
                                  </div>
                                  <a
                                    href={v.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-400/30 font-mono text-[9.5px] text-rose-400 hover:underline"
                                  >
                                    <span>YT</span>
                                    <ExternalLink size={9} />
                                  </a>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                      {m.role === 'bot' && Array.isArray(m.images) && m.images.length > 0 && (
                        <div className="mt-2 space-y-2">
                          {m.images.map((img, ii) => (
                            <div
                              key={ii}
                              className="rounded-lg overflow-hidden border border-paper-200 dark:border-white/15 bg-black/5 dark:bg-black/30"
                            >
                              <a href={img.sourceUrl || img.url} target="_blank" rel="noopener noreferrer">
                                <img
                                  src={img.url}
                                  alt={img.title || 'Verified photo'}
                                  loading="lazy"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none'
                                  }}
                                  className="w-full max-h-44 object-cover"
                                />
                              </a>
                              {(img.title || img.caption) && (
                                <div className="px-2 py-1 text-[10px] leading-snug text-ink-600 dark:text-slate-300">
                                  <span className="font-semibold text-ink-900 dark:text-white">{img.title}</span>
                                  {img.caption ? ` — ${img.caption}` : ''}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                      {m.role === 'bot' && Array.isArray(m.sources) && m.sources.length > 0 && (
                        <div className="mt-2 pt-1.5 border-t border-paper-200 dark:border-white/10 flex flex-wrap gap-1.5">
                          {m.sources.map((src, si) => (
                            <a
                              key={si}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-500/10 border border-sky-400/25 font-mono text-[9.5px] text-sky-500 dark:text-sky-300 hover:underline max-w-full truncate"
                            >
                              <ExternalLink size={9} className="shrink-0" />
                              <span className="truncate">{src.title || 'Source'}</span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                    {m.role === 'bot' && (
                      <div className="mt-1 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => (speakingIdx === i ? stopSpeaking() : speakText(m.text, i, true))}
                          className="inline-flex items-center gap-1 font-mono text-[10px] text-ink-400 hover:text-sky-400"
                        >
                          {speakingIdx === i ? <Square size={10} className="text-rose-400" /> : <Volume2 size={11} />}
                          <span>{speakingIdx === i ? 'Stop' : 'Listen'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await copyTextToClipboard(m.text)
                            if (ok) {
                              setCopiedMsgIdx(i)
                              setTimeout(() => setCopiedMsgIdx((cur) => (cur === i ? null : cur)), 1800)
                            }
                          }}
                          className="inline-flex items-center gap-1 font-mono text-[10px] text-ink-400 hover:text-sky-400"
                        >
                          {copiedMsgIdx === i ? <Check size={10} className="text-emerald-400" /> : <Copy size={10} />}
                          <span>{copiedMsgIdx === i ? 'Copied' : 'Copy'}</span>
                        </button>
                        {m.action && (
                          <button
                            type="button"
                            onClick={() => {
                              m.action()
                              setOpen(false)
                            }}
                            className="inline-flex items-center gap-1 font-mono text-[10.5px] text-sky-400 hover:underline"
                          >
                            <span>{m.actionLabel}</span>
                            <ArrowRight size={11} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )
              })
            )}
            {thinking && (
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-sky-400">
                <Loader2 size={12} className="animate-spin" />
                <span>Thinking...</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="px-3 pb-1.5 flex sm:flex-wrap items-center gap-1.5 overflow-x-auto shrink-0">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => send(s)}
                className="px-2.5 py-1 rounded-lg border border-paper-200 dark:border-white/10 bg-paper-50 dark:bg-white/5 font-mono text-[10px] text-ink-600 dark:text-ink-300 hover:border-sky-400/50 whitespace-nowrap shrink-0"
              >
                {s}
              </button>
            ))}
            {msgs.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  clearChatHistory()
                  setMsgs([DEFAULT_WELCOME_MSG])
                }}
                title="Clear chat display (keeps your saved Memories)"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-paper-200 dark:border-white/10 text-ink-400 hover:text-rose-400 font-mono text-[10px] whitespace-nowrap shrink-0"
              >
                <RotateCcw size={9} /> Reset
              </button>
            )}
          </div>

          {/* Mobile-First Live Voice Bar (Thumb-friendly Phone AI Call Controls) */}
          <div className="px-2.5 pb-1.5 flex sm:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleVoiceInput}
              className={`flex-1 h-10 rounded-xl font-mono text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-sm ${
                listening
                  ? 'bg-rose-500 text-white animate-pulse'
                  : speakingIdx !== null
                    ? 'bg-emerald-500 text-white'
                    : 'pro-gradient-bg text-white'
              }`}
            >
              {listening ? <MicOff size={15} /> : <Mic size={15} />}
              <span>
                {listening
                  ? 'सुन रही हूँ... बोलिए'
                  : speakingIdx !== null
                    ? 'बोल रही हूँ... (टैप: रोकें)'
                    : 'बोलकर बात करें (Live AI)'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (voiceOn) {
                  stopSpeaking()
                  setVoiceOn(false)
                  setContinuousTalk(false)
                } else {
                  setVoiceOn(true)
                  setContinuousTalk(true)
                }
              }}
              className={`px-3 h-10 rounded-xl border font-mono text-[11px] font-bold shrink-0 ${
                voiceOn
                  ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-500 dark:text-emerald-300'
                  : 'border-rose-400/45 bg-rose-500/15 text-rose-500 dark:text-rose-300'
              }`}
            >
              {voiceOn ? '🔊 Bol' : '🤫 Chup'}
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
            className="p-2.5 border-t border-paper-200 dark:border-white/10 flex items-center gap-1.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => setRememberMode((r) => !r)}
              title="Turn ON to save every voice or typed sentence directly with date"
              className={`focus-ring px-1.5 h-8 rounded-lg border font-mono text-[10px] font-semibold flex items-center gap-1 shrink-0 transition-colors ${
                rememberMode
                  ? 'border-amber-400 bg-amber-500/20 text-amber-400'
                  : 'border-paper-200 dark:border-white/10 text-ink-400 hover:text-amber-400'
              }`}
            >
              <Bookmark size={11} />
              <span className="hidden sm:inline">{rememberMode ? 'Saving' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMicLang((l) => (l === 'en-IN' ? 'hi-IN' : 'en-IN'))}
              title="Switch Voice Language (English / Hindi)"
              className="focus-ring px-2 h-8 rounded-lg border border-violet-400/35 bg-violet-500/10 font-mono text-[10.5px] font-semibold text-violet-400 hover:bg-violet-500/20 shrink-0"
            >
              {micLang === 'hi-IN' ? 'हिं' : 'EN'}
            </button>

            <button
              type="button"
              onClick={toggleVoiceInput}
              aria-label={listening ? 'Stop voice input' : 'Ask by voice'}
              title={listening ? 'Listening... tap to stop' : 'Bol kar poochein (Mic)'}
              className={`focus-ring w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                listening
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'border border-paper-200 dark:border-white/10 text-ink-500 dark:text-ink-300 hover:border-sky-400/60 hover:text-sky-400'
              }`}
            >
              {listening ? <MicOff size={14} /> : <Mic size={14} />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                listening
                  ? 'Listening... boliye...'
                  : rememberMode
                    ? 'Jo bolenge/likhenge save ho jayega...'
                    : 'Boliye ya type karein...'
              }
              className="w-full min-w-0 bg-transparent outline-none text-xs text-ink-900 dark:text-paper-50 placeholder:text-ink-400"
            />

            <button
              type="submit"
              disabled={thinking}
              aria-label="Send prompt"
              className="focus-ring w-8 h-8 rounded-lg bg-gradient-to-r from-sky-500 to-violet-500 text-white flex items-center justify-center shrink-0 disabled:opacity-60"
            >
              <Send size={13} />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Toggle Rajesh Voice AI Assistant"
        className="pointer-events-auto focus-ring inline-flex items-center gap-2 px-4 h-10 sm:h-11 rounded-full pro-gradient-bg text-white text-xs font-semibold shadow-[0_0_24px_rgba(var(--accent-rgb),0.42)] hover:scale-105 transition-transform"
      >
        <Sparkles size={15} />
        <span>{aiFloatingLabel}</span>
        <Mic size={13} className="text-cyan-100" />
      </button>
    </div>
  )
}
