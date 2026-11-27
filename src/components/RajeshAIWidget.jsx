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
} from 'lucide-react'
import {
  VOICE_INTRO_STORAGE_KEY,
  askRajeshAI,
  deleteMemoryNote,
  exportMemoriesJson,
  getSavedRealVoiceUrl,
  loadMemories,
  playRealVoiceAudio,
  saveMemoryNote,
  speakRajeshText,
  stopRajeshSpeech,
} from '../utils/rajeshVoiceAI.js'

const SUGGESTIONS = [
  'Rajesh kaun hai?',
  'Who is Rajesh?',
  'Meri notes dikhao',
  'Show 5 projects',
  'Hire / Contact Rajesh',
  '🎮 PLAY GAMES',
]

export default function RajeshAIWidget({ data, onOpenResume, onOpenGames }) {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const [aiMode, setAiMode] = useState('local') // 'gemini' | 'local'
  const [voiceOn, setVoiceOn] = useState(true)
  const [continuousTalk, setContinuousTalk] = useState(true)
  const [micLang, setMicLang] = useState('en-IN') // 'en-IN' | 'hi-IN'
  const [listening, setListening] = useState(false)
  const [speakingIdx, setSpeakingIdx] = useState(null)
  const [showVoiceStudio, setShowVoiceStudio] = useState(false)
  const [showMemories, setShowMemories] = useState(false)
  const [rememberMode, setRememberMode] = useState(false)
  const [memories, setMemories] = useState(loadMemories)
  const [newMemoryText, setNewMemoryText] = useState('')
  const [recordingIntro, setRecordingIntro] = useState(false)
  const [savedVoiceUrl, setSavedVoiceUrl] = useState(getSavedRealVoiceUrl)
  const [voiceStatus, setVoiceStatus] = useState('')
  const continuousRef = useRef(true)

  useEffect(() => {
    continuousRef.current = continuousTalk
  }, [continuousTalk])

  const [msgs, setMsgs] = useState([
    {
      role: 'bot',
      text: `Namaste! Mujhe Rajesh Panwar ji (Badli, Palwal, Haryana) ne banaya hai. English ya Hindi mein bolein — main usi bhasha mein bol kar jawab dunga!`,
    },
  ])

  const endRef = useRef(null)
  const recognitionRef = useRef(null)
  const mediaRecorderRef = useRef(null)
  const audioChunksRef = useRef([])

  const stopSpeaking = () => stopRajeshSpeech(() => setSpeakingIdx(null))

  const speakText = (rawText, idx = null, forceSpeak = false, afterSpeakMic = false) => {
    if (!forceSpeak && !voiceOn) return
    speakRajeshText(rawText, {
      onStart: () => setSpeakingIdx(idx),
      onEnd: () => {
        setSpeakingIdx(null)
        if (afterSpeakMic && continuousRef.current && open) {
          setTimeout(() => beginWidgetRecognition(), 260)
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

  const pushBotReply = (msgObj, autoSpeak = true, afterSpeakMic = false) => {
    setMsgs((prev) => {
      const idx = prev.length
      if (autoSpeak) setTimeout(() => speakText(msgObj.text, idx, false, afterSpeakMic), 40)
      return [...prev, { role: 'bot', ...msgObj }]
    })
  }

  const send = async (text, fromMic = false) => {
    const clean = text.trim()
    if (!clean || thinking) return

    const nextHistory = msgs.slice(-6)
    setMsgs((prev) => [...prev, { role: 'user', text: clean }])
    setInput('')

    setThinking(true)
    const res = await askRajeshAI({
      message: clean,
      history: nextHistory,
      profile: data.profile,
      projects: data.projects,
      onOpenGames,
      onOpenResume,
      forceRemember: rememberMode,
    })
    if (res.mode === 'gemini') setAiMode('gemini')

    const textOut = res.notice ? `${res.text}\n\n(Google Gemini notice: ${res.notice})` : res.text
    pushBotReply({ text: textOut, action: res.action, actionLabel: res.actionLabel }, true, fromMic)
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
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRec) {
      setVoiceStatus('Voice mic input works in Chrome, Edge, or Android browsers.')
      return
    }
    try {
      recognitionRef.current?.stop?.()
    } catch {}
    stopSpeaking()
    setVoiceStatus('')
    const rec = new SpeechRec()
    rec.lang = micLang
    rec.interimResults = true
    rec.maxAlternatives = 1

    let finalTranscript = ''
    rec.onstart = () => setListening(true)
    rec.onresult = (ev) => {
      let interim = ''
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const t = ev.results[i][0].transcript
        if (ev.results[i].isFinal) finalTranscript += `${t} `
        else interim += t
      }
      setInput((finalTranscript + interim).trim())
    }
    rec.onerror = (ev) => {
      setListening(false)
      if (ev?.error !== 'aborted' && ev?.error !== 'no-speech') {
        setVoiceStatus('Mic permission denied ya audio nahi mila.')
      }
    }
    rec.onend = () => {
      setListening(false)
      const spokenText = finalTranscript.trim()
      if (spokenText) send(spokenText, true)
    }
    recognitionRef.current = rec
    rec.start()
  }

  const toggleVoiceInput = () => {
    if (listening) {
      try {
        recognitionRef.current?.stop?.()
      } catch {}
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
    <div className="fixed bottom-3 left-3 right-3 sm:bottom-5 sm:left-auto sm:right-5 z-[60] pointer-events-none flex flex-col items-end">
      {open && (
        <div className="pointer-events-auto mb-3 w-full sm:w-[375px] max-h-[78vh] rounded-2xl border border-paper-200 dark:border-white/15 bg-white/95 dark:bg-[#0B1024]/95 backdrop-blur-xl shadow-2xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-paper-200 dark:border-white/10 bg-gradient-to-r from-sky-500/15 via-violet-500/15 to-cyan-500/15 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-sky-500 to-violet-500 text-white flex items-center justify-center shrink-0">
                <Bot size={15} />
              </div>
              <div className="min-w-0">
                <div className="font-display font-bold text-xs text-ink-900 dark:text-paper-50">Rajesh Voice AI</div>
                <div className="flex items-center gap-1.5 font-mono text-[9.5px] text-sky-400 truncate">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      speakingIdx !== null
                        ? 'bg-emerald-400 animate-ping'
                        : aiMode === 'gemini'
                          ? 'bg-emerald-400 animate-pulse'
                          : 'bg-sky-400'
                    }`}
                  />
                  <span>
                    {speakingIdx !== null
                      ? 'Speaking...'
                      : aiMode === 'gemini'
                        ? 'Gemini Voice AI · No DB'
                        : 'Voice Assistant · No DB'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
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
                  if (voiceOn) stopSpeaking()
                  setVoiceOn((v) => !v)
                }}
                aria-label={voiceOn ? 'Mute AI voice' : 'Enable AI voice'}
                title={voiceOn ? 'Auto-Speak ON (tap to mute)' : 'Auto-Speak OFF'}
                className={`focus-ring p-1.5 rounded-lg border text-xs transition-colors ${
                  voiceOn
                    ? 'border-sky-400/40 bg-sky-500/15 text-sky-400'
                    : 'border-paper-200 dark:border-white/10 text-ink-400'
                }`}
              >
                {voiceOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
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
                My Voice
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

          {showMemories && (
            <div className="px-3.5 py-2.5 border-b border-paper-200 dark:border-white/10 bg-amber-500/10 space-y-2 shrink-0 max-h-48 overflow-y-auto">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10.5px] font-semibold text-amber-500 dark:text-amber-300">
                  Rajesh Dated Notes (No DB)
                </span>
                {memories.length > 0 && (
                  <div className="flex items-center gap-2.5">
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
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!newMemoryText.trim()) return
                  saveMemoryNote(newMemoryText.trim())
                  setNewMemoryText('')
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={newMemoryText}
                  onChange={(e) => setNewMemoryText(e.target.value)}
                  placeholder="Yaad rakhne ke liye note likhein..."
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

              {memories.length === 0 ? (
                <p className="font-mono text-[10px] text-ink-400">
                  Bolein &quot;Yaad rakhna ...&quot; ya upar likhein — date ke saath save ho jayega!
                </p>
              ) : (
                <div className="space-y-1.5">
                  {memories.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-start justify-between gap-2 rounded-lg bg-white/70 dark:bg-[#050814]/70 border border-paper-200 dark:border-white/10 px-2.5 py-1.5 text-[11px]"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-[9.5px] text-amber-500 dark:text-amber-300">
                          {m.dateStr} · {m.timeStr}
                        </div>
                        <div className="text-ink-800 dark:text-slate-200 break-words">{m.text}</div>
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

          <div className="p-3.5 space-y-2.5 flex-1 min-h-[150px] max-h-60 overflow-y-auto text-xs">
            {msgs.map((m, i) => (
              <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[90%] rounded-xl px-3 py-2 leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-sky-500 to-violet-500 text-white'
                      : 'bg-paper-100 dark:bg-white/5 border border-paper-200 dark:border-white/10 text-ink-700 dark:text-ink-200'
                  }`}
                >
                  {m.text}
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
            ))}
            {thinking && (
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-sky-400">
                <Loader2 size={12} className="animate-spin" />
                <span>Thinking...</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="px-3 pb-2 flex flex-wrap gap-1 shrink-0">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => send(s)}
                className="px-2 py-0.5 rounded-md border border-paper-200 dark:border-white/10 bg-paper-50 dark:bg-white/5 font-mono text-[10px] text-ink-600 dark:text-ink-300 hover:border-sky-400/50"
              >
                {s}
              </button>
            ))}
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
        className="pointer-events-auto focus-ring inline-flex items-center gap-2 px-4 h-10 sm:h-11 rounded-full bg-gradient-to-r from-sky-500 via-blue-600 to-violet-600 text-white text-xs font-semibold shadow-[0_0_24px_rgba(56,189,248,0.4)] hover:scale-105 transition-transform"
      >
        <Sparkles size={15} />
        <span>Ask Rajesh AI</span>
        <Mic size={13} className="text-cyan-200" />
      </button>
    </div>
  )
}
