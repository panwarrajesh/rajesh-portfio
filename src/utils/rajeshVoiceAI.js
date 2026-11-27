/**
 * Shared Voice + AI Chat utilities for Hero Talking Core and RajeshAIWidget.
 * Uses Google Gemini backend (/api/ai/chat) when configured, with natural local fallback.
 * Zero database required.
 */

export const VOICE_INTRO_STORAGE_KEY = 'rp-rajesh-voice-intro-v1'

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
  return /\b(kaun|kon|kya|kaise|kahan|kab|batao|btao|bolo|bolna|bol|bhai|yaar|mera|meri|mere|naam|kaam|chahiye|chaiye|sakta|skta|karo|baare|bare|hindi|namaste|shukriya|dhanyavaad|hoon|hain|batana|btana|samjhao|karta|karte|karti|milga|milega|gaon|palwal|haryana|badli|kisne|banaya)\b/i.test(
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

export function buildLocalRajeshReply(raw, { profile = {}, projects = [], onOpenGames, onOpenResume } = {}) {
  const q = raw.toLowerCase()
  const hi = isHindiPrompt(raw)
  const name = profile.name || 'Rajesh Panwar'
  const location = profile.location || 'Badli, Palwal, Haryana'
  const education = profile.education || 'BCA, Glocal University, 2024'
  const phone = profile.phone || '7082589114'
  const email = profile.email || 'panwarrajesh2003@gmail.com'
  const availability = profile.availabilityStatus || 'Open to Opportunities'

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
  if (q.includes('service') || q.includes('क्या कर') || q.includes('बना सकते') || q.includes('website')) {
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
    q.includes('edu') ||
    q.includes('exp') ||
    q.includes('bca') ||
    q.includes('glocal') ||
    q.includes('who') ||
    q.includes('bare') ||
    q.includes('kaun') ||
    q.includes('kon') ||
    q.includes('कौन') ||
    q.includes('intro') ||
    q.includes('hello') ||
    q.includes('hi') ||
    q.includes('namaste') ||
    q.includes('नमस्ते') ||
    q.includes('palwal') ||
    q.includes('badli') ||
    q.includes('haryana') ||
    q.includes('kisne') ||
    q.includes('banaya') ||
    q.includes('created') ||
    q.includes('where') ||
    q.includes('kahan')
  ) {
    return {
      text: hi
        ? `नमस्ते! मुझे राजेश पंवार जी ने बनाया है। राजेश जी हरियाणा के पलवल ज़िले के बदली गाँव से हैं। उन्होंने 2024 में ग्लोकल यूनिवर्सिटी से बीसीए किया है और लगभग दो साल से React, Node JS, Angular और MySQL पर फुल स्टैक डेवलपर के रूप में काम कर रहे हैं।`
        : `Hello! I was created by Rajesh Panwar, a passionate Full Stack Developer from ${location}. He completed his ${education} and has around two years of experience building scalable applications with React.js, Node.js, Angular, MySQL, and enterprise HRMS, CRM, and SFA workflows.`,
      actionLabel: hi ? 'एक्सपीरियंस देखें' : 'View Experience',
      action: () => document.getElementById('experience')?.scrollIntoView({ behavior: 'smooth' }),
    }
  }
  if (
    q.includes('contact') ||
    q.includes('hire') ||
    q.includes('email') ||
    q.includes('phone') ||
    q.includes('whatsapp') ||
    q.includes('job') ||
    q.includes('number') ||
    q.includes('संपर्क') ||
    q.includes('नंबर') ||
    q.includes('नौकरी')
  ) {
    return {
      text: hi
        ? `राजेश जी अभी नए अवसरों के लिए उपलब्ध हैं। आप उनसे ${phone} पर कॉल या व्हाट्सऐप के ज़रिए, या ${email} पर ईमेल से संपर्क कर सकते हैं।`
        : `${name} is currently ${availability}. You can reach him by call or WhatsApp at ${phone}, or email him at ${email}.`,
      ...getActionForPrompt(raw, { onOpenGames, onOpenResume }),
    }
  }
  return {
    text: hi
      ? `मैं राजेश पंवार जी द्वारा बनाया गया एआई असिस्टेंट हूँ। राजेश जी बदली, पलवल, हरियाणा से एक फुल स्टैक डेवलपर हैं जो रिएक्ट, नोड जेएस, एंगुलर और मायएसक्यूएल पर काम करते हैं।`
      : `I am an AI assistant created by Rajesh Panwar from ${location}. He is a Full Stack Developer (${education}) specializing in React.js, Node.js, Angular, MySQL, and Prisma ORM. Feel free to ask about his skills, projects, or hiring!`,
  }
}

export async function askRajeshAI({ message, history = [], profile = {}, projects = [], onOpenGames, onOpenResume }) {
  const clean = String(message || '').trim()
  const q = clean.toLowerCase()
  if (q === '🎮 play games' || q === 'download resume') {
    return { ...buildLocalRajeshReply(clean, { profile, projects, onOpenGames, onOpenResume }), mode: 'local' }
  }

  try {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: clean,
        history,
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
