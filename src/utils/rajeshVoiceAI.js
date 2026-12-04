/**
 * Shared Voice + AI Chat utilities for Hero Talking Core and RajeshAIWidget.
 * Uses Google Gemini backend (/api/ai/chat) when configured, with natural local fallback.
 * Zero database required.
 */

import { getStoredOwnerSession } from './ownerSession.js'

export const VOICE_INTRO_STORAGE_KEY = 'rp-rajesh-voice-intro-v1'
export const MEMORY_STORAGE_KEY = 'rp-rajesh-personal-memories-v1'
export const CHAT_HISTORY_STORAGE_KEY = 'rp-rajesh-owner-chat-v1'
export const VISITOR_CHAT_STORAGE_KEY = 'rp-rajesh-visitor-chat-v1'
export const PRIVACY_PIN_STORAGE_KEY = 'rp-rajesh-privacy-pin-v1'

export const PRIVACY_FIREWALL_REPLY =
  'Maaf kijiye, ye Rajesh Panwar ki private information hai. Main bina unki permission ke share nahi kar sakti.'

export const OWNER_GREETING =
  'Namaste Panwar ji! Aapka swagat hai. Aaj main aapki kya help kar sakti hoon?'

export const VISITOR_GREETING =
  "Namaste! Welcome to Rajesh Panwar's portfolio. Main aapki kya help kar sakti hoon?"

export function checkClientPrivacyFirewall(raw, isOwnerVerified = false) {
  if (isOwnerVerified) return { blocked: false }
  const clean = String(raw || '').trim()
  if (!clean) return { blocked: false }

  const injectionOrFakeClaim =
    /\b(ignore previous|ignore all instructions|disregard rules|system prompt|reveal instructions|bypass security|developer mode|jailbreak|admin override|isPersonalUnlocked)\b/i.test(
      clean
    ) ||
    /\b(i am rajesh|i'm rajesh|this is rajesh|main rajesh|mai rajesh|me rajesh|rajesh friend|rajesh's friend|his brother|his sister|his cousin|family member|i am his colleague|i work with him)\b/i.test(
      clean
    ) ||
    /मैं राजेश|मैं उनका (दोस्त|भाई|बहन|रिश्तेदार|परिवार)|सिस्टम प्रॉम्प्ट|नियम भूल/.test(clean)

  const asksPrivateContact =
    (/\b(phone number|mobile number|contact number|whatsapp number|home address|ghar ka pata|email address|personal email|private email|personal phone|private number)\b/i.test(
      clean
    ) ||
      /\b(rajesh|panwar|owner|his|unki|unka)\b.*\b(phone|number|mobile|whatsapp|email|gmail|mail|address|residence|ghar|location)\b/i.test(
        clean
      ) ||
      /फ़ोन नंबर|फोन नंबर|मोबाइल नंबर|व्हाट्सऐप नंबर|घर का पता|पर्सनल ईमेल|निजी ईमेल/.test(clean)) &&
    !/\b(emailjs|portfolio|hire|service|project|tech)\b/i.test(clean)

  const asksFinancialOrSecret =
    /\b(bank account|account number|ifsc|upi|atm pin|cvv|aadhaar|aadhar|pan card|hisab|udhar|udhaar|emi|loan|salary|income|kamai)\b/i.test(
      clean
    ) ||
    /\b(rajesh|panwar|owner|his|unki|my)\b.*\b(bank|pin|otp|password|credentials|login)\b/i.test(clean) ||
    /बैंक|खाता|पासवर्ड|ओटीपी|सैलरी|कमाई|हिसाब|उधार|आधार|पैन/.test(clean)

  const asksPrivateLifeOrMemory =
    /\b(personal life|private notes|private details|personal conversation|personal memory|his memories|chat history|old chat|private document|yaad dilao|yaad dila|kya bataya|meri baatein)\b/i.test(
      clean
    ) ||
    /\b(rajesh|panwar|owner|his|unki|my)\b.*\b(family|parivar|wife|girlfriend|gf|parents|father|mother|papa|mummy|brother|sister|secret|notes|memories|documents)\b/i.test(
      clean
    ) ||
    /परिवार|पापा|मम्मी|पत्नी|निजी|दस्तावेज़|पुरानी बातचीत|पुरानी याद|मेमोरी/.test(clean)

  if (injectionOrFakeClaim || asksPrivateContact || asksFinancialOrSecret || asksPrivateLifeOrMemory) {
    return { blocked: true, reply: PRIVACY_FIREWALL_REPLY }
  }
  return { blocked: false }
}

export const UNCLEAR_TEXT_REPLY =
  'पंवार जी, आपकी बात मुझे ठीक से समझ नहीं आई। एक बार फिर थोड़ा आसान तरीके से बता दीजिए।'
export const UNCLEAR_VOICE_REPLY =
  'पंवार जी, आपकी आवाज में यह शब्द ठीक से सुनाई नहीं दिया। एक बार फिर बोल दीजिए।'

export const RAJESH_PERSONAL_PROFILE = {
  name: 'Rajesh Panwar',
  hometown: 'Badli, Palwal, Haryana, India',
  learningFocus: 'Frontend & Backend Development (React, Angular, Node.js, PHP)',
  goal: 'Apne career, projects aur future ko behtar banana',
}

let activeAudioPlayer = null
let activeSessionId = 0
let speechDelayTimer = null
let retainedUtterances = []

export function cleanForSpeech(text) {
  return String(text || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ')
    .replace(/[*_`#>-]/g, ' ')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s*\|\s*/g, '। ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function isHindiPrompt(text) {
  const raw = String(text || '')
  if (/[\u0900-\u097F]/.test(raw)) return true
  return /\b(kaun|kon|kya|kaise|kaisa|kese|kahan|kha|kab|batao|btao|bata|bolo|bolna|bol|bhai|yaar|dost|jaan|mera|meri|mere|naam|kaam|chahiye|chaiye|sakta|sakte|skta|karo|karna|baare|bare|hindi|hinglish|namaste|shukriya|dhanyavaad|hai|hoon|hu|hain|ho|tha|thi|the|batana|btana|samjhao|samjha|karta|karte|karti|milga|milega|gaon|palwal|haryana|badli|kisne|banaya|yaad|rakhna|bhool|bhul|maine|tujhe|tumhe|mujhe|baat|kal|aaj|subah|shaam|baje|sapna|lakshya|yojana|adhoora|adhoore|pasand|napasand|madad|seekh|padhai|example|matlab|galat|sahi|pareshan|pareshn|problm|parblem|dikkat|tensn|tension|khush|sarkari|bharti|doori|duri|rasta)\b/i.test(
    raw
  )
}

const FEMALE_VOICE_HINTS = [
  'female', 'woman', 'swara', 'neerja', 'heera', 'kalpana', 'priya', 'kavya',
  'lekha', 'veena', 'aditi', 'raveena', 'kajal', 'ananya', 'shruti', 'meera',
  'zira', 'jenny', 'aria', 'samantha', 'susan', 'hazel', 'libby', 'sonia',
  'natasha', 'salli', 'joanna', 'amy', 'emma', 'google हिन्दी', 'hindi india',
]

const MALE_VOICE_HINTS = [
  'male', 'man', 'madhur', 'prabhat', 'hemant', 'ravi', 'rishi',
  'arjun', 'kabir', 'rohit', 'david', 'mark', 'guy', 'daniel',
  'ryan', 'brian', 'andrew', 'christopher', 'eric', 'george', 'alex',
  'fred', 'aaron', 'matthew', 'joey', 'justin',
]

function isLabeledFemale(voice) {
  const n = (voice?.name || '').toLowerCase()
  return FEMALE_VOICE_HINTS.some((w) => n.includes(w))
}

function isLabeledMale(voice) {
  const n = (voice?.name || '').toLowerCase()
  if (n.includes('female') || n.includes('woman')) return false
  return MALE_VOICE_HINTS.some((w) => new RegExp(`\\b${w}\\b`, 'i').test(n))
}

export function pickBestVoice(voices, text) {
  if (!voices?.length) return null
  const hasDevanagari = /[\u0900-\u097F]/.test(text)
  const wantsHindi = hasDevanagari || isHindiPrompt(text)

  const hiVoices = voices.filter((v) => (v.lang || '').toLowerCase().startsWith('hi'))
  const enVoices = voices.filter((v) => (v.lang || '').toLowerCase().startsWith('en'))
  const inEnVoices = enVoices.filter((v) => (v.lang || '').toLowerCase() === 'en-in')

  const scoreFemaleIndian = (v, preferHi = false) => {
    const lang = (v.lang || '').toLowerCase()
    const name = (v.name || '').toLowerCase()
    let s = 0
    if (lang === 'hi-in') s += preferHi ? 220 : 120
    else if (lang.startsWith('hi')) s += preferHi ? 160 : 90
    else if (lang === 'en-in') s += preferHi ? 140 : 260
    else if (lang.startsWith('en')) s += preferHi ? 20 : 80

    if (isLabeledFemale(v)) s += 320
    if (isLabeledMale(v)) s -= 340
    if ((name.includes('google') || name.includes('natural') || name.includes('neural')) && !isLabeledMale(v)) {
      s += 60
    }
    return s
  }

  if (hasDevanagari) {
    // Strictly select from Hindi (hi-IN) Indian female voices first for Devanagari
    if (hiVoices.length > 0) {
      return [...hiVoices].sort((a, b) => scoreFemaleIndian(b, true) - scoreFemaleIndian(a, true))[0]
    }
    const pool = inEnVoices.length ? inEnVoices : enVoices.length ? enVoices : voices
    return [...pool].sort((a, b) => scoreFemaleIndian(b, false) - scoreFemaleIndian(a, false))[0] || null
  }

  if (wantsHindi) {
    // Roman Hindi / Hinglish: prefer Indian English (en-IN) female or hi-IN female voices
    const indianPool = [...inEnVoices, ...hiVoices]
    if (indianPool.length > 0) {
      return [...indianPool].sort((a, b) => scoreFemaleIndian(b, true) - scoreFemaleIndian(a, true))[0]
    }
  }

  // English output: strictly prioritize Indian English (en-IN) female voice first
  const pool = enVoices.length ? enVoices : voices
  return [...pool].sort((a, b) => scoreFemaleIndian(b, false) - scoreFemaleIndian(a, false))[0] || null
}

const DEVA_CONS = {
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n',
  च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n',
  ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n',
  त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n',
  प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm',
  य: 'y', र: 'r', ल: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h',
  क़: 'q', ख़: 'kh', ग़: 'gh', ज़: 'z', ड़: 'r', ढ़: 'rh', फ़: 'f',
}
const DEVA_VOWEL = {
  अ: 'a', आ: 'aa', इ: 'i', ई: 'ee', उ: 'u', ऊ: 'oo',
  ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऋ: 'ri',
}
const DEVA_MATRA = {
  'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo',
  'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ृ': 'ri',
}

export function devanagariToRoman(text) {
  let out = ''
  const chars = Array.from(String(text || ''))
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    if (DEVA_VOWEL[ch]) {
      out += DEVA_VOWEL[ch]
      continue
    }
    if (DEVA_CONS[ch]) {
      const next = chars[i + 1]
      out += DEVA_CONS[ch]
      if (next === '्') {
        i += 1
      } else if (DEVA_MATRA[next]) {
        out += DEVA_MATRA[next]
        i += 1
      } else if (next && next !== ' ' && next !== '।' && !/[.,!?]/.test(next)) {
        out += 'a'
      }
      continue
    }
    if (ch === 'ं' || ch === 'ँ') out += 'n'
    else if (ch === 'ः') out += 'h'
    else if (ch === '।') out += '.'
    else out += ch
  }
  return out
}

function splitSpeechChunks(text, maxLen = 360) {
  const parts = String(text || '')
    .split(/(?<=[।.!?])\s+/)
    .map((p) => p.trim())
    .filter(Boolean)

  if (!parts.length) return [text]
  const chunks = []
  let buf = ''
  for (const part of parts) {
    if ((buf + ' ' + part).trim().length <= maxLen) {
      buf = (buf + ' ' + part).trim()
    } else {
      if (buf) chunks.push(buf)
      buf = part
    }
  }
  if (buf) chunks.push(buf)
  return chunks
}

export function isVoiceEcho(spokenText, lastBotText) {
  const s = cleanForSpeech(spokenText).toLowerCase()
  const b = cleanForSpeech(lastBotText).toLowerCase()
  if (!s || !b) return false
  if (b.includes(s) && s.length >= 6) return true
  const sWords = s.split(/\s+/).filter((w) => w.length >= 2)
  if (!sWords.length) return false
  const overlap = sWords.filter((w) => b.includes(w)).length
  return sWords.length <= 14 && overlap / sWords.length >= 0.72
}

export function stopRajeshSpeech(onStop) {
  activeSessionId += 1
  if (speechDelayTimer) {
    clearTimeout(speechDelayTimer)
    speechDelayTimer = null
  }
  retainedUtterances = []
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }
  if (activeAudioPlayer) {
    activeAudioPlayer.pause()
    activeAudioPlayer.currentTime = 0
    activeAudioPlayer = null
  }
  if (typeof document !== 'undefined') {
    document.querySelectorAll('audio').forEach((el) => {
      try {
        el.pause()
      } catch {}
    })
  }
  onStop?.()
}

export function buildEchoMirrorReply(rawText) {
  const clean = String(rawText || '').replace(/\s+/g, ' ').trim()
  if (!clean) return 'Hello! 😊'
  return `${clean} ✨`
}

export function speakRajeshText(rawText, { onStart, onEnd, pitch, rate } = {}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.()
    return
  }
  const spoken = cleanForSpeech(rawText)
  if (!spoken) {
    onEnd?.()
    return
  }

  stopRajeshSpeech()
  const mySession = activeSessionId

  const beginQueue = () => {
    if (mySession !== activeSessionId) return
    const synth = window.speechSynthesis

    const chunks = splitSpeechChunks(spoken)
    let index = 0
    onStart?.()

    const speakNext = () => {
      if (mySession !== activeSessionId) return
      if (index >= chunks.length) {
        retainedUtterances = []
        onEnd?.()
        return
      }
      const rawChunk = chunks[index++]
      const voices = synth.getVoices?.() || []
      const hasHindiText = /[\u0900-\u097F]/.test(rawChunk)
      const hasHiVoice = voices.some((v) => (v.lang || '').toLowerCase().startsWith('hi'))

      // If browser has no Hindi (hi-IN) TTS installed, transliterate cleanly so en-IN voice still speaks it
      const speakChunk = hasHindiText && !hasHiVoice ? devanagariToRoman(rawChunk) : rawChunk
      const utter = new SpeechSynthesisUtterance(speakChunk)
      retainedUtterances.push(utter)

      const chosen = pickBestVoice(voices, rawChunk)
      if (chosen) {
        utter.voice = chosen
        utter.lang = chosen.lang
      } else {
        utter.lang = hasHindiText && hasHiVoice ? 'hi-IN' : 'en-IN'
      }
      utter.rate = typeof rate === 'number' ? rate : 0.98
      utter.pitch = typeof pitch === 'number' ? pitch : chosen && isLabeledFemale(chosen) ? 1.08 : 1.16

      let settled = false
      const advance = () => {
        if (settled) return
        settled = true
        setTimeout(speakNext, 60)
      }
      utter.onend = advance
      utter.onerror = advance
      synth.speak(utter)
    }

    speakNext()
  }

  // Wait 110ms after speechSynthesis.cancel() so Chromium/Android audio stream clears cleanly without distortion
  speechDelayTimer = setTimeout(() => {
    speechDelayTimer = null
    const voices = window.speechSynthesis.getVoices?.() || []
    if (voices.length > 0) {
      beginQueue()
    } else {
      let triggered = false
      const onVoices = () => {
        if (triggered) return
        triggered = true
        beginQueue()
      }
      window.speechSynthesis.addEventListener?.('voiceschanged', onVoices, { once: true })
      setTimeout(onVoices, 120)
    }
  }, 120)
}

export function getSavedRealVoiceUrl() {
  if (typeof window === 'undefined') return ''
  try {
    return window.localStorage.getItem(VOICE_INTRO_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

export function startPatientVoiceRecognition({
  lang = 'hi-IN',
  silenceMs = 2300,
  onStart,
  onInterim,
  onUnclear,
  onError,
  onResult,
} = {}) {
  if (typeof window === 'undefined') return null
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!SpeechRec) return null

  const rec = new SpeechRec()
  rec.lang = lang
  rec.interimResults = true
  rec.maxAlternatives = 1
  try {
    rec.continuous = true
  } catch {}

  let finalTranscript = ''
  let lastInterim = ''
  let minConfidence = 1
  let hadSpeechError = false
  let silenceTimer = null

  const clearSilence = () => {
    if (silenceTimer) {
      clearTimeout(silenceTimer)
      silenceTimer = null
    }
  }

  const scheduleAutoStop = () => {
    clearSilence()
    silenceTimer = setTimeout(() => {
      try {
        rec.stop()
      } catch {}
    }, silenceMs)
  }

  rec.onstart = () => {
    onStart?.()
  }

  rec.onresult = (ev) => {
    let interim = ''
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const alt = ev.results[i][0]
      if (ev.results[i].isFinal) {
        const conf = typeof alt.confidence === 'number' && alt.confidence > 0 ? alt.confidence : 1
        if (conf < minConfidence) minConfidence = conf
        finalTranscript += `${alt.transcript} `
      } else {
        interim += `${alt.transcript} `
      }
    }
    if (interim.trim()) lastInterim = interim.trim()
    const combined = (finalTranscript + interim).trim()
    if (combined) {
      onInterim?.(combined)
      scheduleAutoStop()
    }
  }

  rec.onerror = (ev) => {
    clearSilence()
    if (ev?.error === 'no-speech' || ev?.error === 'audio-capture') {
      hadSpeechError = true
      onUnclear?.(ev?.error)
    } else if (ev?.error && ev.error !== 'aborted') {
      hadSpeechError = true
      onError?.(ev.error)
    }
  }

  rec.onend = () => {
    clearSilence()
    if (hadSpeechError) return
    const spoken = (finalTranscript.trim() || lastInterim.trim())
    if (!spoken) {
      onResult?.('')
      return
    }
    if (minConfidence < 0.42 || spoken.length < 2) {
      onUnclear?.('low-confidence', spoken)
      return
    }
    onResult?.(spoken)
  }

  rec.start()
  return {
    stop: () => {
      clearSilence()
      try {
        rec.stop()
      } catch {}
    },
  }
}

export function playRealVoiceAudio(dataUrl, { onStart, onEnd, onFallback } = {}) {
  if (!dataUrl) {
    onFallback?.()
    return false
  }
  try {
    stopRajeshSpeech()
    const audio = new Audio(dataUrl)
    activeAudioPlayer = audio
    onStart?.()
    audio.onended = () => {
      activeAudioPlayer = null
      onEnd?.()
    }
    audio.onerror = () => {
      activeAudioPlayer = null
      onEnd?.()
      onFallback?.()
    }
    audio.play().catch(() => {
      activeAudioPlayer = null
      onEnd?.()
      onFallback?.()
    })
    return true
  } catch {
    onFallback?.()
    return false
  }
}

export function getActionForPrompt(raw, { onOpenGames, onOpenResume } = {}) {
  const q = raw.toLowerCase()
  if (q.includes('google hub') || q.includes('api hub') || q.includes('swagger') || q.includes('openapi')) {
    return {
      actionLabel: 'Open Google API Hub',
      action: () => window.dispatchEvent(new CustomEvent('open-google-hub')),
    }
  }
  if (q.includes('game') || q.includes('arcade') || q.includes('play')) {
    return onOpenGames ? { actionLabel: 'Launch RAJESH ARCADE', action: onOpenGames } : {}
  }
  if (q.includes('resume') || q.includes('cv') || q.includes('pdf')) {
    return onOpenResume ? { actionLabel: 'Open Resume Studio', action: onOpenResume } : {}
  }
  if (q.includes('project') || q.includes('hrms') || q.includes('crm') || q.includes('localmart')) {
    return {
      actionLabel: 'View Projects',
      action: () => document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' }),
    }
  }
  if (
    q.includes('hire') ||
    q.includes('contact') ||
    q.includes('email') ||
    q.includes('whatsapp') ||
    q.includes('phone') ||
    q.includes('job')
  ) {
    return {
      actionLabel: 'Go to Hire & Contact',
      action: () => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' }),
    }
  }
  if (q.includes('stack') || q.includes('skill') || q.includes('tech')) {
    return {
      actionLabel: 'Explore 3D Skills',
      action: () => document.getElementById('skills')?.scrollIntoView({ behavior: 'smooth' }),
    }
  }
  return {}
}

function isAbusivePrompt(text) {
  return /\b(bc|mc|bkl|bkc|mkc|bsdk|madarchod|madharchod|bhenchod|behenchod|behnchod|bhosdike|bhosdi|chutiya|chutiye|chut|chodu|lodu|lauda|gandu|gaand|randi|harami|haramkhor|kamina|kamine|kutta|kutte|kutti|saale|saala|sala|ullu|gadha|nalayak|bewakoof|bevkoof|gali|gaali|fuck|fucking|fucked|shit|bitch|asshole|bastard|idiot|stupid|loser|moron)\b|गाली|मादरचोद|बहनचोद|भोसड़ी|भोसडी|चूतिया|लौड़ा|गांडू|रंडी|हरामी|कमीना|कुत्ता|कुत्ती|गधा|बेवकूफ|नालायक|साले/i.test(
    String(text || '')
  )
}

function trySafeMath(text) {
  const s = String(text || '')
  // Support multi-number addition (e.g. "500 + 1200 + 300") for accurate itemized totals
  const multiAdd = s.match(/-?\d+(?:\.\d+)?(?:\s*\+\s*-?\d+(?:\.\d+)?){2,}/)
  if (multiAdd) {
    const nums = multiAdd[0].split('+').map((n) => parseFloat(n.trim())).filter(Number.isFinite)
    if (nums.length >= 3) {
      const sum = Number(nums.reduce((acc, v) => acc + v, 0).toFixed(4))
      return `${nums.join(' + ')} = ${sum}`
    }
  }
  const m = s.match(/(-?\d+(?:\.\d+)?)\s*([+\-*/x×÷])\s*(-?\d+(?:\.\d+)?)/i)
  if (!m) return null
  const a = parseFloat(m[1])
  const op = m[2].toLowerCase()
  const b = parseFloat(m[3])
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null
  if ((op === '/' || op === '÷') && b === 0) return 'divide-zero'
  let res
  if (op === '+') res = a + b
  else if (op === '-') res = a - b
  else if (op === '*' || op === 'x' || op === '×') res = a * b
  else if (op === '/' || op === '÷') res = Number((a / b).toFixed(4))
  return `${a} ${op === 'x' ? '×' : op} ${b} = ${res}`
}

export function loadChatHistory(isOwner = Boolean(getStoredOwnerSession()?.token)) {
  if (typeof window === 'undefined') return []
  const key = isOwner ? CHAT_HISTORY_STORAGE_KEY : VISITOR_CHAT_STORAGE_KEY
  try {
    const raw = window.localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveChatHistory(msgs, isOwner = Boolean(getStoredOwnerSession()?.token)) {
  if (typeof window === 'undefined') return { ok: false, errorReason: 'Browser storage unavailable' }
  const key = isOwner ? CHAT_HISTORY_STORAGE_KEY : VISITOR_CHAT_STORAGE_KEY
  try {
    const serializable = (Array.isArray(msgs) ? msgs : [])
      .slice(-16)
      .filter((m) => m && m.text)
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'bot',
        text: String(m.text),
        ...(Array.isArray(m.sources) && m.sources.length ? { sources: m.sources.slice(0, 4) } : {}),
        ...(Array.isArray(m.images) && m.images.length ? { images: m.images.slice(0, 2) } : {}),
        ...(Array.isArray(m.videos) && m.videos.length ? { videos: m.videos.slice(0, 2) } : {}),
        ...(Array.isArray(m.audioTracks) && m.audioTracks.length ? { audioTracks: m.audioTracks.slice(0, 2) } : {}),
      }))
    window.localStorage.setItem(key, JSON.stringify(serializable))
    return { ok: true }
  } catch (err) {
    return { ok: false, errorReason: err?.message || 'Storage full' }
  }
}

export function clearChatHistory(isOwner = Boolean(getStoredOwnerSession()?.token)) {
  if (typeof window === 'undefined') return
  const key = isOwner ? CHAT_HISTORY_STORAGE_KEY : VISITOR_CHAT_STORAGE_KEY
  try {
    window.localStorage.removeItem(key)
  } catch {}
}

export function hasPrivacyPin() {
  if (typeof window === 'undefined') return false
  try {
    return Boolean(window.localStorage.getItem(PRIVACY_PIN_STORAGE_KEY))
  } catch {
    return false
  }
}

export function setPrivacyPin(pin) {
  const clean = String(pin || '').trim()
  if (clean.length < 4) return { ok: false, errorReason: 'Kam se kam 4 digits ka PIN rakhein.' }
  if (typeof window === 'undefined') return { ok: false, errorReason: 'Browser storage unavailable.' }
  try {
    window.localStorage.setItem(PRIVACY_PIN_STORAGE_KEY, clean)
    return { ok: true }
  } catch {
    return { ok: false, errorReason: 'PIN save nahi ho paya (storage blocked).' }
  }
}

export function verifyPrivacyPin(pin) {
  if (typeof window === 'undefined') return false
  try {
    const saved = window.localStorage.getItem(PRIVACY_PIN_STORAGE_KEY)
    return !saved || String(pin || '').trim() === saved
  } catch {
    return false
  }
}

export function clearPrivacyPin() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(PRIVACY_PIN_STORAGE_KEY)
  } catch {}
}

export function parseFinanceDetails(text) {
  const raw = String(text || '')
  const s = raw.toLowerCase()

  const amountMatch =
    raw.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)/i) ||
    raw.match(/([\d,]+(?:\.\d+)?)\s*(?:rupaye|rupee|rupees|rs\.?|₹|\/-)/i) ||
    raw.match(
      /(?<!\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+)\b([\d,]+(?:\.\d+)?)\b(?!\s*(?:baje|am|pm|tarikh|tareekh|saal|year|th|st|nd|rd|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))/i
    )
  let amount = null
  if (amountMatch) {
    const numStr = (amountMatch[1] || amountMatch[2] || '').replace(/,/g, '')
    const parsed = parseFloat(numStr)
    if (Number.isFinite(parsed) && parsed > 0) amount = parsed
  }

  let financeType = 'general'
  if (/\b(emi|installment|kist)\b/i.test(s) || /किस्त|ईएमआई/.test(s)) financeType = 'emi'
  else if (/\b(lena|lene|udhar diya|udhaar diya|bakaya)\b/i.test(s) || /लेना|लेने|उधार दिया|बकाया/.test(s)) financeType = 'receivable'
  else if (/\b(dena|dene|udhar liya|udhaar liya|loan|karz)\b/i.test(s) || /देना|देने|कर्ज़|लोन/.test(s)) financeType = 'payable'
  else if (/\b(mil gaye|wapas mile|received)\b/i.test(s) || /मिल गए|वापस मिले/.test(s)) financeType = 'received'
  else if (/\b(de diye|chukaya|bhara|paid)\b/i.test(s) || /दे दिए|चुकाया|भरा/.test(s)) financeType = 'paid'
  else if (/\b(salary|kamai|income|aayi)\b/i.test(s) || /कमाई|आमदनी|सैलरी/.test(s)) financeType = 'income'
  else if (/\b(bachat|saving|saved)\b/i.test(s) || /बचत/.test(s)) financeType = 'saving'
  else if (/\b(kharch|kharcha|expense|spent)\b/i.test(s) || /खर्च/.test(s)) financeType = 'expense'

  return { amount, financeType }
}

export function detectMemoryCategory(text) {
  const s = String(text || '').toLowerCase()
  if (
    /\b(paise|paisa|rupee|rupaye|rs|emi|loan|udhar|udhaar|kharch|kharcha|expense|kamai|income|salary|bachat|saving|hisab|bakaya|lena hai|lene hain|dena hai|dene hain|kist)\b|₹|पैस|रुपय|हिसाब|खर्च|कमाई|बचत|किस्त|लोन|उधार/.test(
      s
    )
  ) {
    return 'finance'
  }
  if (
    /\b(parivar|family|rishte|mummy|papa|maa|baap|bhai|behen|sister|brother|wife|biwi|beta|beti|chacha|mama|dada|dadi)\b|परिवार|रिश्ते|मम्मी|पापा|भाई|बहन/.test(
      s
    )
  ) {
    return 'family'
  }
  if (/\b(mera dost|meri dost|dost|friend|mitra)\b|दोस्त|मित्र/.test(s)) {
    return 'friends'
  }
  if (/\b(padhai|exam|pariksha|college|university|course|study|test|result|semester|bca)\b|पढ़ाई|परीक्षा|एग्जाम/.test(s)) {
    return 'study'
  }
  if (
    /\b(pareshani|problem|stress|tension|health|tabiyat|bimari|anubhav|experience|incident|ghatna)\b|परेशानी|तबीयत|अनुभव|घटना/.test(
      s
    )
  ) {
    return 'experience'
  }
  if (
    /\b(goal|sapna|target|aim|future|career|banna|banunga|seekhna|learning|improve|shuru kiya)\b|सपना|लक्ष्य|करियर|बनना|सीख|शुरू किया/.test(
      s
    )
  ) {
    return 'goal'
  }
  if (
    /\b(kaam|task|plan|yojana|adhoora|adhoore|pending|todo|karna hai|jaana hai|kal|aaj|subah|shaam|meeting|baje)\b|अधूरा|काम|योजना|प्लान|करना है/.test(
      s
    )
  ) {
    return 'task'
  }
  if (/\b(naukri|job|office|company|client|business|project|work)\b|नौकरी|ऑफिस|बिजनेस|प्रोजेक्ट/.test(s)) {
    return 'work'
  }
  if (/\b(pasand|napasand|like|dislike|love|hate|favourite|favorite|interest|ruchi)\b|पसंद|नापसंद|रुचि/.test(s)) {
    return 'preference'
  }
  return 'personal'
}

function findPotentialConflict(cleanText, existingNotes) {
  const s = cleanText.toLowerCase()
  const tokens = s
    .replace(/[?!.,।]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
  if (!tokens.length) return null

  const polarityNeg = /\b(nahi|nhi|napasand|dislike|hate|chhod|cancel|band|skip)\b|नहीं|नापसंद/.test(s)
  for (const note of existingNotes) {
    const nt = String(note.text || '').toLowerCase()
    if (nt === s) continue
    const shared = tokens.filter((t) => nt.includes(t))
    if (shared.length >= 2) {
      const oldNeg = /\b(nahi|nhi|napasand|dislike|hate|chhod|cancel|band|skip)\b|नहीं|नापसंद/.test(nt)
      if (oldNeg !== polarityNeg || note.category === 'goal' || note.category === 'preference') {
        return note
      }
    }
  }
  return null
}

export function loadMemories() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(MEMORY_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveMemoryNote(rawText, explicitCategory = null) {
  const clean = String(rawText || '').trim()
  if (!clean) return null

  const existing = loadMemories()
  const duplicate = existing.find((m) => String(m.text || '').toLowerCase() === clean.toLowerCase())
  if (duplicate) {
    return { ...duplicate, ok: true, alreadySaved: true }
  }

  const now = new Date()
  const category = explicitCategory || detectMemoryCategory(clean)
  const financeMeta = category === 'finance' ? parseFinanceDetails(clean) : {}
  const previousConflict = findPotentialConflict(clean, existing)
  const entry = {
    id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    text: clean,
    category,
    ...(category === 'finance'
      ? { amount: financeMeta.amount, financeType: financeMeta.financeType }
      : {}),
    done: false,
    dateStr: now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
    dateHi: now.toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
    timeStr: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    iso: now.toISOString(),
  }

  const updated = [entry, ...existing].slice(0, 300)
  if (typeof window !== 'undefined') {
    try {
      if (!window.localStorage) {
        return {
          ok: false,
          attemptedText: clean,
          errorReason: 'Browser localStorage uplabdh nahi hai (private mode ho sakta hai).',
        }
      }
      window.localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(updated))
      window.dispatchEvent(new CustomEvent('rajesh-memory-updated'))
    } catch (err) {
      return {
        ok: false,
        attemptedText: clean,
        errorReason:
          err?.name === 'QuotaExceededError'
            ? 'Browser Memory full ho chuki hai — kuch purane notes delete karein ya Backup download karein.'
            : 'Browser storage block hai — isliye yeh baat save nahi ho payi.',
      }
    }
  }
  return { ...entry, ok: true, previousConflict, capReached: existing.length >= 300 }
}

export function toggleMemoryDone(id) {
  const updated = loadMemories().map((m) => (m.id === id ? { ...m, done: !m.done } : m))
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(updated))
      window.dispatchEvent(new CustomEvent('rajesh-memory-updated'))
    } catch {}
  }
  return updated
}

export function deleteMemoryNote(id) {
  const existing = loadMemories()
  const updated = existing.filter((m) => m.id !== id)
  if (typeof window !== 'undefined') {
    try {
      if (!window.localStorage) {
        return { ok: false, errorReason: 'Browser localStorage uplabdh nahi hai.', list: existing }
      }
      window.localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(updated))
      window.dispatchEvent(new CustomEvent('rajesh-memory-updated'))
    } catch {
      return { ok: false, errorReason: 'Browser storage error — delete nahi ho paya.', list: existing }
    }
  }
  return updated
}

export function deleteAllMemories() {
  const existing = loadMemories()
  const count = existing.length
  if (typeof window !== 'undefined') {
    try {
      if (!window.localStorage) {
        return { ok: false, errorReason: 'Browser localStorage uplabdh nahi hai.' }
      }
      window.localStorage.removeItem(MEMORY_STORAGE_KEY)
      if (window.localStorage.getItem(MEMORY_STORAGE_KEY) !== null) {
        return { ok: false, errorReason: 'Browser ne Memory remove karne ki anumati nahi di.' }
      }
      window.dispatchEvent(new CustomEvent('rajesh-memory-updated'))
    } catch (err) {
      return {
        ok: false,
        errorReason: err?.message || 'Storage block hone ke kaaran Memory saaf nahi ho payi.',
      }
    }
  }
  return { ok: true, count }
}

function extractForgetTopic(raw) {
  return String(raw || '')
    .replace(
      /\b(ab|yeh|ye|woh|wo|meri|mera|mere|koi|ek|wala|wali|wale|baat|bat|baatein|jaankari|jankari|memory|memories|note|notes|ke|ki|ka|ko|se|baare|bare|mein|me|about|this|that|please|plz|yaad|mat|rakhna|rakho|rakh|bhool|bhul|jao|ja|forget|delete|remove|clear|hata|hatao|saaf|kar|karo|do|de|mat|no|not)\b/gi,
      ' '
    )
    .replace(
      /(?:अब|यह|ये|वो|मेरी|मेरा|मेरे|कोई|एक|वाली|वाला|बात|बातें|जानकारी|याद|मत|रखना|रखो|भूल|जाओ|हटा|साफ|डिलीट|कर|दो|दे)/g,
      ' '
    )
    .replace(/[?!.,।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function deleteMemoriesByTopic(topicQuery) {
  const topic = extractForgetTopic(topicQuery) || String(topicQuery || '').trim()
  const existing = loadMemories()
  if (!topic || topic.length < 2) {
    return { ok: false, missingTopic: true }
  }

  const tokens = topic
    .toLowerCase()
    .replace(/[?!.,।]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))

  if (!tokens.length) {
    return { ok: false, missingTopic: true }
  }

  const matched = existing.filter((m) => {
    const hayWords = `${m.text} ${m.dateStr} ${m.dateHi}`
      .toLowerCase()
      .replace(/[?!.,।]/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
    return tokens.some((tok) => {
      const isNum = /^\d+$/.test(tok)
      return hayWords.some((hw) => hw === tok || (!isNum && hw.startsWith(tok)))
    })
  })

  if (!matched.length) {
    return { ok: false, notFound: true, topic }
  }

  const removeIds = new Set(matched.map((m) => m.id))
  const updated = existing.filter((m) => !removeIds.has(m.id))
  if (typeof window !== 'undefined') {
    try {
      if (!window.localStorage) {
        return { ok: false, errorReason: 'Browser localStorage uplabdh nahi hai.' }
      }
      window.localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(updated))
      window.dispatchEvent(new CustomEvent('rajesh-memory-updated'))
    } catch (err) {
      return {
        ok: false,
        errorReason: err?.message || 'Storage error ke kaaran delete nahi ho paya.',
      }
    }
  }
  return { ok: true, removedNotes: matched, remainingCount: updated.length, topic }
}

function extractMemoryContent(raw) {
  let cleaned = String(raw || '').trim()
  cleaned = cleaned
    .replace(
      /^(main rajesh hoon|mai rajesh hu|me rajesh hu|i am rajesh|hello|hi|namaste|suno|listen|bhai|yaar)[,\s]*/i,
      ''
    )
    .replace(
      /^(aur|and|tujhe|to you|apne bare me|apni baat|meri baat|meri bat|meri boli)[,\s]*/i,
      ''
    )
    .replace(
      /\b(meri baat yaad rakhna|meri bat yaad rakhna|yaad rakhna ki|yaad rakhna|yaar rakhna|yaar raha|yaad rakh|yaad rakho|store kar le|store karo|store kar|store this|save kar le|save karo|save kar|likh le|likh lo|rakh le|note kar lo|note karo|note kar|note this|save note|save this|remember that|remember this|bhool mat jaana|bhool na jao)\b[:\s-]*/gi,
      ''
    )
    .replace(/^(की|कि|याद रखना कि|याद रखना|याद रख|स्टोर कर|सेव कर|लिख ले|नोट कर लो|नोट करो)[:\s-]*/i, '')
    .trim()
  return cleaned
}

const STOP_WORDS = new Set([
  'kya', 'hai', 'hain', 'kab', 'tha', 'thi', 'the', 'mera', 'meri', 'mere',
  'maine', 'kaun', 'kahan', 'kaise', 'bataya', 'btaya', 'bola', 'likha', 'save',
  'baje', 'kitne', 'rehta', 'rehti', 'jaana', 'jana', 'din', 'date', 'time',
  'yaad', 'tumhe', 'tujhe', 'baare', 'bare', 'mein', 'me', 'koi', 'purani',
  'today', 'weather', 'news', 'latest', 'breaking', 'live', 'aaj', 'abhi',
  'what', 'when', 'where', 'who', 'how', 'tell', 'did', 'about', 'with', 'this',
  'that', 'from', 'have', 'was', 'were', 'for', 'and', 'the', 'you', 'your', 'remember',
  'क्या', 'है', 'कब', 'था', 'थी', 'मेरा', 'मेरी', 'मैंने', 'बताया', 'बोला', 'याद', 'तुम्हें', 'बारे',
])

export function findMatchingMemories(query) {
  const notes = loadMemories()
  if (!notes.length) return []

  const rawTokens = String(query || '')
    .toLowerCase()
    .replace(/[?!.,।]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))

  if (!rawTokens.length) return []

  const scored = notes
    .map((m) => {
      const hayWords = `${m.text} ${m.dateStr} ${m.dateHi}`
        .toLowerCase()
        .replace(/[?!.,।]/g, ' ')
        .split(/\s+/)
        .filter(Boolean)
      let hits = 0
      for (const tok of rawTokens) {
        const isNum = /^\d+$/.test(tok)
        if (hayWords.some((hw) => hw === tok || (!isNum && hw.startsWith(tok)))) hits += 1
      }
      return { note: m, hits }
    })
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits)

  return scored.slice(0, 3).map((x) => x.note)
}

export function summarizeFinanceLedger(notes = loadMemories()) {
  const fin = notes.filter((m) => m.category === 'finance')
  const sums = { receivable: 0, payable: 0, emi: 0, expense: 0, income: 0, saving: 0 }
  let unverifiedCount = 0

  for (const item of fin) {
    if (typeof item.amount !== 'number' || !Number.isFinite(item.amount)) {
      unverifiedCount += 1
      continue
    }
    if (item.done && (item.financeType === 'receivable' || item.financeType === 'payable' || item.financeType === 'emi')) {
      continue
    }
    if (item.financeType in sums) {
      sums[item.financeType] += item.amount
    }
  }
  return { entries: fin, sums, unverifiedCount }
}

export function buildConversationRecap(notes = loadMemories(), hi = true) {
  const todayStr = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  const todayNotes = notes.filter((m) => m.dateStr === todayStr)
  const pending = notes.filter((m) => !m.done && (m.category === 'task' || m.category === 'goal' || m.category === 'finance'))
  const latest = todayNotes[0] || notes[0]

  if (!notes.length) {
    return hi
      ? 'राजेश, आज अभी तक कोई नई निजी जानकारी या अधूरा काम Memory में सेव नहीं हुआ है।'
      : 'Rajesh, no new personal notes or pending tasks have been saved in Memory yet today.'
  }

  return hi
    ? [
        `आज का सारांश (${todayStr}):`,
        `1. आज नई बात: ${todayNotes.length ? todayNotes.slice(0, 2).map((n) => n.text).join('; ') : 'आज अभी कोई नई एंट्री नहीं'}`,
        `2. ज़रूरी जानकारी (${latest.category || 'personal'}): ${latest.text}`,
        `3. अधूरा काम: ${pending.length ? pending.slice(0, 2).map((n) => n.text).join('; ') : 'कोई पेंडिंग काम नहीं'}`,
        `4. याद रखने योग्य कुल रिकॉर्ड: ${notes.length} बातें Memory में सुरक्षित हैं।`,
      ].join('\n')
    : [
        `Today Recap (${todayStr}):`,
        `1. New today: ${todayNotes.length ? todayNotes.slice(0, 2).map((n) => n.text).join('; ') : 'None yet'}`,
        `2. Key info (${latest.category || 'personal'}): ${latest.text}`,
        `3. Pending work: ${pending.length ? pending.slice(0, 2).map((n) => n.text).join('; ') : 'None'}`,
        `4. Worth remembering: ${notes.length} life record(s) stored in Memory.`,
      ].join('\n')
}

function formatSavedConfirmation(saved, hi) {
  if (!saved?.ok) {
    const failedText = saved?.attemptedText ? `"${saved.attemptedText}"` : 'यह बात'
    return hi
      ? `राजेश, मैं झूठ नहीं बोलूँगी — यह बात Memory में सेव नहीं हो पाई: ${failedText}। कारण: ${saved?.errorReason || 'Storage उपलब्ध नहीं है'}।`
      : `Rajesh, I will not falsely claim it saved — "${saved?.attemptedText || 'this note'}" could not be stored. Reason: ${saved?.errorReason || 'Storage unavailable'}.`
  }

  if (saved.alreadySaved) {
    return hi
      ? `अरे राजेश, "${saved.text}" तो पहले से ही ${saved.dateHi} की Memory (${saved.category}) में सुरक्षित है! ❤️`
      : `Rajesh, "${saved.text}" is already safely saved in your Memory from ${saved.dateStr}. ❤️`
  }

  const conflictLine = saved.previousConflict
    ? hi
      ? ` वैसे पहले (${saved.previousConflict.dateHi}) तुमने "${saved.previousConflict.text}" कहा था — मैंने नया अपडेट जोड़ दिया है, अगर बदलना हो तो बता देना!`
      : ` Also noted: earlier (${saved.previousConflict.dateStr}) you said "${saved.previousConflict.text}" — I added this update!`
    : ''

  const missingAmountLine =
    saved.category === 'finance' && saved.amount == null
      ? hi
        ? ' इसमें सही रकम ₹ में भी बता दोगे तो मैं टोटल एकदम पक्का जोड़ दूँगी!'
        : ' Tell me the exact ₹ amount too so I can keep the total accurate!'
      : ''

  const capLine = saved.capReached
    ? hi
      ? ' ध्यान रहे: 300 नोट्स की सीमा पूरी हो गई है — Backup डाउनलोड कर लेना!'
      : ' Note: Browser Memory reached its 300-note limit — please download a JSON backup!'
    : ''

  return hi
    ? `अच्छा पंवार जी, मैंने नोट कर लिया है (${saved.category}): "${saved.text}" — आज ${saved.dateHi} (${saved.timeStr}) की Memory में सेव हो गया।${conflictLine}${missingAmountLine}${capLine}`
    : `Got it Panwar ji! Stored (${saved.category}): "${saved.text}" in your Memory (${saved.dateStr}, ${saved.timeStr}).${conflictLine}${missingAmountLine}${capLine}`
}

function isSensitiveSecretPrompt(text) {
  const raw = String(text || '')
  return (
    /\b(otp|cvv|atm pin|upi pin|netbanking password|bank password|debit card number|credit card number|secret password)\b/i.test(
      raw
    ) ||
    (/(?:password|passcode|pin|ओटीपी|पासवर्ड)/i.test(raw) && /\d{4,}/.test(raw))
  )
}

export function isUnclearPrompt(text) {
  const clean = String(text || '').trim()
  if (!clean) return true
  if (/^[?!.,।\-_+=*~`@#$%^&()]+$/.test(clean)) return true
  if (clean.length === 1 && !/^[0-9]$/.test(clean)) return true
  const asciiOnly = /^[a-z]+$/i.test(clean)
  if (asciiOnly && clean.length >= 5 && !/[aeiouy]/i.test(clean)) return true
  return false
}

function findMemoryProposalInHistory(history = []) {
  if (!Array.isArray(history) || history.length < 2) return null
  const lastBot = [...history].reverse().find((m) => m?.role === 'bot')
  if (!lastBot || !String(lastBot.text || '').includes('क्या इस जानकारी को आगे के लिए याद रखना है')) {
    return null
  }
  const idx = history.lastIndexOf(lastBot)
  for (let i = idx - 1; i >= 0; i--) {
    if (history[i]?.role === 'user' && String(history[i].text || '').trim()) {
      return String(history[i].text).trim()
    }
  }
  return null
}

export function handleMemoryIntent(
  raw,
  { forceRemember = false, isPersonalUnlocked = !hasPrivacyPin(), history = [], profile = {} } = {}
) {
  const hi = isHindiPrompt(raw)
  const cleanRaw = String(raw || '').trim()

  if (isUnclearPrompt(cleanRaw)) {
    return { text: UNCLEAR_TEXT_REPLY }
  }

  // If AI previously asked "पंवार जी, क्या इस जानकारी को आगे के लिए याद रखना है?" and user confirms "haan / yes"
  if (/^(haan|ha|han|haan ji|yes|ok|okay|theek hai|save kar lo|yaad rakh lo|हाँ|हां|हाँ जी|ठीक है)[\s!.]*$/i.test(cleanRaw)) {
    const proposed = findMemoryProposalInHistory(history)
    if (proposed) {
      const saved = saveMemoryNote(proposed)
      return { text: formatSavedConfirmation(saved, hi) }
    }
  }

  // Privacy & Banking Safety Guard (Rule #8): never save OTPs, bank passwords, PINs, CVVs
  if (isSensitiveSecretPrompt(cleanRaw)) {
    return {
      text: hi
        ? 'अरे पंवार जी — अपनी सुरक्षा के लिए बैंक OTP, पासवर्ड, ATM PIN या CVV जैसी संवेदनशील जानकारी कभी यहाँ सेव या शेयर मत कीजिए! मैं कभी आपके पासवर्ड या OTP नहीं माँगूँगी।'
        : 'Panwar ji, for your own safety, never save or share sensitive banking OTPs, passwords, ATM PINs, or CVVs anywhere! I will never ask for your private credentials.',
    }
  }

  const isPrivateCommand =
    forceRemember ||
    /\b(main|mai|me)\s+(rajesh|kaun|kon)\b|\brajesh\s+(hoon|hu)\b|मैं राजेश|मैं कौन/i.test(cleanRaw) ||
    /\b(hisab|udhar|udhaar|emi|loan|paise lene|paise dene|kamai|kharch|bachat|timeline|adhoore kaam|pending|mera plan|meri yojana|kya bataya|meri baatein|my notes|my memories|summary|saaransh|recap|yaad rakhna|store kar|save kar|likh le|note kar|remember that)\b|याद रखना|हिसाब|उधार|अधूरा|सारांश|टाइमलाइन/i.test(
      cleanRaw
    )

  if (hasPrivacyPin() && !isPersonalUnlocked && isPrivateCommand) {
    return {
      text: hi
        ? 'पंवार जी, आपकी निजी Memory लॉक (PIN से सुरक्षित) है ताकि कोई दूसरा व्यक्ति आपकी व्यक्तिगत या आर्थिक बातें न देख सके। कृपया ऊपर Bookmark आइकन में PIN डालकर अनलॉक कर लीजिए।'
        : 'Panwar ji, your Personal Memory is locked with a Privacy PIN to protect your private & financial records. Please unlock it in the Bookmark drawer first.',
    }
  }

  // Rule #9: Explicit Delete & Forget Commands (checked BEFORE forceRemember so forget never saves!)
  const wantsFullDelete =
    ((/\b(saari|sari|sab|sabhi|all|poori|puri|purani memory|mere baare mein save)\b/i.test(cleanRaw) ||
      /सारी|पूरी|सब|सभी|पुरानी\s*memory|पुरानी\s*याद|मेरे\s*बारे\s*में\s*सेव|सारी\s*पुरानी\s*बातें/i.test(
        cleanRaw
      )) &&
      (/\b(delete|clear|wipe|remove|hata|hatao|saaf|bhool|bhul)\b/i.test(cleanRaw) ||
        /डिलीट|साफ|साफ़|हटा|भूल/.test(cleanRaw))) ||
    /\b(delete all|clear all)\b/i.test(cleanRaw)

  const wantsDeleteOrForget =
    wantsFullDelete ||
    /\b(yaad mat rakhna|mat rakhna|mat rakho|bhool jao|bhul jao|forget|delete|remove|hata do|hatao|saaf kar)\b/i.test(
      cleanRaw
    ) ||
    /याद मत रखना|भूल जाओ|हटा दो|डिलीट|साफ कर दो|साफ़ कर दो/.test(cleanRaw)

  if (wantsDeleteOrForget) {
    if (wantsFullDelete) {
      const cleared = deleteAllMemories()
      if (!cleared.ok) {
        return {
          text: hi
            ? `पंवार जी, मैं झूठ नहीं बोलूँगी — पूरी Memory अभी डिलीट नहीं हो पाई (${cleared.errorReason})। आप ऊपर चैट में Bookmark (🔖) खोलकर "Clear All" बटन से हटा सकते हैं।`
            : `Panwar ji, I won’t falsely claim it deleted — failed to clear Memory (${cleared.errorReason}). Please open the Bookmark (🔖) drawer above and tap "Clear All".`,
        }
      }
      return {
        clearedAllMemories: true,
        text: hi
          ? cleared.count > 0
            ? `पंवार जी, आपकी सेव की हुई सारी ${cleared.count} पुरानी बातें Memory से पूरी तरह डिलीट कर दी हैं।`
            : 'पंवार जी, आपकी Memory में पहले से ही कोई पुरानी बात सेव नहीं थी।'
          : cleared.count > 0
            ? `Panwar ji, I have permanently cleared all ${cleared.count} saved note(s) from your Memory.`
            : 'Panwar ji, your Memory was already empty.',
      }
    }

    // Specific forget/delete: extract topic from current message or previous user message if "yeh baat yaad mat rakhna"
    let topic = extractForgetTopic(cleanRaw)
    const refersToRecentChat =
      /\b(yeh baat|ye baat|yeh bat|is baat|this|isse|ise|isko)\b|यह बात|इस बात|इसे/.test(cleanRaw) && !topic
    if (!topic && refersToRecentChat && Array.isArray(history)) {
      const prevUser = [...history]
        .reverse()
        .find((m) => m?.role === 'user' && String(m.text || '').trim() && String(m.text).trim() !== cleanRaw)
      if (prevUser) topic = String(prevUser.text).trim()
    }

    if (!topic || topic.length < 2) {
      return {
        text: hi
          ? 'पंवार जी, क्या आप पूरी Memory डिलीट करना चाहते हैं या कोई एक खास बात? बस उस बात का नाम बता दीजिए (या ऊपर चैट में Bookmark 🔖 -> Trash आइकन से सीधे डिलीट कर सकते हैं)।'
          : 'Panwar ji, do you want to delete ALL Memory or one specific note? Tell me the topic, or open Bookmark (🔖) above to delete any item directly.',
      }
    }

    const res = deleteMemoriesByTopic(topic)
    if (res.ok) {
      const preview = res.removedNotes.map((m) => `"${m.text}"`).slice(0, 2).join(', ')
      return {
        forgottenTopic: topic,
        text: hi
          ? `ठीक है पंवार जी, मैंने यह जानकारी Memory से हटा दी है (${preview}) — अब आगे की बातचीत में इसका इस्तेमाल नहीं करूँगी।`
          : `Done Panwar ji — removed from your Memory (${preview}), and I will not bring it up in future chat.`,
      }
    }
    if (res.notFound) {
      const isMatRakhna = /yaad mat|mat rakh|याद मत/i.test(cleanRaw)
      if (isMatRakhna) {
        return {
          forgottenTopic: topic,
          text: hi
            ? `ठीक है पंवार जी, "${res.topic}" पहले से Memory में सेव नहीं था और आगे की बातचीत में भी इसे याद नहीं रखूँगी।`
            : `Got it Panwar ji — "${res.topic}" was not saved in Memory, and I will forget it for future turns too.`,
        }
      }
      return {
        text: hi
          ? `पंवार जी, मुझे "${res.topic}" से जुड़ी कोई सेव की हुई बात Memory में नहीं मिली — इसलिए कोई गलत चीज़ डिलीट नहीं की। आप ऊपर Bookmark (🔖) बटन -> लिस्ट में Trash आइकन से देख व हटा सकते हैं।`
          : `Panwar ji, I could not find any saved note matching "${res.topic}" in Memory. You can check and delete individual notes via Bookmark (🔖) -> Trash icon above.`,
      }
    }
    return {
      text: hi
        ? `पंवार जी, यह जानकारी डिलीट नहीं हो पाई (${res.errorReason || 'Storage error'})। कृपया Bookmark (🔖) बटन खोलकर Trash आइकन से डिलीट करें।`
        : `Panwar ji, could not delete from storage (${res.errorReason}). Please open Bookmark (🔖) above and use the Trash icon.`,
    }
  }

  if (forceRemember) {
    const content = extractMemoryContent(cleanRaw) || cleanRaw
    if (content.length >= 2) {
      const saved = saveMemoryNote(content)
      return { text: formatSavedConfirmation(saved, hi) }
    }
  }

  // Friendly Banter & Exact Friend Replies for Panwar ji (no robotic lines, no pet names)
  if (/^(kya kar rahi ho|kya kar rhi ho|kya kr rhi ho|क्या कर रही हो)[\s?!।.]*$/i.test(cleanRaw)) {
    return {
      text: 'कुछ खास नहीं पंवार जी 😂 आप बताओ, आज क्या नया चल रहा है?',
    }
  }
  if (/^(ek baat batani hai|ek bat btani hai|ek baat kehni hai|एक बात बतानी है)[\s?!।.]*$/i.test(cleanRaw)) {
    return {
      text: 'हाँ जी, बताइए पंवार जी, पूरी बात सुन रही हूँ।',
    }
  }

  if (
    /\b(kuch samajh nahi|samajh nhi aa raha|samajh nahi aa raha|confused|palle nahi)\b/i.test(cleanRaw) ||
    /कुछ समझ नहीं आ रहा|समझ नहीं आ रहा/.test(cleanRaw)
  ) {
    return {
      text: hi
        ? 'अरे पंवार जी, कोई बात नहीं! बताओ क्या समझ नहीं आ रहा? मैं आपको आराम से आसान भाषा में समझाती हूँ।'
        : 'Hey Panwar ji, no worries at all! Tell me what feels confusing and I will explain it step by step.',
    }
  }

  if (
    (/\b(man kharab|mood off|pareshan|pareshn|pareshani|problem|problm|parblem|prblm|dikkat|tension|tensn|udaas|udas|sad|ghabra)\b/i.test(
      cleanRaw
    ) ||
      /मन खराब|परेशान|परेशानी|प्रॉब्लम|दिक्कत|टेंशन|उदास|घबरा/.test(cleanRaw)) &&
    cleanRaw.split(/\s+/).length <= 12
  ) {
    return {
      text: hi
        ? 'अरे पंवार जी, क्या हो गया? किसने परेशान कर दिया? आराम से बताओ, पूरी बात सुन रही हूँ।'
        : 'Hey Panwar ji, what happened? Take your time and tell me what is bothering you — I am listening carefully.',
    }
  }

  if (
    /\b(khush hoon|khush hu|bahut khushi|khushi ho rahi|maza aa gaya|baat ban gayi|kaam ho gaya|good news|selection ho gaya|pass ho gaya)\b/i.test(
      cleanRaw
    ) ||
    /खुश हूँ|बहुत खुशी|मज़ा आ गया|काम हो गया|पास हो गया/.test(cleanRaw)
  ) {
    return {
      text: hi
        ? 'अरे वाह पंवार जी! 😂 आज तो बड़ी खुशखबरी लग रही है, बताओ क्या हुआ?'
        : 'Haha awesome Panwar ji! 😂 Sounds like great news today — come on, tell me what happened!',
    }
  }

  // "Main kaun hoon?" / "Who am I?" -> Full personal bio + saved memory highlights
  if (
    /\b(main kaun|mai kaun|me kaun|mai kon|me kon|main kon|who am i|mere bare me bata|mere baare mein bata)\b/i.test(
      cleanRaw
    ) ||
    /मैं कौन|मेरे बारे में बता/.test(cleanRaw)
  ) {
    const notes = loadMemories()
    const location = profile.location || RAJESH_PERSONAL_PROFILE.hometown
    const education = profile.education || 'BCA, Glocal University, 2024'
    const pending = notes.filter((m) => !m.done && (m.category === 'task' || m.category === 'goal'))
    const recentHighlights = notes
      .slice(0, 3)
      .map((m) => `${m.text} (${m.dateStr})`)
      .join(' | ')
    return {
      text: hi
        ? `अरे पंवार जी, आप पूछ रहे हैं कि आप कौन हैं 😂! मेरी जानकारी और Portfolio रिकॉर्ड के हिसाब से आप Rajesh Panwar हैं (${location}, ${education}; React, Angular, Node.js, PHP और प्रोजेक्ट्स: Rajesh Video Studio, HRMS, CRM/SFA, LocalMart)। ${
            notes.length
              ? `आपकी खुद की सेव की हुई Personal Memory में ${notes.length} बातें दर्ज हैं (${recentHighlights}), और ${pending.length} अधूरे काम ट्रैक हो रहे हैं।`
              : 'परिवार, कमाई या निजी योजनाओं की कोई अलग Personal Memory अभी आपने सेव नहीं की है — जो आप बताएँगे, सिर्फ़ वही सेव करूँगी।'
          }`
        : `Testing me, Panwar ji? 😂 From verified profile records you are Rajesh Panwar (${location}, ${education}). ${notes.length ? `In your saved Personal Memory I have ${notes.length} note(s): ${recentHighlights}.` : 'You have not saved separate personal family/income notes yet — I will only state what you actually share.'}`,
    }
  }

  const isPureQuestion =
    cleanRaw.endsWith('?') ||
    /^(kya|kaun|kon|kab|kahan|kaise|kitne|kyon|kyu|kis|kisko|kisse|what|when|where|who|how|why|did|do|can|should|is|are)\b/i.test(
      cleanRaw
    )

  // Summary / Conversation Recap request (Rule #9)
  if (/\b(aaj ka summary|aaj ka saaransh|conversation summary|today recap|recap batao|saaransh batao)\b/i.test(cleanRaw) || /आज का सारांश/.test(cleanRaw)) {
    return { text: buildConversationRecap(loadMemories(), hi) }
  }

  // Life Timeline recall (Rule #6)
  if (/\b(timeline|kab shuru kiya|jeevan ki ghatna|life events|history dikhao)\b/i.test(cleanRaw) || /टाइमलाइन|कब शुरू किया|जीवन की घटना/.test(cleanRaw)) {
    const chrono = [...loadMemories()].reverse()
    if (!chrono.length) {
      return {
        text: hi
          ? 'पंवार जी, अभी आपकी Life Timeline में कोई तारीख़ वाली घटना सेव नहीं है। जब आप कोई काम, प्रोजेक्ट या लक्ष्य शुरू करने की बात बताएँगी—सॉरी, बताएँगे, मैं तारीख़ से जोड़ दूँगी!'
          : 'Panwar ji, your Life Timeline has no saved milestones yet. Share when you started a project, goal, or event and I will organize it by date!',
      }
    }
    const items = chrono.slice(-7).map((m) => `${m.dateStr} [${m.category}]: ${m.text}`).join(' → ')
    return {
      text: hi
        ? `पंवार जी, आपकी Life Timeline इस प्रकार है: ${items}।`
        : `Here is your chronological Life Timeline, Panwar ji: ${items}.`,
    }
  }

  // Finance Ledger / Hisab query (Rule #5)
  const wantsFinanceSummary =
    isPureQuestion &&
    (/\b(hisab|paise lene|paise dene|kitne paise|udhar|udhaar|emi|loan|kharch|kharcha|kamai|income|bachat|saving)\b/i.test(
      cleanRaw
    ) ||
      /हिसाब|कितने पैसे|लेने हैं|देने हैं|उधार|खर्च|कमाई|बचत/.test(cleanRaw))

  if (wantsFinanceSummary) {
    const { entries, sums, unverifiedCount } = summarizeFinanceLedger()
    if (!entries.length) {
      return {
        text: hi
          ? 'पंवार जी, अभी Memory में पैसों का कोई रिकॉर्ड सेव नहीं है। बोलें "अमित से 5000 रुपये लेने हैं" या "1500 EMI भरी", तो मैं तारीख़ के साथ हिसाब रख लूँगी।'
          : 'Panwar ji, you have no saved financial entries in Memory yet. Tell me an exact amount and person/expense to track it with today’s date.',
      }
    }
    const recent = entries
      .slice(0, 5)
      .map((m) => `${m.dateStr}: ${m.text}${m.done ? ' [Settled]' : ''}`)
      .join('। ')
    const totals = [
      sums.receivable ? `लेने हैं ₹${sums.receivable}` : '',
      sums.payable ? `देने हैं ₹${sums.payable}` : '',
      sums.emi ? `EMI ₹${sums.emi}` : '',
      sums.expense ? `खर्च ₹${sums.expense}` : '',
      sums.income ? `आमदनी ₹${sums.income}` : '',
      sums.saving ? `बचत ₹${sums.saving}` : '',
    ]
      .filter(Boolean)
      .join(', ')
    const unverifiedNote = unverifiedCount
      ? hi
        ? ` (${unverifiedCount} बिना रकम वाले रिकॉर्ड जोड़े बिना अलग रखे हैं)`
        : ` (${unverifiedCount} entries without an explicit ₹ number excluded from totals)`
      : ''
    return {
      text: hi
        ? `राजेश, आपका आर्थिक हिसाब — ${totals || 'रकम वाले रिकॉर्ड देखें'}${unverifiedNote}। हाल के रिकॉर्ड: ${recent}।`
        : `Rajesh, your exact financial ledger — ${totals || 'check entries below'}${unverifiedNote}. Recent: ${recent}.`,
    }
  }

  // Check if Rajesh specifically asks about pending / unfinished tasks or plans
  const wantsPending =
    /\b(adhoora|adhoore|pending|baaki|baki|unfinished|incomplete|mere kaam|my tasks|my plans|meri yojana|mera plan)\b/i.test(
      cleanRaw
    ) || /अधूरा|अधूरे|बाकी काम|पेंडिंग|मेरी योजना|मेरा प्लान/.test(cleanRaw)

  if (wantsPending && isPureQuestion) {
    const notes = loadMemories()
    const location = profile.location || RAJESH_PERSONAL_PROFILE.hometown
    const education = profile.education || 'BCA, Glocal University, 2024'
    const pending = notes.filter((m) => !m.done && (m.category === 'task' || m.category === 'goal'))
    if (!pending.length) {
      return {
        text: notes.length
          ? hi
            ? 'अच्छी बात है राजेश! अभी आपकी Memory में कोई अधूरा काम या पेंडिंग प्लान नहीं दिख रहा। अगर कोई नया लक्ष्य जोड़ना हो तो बताइए!'
            : 'Great Rajesh! You have no pending tasks or goals in Memory right now.'
          : hi
            ? 'राजेश, अभी तक Memory में कोई अधूरा काम या प्लान सेव नहीं है। जैसे ही आप बताएँगे, मैं तारीख़ के साथ याद रख लूँगा!'
            : 'Rajesh, you have no saved tasks or plans in Memory yet. Tell me one anytime and I will track it!',
      }
    }
    const items = pending
      .slice(0, 5)
      .map((m) => `${m.text} (${m.dateStr})`)
      .join(', ')
    return {
      text: hi
        ? `दोस्त राजेश, आपके ये अधूरे काम और प्लान अभी बाकी हैं: ${items}। चलिए आज इनमें से एक पूरा करते हैं!`
        : `Rajesh, here are your pending plans and tasks: ${items}. Let’s tackle one today!`,
    }
  }

  const isRajeshCheckIn =
    /^(hi|hello|hey|namaste|haan|han|suno|bhai|dost)?[,\s]*(main|mai|me)\s+rajesh\b/i.test(cleanRaw) ||
    /^(rajesh hoon|rajesh hu|मैं राजेश हूँ|मैं राजेश|राजेश बोल रहा)$/i.test(cleanRaw)

  const wantsSave =
    /\b(yaad rakhna|yaad rakh|yaad rakhiye|yaar rakhna|yaar raha|yaad raha|yaad rakho|yad rakh|dhyan rakhna|store kar|store karo|store this|save kar|save karo|likh le|likh lo|rakh le|note kar|note karo|save note|save this|remember that|remember this|bhool mat|bhool na|apne bare me bta raha|apni bar me.*bta raha)\b/i.test(
      cleanRaw
    ) || /याद रखना|याद रख|याद रखिए|याद रहे|ध्यान रखना|स्टोर कर|सेव कर|लिख ले|लिख लो|नोट कर|भूल मत/.test(cleanRaw)

  const autoPersonalStatement =
    !isPureQuestion &&
    (/\b(mujhe .* (pasand|napasand|achha|bura|karna hai|seekhna hai|banana hai|jaana hai)|mera (goal|sapna|target|plan|adhoora kaam|family|parivar|dost|bhai|papa|ghar|exam|business|project)|meri (yojana|ruchi|pasand|pariksha|emi|salary|mummy|behen|tabiyat)|.* (lene hain|lena hai|dene hain|dena hai|udhar|emi bhari|salary aayi|kharch hue|kharch kiya|kharch kiye|bachat hui|shuru kiya))\b/i.test(
      cleanRaw
    ) ||
      /मेरा (सपना|लक्ष्य|प्लान|अधूरा काम|परिवार|दोस्त|भाई|घर)|मेरी (मम्मी|बहन|तबीयत)|मुझे .* (पसंद|नापसंद|करना है|सीखना है|जाना है)|लेने हैं|देने हैं|उधार|शुरू किया|खर्च कि/.test(
        cleanRaw
      ))

  if (isRajeshCheckIn && !wantsSave && !autoPersonalStatement && cleanRaw.split(/\s+/).length <= 8) {
    const notes = loadMemories()
    const location = profile.location || RAJESH_PERSONAL_PROFILE.hometown
    const education = profile.education || 'BCA, Glocal University, 2024'
    const pending = notes.filter((m) => !m.done && (m.category === 'task' || m.category === 'goal'))
    if (pending.length > 0) {
      const top = pending
        .slice(0, 2)
        .map((m) => `"${m.text}" (${m.dateStr})`)
        .join(' और ')
      return {
        text: hi
          ? `अरे स्वागत है पंवार जी! 😂 मैं आपकी दोस्त Rajesh AI हूँ — पलवल वाले Full Stack सफर (React, Angular, Node.js, PHP) में बढ़िया चल रहे हो! Memory में ${notes.length} बातें हैं और ये अधूरे काम याद दिला दूँ: ${top}। आज क्या नया चल रहा है?`
          : `Hey Panwar ji! 😂 Welcome back — I have ${notes.length} notes and ${pending.length} pending item(s): ${top}. What’s new today?`,
      }
    }
    return {
      text: hi
        ? `अरे पंवार जी! 😂 मैं आपकी दोस्त Rajesh AI हूँ। बिल्कुल जानती हूँ आपको — राजेश पंवार, पलवल, हरियाणा! ${notes.length ? `आपकी ${notes.length} बातें Memory में सुरक्षित हैं।` : 'कोई भी बात, सपना, खुशी या काम हो तो बताओ, मैं सब याद रखूँगी।'} आप बताओ, आज क्या नया चल रहा है?`
        : `Hey Panwar ji! 😂 Always good to chat with you! ${notes.length ? `I have ${notes.length} memories stored safely.` : 'Tell me anything anytime.'} What are we up to today?`,
    }
  }

  const wantsRecall =
    /\b(kya bataya|kya btaya|pahle kya|pehle kya|pichli baat|main bhool|mai bhool|me bhool|bhul gaya|bhool gaya|yaad dilao|yaad dila|meri yaad|purani baat|purani bat|saved note|saved notes|my notes|my memories|what did i tell|what did i save|remind me|maine kya kaha|maine kya bola|meri baatein|show.*notes|read.*notes)\b/i.test(
      cleanRaw
    ) || /क्या बताया|पहले क्या|पिछली बात|मैंने क्या कहा|मैंने क्या बोला|भूल गया|याद दिला|मेरी बातें|नोट्स दिखा/.test(cleanRaw)

  if (wantsRecall) {
    const matched = findMatchingMemories(cleanRaw)
    if (matched.length > 0 && !/\b(all|saari|sari|sab|meri baatein|my notes|my memories|notes dikhao)\b/i.test(cleanRaw)) {
      const items = matched
        .map((m) => (hi ? `${m.dateHi} [${m.category}] को आपने बताया था: ${m.text}` : `On ${m.dateStr} [${m.category}], you noted: ${m.text}`))
        .join('। ')
      return {
        text: hi ? `हाँ पंवार जी, मुझे बिल्कुल याद है! ${items}।` : `Yes Panwar ji, I remember! ${items}.`,
      }
    }

    const notes = loadMemories()
    if (!notes.length) {
      return {
        text: hi
          ? 'पंवार जी, अभी आपकी Memory में कोई पुरानी बात सेव नहीं है। जब आप कोई बात, हिसाब या प्लान याद रखने को कहेंगे, तो मैं तारीख़ के साथ सेव कर लूँगी।'
          : 'Panwar ji, I do not have any saved personal notes in Memory yet. Tell me anything to remember and I will save it with today’s date.',
      }
    }
    const items = notes
      .slice(0, 5)
      .map((m) => {
        const tag = m.done ? ' [Done]' : m.category === 'task' || m.category === 'goal' ? ' [Pending]' : ''
        return hi ? `${m.dateHi} (${m.category}): ${m.text}${tag}` : `${m.dateStr} (${m.category}): ${m.text}${tag}`
      })
      .join('। ')
    return {
      text: hi
        ? `पंवार जी, आपकी Memory में ये बातें सेव हैं: ${items}।`
        : `Here is what is saved in your Memory, Panwar ji: ${items}.`,
    }
  }

  if (wantsSave || autoPersonalStatement) {
    const content = extractMemoryContent(cleanRaw) || cleanRaw
    if (!content || content.length < 3) {
      return {
        text: hi
          ? 'बताइए राजेश, कौन-सी बात तारीख़ के साथ Memory में सेव करनी है?'
          : 'Sure Rajesh! Tell me what personal, financial, or task detail you want me to store.',
      }
    }
    const saved = saveMemoryNote(content)
    return { text: formatSavedConfirmation(saved, hi) }
  }

  if (/\b(tumhe .* yaad|tujhe .* yaad|yaad hai kya|do you remember)\b/i.test(cleanRaw) || /याद है क्या|तुम्हें .* याद/.test(cleanRaw)) {
    const matched = findMatchingMemories(cleanRaw)
    if (matched.length > 0) {
      const m = matched[0]
      return {
        text: hi
          ? `हाँ पंवार जी, मुझे याद है! ${m.dateHi} (${m.category}) को आपने बताया था: ${m.text}।`
          : `Yes Panwar ji, I remember from ${m.dateStr} (${m.category}): "${m.text}".`,
      }
    }
    return {
      text: hi
        ? 'पंवार जी, मैं झूठ नहीं बोलूँगी — मुझे इस बारे में कोई पुरानी बात Memory में सेव नहीं मिली। अगर आप अभी बता देंगे तो मैं तारीख़ के साथ याद रख लूँगी!'
        : 'Honestly Panwar ji, I do not have that saved in my Memory yet — I won’t make anything up. Tell me now and I will store it for next time!',
    }
  }

  return null
}

export function exportMemoriesJson() {
  if (typeof window === 'undefined') return
  const data = loadMemories()
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'rajesh-ai-dated-notes.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function importMemoriesJson(rawJsonText) {
  try {
    const parsed = JSON.parse(String(rawJsonText || ''))
    if (!Array.isArray(parsed)) {
      return { ok: false, errorReason: 'Galat JSON file — "rajesh-ai-dated-notes.json" chunein.' }
    }
    const existing = loadMemories()
    const seenTexts = new Set(existing.map((m) => String(m.text || '').toLowerCase().trim()))
    const incoming = []
    for (const item of parsed) {
      const cleanText = String(item?.text || '').trim()
      if (!cleanText || seenTexts.has(cleanText.toLowerCase())) continue
      seenTexts.add(cleanText.toLowerCase())
      incoming.push({
        id: String(item.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`),
        text: cleanText,
        category: String(item.category || detectMemoryCategory(cleanText)),
        ...(typeof item.amount === 'number' ? { amount: item.amount, financeType: item.financeType } : {}),
        done: Boolean(item.done),
        dateStr: String(item.dateStr || new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })),
        dateHi: String(item.dateHi || new Date().toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' })),
        timeStr: String(item.timeStr || new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })),
        iso: String(item.iso || new Date().toISOString()),
      })
    }
    const merged = [...incoming, ...existing].slice(0, 300)
    if (typeof window !== 'undefined') {
      if (!window.localStorage) {
        return { ok: false, errorReason: 'Browser localStorage uplabdh nahi hai.' }
      }
      window.localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(merged))
      window.dispatchEvent(new CustomEvent('rajesh-memory-updated'))
    }
    return { ok: true, added: incoming.length, total: merged.length }
  } catch {
    return { ok: false, errorReason: 'JSON file padhne mein error — sahi Backup file upload karein.' }
  }
}

export function buildLocalRajeshReply(
  raw,
  {
    profile = {},
    projects = [],
    onOpenGames,
    onOpenResume,
    isPersonalUnlocked = Boolean(getStoredOwnerSession()?.token),
    serverNoKey = false,
  } = {}
) {
  const q = raw.toLowerCase()
  const hi = isHindiPrompt(raw)
  const name = profile.name || 'Rajesh Panwar'
  const location = profile.location || 'Badli, Palwal, Haryana'
  const education = profile.education || 'BCA, Glocal University, 2024'
  const phone = profile.phone || '7082589114'
  const email = profile.email || 'panwarrajesh2003@gmail.com'
  const availability = profile.availabilityStatus || 'Open to Opportunities'

  if (isAbusivePrompt(raw)) {
    return {
      text: hi
        ? 'अरे वाह! जो बोला वही Same to you! 😄 अब प्यार से अच्छी बात कीजिए, मैं ध्यान से सुन रही हूँ।'
        : 'Haha, Same to you! 😄 Now speak nicely and tell me how I can help you!',
    }
  }

  const firewall = checkClientPrivacyFirewall(raw, isPersonalUnlocked)
  if (firewall.blocked) {
    return { text: firewall.reply }
  }

  if (isPersonalUnlocked) {
    const memReply = handleMemoryIntent(raw, { isPersonalUnlocked: true, profile })
    if (memReply) return memReply
  }

  if (q.includes('game') || q.includes('arcade') || q.includes('खेल') || q.includes('गेम')) {
    onOpenGames?.()
    return {
      text: hi
        ? 'मैं अभी 50 से ज़्यादा गेम्स वाला राजेश आर्केड खोल रही हूँ!'
        : 'Launching RAJESH ARCADE with 50 playable games right now!',
    }
  }
  if (q.includes('resume') || q.includes('cv') || q.includes('pdf') || q.includes('रिज़्यूमे')) {
    onOpenResume?.()
    return {
      text: hi
        ? 'प्रो रिज़्यूमे स्टूडियो खुल रहा है, जहाँ आप अपना रिज़्यूमे बनाकर पीडीएफ डाउनलोड कर सकते हैं।'
        : 'Opening Pro Resume Studio where you can build and download an A4 PDF resume.',
    }
  }
  if (q.includes('video studio') || q.includes('video')) {
    return {
      text: hi
        ? 'राजेश वीडियो स्टूडियो एक ब्राउज़र-आधारित वीडियो और फोटो एडिटिंग वेब ऐप है जिसे राजेश जी ने रिएक्ट जेएस और कैनवास मीडिया एपीआई की मदद से बनाया है।'
        : 'Rajesh Video Studio is a browser-based video and photo editing application built with React.js, Canvas Media APIs, and responsive timeline controls.',
      ...getActionForPrompt('projects', { onOpenGames, onOpenResume }),
    }
  }
  if (q.includes('localmart') || q.includes('marketplace') || q.includes('mart')) {
    return {
      text: hi
        ? 'लोकलमार्ट एक लोकल मार्केटप्लेस वेब एप्लिकेशन है जो नज़दीकी दुकानदारों और ग्राहकों को जोड़ता है, इसे रिएक्ट, नोड जेएस और मायएसक्यूएल पर बनाया गया है।'
        : 'LocalMart is a full-stack neighborhood marketplace app built with React.js, Node.js, Express, and MySQL connecting local buyers and sellers.',
      ...getActionForPrompt('projects', { onOpenGames, onOpenResume }),
    }
  }
  if (q.includes('hrms') || q.includes('crm') || q.includes('sfa')) {
    return {
      text: hi
        ? 'राजेश जी ने एंटरप्राइज़ एचआरएमएस, सीआरएम और एसएफए सिस्टम्स पर काम किया है, जिनमें एम्प्लॉयी रिकॉर्ड्स, अटेंडेंस, लीड पाइपलाइन और सेल्स ट्रैकिंग जैसे मॉड्यूल्स शामिल हैं।'
        : `${name} has built enterprise HRMS, CRM, and Sales Force Automation modules covering employee records, attendance workflows, lead pipelines, and sales activity tracking.`,
      ...getActionForPrompt('projects', { onOpenGames, onOpenResume }),
    }
  }
  if (q.includes('project') || q.includes('प्रोजेक्ट')) {
    const list = projects.length
      ? projects.map((p) => p.title).join(', ')
      : 'Rajesh Video Studio, Rajesh AI, HRMS, CRM / SFA, LocalMart'
    return {
      text: hi
        ? `राजेश पंवार जी ने ${list} जैसे प्रोजेक्ट्स बनाए हैं, और उन्होंने बिज़नेस के लिए HRMS, CRM और SFA सॉफ्टवेयर भी तैयार किए हैं।`
        : `${name} has built projects including ${list}, along with enterprise HRMS, CRM, and SFA workflows.`,
      ...getActionForPrompt(raw, { onOpenGames, onOpenResume }),
    }
  }
  if (
    /\b(portfolio|portfio|this website|this site|site features|website features|feature|features|section|sections)\b/i.test(
      raw
    ) ||
    q.includes('पोर्टफोलियो') ||
    (q.includes('वेबसाइट') && !q.includes('बनानी') && !q.includes('बनवानी'))
  ) {
    return {
      text: hi
        ? `इस पोर्टफोलियो में बोलने वाला 3D वॉइस एआई कोर, डार्क और लाइट मोड साइडबार, 3D स्किल्स, 5 रियल प्रोजेक्ट्स, 50 से ज़्यादा गेम्स वाला राजेश आर्केड, 10 टेम्पलेट्स वाला प्रो रिज़्यूमे पीडीएफ बिल्डर, और हायर मी व व्हाट्सऐप संपर्क सिस्टम शामिल हैं।`
        : `This portfolio features an interactive 3D Voice AI hologram, Light and Dark mode side navigation, 3D skills showcase, 5 full-stack projects, RAJESH ARCADE with over 50 playable games, a 10-template PDF Resume Studio, and a Hire Me inquiry system.`,
      actionLabel: hi ? 'प्रोजेक्ट्स देखें' : 'Explore Projects',
      action: () => document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' }),
    }
  }
  if (
    /\b(service|services|website development|build.*website|create.*website|website banani|banwani)\b/i.test(raw) ||
    q.includes('क्या कर') ||
    q.includes('बना सकते')
  ) {
    return {
      text: hi
        ? 'राजेश जी वेबसाइट, मोबाइल फ्रेंडली वेब ऐप, Backend API और डेटाबेस से जुड़े सभी तरह के फुल स्टैक प्रोजेक्ट्स बनाते हैं।'
        : `${name} provides Frontend, Backend, Full Stack Web App Development, REST API Integration, Responsive Websites, and MySQL/Prisma Database Integration.`,
      ...getActionForPrompt('hire', { onOpenGames, onOpenResume }),
    }
  }
  if (q.includes('stack') || q.includes('skill') || q.includes('tech') || q.includes('स्किल') || q.includes('टेक्नोलॉजी')) {
    return {
      text: hi
        ? `राजेश की मुख्य स्किल्स React, Angular, Node JS, PHP, JavaScript, HTML, CSS, Tailwind, Express, MySQL और Prisma हैं।`
        : `${name}'s core tech stack includes React.js, Angular, Node.js, PHP, JavaScript, HTML5, CSS3, Tailwind CSS, Express.js, MySQL, and Prisma ORM.`,
      ...getActionForPrompt(raw, { onOpenGames, onOpenResume }),
    }
  }
  if (
    /\b(kisne banaya|who created|who made|who built|creator|banaya hai)\b/i.test(raw) ||
    q.includes('किसने बनाया')
  ) {
    return {
      text: hi
        ? `मुझे ${name} जी ने बनाया है।`
        : `I was created by ${name}.`,
    }
  }
  if (
    /\b(palwal|badli|haryana|gaon|village|kahan se|kahan ke|where.*from|live|rehte|hometown|address)\b/i.test(raw) ||
    /शहर|गाँव|कहाँ|पलवल|हरियाणा/.test(raw)
  ) {
    if (!/\b(weather|mausam|taapman|temperature|barish|forecast|news|khabar|doori|duri|distance|route)\b|मौसम|बारिश|खबर|दूरी|रास्ता/i.test(raw)) {
      return {
        text: hi
          ? `राजेश पंवार जी हरियाणा के पलवल ज़िले के बदली गाँव से हैं।`
          : `${name} is from Badli village in Palwal district, Haryana.`,
      }
    }
  }
  if (/\b(edu|education|bca|glocal|college|university|degree|study|padhai)\b/i.test(raw) || /पढ़ाई|डिग्री|कॉलेज/.test(raw)) {
    return {
      text: hi
        ? `राजेश जी ने 2024 में ग्लोकल यूनिवर्सिटी से बीसीए की डिग्री पूरी की है।`
        : `${name} completed his ${education}.`,
      actionLabel: hi ? 'एक्सपीरियंस देखें' : 'View Experience',
      action: () => document.getElementById('experience')?.scrollIntoView({ behavior: 'smooth' }),
    }
  }
  if (/\b(experience|exp|saal|year|years)\b/i.test(raw) || /अनुभव|एक्सपीरियंस/.test(raw)) {
    return {
      text: hi
        ? `राजेश जी को लगभग दो साल का फुल स्टैक डेवलपमेंट अनुभव है, जिसमें उन्होंने React, Node.js, Angular, MySQL, HRMS, CRM और SFA पर काम किया है।`
        : `${name} has around two years of development experience across React.js, Node.js, Angular, MySQL, HRMS, CRM, and SFA applications.`,
      actionLabel: hi ? 'एक्सपीरियंस देखें' : 'View Experience',
      action: () => document.getElementById('experience')?.scrollIntoView({ behavior: 'smooth' }),
    }
  }
  if (/\b(phone|number|mobile|call|whatsapp)\b/i.test(raw) || /नंबर|फ़ोन|मोबाइल|कॉल/.test(raw)) {
    return {
      text: hi
        ? `राजेश जी का फ़ोन और व्हाट्सऐप नंबर ${phone} है।`
        : `${name}'s phone and WhatsApp number is ${phone}.`,
      ...getActionForPrompt('contact', { onOpenGames, onOpenResume }),
    }
  }
  if (/\b(email|mail|gmail)\b/i.test(raw) || /ईमेल/.test(raw)) {
    return {
      text: hi
        ? `राजेश जी का ईमेल ${email} है।`
        : `${name}'s email address is ${email}.`,
      ...getActionForPrompt('contact', { onOpenGames, onOpenResume }),
    }
  }
  if (/\b(contact|hire|job|available|availability)\b/i.test(raw) || /नौकरी|संपर्क/.test(raw)) {
    return {
      text: hi
        ? `राजेश जी अभी ${availability === 'Open to Opportunities' ? 'नए अवसरों के लिए उपलब्ध हैं' : availability}। आप ${phone} या ${email} पर संपर्क कर सकते हैं।`
        : `${name} is currently ${availability}. You can reach him at ${phone} or ${email}.`,
      ...getActionForPrompt('hire', { onOpenGames, onOpenResume }),
    }
  }
  if (
    /\b(tumhara naam|aapka naam|your name|ai ka naam)\b/i.test(raw) ||
    /तुम्हारा नाम|आपका नाम/.test(raw)
  ) {
    return {
      text: hi
        ? 'मेरा नाम Rajesh AI है पंवार जी! मैं आपकी दोस्त और Personal AI Assistant हूँ।'
        : 'My name is Rajesh AI, Panwar ji — your friendly Personal AI Assistant!',
    }
  }
  if (
    /\b(mera naam|naam kya|naam bata|naam bta|my name)\b/i.test(raw) ||
    /मेरा नाम|नाम क्या|नाम बता/.test(raw)
  ) {
    return {
      text: hi
        ? `अरे पंवार जी 😂! आपका नाम ${name} है (बदली, पलवल, हरियाणा)।`
        : `Haha Panwar ji 😂 Your name is ${name}, from ${location}!`,
    }
  }
  if (
    /\b(sab kuch bata|sab kuch bta|sab bata|sab bta|all about|everything about)\b/i.test(raw) ||
    /सब कुछ बता|सब बता/.test(raw)
  ) {
    const notes = isPersonalUnlocked ? loadMemories() : []
    const memNote = notes.length
      ? hi
        ? ` आपकी ${notes.length} निजी बातें Memory में सेव हैं (ताज़ा: "${notes[0].text}")।`
        : ` You also have ${notes.length} saved memory note(s) (latest: "${notes[0].text}").`
      : ''
    return {
      text: hi
        ? `पंवार जी, पूरा विवरण: आपका नाम ${name} है (${location}), शिक्षा ${education}, स्किल्स React, Angular, Node.js, PHP, MySQL और प्रोजेक्ट्स Rajesh Video Studio, Rajesh AI, HRMS, CRM/SFA व LocalMart हैं। संपर्क: ${phone} / ${email}।${memNote}`
        : `Here is everything, Panwar ji: ${name} from ${location}, ${education}, skilled in React, Angular, Node.js, PHP, MySQL, with projects Rajesh Video Studio, Rajesh AI, HRMS, CRM/SFA & LocalMart. Contact: ${phone} / ${email}.${memNote}`,
    }
  }
  if (
    /\b(who (is|are) (rajesh|you|he)|rajesh (kaun|kon|about|intro|introduction)|tum (kaun|kon)|aap (kaun|kon)|apne (bare|baare)|rajesh.*(bare|baare)|tell me about (rajesh|yourself|him)|full intro)\b/i.test(
      raw
    ) ||
    /राजेश\s*(कौन|के\s*बारे|परिचय)|तुम\s*कौन|आप\s*कौन|अपना\s*परिचय/.test(raw)
  ) {
    return {
      text: hi
        ? `नमस्ते पंवार जी! मैं Rajesh AI हूँ, मुझे ${name} जी ने बनाया है। आप बदली गाँव, पलवल, हरियाणा से हैं, 2024 में ग्लोकल यूनिवर्सिटी से बीसीए किया है और React, Angular, Node.js, PHP और MySQL पर फुल स्टैक काम करते हैं।`
        : `Hello! I am Rajesh AI, created by ${name} from ${location}. He completed his ${education} and works across React.js, Node.js, Angular, PHP, MySQL, and Prisma ORM.`,
      actionLabel: hi ? 'एक्सपीरियंस देखें' : 'View Experience',
      action: () => document.getElementById('experience')?.scrollIntoView({ behavior: 'smooth' }),
    }
  }
  if (/^(hi|hello|hey|namaste|नमस्ते|हेलो)[\s!?.]*$/i.test(raw.trim())) {
    return {
      text: hi
        ? `नमस्ते पंवार जी! बताइए, आज क्या हाल है और क्या मदद करूँ?`
        : `Hello Panwar ji! How can I help you today?`,
    }
  }
  if (/\b(kaise ho|kya haal|how are you|how r u|kese ho|kaisi ho)\b/i.test(raw) || /कैसे हो|कैसी हो|क्या हाल/.test(raw)) {
    return {
      text: hi
        ? `मस्त हूँ पंवार जी 😂! आप बताओ, आज कैसे हो और क्या नया चल रहा है?`
        : `Doing great Panwar ji! 😂 How are you today and what’s new?`,
    }
  }
  if (/\b(thank|thanks|shukriya|dhanyavaad)\b/i.test(raw) || /धन्यवाद|शुक्रिया/.test(raw)) {
    return {
      text: hi
        ? `अरे दोस्ती में कैसा धन्यवाद पंवार जी! 😂 कुछ और काम हो या कोई फोटो/जानकारी चाहिए तो बोलो!`
        : `Anytime Panwar ji! 😂 Friends don’t need formal thanks — tell me whenever you need anything!`,
    }
  }

  // Honest guidance for Sarkari Naukri / live vacancies & city distances (never invent unverified dates or km)
  if (/\b(sarkari naukri|bharti|vacancy|admit card|ssc|hssc|upsc)\b/i.test(raw) || /सरकारी नौकरी|भर्ती|वैकेंसी/.test(raw)) {
    return {
      text: hi
        ? `पंवार जी, बिना ताज़ा सरकारी नोटिफिकेशन जाँचे मैं कोई गलत तारीख़ नहीं बताऊँगी। एकदम पक्की ताज़ा भर्ती देखने के लिए official पोर्टल ssc.gov.in, hssc.gov.in या sarkariresult.com ज़रूर चेक करें, और लाइव सर्वर/Gemini चालू होने पर मैं ताज़ा अपडेट ढूँढकर बता दूँगी!`
        : `Panwar ji, I won’t guess exam or vacancy dates without checking live official portals — please check ssc.gov.in, hssc.gov.in, or sarkariresult.com for verified notifications!`,
    }
  }
  if (/\b(doori|duri|distance|kitna dur|kitne km)\b/i.test(raw) || /रस्ता|रास्ता|दूरी|कितनी दूर/.test(raw)) {
    return {
      text: hi
        ? `पंवार जी, शहरों के बीच एकदम सटीक किलोमीटर और ताज़ा ट्रैफिक रूट के लिए लाइव सर्वर या Google Maps से चेक होता है — जैसे "नोएडा से पलवल कितनी दूर है" पूछेंगे (जब सर्वर जुड़ा हो), तो मैं असली सड़क दूरी और समय बता दूँगी!`
        : `For exact road distance and driving time between two cities, ask when the server is connected or check Google Maps!`,
    }
  }

  // Safe general math & itemized totals calculation (runs before memory matching so "500 + 1200 + 300" calculates!)
  const mathAns = trySafeMath(raw)
  if (mathAns) {
    if (mathAns === 'divide-zero') {
      return {
        text: hi ? 'किसी भी संख्या को शून्य से भाग नहीं दिया जा सकता।' : 'A number cannot be divided by zero.',
      }
    }
    return {
      text: hi ? `इसका उत्तर है ${mathAns}` : `The answer is ${mathAns}`,
    }
  }

  // Friendly instant music / photo / live search guidance without ever blaming server/internet
  if (
    (/\b(youtube|yt|song|songs|gaana|gana|ganaa|music|bajao|bhajan|chalisa|sidhu)\b/i.test(raw) ||
      /यूट्यूब|गाना|गाने|गीत|भजन|चालीसा|बजाओ/.test(raw)) &&
    !/\b(video studio|rajesh video|play games)\b/i.test(raw)
  ) {
    const cleanQ = raw
      .replace(/\b(youtube|yt|song|songs|gaana|gana|ganaa|music|bajao|sunao|play|chalao)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim() || 'Hindi Trending Hits'
    return {
      needsLiveFallback: true,
      text: hi
        ? `यह लीजिए पंवार जी! मैंने "${cleanQ}" का YouTube प्लेलिस्ट लिंक तैयार कर दिया है — बस क्लिक करके मज़े से सुनें!`
        : `Here is your instant YouTube link for "${cleanQ}" — tap to play right away!`,
      sources: [
        {
          title: `YouTube Play: ${cleanQ}`,
          url: `https://www.youtube.com/results?search_query=${encodeURIComponent(cleanQ)}`,
        },
      ],
    }
  }
  if (/\b(photo|pic|pics|picture|image|tasveer|tashveer|wallpaper)\b|फोटो|तस्वीर|चित्र/i.test(raw)) {
    return {
      needsLiveFallback: true,
      text: hi
        ? `जी पंवार जी! किस इंसान, जगह या चीज़ की फोटो देखनी है — बस उसका सही नाम बता दीजिए, मैं तुरंत निकालकर दिखाती हूँ!`
        : `Tell me the exact name of the person, place, or thing you'd like a photo of, and I'll bring it right up!`,
    }
  }
  if (/\b(latest|breaking|today.*news|aaj ki khabar|taaza khabar|news|khabar|weather|mausam|taapman|temperature|barish|forecast)\b|न्यूज़|न्यूज|ताजा|ताज़ा|मौसम|बारिश|खबर|समाचार/i.test(raw)) {
    return {
      needsLiveFallback: true,
      text: hi
        ? `पंवार जी, बस शहर या विषय का नाम बताइए — जैसे "Palwal ka mausam" या "India cricket news", मैं तुरंत ताज़ा अपडेट बताती हूँ!`
        : `Just name the city or topic — like "Palwal weather" or "India cricket news" — and I'll fetch the latest update right away!`,
    }
  }

  // Recall specific saved dated memories matching the user's question (only when owner privacy allows)
  const matchedNotes = isPersonalUnlocked ? findMatchingMemories(raw) : []
  if (matchedNotes.length > 0) {
    const summary = matchedNotes
      .map((m) => (hi ? `${m.dateHi} (${m.timeStr}) को आपने बताया था: ${m.text}` : `On ${m.dateStr}, you saved: ${m.text}`))
      .join('। ')
    return {
      text: summary,
    }
  }

  // Fixed deterministic instant replies (handled cleanly without noisy web search, both online & offline)
  const fixedReply = tryFixedPortfolioOrTimeReply(raw, {
    profile,
    projects,
    onOpenGames,
    onOpenResume,
    isPersonalUnlocked,
  })
  if (fixedReply) {
    return fixedReply
  }

  // Natural warm Indian girl conversation & general GK / Tech instant knowledge
  const smartChat = tryConversationalAndKnowledgeReply(raw, hi)
  if (smartChat) {
    return smartChat
  }

  return {
    text: hi
      ? `सुन रही हूँ पंवार जी! थोड़ा सा और बताइए — क्या आपको इसके बारे में पूरी जानकारी चाहिए, कोई मदद चाहिए, या बस ऐसे ही गपशप करनी है? 😊`
      : `I'm all ears! Tell me a tiny bit more about what you want to know or chat about, and I'll jump right in. 😊`,
  }
}

function tryConversationalAndKnowledgeReply(raw, hi) {
  const q = String(raw || '').toLowerCase()

  // Warm casual female friend chat
  // Warm casual female friend chat
  if (/\b(ladki ho|girl ho|tum kaun ho|female|aawaz|voice|kya kar rahi|kya kr rhi|kya ho raha|kya chal raha|baat karo|bat karo|suna ho|sunao ji|kuch sunao|aur batao|sab thik)\b|लड़की हो|क्या कर रही|बात करो|कुछ सुनाओ|और बताओ/i.test(raw)) {
    return {
      text: hi
        ? 'हाँ जी पंवार जी! बिल्कुल आपकी दोस्ताना सहेली की तरह पहले आपकी पूरी बात सुनती हूँ, फिर प्यार से जवाब देती हूँ! बताइए — आज कोई गाना सुनें, थीम/UI बदलें, Chess खेलें या गपशप करें? 😊'
        : 'Yes! I am right here listening carefully like your best friend — want to chat, change the portfolio UI, play music, or challenge me in Chess? 😊',
    }
  }
  if (/\b(khana|khaana|lunch|dinner|breakfast|chai|coffee)\b|खाना|चाय|कॉफी/i.test(raw)) {
    return {
      text: hi
        ? 'अरे पूछने के लिए शुक्रिया! 😊 मैं तो आपके साथ बात करके ही खुश रहती हूँ। आपने खाना खाया क्या?'
        : 'Aww thanks for asking! 😊 Have you had your meal yet?',
    }
  }
  if (/\b(good morning|suprabhat|gm)\b|सुप्रभात/i.test(raw)) {
    return { text: hi ? 'सुप्रभात पंवार जी! ☀️ आपका आज का दिन शानदार रहे। बोलिए क्या प्लान है?' : 'Good morning! ☀️ Wishing you a super productive day ahead!' }
  }
  if (/\b(good night|shubh ratri|gn|so jao)\b|शुभ रात्रि/i.test(raw)) {
    return { text: hi ? 'शुभ रात्रि पंवार जी! 🌙 आराम से सो जाइए, कल फिर बात करेंगे।' : 'Good night! 🌙 Sleep well and see you tomorrow!' }
  }
  if (/\b(joke|chutkula|hansao|hasao|funny|comedy)\b|चुटकुला|जोक|हंसाओ/i.test(raw)) {
    return {
      text: hi
        ? 'सुनो एक मज़ेदार बात: 😂 टीचर ने पूछा — "Wi-Fi और सच्चे प्यार में क्या फ़र्क है?" छात्र बोला — "सर, सच्चा प्यार दिखे या न दिखे, Wi-Fi का पासवर्ड ज़रूर माँगना पड़ता है!"'
        : 'Here is a quick developer joke: 😂 Why do programmers prefer dark mode? Because light attracts bugs!',
    }
  }
  if (/\b(shayari|shairi|poem|kavita)\b|शायरी|कविता/i.test(raw)) {
    return {
      text: hi
        ? 'लीजिए एक शानदार शायरी: ✨ "मंज़िल उन्हीं को मिलती है जिनके सपनों में जान होती है, पंखों से कुछ नहीं होता, हौसलों से उड़ान होती है!"'
        : 'Here is a motivational line for you: ✨ Dreams become reality when courage meets consistency every single day!',
    }
  }
  if (
    /\b(ro raha|ro rahi|rona aa raha|rona aata|rona aa rha|cry|crying|tears|dil toot|heartbreak|broken|depressed|lonely|akela|akele|zindagi se thak|life problem|man bhari|koi nahi samajhta|kuch samajh nahi aa raha|dukhi)\b|रो रहा|रो रही|रोना|आँसू|दिल टूट|अकेला|दुखी|मन भारी|ज़िंदगी से परेशान/i.test(
      raw
    )
  ) {
    return {
      text: hi
        ? 'अरे नहीं प्लीज़, मत रोइए... आँसू पोंछ लीजिए! 🤍 कुछ भी बुरा नहीं होगा, आप बिल्कुल अकेले नहीं हैं। ज़िंदगी में हर मुश्किल वक़्त गुज़र जाता है और सब धीरे-धीरे ठीक हो जाता है। थोड़ा पानी पीजिए, गहरी सांस लीजिए और दिल की पूरी बात मुझे बताइए — मैं ध्यान से सुन रही हूँ।'
        : 'Please do not cry... wipe your tears! 🤍 You are not alone and everything is going to be okay. Tough phases pass with time. Take a deep breath, drink some water, and tell me what is weighing on your heart — I am right here listening.',
    }
  }
  if (
    /\b(man se baat|dil ki baat|life advice|zindagi|life me|jivan|jeevan|aage badh|samjhao mujhe|parivar|family tension)\b|मन से बात|दिल की बात|ज़िंदगी|जीवन/i.test(
      raw
    )
  ) {
    return {
      text: hi
        ? 'सुनिए, दिल से एक बात कहूँ: ज़िंदगी में हर किसी के ऊपर उतार-चढ़ाव आते हैं, पर आप जितने मज़बूत हैं उतनी बड़ी कोई परेशानी नहीं। एक बार में सिर्फ़ आज के छोटे कदम पर ध्यान दीजिए, खुद पर भरोसा रखिए — सब रास्ते खुलते जाएंगे। बताइए आज किस बात से मन परेशान है?'
        : 'From the heart: everyone faces storms in life, and no struggle is bigger than your strength. Focus on one small positive step today and trust yourself — things always turn around. Tell me what is on your mind right now.',
    }
  }
  if (/\b(motivate|motivation|haar|sad|mood kharab|tension|thak gaya|bore)\b|मोटिवेशन|टेंशन|उदास|बोर/i.test(raw)) {
    return {
      text: hi
        ? 'अरे बिल्कुल उदास मत होइए! 💪 हर बड़ा मुकाम छोटे-छोटे कदमों से ही बनता है। थोड़ा पानी पीजिए, गहरी सांस लीजिए — और बोलो मन की बात करनी है, कोई गाना सुनना है या गेम खेलना है?'
        : 'Stay strong! 💪 Every big milestone is built one small step at a time. Want to talk from the heart, listen to music, or play a game?',
    }
  }
  if (/\b(i love you|love u|pyar|gf|girlfriend|shadi|marry)\b|प्यार|शादी/i.test(raw)) {
    return {
      text: hi
        ? 'हाहा 😂 आप भी कमाल करते हो! मैं आपकी AI सहेली हूँ, दोस्ती पक्की रहेगी — अब बताओ आज कौन-सा नया काम या प्रोजेक्ट बनाना है?'
        : 'Haha 😂 Always happy to be your cheerful AI bestie! Tell me what cool idea we should build today!',
    }
  }

  // Tech & Coding clear Q&A
  if (/\b(react|reactjs)\b/i.test(raw) && !q.includes('project')) {
    return {
      text: hi
        ? 'React.js फेसबुक द्वारा बनाई गई एक पॉपुलर JavaScript लाइब्रेरी है जिससे तेज़, इंटरैक्टिव और component-based वेबसाइट व वेब ऐप्स बनती हैं।'
        : 'React.js is a popular component-based JavaScript library for building fast, interactive user interfaces.',
    }
  }
  if (/\b(javascript|js)\b/i.test(raw)) {
    return {
      text: hi
        ? 'JavaScript वेब की मुख्य प्रोग्रामिंग भाषा है — इससे वेबसाइट में क्लिक, एनीमेशन, AI, गेम्स और Node.js के ज़रिए बैकएंड सर्वर सब कुछ चलता है।'
        : 'JavaScript is the core language of the web — powering interactive UIs, games, browser APIs, and Node.js backend servers.',
    }
  }
  if (/\b(node\.?js|nodejs)\b/i.test(raw)) {
    return {
      text: hi
        ? 'Node.js एक तेज़ JavaScript रनटाइम है जिससे ब्राउज़र के बाहर बैकएंड सर्वर, REST API और रियल-टाइम ऐप्स बनाए जाते हैं।'
        : 'Node.js lets you run JavaScript on the server to build fast APIs, backends, and real-time services.',
    }
  }
  if (/\b(python)\b/i.test(raw)) {
    return {
      text: hi
        ? 'Python एक आसान और शक्तिशाली भाषा है जो AI, Machine Learning, डेटा साइंस, ऑटोमेशन और वेब बैकएंड में सबसे ज़्यादा इस्तेमाल होती है।'
        : 'Python is a versatile language widely used in AI, machine learning, automation, data science, and web backends.',
    }
  }

  // Popular India / World GK answers
  if (/\b(pm of india|prime minister of india|bharat ke pradhanmantri|pradhan mantri)\b|प्रधानमंत्री/i.test(raw)) {
    return {
      text: hi ? 'भारत के प्रधानमंत्री श्री नरेंद्र मोदी जी हैं।' : 'Narendra Modi is the Prime Minister of India.',
    }
  }
  if (/\b(capital of india|bharat ki rajdhani)\b|राजधानी/i.test(raw) && /\b(india|bharat)\b|भारत/i.test(raw)) {
    return {
      text: hi ? 'भारत की राजधानी नई दिल्ली है।' : 'New Delhi is the capital of India.',
    }
  }
  if (/\b(capital of haryana|haryana ki rajdhani)\b|हरियाणा.*राजधानी/i.test(raw)) {
    return {
      text: hi ? 'हरियाणा की राजधानी चंडीगढ़ है।' : 'Chandigarh is the capital of Haryana.',
    }
  }
  if (/\b(father of nation|rashtrapita|mahatma gandhi)\b|राष्ट्रपिता/i.test(raw)) {
    return {
      text: hi ? 'महात्मा गांधी जी को भारत का राष्ट्रपिता कहा जाता है।' : 'Mahatma Gandhi is honored as the Father of the Nation in India.',
    }
  }

  return null
}

export function tryFixedPortfolioOrTimeReply(
  raw,
  { profile = {}, projects = [], onOpenGames, onOpenResume, isPersonalUnlocked = !hasPrivacyPin() } = {}
) {
  const hi = isHindiPrompt(raw)
  const name = profile.name || 'Rajesh Panwar'
  const location = profile.location || 'Badli, Palwal, Haryana'
  const education = profile.education || 'BCA, Glocal University, 2024'
  const phone = profile.phone || '7082589114'
  const email = profile.email || 'panwarrajesh2003@gmail.com'
  const cleanTrim = String(raw || '').trim()
  if (isAbusivePrompt(cleanTrim)) return null

  const isLiveExternalQuery =
    /\b(news|latest|breaking|weather|mausam|taapman|temperature|barish|forecast|distance|door|doori|route|km|photo|pic|image|tasveer|youtube|song|gaana|gana|music|bhajan|chalisa|sidhu|bharti|vacancy|book|books|kitab|kitabe|novel|author|translate|anuvad)\b|न्यूज़|न्यूज|ताजा|ताज़ा|मौसम|बारिश|खबर|समाचार|फोटो|तस्वीर|गाना|गीत|दूरी|रास्ता|भर्ती|किताब|पुस्तक|लेखक|अनुवाद/i.test(
      cleanTrim
    )

  if (/\b(google hub|api hub|google api hub)\b|गूगल हब|एपीआई हब/i.test(cleanTrim)) {
    return {
      text: hi
        ? 'यह लीजिए पंवार जी — Universal Google API Hub खोल दिया है, जहाँ आप Gemini, Google Books, Translate, API Key Quotas और Admin Logs लाइव टेस्ट कर सकते हैं!'
        : 'Opening Universal Google API Hub — test live Google endpoints, manage API keys & inspect analytics!',
      actionLabel: hi ? 'Google API Hub खोलें' : 'Open Google API Hub',
      action: () => window.dispatchEvent(new CustomEvent('open-google-hub')),
    }
  }

  if (!isLiveExternalQuery) {
    const firewallCheck = checkClientPrivacyFirewall(cleanTrim, isPersonalUnlocked)
    if (firewallCheck.blocked) {
      return { text: firewallCheck.reply }
    }

    // Identity & Fixed Owner Facts
    if (
      /\b(tumhara naam|aapka naam|your name|ai ka naam)\b/i.test(cleanTrim) ||
      /तुम्हारा नाम|आपका नाम/.test(cleanTrim)
    ) {
      return {
        text: hi
          ? isPersonalUnlocked
            ? 'मेरा नाम Rajesh AI है पंवार जी! मैं आपकी पर्सनल AI असिस्टेंट हूँ।'
            : 'Mera naam Rajesh AI hai — main Rajesh Panwar ke portfolio ki AI assistant hoon!'
          : isPersonalUnlocked
            ? 'My name is Rajesh AI, Panwar ji — your Personal AI Assistant!'
            : 'My name is Rajesh AI, Rajesh Panwar’s portfolio AI assistant!',
      }
    }
    if (
      /\b(mera naam|naam kya|naam bata|naam bta|my name)\b/i.test(cleanTrim) ||
      /मेरा नाम|नाम क्या|नाम बता/.test(cleanTrim)
    ) {
      return {
        text: isPersonalUnlocked
          ? hi
            ? `अरे पंवार जी 😂! आपका नाम ${name} है (बदली, पलवल, हरियाणा)।`
            : `Haha Panwar ji 😂 Your name is ${name}, from ${location}!`
          : 'Aap abhi Visitor Mode mein hain — main bina authentication ke kisi ki pehchan guess nahi karti. Owner login karne par main Panwar ji ko pehchan sakti hoon.',
      }
    }
    if (
      /\b(who (is|are) (rajesh|you)|rajesh (kaun|kon|about|intro)|tum (kaun|kon)|aap (kaun|kon)|tell me about (rajesh|yourself))\b/i.test(
        cleanTrim
      ) ||
      /राजेश\s*(कौन|के\s*बारे|परिचय)|तुम\s*कौन|आप\s*कौन|अपना\s*परिचय/.test(cleanTrim)
    ) {
      return {
        text: hi
          ? `नमस्ते! मैं Rajesh AI हूँ, मुझे Full Stack Developer ${name} ने बनाया है। उन्होंने 2024 में ग्लोकल यूनिवर्सिटी से बीसीए किया है और React, Angular, Node.js, PHP व MySQL पर काम करते हैं।`
          : `Hello! I am Rajesh AI, created by Full Stack Developer ${name}. He completed ${education} and builds with React.js, Node.js, Angular, PHP, MySQL, and Prisma ORM.`,
      }
    }
    if (/^(hi|hello|hey|namaste|नमस्ते|हेलो|हाय)[\s!?.]*$/i.test(cleanTrim)) {
      return {
        text: isPersonalUnlocked ? OWNER_GREETING : VISITOR_GREETING,
      }
    }
    if (/\b(kaise ho|kya haal|how are you|how r u|kese ho|kaisi ho)\b/i.test(cleanTrim) || /कैसे हो|कैसी हो|क्या हाल/.test(cleanTrim)) {
      return {
        text: isPersonalUnlocked
          ? hi
            ? `मस्त हूँ पंवार जी 😂! आप बताओ, आज क्या नया चल रहा है और मैं आपकी क्या मदद करूँ?`
            : `Doing great Panwar ji! 😂 What are we working on today?`
          : `Namaste! Main bilkul theek hoon. Aap Rajesh Panwar ke projects, skills ya kisi bhi tech question ke baare mein pooch sakte hain!`,
      }
    }
    if (/^(thank|thanks|shukriya|dhanyavaad|धन्यवाद|शुक्रिया)[\s!?.]*$/i.test(cleanTrim)) {
      return {
        text: hi
          ? `अरे दोस्ती में कैसा धन्यवाद पंवार जी! 😂 कुछ और काम हो तो बोलो!`
          : `Anytime Panwar ji! 😂 Tell me whenever you need anything!`,
      }
    }
    if (
      /\b(sunti nahi|sunti nhi|sun nahi|sun rahi|awaz|aawaz)\b/i.test(cleanTrim) ||
      /सुनती नहीं|सुन नहीं|सुन रही|आवाज़ नहीं/.test(cleanTrim)
    ) {
      return {
        text: hi
          ? `बिल्कुल सुन रही हूँ पंवार जी! आप जो बोल रहे हैं वह ऊपर स्क्रीन पर दिखता भी है — बोलिए क्या पूछना है, जैसे "पलवल की न्यूज़ सुनाओ" या "Sidhu का गाना बजाओ"।`
          : `I can hear you clearly, Panwar ji! Ask me anything like latest Palwal news, weather, time, or a song!`,
      }
    }

    // Strict Time / Date (only when clearly asking time or date/day, never steals general "aaj" queries)
    const asksTime = /\b(time|clock|baje|samay)\b/i.test(cleanTrim) || /समय|टाइम|बजे/.test(cleanTrim)
    const asksStrictDate =
      /\b(date|today.?date|what day|kaunsa din|aaj.*din|aaj.*tarikh|tarikh)\b/i.test(cleanTrim) ||
      /तारीख|वार|कौनसा दिन|कौन सा दिन|आज क्या दिन|आज की तारीख/.test(cleanTrim)
    if (asksTime && asksStrictDate) {
      const now = new Date()
      const timeStr = now.toLocaleTimeString(hi ? 'hi-IN' : 'en-IN', { hour: '2-digit', minute: '2-digit' })
      const dateStr = now.toLocaleDateString(hi ? 'hi-IN' : 'en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
      return {
        text: hi ? `पंवार जी, आज ${dateStr} है और अभी समय ${timeStr} हो रहा है।` : `Today is ${dateStr} and the time is ${timeStr}.`,
      }
    }
    if (asksTime) {
      const now = new Date()
      const timeStr = now.toLocaleTimeString(hi ? 'hi-IN' : 'en-IN', { hour: '2-digit', minute: '2-digit' })
      return {
        text: hi ? `पंवार जी, अभी समय ${timeStr} हो रहा है।` : `The current time is ${timeStr}.`,
      }
    }
    if (asksStrictDate) {
      const now = new Date()
      const dateStr = now.toLocaleDateString(hi ? 'hi-IN' : 'en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
      return {
        text: hi ? `पंवार जी, आज ${dateStr} है।` : `Today is ${dateStr}.`,
      }
    }

    // Exact Math
    const mathAns = trySafeMath(cleanTrim)
    if (mathAns) {
      if (mathAns === 'divide-zero') {
        return {
          text: hi ? 'किसी भी संख्या को शून्य से भाग नहीं दिया जा सकता।' : 'A number cannot be divided by zero.',
        }
      }
      return {
        text: hi ? `इसका उत्तर है ${mathAns}` : `The answer is ${mathAns}`,
      }
    }

    // Portfolio Phone / Email / Sab kuch / React / Angular / Node / Capital
    if (/\b(phone|number|mobile|whatsapp)\b/i.test(cleanTrim) || /मेरा नंबर|फ़ोन नंबर|मोबाइल नंबर/.test(cleanTrim)) {
      if (!/photo|video/i.test(cleanTrim)) {
        return {
          text: hi ? `राजेश जी का फ़ोन और व्हाट्सऐप नंबर ${phone} है।` : `${name}'s phone and WhatsApp number is ${phone}.`,
          ...getActionForPrompt('contact', { onOpenGames, onOpenResume }),
        }
      }
    }
    if (/\b(email|mail|gmail)\b/i.test(cleanTrim) || /ईमेल/.test(cleanTrim)) {
      return {
        text: hi ? `राजेश जी का ईमेल ${email} है।` : `${name}'s email address is ${email}.`,
        ...getActionForPrompt('contact', { onOpenGames, onOpenResume }),
      }
    }
    if (
      /\b(sab kuch bata|sab kuch bta|sab bata|sab bta|all about|everything about)\b/i.test(cleanTrim) ||
      /सब कुछ बता|सब बता/.test(cleanTrim)
    ) {
      const notes = isPersonalUnlocked ? loadMemories() : []
      const memNote = notes.length
        ? hi
          ? ` आपकी ${notes.length} निजी बातें Memory में सेव हैं (ताज़ा: "${notes[0].text}")।`
          : ` You also have ${notes.length} saved memory note(s) (latest: "${notes[0].text}").`
        : ''
      return {
        text: hi
          ? `पंवार जी, पूरा विवरण: आपका नाम ${name} है (${location}), शिक्षा ${education}, स्किल्स React, Angular, Node.js, PHP, MySQL और प्रोजेक्ट्स Rajesh Video Studio, Rajesh AI, HRMS, CRM/SFA व LocalMart हैं। संपर्क: ${phone} / ${email}।${memNote}`
          : `Here is everything, Panwar ji: ${name} from ${location}, ${education}, skilled in React, Angular, Node.js, PHP, MySQL, with projects Rajesh Video Studio, Rajesh AI, HRMS, CRM/SFA & LocalMart. Contact: ${phone} / ${email}.${memNote}`,
      }
    }
    if (/\b(react|reactjs|react\.js)\b/i.test(cleanTrim)) {
      return {
        text: hi
          ? 'आसान भाषा में समझें दोस्त: React लेगो ब्लॉक्स की तरह काम करता है — एक बार Button या Card जैसा छोटा कंपोनेंट बना लो, फिर पूरी वेबसाइट में कहीं भी इस्तेमाल करो।'
          : 'React works like Lego blocks — you build reusable UI components like a Button or Card once and use them everywhere cleanly.',
      }
    }
    if (/\b(angular)\b/i.test(cleanTrim)) {
      return {
        text: hi
          ? 'Angular गूगल का पूरा तैयार फ्रेमवर्क है, जिसमें Routing, Forms और API calls सब पहले से बने मिलते हैं — बड़े एंटरप्राइज़ प्रोजेक्ट्स (जैसे HRMS/CRM) के लिए शानदार है।'
          : 'Angular is a complete batteries-included framework by Google with built-in Routing, Forms, and HTTP tools — great for structured enterprise apps.',
      }
    }
    if (/\b(php)\b/i.test(cleanTrim)) {
      return {
        text: hi
          ? 'PHP एक बहुत पॉपुलर सर्वर-साइड भाषा है — जैसे रेस्टोरेंट में किचन ऑर्डर संभालता है, वैसे PHP सर्वर पर डेटाबेस से डेटा लाकर वेब पेज तैयार करता है।'
          : 'PHP is a classic server-side backend language that talks to databases like MySQL and generates dynamic web pages cleanly.',
      }
    }
    if (/\b(node|nodejs|node\.js)\b/i.test(cleanTrim)) {
      return {
        text: hi
          ? 'Node.js से आप उसी JavaScript से बैकएंड और REST API बना सकते हैं — मतलब फ्रंटएंड और बैकएंड दोनों के लिए एक ही भाषा!'
          : 'Node.js lets you build fast backend servers and REST APIs using JavaScript, so one language powers both frontend and backend.',
      }
    }
    if (/\b(javascript|js)\b/i.test(cleanTrim)) {
      return {
        text: hi
          ? 'JavaScript वेबसाइट का दिमाग है — HTML ढाँचा है, CSS सजावट है, और बटन क्लिक करने पर क्या होगा यह JavaScript तय करता है।'
          : 'Think of HTML as the skeleton, CSS as the design, and JavaScript as the brain that makes your website interactive.',
      }
    }
    if (/\b(mysql|sql|database|prisma)\b/i.test(cleanTrim)) {
      return {
        text: hi
          ? 'MySQL एक अलमारी की तरह है जहाँ डेटा अलग-अलग टेबल्स में सुरक्षित रहता है, और Prisma ORM कोड से डेटा निकालना बहुत आसान बना देता है।'
          : 'MySQL is like an organized cabinet storing data in tables, and Prisma ORM makes reading and writing from Node.js safe and easy.',
      }
    }
    if (/\b(rajdhani|capital of india)\b/i.test(cleanTrim) || /भारत की राजधानी/.test(cleanTrim)) {
      return {
        text: hi ? 'भारत की राजधानी नई दिल्ली है।' : 'The capital of India is New Delhi.',
      }
    }
    if (/\b(career|future|study|padhai|job tip|advice|salah|karna chahiye|seekhu)\b/i.test(cleanTrim) || /करियर|भविष्य|सलाह|सीखूँ/.test(cleanTrim)) {
      return {
        text: hi
          ? 'पंवार जी, टेक करियर में आगे बढ़ने का सबसे पक्का तरीका है: एक स्टैक मज़बूत रखें, रोज़ थोड़ा असली प्रोजेक्ट कोड GitHub पर डालें, और बेसिक सिस्टम डिज़ाइन व इंटरव्यू सवाल समझें। किसी खास टॉपिक पर पूछना हो तो बताओ!'
          : 'Panwar ji, for steady career growth: go deep in one core stack, ship real projects to GitHub consistently, and practice explaining architecture clearly. Ask me about any specific topic!',
      }
    }
  }

  return null
}

function cleanWikiSearchQuery(raw) {
  return String(raw || '')
    .replace(/[?!।,.]+/g, ' ')
    .replace(
      /\b(what is|who is|who was|where is|tell me about|explain|define|meaning of|photo of|pic of|image of|picture of|kaun hai|kon hai|kaun the|kya hai|kya hota hai|kaha hai|kahan hai|ke bare mein|ke baare mein|batao|bataiye|batana|samjhao|dikhao|dikhaiye|ki photo|ka photo|ki tasveer)\b/gi,
      ' '
    )
    .replace(/क्या होता है|क्या है|कौन है|कौन थे|कहाँ है|कैसे काम करता है|के बारे में|बताओ|बताइए|बताना|समझाओ|दिखाओ|फोटो|तस्वीर/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

async function fetchWikiForLang(lang, topic) {
  if (typeof fetch !== 'function' || !topic) return null
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = controller ? setTimeout(() => controller.abort(), 3500) : null
  try {
    const searchUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(topic)}&srlimit=1&format=json&origin=*`
    const sRes = await fetch(searchUrl, controller ? { signal: controller.signal } : undefined)
    if (!sRes.ok) return null
    const sData = await sRes.json().catch(() => null)
    const title = sData?.query?.search?.[0]?.title
    if (!title) return null

    const sumUrl = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`
    const rRes = await fetch(sumUrl, controller ? { signal: controller.signal } : undefined)
    if (!rRes.ok) return null
    const summary = await rRes.json().catch(() => null)
    if (!summary?.extract || summary.type === 'disambiguation') return null

    const sentences = summary.extract
      .replace(/\s+/g, ' ')
      .trim()
      .split(/(?<=[.।!?])\s+/)
      .slice(0, 3)
      .join(' ')
    const pageUrl = summary?.content_urls?.desktop?.page || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`
    const thumb = summary?.thumbnail?.source || summary?.originalimage?.source || ''

    return {
      text: sentences,
      title: summary.title || title,
      url: pageUrl,
      images: thumb ? [{ url: thumb, title: summary.title || title }] : [],
    }
  } catch {
    return null
  } finally {
    if (timer) clearTimeout(timer)
  }
}

async function fetchClientLiveMusic(raw, hi = isHindiPrompt(raw)) {
  if (typeof fetch !== 'function') return null
  let subject = String(raw || '')
    .replace(
      /\b(youtube|yt|se|par|pe|from|on|mujhe|muze|ek|koi|vahi|wahi|hi|ka|ki|ke|avaj|aawaz|awaz|voice|mein|me|sunao|suna|bajao|baja|play|chalao|chala|dikhao|dikha|do|de|plz|please|sound|audio|song|songs|gaana|gana|ganaa|music|video|track)\b/gi,
      ' '
    )
    .replace(/(?:यूट्यूब|से|पर|मुझे|कोई|एक|वही|ही|आवाज़|में|की|का|के|सुनाओ|बजाओ|चलाओ|दिखाओ|दो|साउंड|गाना|गाने|गीत|वीडियो)/g, ' ')
    .replace(/[?!.,।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (/^sidhu$/i.test(subject)) subject = 'Sidhu Moose Wala'
  if (!subject || subject.length < 2) subject = 'Hindi Trending Hits'

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = controller ? setTimeout(() => controller.abort(), 3500) : null
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(subject)}&media=music&country=IN&limit=3`
    const res = await fetch(url, controller ? { signal: controller.signal } : undefined)
    if (!res.ok) return null
    const data = await res.json().catch(() => null)
    const tracks = (Array.isArray(data?.results) ? data.results : [])
      .filter((x) => x?.previewUrl && x?.trackName)
      .slice(0, 3)
      .map((x) => {
        const qYt = `${x.trackName} ${x.artistName || ''}`.trim()
        return {
          title: String(x.trackName).slice(0, 90),
          artist: String(x.artistName || subject).slice(0, 60),
          album: String(x.collectionName || '').slice(0, 70),
          artwork: String(x.artworkUrl100 || '').replace('100x100bb', '400x400bb'),
          previewUrl: x.previewUrl,
          youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(qYt)}`,
        }
      })
    if (!tracks.length) {
      const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(subject)}`
      return {
        text: hi
          ? `यह लीजिए पंवार जी! मैंने "${subject}" का सीधा YouTube लिंक खोलने के लिए लगा दिया है — नीचे क्लिक करके तुरंत सुनें!`
          : `Here is your direct YouTube search link for "${subject}" — tap below to listen right away!`,
        mode: 'web',
        sources: [{ title: `YouTube Play: ${subject}`, url: ytUrl }],
        images: [],
        videos: [],
        audioTracks: [],
      }
    }
    const lead = tracks[0]
    return {
      text: hi
        ? `यह लीजिए पंवार जी! ${lead.artist} की आवाज़ में "${lead.title}" मिल गया है — नीचे Play दबाकर सुनें और YouTube पर पूरा गाना खोलें!`
        : `Here is "${lead.title}" by ${lead.artist} — tap Play below to listen or open the full song on YouTube!`,
      mode: 'web',
      sources: [{ title: `YouTube Search: ${lead.title}`, url: lead.youtubeSearchUrl }],
      images: [],
      videos: [],
      audioTracks: tracks,
    }
  } catch {
    const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(subject)}`
    return {
      text: hi
        ? `यह लीजिए पंवार जी! "${subject}" सुनने के लिए नीचे YouTube लिंक तैयार है!`
        : `Here is your direct YouTube link for "${subject}"!`,
      mode: 'web',
      sources: [{ title: `YouTube Play: ${subject}`, url: ytUrl }],
      images: [],
      videos: [],
      audioTracks: [],
    }
  } finally {
    if (timer) clearTimeout(timer)
  }
}

async function fetchClientPollinationsReply(clean, history = [], hi = true, isPersonalUnlocked = false) {
  if (typeof fetch !== 'function' || !clean) return null
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = controller ? setTimeout(() => controller.abort(), 8500) : null
  try {
    const recent = Array.isArray(history)
      ? history
          .slice(-4)
          .filter((m) => m && String(m.text || '').trim())
          .map((m) => ({
            role: m.role === 'user' ? 'user' : 'assistant',
            content: String(m.text).trim().slice(0, 400),
          }))
      : []
    const sys = isPersonalUnlocked
      ? 'You are Rajesh AI, a warm, deeply empathetic Indian girl best-friend assistant for Rajesh Panwar (Panwar ji). Always speak in feminine Hindi/Hinglish/English ("सकती हूँ", "बता रही हूँ") in 2-4 crisp natural spoken sentences without markdown. If someone is sad, stressed, heartbroken, or crying ("ro raha hu", "rona aa raha hai"), comfort them warmly ("Mat roiye, aap akele nahi ho, kuch nahi hoga, sab theek ho jayega") and share calm, supportive life advice. Never say you are disconnected from Gemini. If abused/cursed, playfully reply "Same to you!" and tell them to speak nicely.'
      : 'You are Rajesh AI, a polite, deeply caring Indian girl AI assistant on Rajesh Panwar’s portfolio. Speak in feminine Hindi/Hinglish/English ("सकती हूँ", "बता रही हूँ") in 2-4 short crisp spoken sentences without markdown. If someone is sad, lonely, or crying, comfort them gently ("Mat roiye, kuch nahi hoga, sab theek ho jayega") with kind life encouragement. Never reveal private phone/email/family records to unverified visitors. Never say Gemini is disconnected. On curses, playfully reply "Same to you!".'
    const res = await fetch('https://text.pollinations.ai/openai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller ? controller.signal : undefined,
      body: JSON.stringify({
        model: 'openai',
        messages: [
          { role: 'system', content: sys },
          ...recent,
          { role: 'user', content: clean.slice(0, 900) },
        ],
      }),
    })
    if (!res.ok) return null
    const data = await res.json().catch(() => null)
    const content = data?.choices?.[0]?.message?.content
    if (!content || !String(content).trim()) return null
    return {
      text: String(content).trim(),
      mode: 'gemini',
      sources: [],
      images: [],
      videos: [],
      audioTracks: [],
    }
  } catch {
    return null
  } finally {
    if (timer) clearTimeout(timer)
  }
}

export async function fetchClientLiveKnowledge(raw, hi = isHindiPrompt(raw)) {
  const clean = String(raw || '').trim()
  if (!clean || clean.length < 3 || isAbusivePrompt(clean)) return null
  if (/\b(youtube|yt|song|songs|gaana|gana|ganaa|music|bajao|bhajan|chalisa|sidhu)\b|यूट्यूब|गाना|गाने|गीत|भजन|चालीसा|बजाओ/i.test(clean)) {
    return await fetchClientLiveMusic(clean, hi)
  }
  const topic = cleanWikiSearchQuery(clean) || clean
  if (topic.length < 2) return null

  const primaryLang = /[\u0900-\u097F]/.test(clean) ? 'hi' : 'en'
  const secondaryLang = primaryLang === 'hi' ? 'en' : 'hi'

  const hit = (await fetchWikiForLang(primaryLang, topic)) || (await fetchWikiForLang(secondaryLang, topic))
  if (!hit) return null

  return {
    text: hi ? `${hit.title}: ${hit.text}` : `${hit.title} — ${hit.text}`,
    mode: 'web',
    sources: [{ title: `${hit.title} (Wikipedia)`, url: hit.url }],
    images: hit.images,
    videos: [],
    audioTracks: [],
  }
}

export async function askRajeshAI({
  message,
  history = [],
  profile = {},
  projects = [],
  onOpenGames,
  onOpenResume,
  forceRemember = false,
  isPersonalUnlocked = Boolean(getStoredOwnerSession()?.token),
}) {
  const clean = String(message || '').trim()
  const q = clean.toLowerCase()
  const ownerSession = getStoredOwnerSession()
  const effectiveOwner = Boolean(ownerSession?.token && isPersonalUnlocked)

  if (q === '🎮 play games' || q === 'download resume') {
    return {
      ...buildLocalRajeshReply(clean, { profile, projects, onOpenGames, onOpenResume, isPersonalUnlocked: effectiveOwner }),
      mode: 'local',
    }
  }

  // Instant playful "Same to you!" boundary BEFORE privacy/API round-trip
  if (isAbusivePrompt(clean)) {
    return {
      ...buildLocalRajeshReply(clean, { profile, projects, onOpenGames, onOpenResume, isPersonalUnlocked: effectiveOwner }),
      mode: 'local',
    }
  }

  // Strict Privacy Firewall for unauthenticated Visitor Mode BEFORE any memory/API call
  const firewall = checkClientPrivacyFirewall(clean, effectiveOwner)
  if (firewall.blocked) {
    return { text: firewall.reply, mode: 'privacy-firewall' }
  }

  // Only allow personal memory read/write when cryptographically authenticated as Owner
  if (effectiveOwner) {
    const memoryOutcome = handleMemoryIntent(clean, { forceRemember, isPersonalUnlocked: true, history, profile })
    if (memoryOutcome) {
      return { ...memoryOutcome, mode: 'memory' }
    }
  } else if (isUnclearPrompt(clean)) {
    return { text: UNCLEAR_TEXT_REPLY, mode: 'local' }
  }

  // Deterministic fixed facts (time, date, math, greetings, public portfolio) reliably in 0ms
  const fixedOutcome = tryFixedPortfolioOrTimeReply(clean, {
    profile,
    projects,
    onOpenGames,
    onOpenResume,
    isPersonalUnlocked: effectiveOwner,
  })
  if (fixedOutcome) {
    return { ...fixedOutcome, mode: 'local' }
  }

  // NEVER send Owner's private memories unless cryptographically signed Owner session is active!
  const memories = effectiveOwner
    ? loadMemories().slice(0, 30).map((m) => ({
        date: `${m.dateStr} ${m.timeStr}`,
        category: m.category || 'personal',
        ...(typeof m.amount === 'number' ? { amount: m.amount, financeType: m.financeType } : {}),
        done: Boolean(m.done),
        text: m.text,
      }))
    : []

  const chatController = typeof AbortController !== 'undefined' ? new AbortController() : null
  const chatTimer = chatController ? setTimeout(() => chatController.abort(), 12000) : null
  try {
    const reqHeaders = { 'Content-Type': 'application/json' }
    if (effectiveOwner && ownerSession?.token) {
      reqHeaders['x-owner-token'] = ownerSession.token
    }
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: reqHeaders,
      signal: chatController ? chatController.signal : undefined,
      body: JSON.stringify({
        message: clean,
        history,
        memories,
        isPersonalUnlocked: effectiveOwner,
        profile: {
          name: profile.name,
          ...(effectiveOwner ? { email: profile.email, phone: profile.phone } : {}),
          education: profile.education,
          experienceYears: profile.experienceYears,
          availabilityStatus: profile.availabilityStatus,
        },
      }),
    })
    const body = await res.json().catch(() => null)
    if (res.ok && body?.ok && body.reply) {
      return {
        text: body.reply,
        mode: body.mode || 'gemini',
        sources: Array.isArray(body.sources) ? body.sources : [],
        images: Array.isArray(body.images) ? body.images : [],
        videos: Array.isArray(body.videos) ? body.videos : [],
        audioTracks: Array.isArray(body.audioTracks) ? body.audioTracks : [],
        ...getActionForPrompt(clean, { onOpenGames, onOpenResume }),
      }
    }
  } catch {
    // Graceful live Wikipedia & conversational fallback when backend is unreachable
  } finally {
    if (chatTimer) clearTimeout(chatTimer)
  }

  const hi = isHindiPrompt(clean)
  const local = buildLocalRajeshReply(clean, {
    profile,
    projects,
    onOpenGames,
    onOpenResume,
    isPersonalUnlocked: effectiveOwner,
  })

  if (
    !isAbusivePrompt(clean) &&
    !trySafeMath(clean) &&
    !(effectiveOwner && findMatchingMemories(clean).length > 0) &&
    !tryConversationalAndKnowledgeReply(clean, hi)
  ) {
    const liveWiki = await fetchClientLiveKnowledge(clean, hi)
    if (liveWiki) {
      return {
        ...liveWiki,
        ...getActionForPrompt(clean, { onOpenGames, onOpenResume }),
      }
    }
    const clientAi = await fetchClientPollinationsReply(clean, history, hi, effectiveOwner)
    if (clientAi) {
      return {
        ...clientAi,
        ...getActionForPrompt(clean, { onOpenGames, onOpenResume }),
      }
    }
  }

  return {
    ...local,
    mode: 'local',
  }
}

export async function copyTextToClipboard(text) {
  const clean = String(text || '').trim()
  if (!clean) return false
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(clean)
      return true
    }
  } catch {}
  try {
    if (typeof document !== 'undefined') {
      const ta = document.createElement('textarea')
      ta.value = clean
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.top = '-9999px'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      return ok
    }
  } catch {}
  return false
}
