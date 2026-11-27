/**
 * Shared Voice + AI Chat utilities for Hero Talking Core and RajeshAIWidget.
 * Uses Google Gemini backend (/api/ai/chat) when configured, with natural local fallback.
 * Zero database required.
 */

export const VOICE_INTRO_STORAGE_KEY = 'rp-rajesh-voice-intro-v1'
export const MEMORY_STORAGE_KEY = 'rp-rajesh-personal-memories-v1'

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
  return /\b(kaun|kon|kya|kaise|kahan|kab|batao|btao|bata|bolo|bolna|bol|bhai|yaar|mera|meri|mere|naam|kaam|chahiye|chaiye|sakta|sakte|skta|karo|karna|baare|bare|hindi|namaste|shukriya|dhanyavaad|hai|hoon|hain|ho|tha|thi|the|batana|btana|samjhao|karta|karte|karti|milga|milega|gaon|palwal|haryana|badli|kisne|banaya|yaad|rakhna|bhool|bhul|maine|tujhe|tumhe|mujhe|baat|kal|aaj|subah|shaam|baje)\b/i.test(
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

export function saveMemoryNote(rawText) {
  const clean = String(rawText || '').trim()
  if (!clean) return null
  const now = new Date()
  const entry = {
    id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    text: clean,
    dateStr: now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
    dateHi: now.toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
    timeStr: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    iso: now.toISOString(),
  }
  const existing = loadMemories()
  const updated = [entry, ...existing].slice(0, 60)
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(updated))
      window.dispatchEvent(new CustomEvent('rajesh-memory-updated'))
    } catch {}
  }
  return entry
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
  'what', 'when', 'where', 'who', 'how', 'tell', 'did', 'about', 'with', 'this',
  'that', 'from', 'have', 'was', 'were', 'for', 'and', 'the', 'you', 'your',
  'क्या', 'है', 'कब', 'था', 'थी', 'मेरा', 'मेरी', 'मैंने', 'बताया', 'बोला',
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

export function handleMemoryIntent(raw, { forceRemember = false } = {}) {
  const hi = isHindiPrompt(raw)

  if (forceRemember) {
    const content = extractMemoryContent(raw) || String(raw || '').trim()
    if (content.length >= 2) {
      const saved = saveMemoryNote(content)
      return {
        text: hi
          ? `जी राजेश जी! मैंने आज ${saved.dateHi} (${saved.timeStr}) को यह बात सेव कर ली है: ${saved.text}।`
          : `Saved in your notes with date ${saved.dateStr} (${saved.timeStr}): "${saved.text}".`,
      }
    }
  }

  const wantsRecall =
    /\b(kya bataya|kya btaya|main bhool|mai bhool|me bhool|bhul gaya|bhool gaya|yaad dilao|yaad dila|meri yaad|purani baat|purani bat|saved note|saved notes|my notes|my memories|what did i tell|what did i save|remind me|maine kya kaha|meri baatein|show.*notes|read.*notes)\b/i.test(
      raw
    ) || /क्या बताया|भूल गया|याद दिला|मेरी बातें|नोट्स दिखा/.test(raw)

  if (wantsRecall) {
    const notes = loadMemories()
    if (!notes.length) {
      return {
        text: hi
          ? 'अभी आपने कोई निजी बात सेव नहीं की है। बोलिए "याद रखना ..." या "स्टोर करो ..." तो मैं आज की तारीख़ के साथ सेव कर लूँगा।'
          : 'You have not saved any personal notes yet. Say "Remember that..." or "Save note..." and I will store it with today’s date.',
      }
    }
    const items = notes
      .slice(0, 6)
      .map((m) => (hi ? `${m.dateHi} को आपने बताया था: ${m.text}` : `On ${m.dateStr}, you noted: ${m.text}`))
      .join('। ')
    return {
      text: hi
        ? `राजेश जी, आपकी सेव की हुई बातें ये हैं। ${items}।`
        : `Here is what you saved, Rajesh: ${items}.`,
    }
  }

  const wantsSave =
    /\b(yaad rakhna|yaad rakh|yaar rakhna|yaar raha|yaad rakho|store kar|store karo|store this|save kar|save karo|likh le|likh lo|rakh le|note kar|note karo|save note|save this|remember that|remember this|bhool mat|bhool na|apne bare me bta raha|apni bar me.*bta raha)\b/i.test(
      raw
    ) || /याद रखना|याद रख|स्टोर कर|सेव कर|लिख ले|नोट कर|भूल मत/.test(raw)

  if (wantsSave) {
    const content = extractMemoryContent(raw)
    if (!content || content.length < 3) {
      return {
        text: hi
          ? 'जी राजेश जी, बताइए कौन-सी बात तारीख़ के साथ सेव करनी है? जैसे बोलें: "याद रखना कल सुबह मीटिंग है"।'
          : 'Sure Rajesh ji! Tell me what note you want me to store with today’s date.',
      }
    }
    const saved = saveMemoryNote(content)
    return {
      text: hi
        ? `जी राजेश जी! मैंने आज ${saved.dateHi} (${saved.timeStr}) को यह बात याद रख ली है: ${saved.text}। जब भी जरूरत हो, पूछ लीजिएगा।`
        : `Got it Rajesh ji! Saved with date ${saved.dateStr} (${saved.timeStr}): "${saved.text}". Ask me anytime you need it!`,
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

export function buildLocalRajeshReply(raw, { profile = {}, projects = [], onOpenGames, onOpenResume } = {}) {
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

  const memReply = handleMemoryIntent(raw)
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
        ? `राजेश जी की मुख्य स्किल्स React, Angular, JavaScript, HTML, CSS, Tailwind, Node JS, Express, MySQL और Prisma हैं।`
        : `${name}'s core tech stack includes React.js, Angular, JavaScript, HTML5, CSS3, Tailwind CSS, Node.js, Express.js, REST APIs, MySQL, and Prisma ORM.`,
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

  // Recall specific saved dated memories matching the user's question before generic clock/date/fallback
  const matchedNotes = findMatchingMemories(raw)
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

  // General web-dev & GK topics
  if (/\b(react|reactjs|react\.js)\b/i.test(raw)) {
    return {
      text: hi
        ? 'React एक लोकप्रिय JavaScript लाइब्रेरी है जिसका उपयोग तेज़, इंटरैक्टिव और कंपोनेंट-आधारित वेब यूज़र इंटरफेस बनाने के लिए किया जाता है।'
        : 'React is a popular JavaScript library for building fast, interactive, component-based user interfaces.',
    }
  }
  if (/\b(node|nodejs|node\.js)\b/i.test(raw)) {
    return {
      text: hi
        ? 'Node.js एक JavaScript रनटाइम है जिसकी मदद से ब्राउज़र के बाहर सर्वर, REST API और बैकएंड एप्लिकेशन बनाए जाते हैं।'
        : 'Node.js is a JavaScript runtime used to build scalable servers, REST APIs, and backend applications outside the browser.',
    }
  }
  if (/\b(javascript|js)\b/i.test(raw)) {
    return {
      text: hi
        ? 'JavaScript वेब की मुख्य प्रोग्रामिंग भाषा है जो वेबसाइट्स में इंटरैक्टिविटी, लॉजिक और बैकएंड फंक्शनैलिटी जोड़ती है।'
        : 'JavaScript is the core programming language of the web, powering interactive frontends and Node.js backends.',
    }
  }
  if (/\b(mysql|sql|database|prisma)\b/i.test(raw)) {
    return {
      text: hi
        ? 'MySQL एक रिलेशनल डेटाबेस सिस्टम है जो डेटा को टेबल्स में सुरक्षित रखता है, और Prisma ORM कोड से डेटाबेस क्वेरी आसान बनाता है।'
        : 'MySQL is a relational database for structured data, and Prisma ORM provides clean, type-safe database access from Node.js.',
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
      ? `यह सवाल बहुत अच्छा है! इस विषय पर पूरा विस्तार से जवाब देने के लिए कृपया अपने Vercel या server/.env में Google Gemini API key सक्रिय करें, या आप मुझसे अभी राजेश जी, समय, गणित या वेब टेक्नोलॉजी के बारे में भी पूछ सकते हैं।`
      : `Great question! Connect your Google Gemini API key in server/.env or Vercel Environment Variables for full worldwide AI answers — or ask me about Rajesh, today's date/time, math, or web technologies right now.`,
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
}) {
  const clean = String(message || '').trim()
  const q = clean.toLowerCase()
  if (q === '🎮 play games' || q === 'download resume') {
    return { ...buildLocalRajeshReply(clean, { profile, projects, onOpenGames, onOpenResume }), mode: 'local' }
  }

  // Always save / recall Rajesh's personal dated notes immediately with localStorage persistence
  const memoryOutcome = handleMemoryIntent(clean, { forceRemember })
  if (memoryOutcome) {
    return { ...memoryOutcome, mode: 'memory' }
  }

  const memories = loadMemories().slice(0, 15).map((m) => ({
    date: `${m.dateStr} ${m.timeStr}`,
    text: m.text,
  }))

  try {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: clean,
        history,
        memories,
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
      const local = buildLocalRajeshReply(clean, { profile, projects, onOpenGames, onOpenResume })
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

  return { ...buildLocalRajeshReply(clean, { profile, projects, onOpenGames, onOpenResume }), mode: 'local' }
}
