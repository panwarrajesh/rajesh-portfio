/**
 * Shared Voice + AI Chat utilities for Hero Talking Core and RajeshAIWidget.
 * Uses Google Gemini backend (/api/ai/chat) when configured, with natural local fallback.
 * Zero database required.
 */

export const VOICE_INTRO_STORAGE_KEY = 'rp-rajesh-voice-intro-v1'
export const MEMORY_STORAGE_KEY = 'rp-rajesh-personal-memories-v1'
export const CHAT_HISTORY_STORAGE_KEY = 'rp-rajesh-chat-history-v1'
export const PRIVACY_PIN_STORAGE_KEY = 'rp-rajesh-privacy-pin-v1'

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
    .replace(/[*_`#>-]/g, ' ')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function isHindiPrompt(text) {
  const raw = String(text || '')
  if (/[\u0900-\u097F]/.test(raw)) return true
  return /\b(kaun|kon|kya|kaise|kaisa|kahan|kab|batao|btao|bata|bolo|bolna|bol|bhai|yaar|dost|mera|meri|mere|naam|kaam|chahiye|chaiye|sakta|sakte|skta|karo|karna|baare|bare|hindi|hinglish|namaste|shukriya|dhanyavaad|hai|hoon|hu|hain|ho|tha|thi|the|batana|btana|samjhao|samjha|karta|karte|karti|milga|milega|gaon|palwal|haryana|badli|kisne|banaya|yaad|rakhna|bhool|bhul|maine|tujhe|tumhe|mujhe|baat|kal|aaj|subah|shaam|baje|sapna|lakshya|yojana|adhoora|adhoore|pasand|napasand|madad|seekh|padhai|example|matlab|galat|sahi)\b/i.test(
    raw
  )
}

const FEMALE_VOICE_HINTS = [
  'female', 'neerja', 'swara', 'heera', 'kalpana', 'priya', 'kavya',
  'lekha', 'veena', 'zira', 'jenny', 'aria', 'samantha', 'susan',
  'hazel', 'libby', 'sonia', 'natasha', 'salli', 'joanna', 'amy', 'emma',
]

const MALE_VOICE_HINTS = [
  'male', 'man', 'madhur', 'prabhat', 'hemant', 'ravi', 'rishi',
  'arjun', 'kabir', 'rohit', 'david', 'mark', 'guy', 'daniel',
  'ryan', 'brian', 'andrew', 'christopher', 'eric', 'george', 'alex',
  'fred', 'aaron', 'matthew', 'joey', 'justin',
]

function isLabeledMale(voice) {
  const n = (voice?.name || '').toLowerCase()
  return MALE_VOICE_HINTS.some((w) => n.includes(w)) && !n.includes('female')
}

export function pickBestVoice(voices, text) {
  if (!voices?.length) return null
  const wantsHindi = /[\u0900-\u097F]/.test(text)

  const hiVoices = voices.filter((v) => (v.lang || '').toLowerCase().startsWith('hi'))
  const enVoices = voices.filter((v) => (v.lang || '').toLowerCase().startsWith('en'))

  if (wantsHindi) {
    // Strictly select from Hindi (hi-IN) voices first so English voices never swallow Devanagari
    if (hiVoices.length > 0) {
      return [...hiVoices].sort((a, b) => {
        const score = (v) => {
          const lang = (v.lang || '').toLowerCase()
          const name = (v.name || '').toLowerCase()
          let s = lang === 'hi-in' ? 100 : 60
          if (MALE_VOICE_HINTS.some((w) => name.includes(w))) s += 200
          if (FEMALE_VOICE_HINTS.some((w) => name.includes(w))) s -= 120
          if (name.includes('google') || name.includes('natural') || name.includes('neural')) s += 40
          return s
        }
        return score(b) - score(a)
      })[0]
    }
    // No hi-IN voice installed on system: fall back to Indian English voice (used with Hinglish transliteration)
    const inEn = enVoices.filter((v) => (v.lang || '').toLowerCase() === 'en-in')
    const pool = inEn.length ? inEn : enVoices.length ? enVoices : voices
    return [...pool].sort((a, b) => (isLabeledMale(b) ? 1 : 0) - (isLabeledMale(a) ? 1 : 0))[0] || null
  }

  // English output: strictly prioritize Indian English (en-IN) first, then male preference within pool
  const pool = enVoices.length ? enVoices : voices
  return [...pool].sort((a, b) => {
    const score = (v) => {
      const lang = (v.lang || '').toLowerCase()
      const name = (v.name || '').toLowerCase()
      let s = 0
      if (lang === 'en-in') s += 300
      else if (lang === 'en-gb' || lang === 'en-us' || lang.startsWith('en')) s += 120
      if (MALE_VOICE_HINTS.some((w) => name.includes(w))) s += 160
      if (FEMALE_VOICE_HINTS.some((w) => name.includes(w))) s -= 140
      if (name.includes('natural') || name.includes('google') || name.includes('neural')) s += 25
      return s
    }
    return score(b) - score(a)
  })[0] || null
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

function splitSpeechChunks(text, maxLen = 140) {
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
  onStop?.()
}

export function speakRajeshText(rawText, { onStart, onEnd } = {}) {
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
    synth.resume?.()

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
      utter.rate = 0.94
      utter.pitch = chosen && isLabeledMale(chosen) ? 0.95 : 0.88

      let settled = false
      const advance = () => {
        if (settled) return
        settled = true
        setTimeout(speakNext, 40)
      }
      utter.onend = advance
      utter.onerror = advance
      synth.resume?.()
      synth.speak(utter)
    }

    speakNext()
  }

  // Wait 60ms after speechSynthesis.cancel() so Chrome never silently drops sequential turns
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
  }, 60)
}

export function getSavedRealVoiceUrl() {
  if (typeof window === 'undefined') return ''
  try {
    return window.localStorage.getItem(VOICE_INTRO_STORAGE_KEY) || ''
  } catch {
    return ''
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
  return /\b(bc|mc|bkl|madarchod|behenchod|bhosdike|chutiya|chutiye|gandu|harami|kamina|kamine|kutta|kutte|saale|sala|ullu|fuck|fucking|shit|bitch|asshole|bastard|idiot|stupid)\b|गाली|मादरचोद|बहनचोद|भोसड़ी|चूतिया|हरामी|कमीना|कुत्ता/i.test(
    String(text || '')
  )
}

function trySafeMath(text) {
  const m = String(text || '').match(/(-?\d+(?:\.\d+)?)\s*([+\-*/x×÷])\s*(-?\d+(?:\.\d+)?)/i)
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

export function loadChatHistory() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(CHAT_HISTORY_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveChatHistory(msgs) {
  if (typeof window === 'undefined') return { ok: false, errorReason: 'Browser storage unavailable' }
  try {
    const serializable = (Array.isArray(msgs) ? msgs : [])
      .slice(-16)
      .filter((m) => m && m.text)
      .map((m) => ({ role: m.role === 'user' ? 'user' : 'bot', text: String(m.text) }))
    window.localStorage.setItem(CHAT_HISTORY_STORAGE_KEY, JSON.stringify(serializable))
    return { ok: true }
  } catch (err) {
    return { ok: false, errorReason: err?.message || 'Storage full' }
  }
}

export function clearChatHistory() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(CHAT_HISTORY_STORAGE_KEY)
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
  if (/\b(emi|installment|kist|किस्त)\b/i.test(s)) financeType = 'emi'
  else if (/\b(lena|lene|udhar diya|udhaar diya|bakaya|लेना|लेने)\b/i.test(s)) financeType = 'receivable'
  else if (/\b(dena|dene|udhar liya|udhaar liya|loan|karz|देना|देने|कर्ज़)\b/i.test(s)) financeType = 'payable'
  else if (/\b(mil gaye|wapas mile|received|मिल गए)\b/i.test(s)) financeType = 'received'
  else if (/\b(de diye|chukaya|bhara|paid|दे दिए|चुकाया)\b/i.test(s)) financeType = 'paid'
  else if (/\b(salary|kamai|income|aayi|कमाई|आमदनी|सैलरी)\b/i.test(s)) financeType = 'income'
  else if (/\b(bachat|saving|saved|बचत)\b/i.test(s)) financeType = 'saving'
  else if (/\b(kharch|kharcha|expense|spent|खर्च)\b/i.test(s)) financeType = 'expense'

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
  const updated = loadMemories().filter((m) => m.id !== id)
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(updated))
      window.dispatchEvent(new CustomEvent('rajesh-memory-updated'))
    } catch {}
  }
  return updated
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
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))

  if (!rawTokens.length) return []

  const scored = notes
    .map((m) => {
      const hay = `${m.text} ${m.dateStr} ${m.dateHi}`.toLowerCase()
      let hits = 0
      for (const tok of rawTokens) {
        if (hay.includes(tok)) hits += 1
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

function formatSavedConfirmation(saved, hi, existingNotes = loadMemories()) {
  if (!saved?.ok) {
    const failedText = saved?.attemptedText ? `"${saved.attemptedText}"` : 'यह बात'
    return hi
      ? `राजेश, मैं झूठ नहीं बोलूँगा — यह बात Memory में सेव नहीं हो पाई: ${failedText}। कारण: ${saved?.errorReason || 'Storage उपलब्ध नहीं है'}।`
      : `Rajesh, I will not falsely claim it saved — "${saved?.attemptedText || 'this note'}" could not be stored. Reason: ${saved?.errorReason || 'Storage unavailable'}.`
  }

  if (saved.alreadySaved) {
    return hi
      ? `राजेश, मैंने समझा: "${saved.text}"। यह पहले से ही ${saved.dateHi} की Memory (${saved.category}) में सुरक्षित है।`
      : `Rajesh, I understood: "${saved.text}". This is already stored in your Memory from ${saved.dateStr}.`
  }

  const conflictLine = saved.previousConflict
    ? hi
      ? ` तुलना: पहले (${saved.previousConflict.dateHi}) आपने कहा था "${saved.previousConflict.text}" — नया रिकॉर्ड जोड़कर अपडेट कर दिया है।`
      : ` Comparison: earlier (${saved.previousConflict.dateStr}) you said "${saved.previousConflict.text}" — updated with your latest info.`
    : ''

  const missingAmountLine =
    saved.category === 'finance' && saved.amount == null
      ? hi
        ? ' (जानकारी अधूरी लगी: कृपया सही रकम ₹ में बता दें ताकि बिना अंदाज़ के पक्का हिसाब जुड़ सके!)'
        : ' (Incomplete detail: please tell me the exact ₹ amount so your ledger stays accurate without guessing!)'
      : ''

  const capLine = saved.capReached
    ? hi
      ? ' ध्यान दें: Browser Memory की 300 नोट्स की सीमा पूरी हो गई है — कृपया Backup डाउनलोड करें।'
      : ' Note: Browser Memory reached its 300-note limit — please download a JSON backup.'
    : ''

  const pending = existingNotes.filter((m) => !m.done && (m.category === 'task' || m.category === 'goal')).slice(0, 1)
  const pendingHint = pending.length ? pending[0].text : 'कोई नहीं'

  return hi
    ? `राजेश, मैंने समझा (${saved.category}): "${saved.text}" — और इसे आज ${saved.dateHi} (${saved.timeStr}) की Memory में सेव कर लिया है।${conflictLine}${missingAmountLine}${capLine}\nसारांश: नई बात सेव हुई | ज़रूरी (${saved.category}) | अधूरा काम: ${pendingHint} | भविष्य के लिए याद रखा गया।`
    : `Rajesh, understood (${saved.category}): "${saved.text}" — saved to Memory on ${saved.dateStr} (${saved.timeStr}).${conflictLine}${missingAmountLine}${capLine}`
}

export function handleMemoryIntent(raw, { forceRemember = false, isPersonalUnlocked = !hasPrivacyPin() } = {}) {
  const hi = isHindiPrompt(raw)
  const cleanRaw = String(raw || '').trim()

  const isPrivateCommand =
    forceRemember ||
    /\b(main|mai|me)\s+rajesh\b|\brajesh\s+(hoon|hu)\b|मैं राजेश/i.test(cleanRaw) ||
    /\b(hisab|udhar|udhaar|emi|loan|paise lene|paise dene|kamai|kharch|bachat|timeline|adhoore kaam|pending|mera plan|meri yojana|kya bataya|meri baatein|my notes|my memories|summary|saaransh|recap|yaad rakhna|store kar|save kar|likh le|note kar|remember that)\b|याद रखना|हिसाब|उधार|अधूरा|सारांश|टाइमलाइन/i.test(
      cleanRaw
    )

  if (hasPrivacyPin() && !isPersonalUnlocked && isPrivateCommand) {
    return {
      text: hi
        ? 'राजेश, आपकी निजी Memory लॉक (PIN से सुरक्षित) है ताकि कोई दूसरा व्यक्ति आपकी व्यक्तिगत या आर्थिक बातें न देख सके। कृपया ऊपर Bookmark आइकन में PIN डालकर अनलॉक करें।'
        : 'Rajesh, your Personal Memory is locked with a Privacy PIN to protect your private & financial records. Please unlock it in the Bookmark drawer first.',
    }
  }

  if (forceRemember) {
    const content = extractMemoryContent(cleanRaw) || cleanRaw
    if (content.length >= 2) {
      const saved = saveMemoryNote(content)
      return { text: formatSavedConfirmation(saved, hi) }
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
          ? 'राजेश, अभी आपकी Life Timeline में कोई तारीख़ वाली घटना सेव नहीं है। जब आप कोई काम, प्रोजेक्ट या लक्ष्य शुरू करने की बात बताएँगे, मैं तारीख़ से जोड़ दूँगा!'
          : 'Rajesh, your Life Timeline has no saved milestones yet. Share when you started a project, goal, or event and I will organize it by date!',
      }
    }
    const items = chrono.slice(-7).map((m) => `${m.dateStr} [${m.category}]: ${m.text}`).join(' → ')
    return {
      text: hi
        ? `राजेश, आपकी Life Timeline इस प्रकार है: ${items}।`
        : `Here is your chronological Life Timeline, Rajesh: ${items}.`,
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
          ? 'राजेश, अभी Memory में पैसों का कोई रिकॉर्ड सेव नहीं है (मैं बिना सबूत कोई रकम नहीं जोड़ता)। बोलें "अमित से 5000 रुपये लेने हैं" या "1500 EMI भरी", तो मैं तारीख़ के साथ हिसाब रख लूँगा।'
          : 'Rajesh, you have no saved financial entries in Memory yet. Tell me an exact amount and person/expense to track it with today’s date.',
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
    /^(rajesh hoon|rajesh hu|मैं राजेश हूँ|मैं राजेश|राजेश बोल रहा)/.test(cleanRaw)

  const wantsSave =
    /\b(yaad rakhna|yaad rakh|yaar rakhna|yaar raha|yaad rakho|store kar|store karo|store this|save kar|save karo|likh le|likh lo|rakh le|note kar|note karo|save note|save this|remember that|remember this|bhool mat|bhool na|apne bare me bta raha|apni bar me.*bta raha)\b/i.test(
      cleanRaw
    ) || /याद रखना|याद रख|स्टोर कर|सेव कर|लिख ले|नोट कर|भूल मत/.test(cleanRaw)

  const autoPersonalStatement =
    !isPureQuestion &&
    (/\b(mujhe .* (pasand|napasand|achha|bura|karna hai|seekhna hai|banana hai)|mera (goal|sapna|target|plan|adhoora kaam|family|parivar|dost|exam|business|project)|meri (yojana|ruchi|pasand|pariksha|emi|salary)|.* (lene hain|lena hai|dene hain|dena hai|udhar|emi bhari|salary aayi|kharch hue|bachat hui|shuru kiya))\b/i.test(
      cleanRaw
    ) ||
      /मेरा (सपना|लक्ष्य|प्लान|अधूरा काम|परिवार|दोस्त)|मुझे .* (पसंद|नापसंद|करना है|सीखना है)|लेने हैं|देने हैं|उधार|शुरू किया/.test(
        cleanRaw
      ))

  if (isRajeshCheckIn && !wantsSave && !autoPersonalStatement && cleanRaw.split(/\s+/).length <= 8) {
    const notes = loadMemories()
    const pending = notes.filter((m) => !m.done && (m.category === 'task' || m.category === 'goal'))
    if (pending.length > 0) {
      const top = pending
        .slice(0, 2)
        .map((m) => `"${m.text}" (${m.dateStr})`)
        .join(' और ')
      return {
        text: hi
          ? `अरे स्वागत है मेरे दोस्त राजेश! पलवल वाले अपने Full Stack सफर (React, Angular, Node.js, PHP) में आप बढ़िया कर रहे हो। आपकी Memory में ${notes.length} बातें सुरक्षित हैं और ये अधूरे काम बाकी हैं: ${top}। बताइए आज किस चीज़ पर बात करनी है?`
          : `Welcome back, my friend Rajesh! You have ${notes.length} saved Memory entries and ${pending.length} pending item(s): ${top}. How can I help you today?`,
      }
    }
    return {
      text: hi
        ? `नमस्ते मेरे दोस्त राजेश! बिल्कुल मैं आपको जानता हूँ — राजेश पंवार, पलवल, हरियाणा (React, Angular, Node.js, PHP)। ${notes.length ? `आपकी ${notes.length} जीवन की बातें Memory में सुरक्षित हैं।` : 'आप जब भी कोई परिवार, करियर, पैसे का हिसाब या लक्ष्य बताएँगे, मैं Memory में सेव रखूँगा।'} बताइए आज क्या नया है?`
        : `Hey Rajesh! Good to see you again. ${notes.length ? `I have ${notes.length} saved notes in your Personal Memory.` : 'Share any life update, finance record, or plan anytime!'} How can I help today?`,
    }
  }

  const wantsRecall =
    /\b(kya bataya|kya btaya|main bhool|mai bhool|me bhool|bhul gaya|bhool gaya|yaad dilao|yaad dila|meri yaad|purani baat|purani bat|saved note|saved notes|my notes|my memories|what did i tell|what did i save|remind me|maine kya kaha|meri baatein|show.*notes|read.*notes)\b/i.test(
      cleanRaw
    ) || /क्या बताया|भूल गया|याद दिला|मेरी बातें|नोट्स दिखा/.test(cleanRaw)

  if (wantsRecall) {
    const matched = findMatchingMemories(cleanRaw)
    if (matched.length > 0 && !/\b(all|saari|sari|sab|meri baatein|my notes|my memories|notes dikhao)\b/i.test(cleanRaw)) {
      const items = matched
        .map((m) => (hi ? `${m.dateHi} [${m.category}] को आपने बताया था: ${m.text}` : `On ${m.dateStr} [${m.category}], you noted: ${m.text}`))
        .join('। ')
      return {
        text: hi ? `हाँ राजेश, मुझे याद है! ${items}।` : `Yes Rajesh, I remember! ${items}.`,
      }
    }

    const notes = loadMemories()
    if (!notes.length) {
      return {
        text: hi
          ? 'राजेश, अभी आपकी Memory में कोई बात सेव नहीं है और मैं झूठ नहीं बोलूँगा। जब आप कोई बात, हिसाब या प्लान बताएँगे, तो मैं तारीख़ के साथ सेव कर लूँगा।'
          : 'Rajesh, honestly I do not have any saved personal notes in Memory yet. Share any plan, finance entry, or detail and I will store it with today’s date.',
      }
    }
    const items = notes
      .slice(0, 6)
      .map((m) => {
        const tag = m.done ? ' [Done]' : m.category === 'task' || m.category === 'goal' ? ' [Pending]' : ''
        return hi ? `${m.dateHi} (${m.category}): ${m.text}${tag}` : `${m.dateStr} (${m.category}): ${m.text}${tag}`
      })
      .join('। ')
    return {
      text: hi
        ? `दोस्त राजेश, आपकी Memory में ये बातें सेव हैं: ${items}।`
        : `Here is what is saved in your Memory, Rajesh: ${items}.`,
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
          ? `हाँ राजेश, मुझे याद है! ${m.dateHi} (${m.category}) को आपने बताया था: ${m.text}।`
          : `Yes Rajesh, I remember from ${m.dateStr} (${m.category}): "${m.text}".`,
      }
    }
    return {
      text: hi
        ? 'राजेश, मैं झूठ नहीं बोलूँगा — मुझे इस बारे में कोई पुरानी बात Memory में सेव नहीं मिली। अगर आप अभी बता देंगे तो मैं तारीख़ के साथ याद रख लूँगा!'
        : 'Honestly Rajesh, I do not have that saved in my Memory yet — I won’t make anything up. Tell me now and I will store it for next time!',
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

export function buildLocalRajeshReply(
  raw,
  { profile = {}, projects = [], onOpenGames, onOpenResume, isPersonalUnlocked = !hasPrivacyPin() } = {}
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
        ? 'ज़ुबान संभाल कर बात कीजिए! आपकी भाषा आपकी सोच दिखाती है — इज़्ज़त से बात करेंगे तो मैं आपके हर सही सवाल का जवाब दूँगा।'
        : 'Mind your language! Respect goes both ways — speak politely and I will gladly help with your questions.',
    }
  }

  const memReply = handleMemoryIntent(raw, { isPersonalUnlocked })
  if (memReply) return memReply

  if (q.includes('game') || q.includes('arcade') || q.includes('खेल') || q.includes('गेम')) {
    onOpenGames?.()
    return {
      text: hi
        ? 'मैं अभी 50 से ज़्यादा गेम्स वाला राजेश आर्केड खोल रहा हूँ!'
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
    /\b(palwal|badli|haryana|gaon|village|kahan se|kahan ke|where.*from|live|rehte|hometown|address|शहर|गाँव|कहाँ)\b/i.test(
      raw
    )
  ) {
    return {
      text: hi
        ? `राजेश पंवार जी हरियाणा के पलवल ज़िले के बदली गाँव से हैं।`
        : `${name} is from Badli village in Palwal district, Haryana.`,
    }
  }
  if (/\b(edu|education|bca|glocal|college|university|degree|study|padhai|पढ़ाई|डिग्री|कॉलेज)\b/i.test(raw)) {
    return {
      text: hi
        ? `राजेश जी ने 2024 में ग्लोकल यूनिवर्सिटी से बीसीए की डिग्री पूरी की है।`
        : `${name} completed his ${education}.`,
      actionLabel: hi ? 'एक्सपीरियंस देखें' : 'View Experience',
      action: () => document.getElementById('experience')?.scrollIntoView({ behavior: 'smooth' }),
    }
  }
  if (/\b(experience|exp|saal|year|years|अनुभव)\b/i.test(raw)) {
    return {
      text: hi
        ? `राजेश जी को लगभग दो साल का फुल स्टैक डेवलपमेंट अनुभव है, जिसमें उन्होंने React, Node.js, Angular, MySQL, HRMS, CRM और SFA पर काम किया है।`
        : `${name} has around two years of development experience across React.js, Node.js, Angular, MySQL, HRMS, CRM, and SFA applications.`,
      actionLabel: hi ? 'एक्सपीरियंस देखें' : 'View Experience',
      action: () => document.getElementById('experience')?.scrollIntoView({ behavior: 'smooth' }),
    }
  }
  if (/\b(phone|number|mobile|call|whatsapp|नंबर|फ़ोन|कॉल)\b/i.test(raw)) {
    return {
      text: hi
        ? `राजेश जी का फ़ोन और व्हाट्सऐप नंबर ${phone} है।`
        : `${name}'s phone and WhatsApp number is ${phone}.`,
      ...getActionForPrompt('contact', { onOpenGames, onOpenResume }),
    }
  }
  if (/\b(email|mail|gmail|ईमेल)\b/i.test(raw)) {
    return {
      text: hi
        ? `राजेश जी का ईमेल ${email} है।`
        : `${name}'s email address is ${email}.`,
      ...getActionForPrompt('contact', { onOpenGames, onOpenResume }),
    }
  }
  if (/\b(contact|hire|job|available|availability|नौकरी|संपर्क)\b/i.test(raw)) {
    return {
      text: hi
        ? `राजेश जी अभी ${availability === 'Open to Opportunities' ? 'नए अवसरों के लिए उपलब्ध हैं' : availability}। आप ${phone} या ${email} पर संपर्क कर सकते हैं।`
        : `${name} is currently ${availability}. You can reach him at ${phone} or ${email}.`,
      ...getActionForPrompt('hire', { onOpenGames, onOpenResume }),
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
        ? `नमस्ते! मुझे राजेश पंवार जी ने बनाया है। राजेश जी बदली गाँव, पलवल, हरियाणा से एक फुल स्टैक डेवलपर हैं। उन्होंने 2024 में ग्लोकल यूनिवर्सिटी से बीसीए किया है और React, Node.js, Angular और MySQL पर काम करते हैं।`
        : `Hello! ${name} is a Full Stack Developer from ${location}. He completed his ${education} and has around two years of experience building applications with React.js, Node.js, Angular, MySQL, and Prisma ORM.`,
      actionLabel: hi ? 'एक्सपीरियंस देखें' : 'View Experience',
      action: () => document.getElementById('experience')?.scrollIntoView({ behavior: 'smooth' }),
    }
  }
  if (/^(hi|hello|hey|namaste|नमस्ते|हेलो)[\s!?.]*$/i.test(raw.trim())) {
    return {
      text: hi
        ? `नमस्ते! बताइए, मैं आपकी क्या मदद कर सकता हूँ?`
        : `Hello! How can I help you today?`,
    }
  }
  if (/\b(kaise ho|kya haal|how are you|how r u|कैसे हो|क्या हाल)\b/i.test(raw)) {
    return {
      text: hi
        ? `मैं बिल्कुल बढ़िया हूँ, धन्यवाद! बताइए आप कैसे हैं और क्या जानना चाहते हैं?`
        : `I am doing great, thank you! How can I help you today?`,
    }
  }
  if (/\b(thank|thanks|shukriya|dhanyavaad|धन्यवाद|शुक्रिया)\b/i.test(raw)) {
    return {
      text: hi
        ? `आपका बहुत-बहुत स्वागत है! और कुछ पूछना हो तो बताइए।`
        : `You are most welcome! Let me know if you need anything else.`,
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

  // Safe general math calculation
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

  // Live date / day / time
  if (/\b(time|clock|baje|samay|समय|टाइम|बजे)\b/i.test(raw)) {
    const now = new Date()
    const timeStr = now.toLocaleTimeString(hi ? 'hi-IN' : 'en-IN', { hour: '2-digit', minute: '2-digit' })
    return {
      text: hi ? `अभी समय ${timeStr} हो रहा है।` : `The current time is ${timeStr}.`,
    }
  }
  if (/\b(date|today|day|din|tarikh|तारीख|दिन|आज)\b/i.test(raw)) {
    const now = new Date()
    const dateStr = now.toLocaleDateString(hi ? 'hi-IN' : 'en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    return {
      text: hi ? `आज ${dateStr} है।` : `Today is ${dateStr}.`,
    }
  }

  // General web-dev, study, career & GK topics (explained like a friend with simple examples)
  if (/\b(react|reactjs|react\.js)\b/i.test(raw)) {
    return {
      text: hi
        ? 'आसान भाषा में समझें दोस्त: React लेगो ब्लॉक्स की तरह काम करता है — एक बार Button या Card जैसा छोटा कंपोनेंट बना लो, फिर पूरी वेबसाइट में कहीं भी इस्तेमाल करो।'
        : 'React works like Lego blocks — you build reusable UI components like a Button or Card once and use them everywhere cleanly.',
    }
  }
  if (/\b(angular)\b/i.test(raw)) {
    return {
      text: hi
        ? 'Angular गूगल का पूरा तैयार फ्रेमवर्क है, जिसमें Routing, Forms और API calls सब पहले से बने मिलते हैं — बड़े एंटरप्राइज़ प्रोजेक्ट्स (जैसे HRMS/CRM) के लिए शानदार है।'
        : 'Angular is a complete batteries-included framework by Google with built-in Routing, Forms, and HTTP tools — great for structured enterprise apps.',
    }
  }
  if (/\b(php)\b/i.test(raw)) {
    return {
      text: hi
        ? 'PHP एक बहुत पॉपुलर सर्वर-साइड भाषा है — जैसे रेस्टोरेंट में किचन ऑर्डर संभालता है, वैसे PHP सर्वर पर डेटाबेस से डेटा लाकर वेब पेज तैयार करता है।'
        : 'PHP is a classic server-side backend language that talks to databases like MySQL and generates dynamic web pages cleanly.',
    }
  }
  if (/\b(node|nodejs|node\.js)\b/i.test(raw)) {
    return {
      text: hi
        ? 'Node.js से आप उसी JavaScript से बैकएंड और REST API बना सकते हैं — मतलब फ्रंटएंड और बैकएंड दोनों के लिए एक ही भाषा!'
        : 'Node.js lets you build fast backend servers and REST APIs using JavaScript, so one language powers both frontend and backend.',
    }
  }
  if (/\b(javascript|js)\b/i.test(raw)) {
    return {
      text: hi
        ? 'JavaScript वेबसाइट का दिमाग है — HTML ढाँचा है, CSS सजावट है, और बटन क्लिक करने पर क्या होगा यह JavaScript तय करता है।'
        : 'Think of HTML as the skeleton, CSS as the design, and JavaScript as the brain that makes your website interactive.',
    }
  }
  if (/\b(mysql|sql|database|prisma)\b/i.test(raw)) {
    return {
      text: hi
        ? 'MySQL एक अलमारी की तरह है जहाँ डेटा अलग-अलग टेबल्स में सुरक्षित रहता है, और Prisma ORM कोड से डेटा निकालना बहुत आसान बना देता है।'
        : 'MySQL is like an organized cabinet storing data in tables, and Prisma ORM makes reading and writing from Node.js safe and easy.',
    }
  }
  if (/\b(career|future|study|padhai|job tip|advice|salah|karna chahiye|seekhu)\b/i.test(raw) || /करियर|भविष्य|सलाह|सीखूँ/.test(raw)) {
    return {
      text: hi
        ? 'राजेश दोस्त, आपका React, Angular, Node.js और PHP का कॉम्बो बहुत मजबूत है! रोज़ 1 छोटा फीचर या प्रोजेक्ट GitHub पर पुश करो और सिस्टम डिज़ाइन के बेसिक्स समझो — आपका भविष्य बहुत उज्ज्वल रहेगा।'
        : 'Rajesh, your React, Angular, Node.js, and PHP combination is super practical! Build one real project feature consistently, push to GitHub, and explain your architecture clearly in interviews.',
    }
  }
  if (/\b(rajdhani|capital of india|pm of india|bharat)\b/i.test(raw)) {
    return {
      text: hi
        ? 'भारत की राजधानी नई दिल्ली है।'
        : 'The capital of India is New Delhi.',
    }
  }

  return {
    text: hi
      ? `अच्छा सवाल है दोस्त राजेश! अगर इसे याद रखना है तो बोलें "याद रखना ..."। बाकी पूरी दुनिया के गहरे जवाब के लिए Vercel या server/.env में Gemini API key जोड़ें, या मुझसे React, Angular, Node.js, PHP, करियर और अपने प्लान के बारे में पूछें!`
      : `Good question, Rajesh! To save a personal note, just say "Remember that...". For deep open-ended topics, enable your Gemini API key in server/.env or Vercel — or ask me about React, Angular, Node.js, PHP, your career, or saved plans anytime!`,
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
  isPersonalUnlocked = !hasPrivacyPin(),
}) {
  const clean = String(message || '').trim()
  const q = clean.toLowerCase()
  if (q === '🎮 play games' || q === 'download resume') {
    return {
      ...buildLocalRajeshReply(clean, { profile, projects, onOpenGames, onOpenResume, isPersonalUnlocked }),
      mode: 'local',
    }
  }

  // Always save / recall Rajesh's personal dated notes immediately with localStorage persistence
  const memoryOutcome = handleMemoryIntent(clean, { forceRemember, isPersonalUnlocked })
  if (memoryOutcome) {
    return { ...memoryOutcome, mode: 'memory' }
  }

  // Never send Rajesh's private memories to AI when Privacy PIN is locked!
  const memories = isPersonalUnlocked
    ? loadMemories().slice(0, 30).map((m) => ({
        date: `${m.dateStr} ${m.timeStr}`,
        category: m.category || 'personal',
        ...(typeof m.amount === 'number' ? { amount: m.amount, financeType: m.financeType } : {}),
        done: Boolean(m.done),
        text: m.text,
      }))
    : []

  try {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: clean,
        history,
        memories,
        isPersonalUnlocked,
        profile: {
          name: profile.name,
          email: profile.email,
          phone: profile.phone,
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
        mode: 'gemini',
        ...getActionForPrompt(clean, { onOpenGames, onOpenResume }),
      }
    }
    if (body?.error && body?.code !== 'AI_NOT_CONFIGURED') {
      const local = buildLocalRajeshReply(clean, {
        profile,
        projects,
        onOpenGames,
        onOpenResume,
        isPersonalUnlocked,
      })
      return {
        text: local.text,
        notice: body.error,
        action: local.action,
        actionLabel: local.actionLabel,
        mode: 'local',
      }
    }
  } catch {
    // Graceful fallback when backend is unreachable
  }

  return {
    ...buildLocalRajeshReply(clean, { profile, projects, onOpenGames, onOpenResume, isPersonalUnlocked }),
    mode: 'local',
  }
}
