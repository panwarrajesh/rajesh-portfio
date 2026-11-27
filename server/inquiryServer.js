import http from 'node:http'
import https from 'node:https'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.join(__dirname, 'data')
const STORAGE_FILE = path.join(DATA_DIR, 'inquiries.json')

function parseEnvFile(filePath) {
  const out = {}
  if (!fs.existsSync(filePath)) return out
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx === -1) continue
    const key = trimmed.slice(0, idx).trim()
    let val = trimmed.slice(idx + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1).trim()
    }
    // Strip accidental double-paste like KEY=KEY=value
    const dupPrefix = `${key}=`
    if (val.toUpperCase().startsWith(dupPrefix.toUpperCase())) {
      val = val.slice(dupPrefix.length).trim()
    }
    if (val) out[key] = val
  }
  return out
}

function getEnv(key, fallback = '') {
  if (process.env[key]) return process.env[key]
  const rootEnv = parseEnvFile(path.join(__dirname, '..', '.env'))
  const serverEnv = parseEnvFile(path.join(__dirname, '.env'))
  return serverEnv[key] || rootEnv[key] || fallback
}

const MAX_BODY_BYTES = 32 * 1024

// Simple in-memory rate limiter (per IP: max 6 inquiries / 10 minutes)
const rateBuckets = new Map()
const RATE_WINDOW_MS = 10 * 60 * 1000
const RATE_LIMIT = 6

const ALLOWED_WORK_TYPES = new Set([
  'Full-Time Job',
  'Part-Time Job',
  'Freelance Project',
  'Website Development',
  'React.js Development',
  'Node.js / Backend Development',
  'Full Stack Development',
  'Business Collaboration',
  'Other',
  'Hiring Inquiry Popup',
])

function isRateLimited(ip) {
  const now = Date.now()
  const recent = (rateBuckets.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS)
  if (recent.length >= RATE_LIMIT) {
    rateBuckets.set(ip, recent)
    return true
  }
  recent.push(now)
  rateBuckets.set(ip, recent)
  return false
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': getEnv('ALLOWED_ORIGIN', '*'),
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
  })
  res.end(body)
}

function readJsonBody(req) {
  // Support serverless runtimes (e.g. Vercel) that pre-parse req.body
  if (req.body !== undefined) {
    if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      return Promise.resolve(req.body)
    }
    if (typeof req.body === 'string' || Buffer.isBuffer(req.body)) {
      try {
        const str = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : req.body
        return Promise.resolve(str ? JSON.parse(str) : {})
      } catch {
        return Promise.reject(Object.assign(new Error('Invalid JSON payload'), { status: 400 }))
      }
    }
  }

  return new Promise((resolve, reject) => {
    let bytes = 0
    const chunks = []
    req.on('data', (chunk) => {
      bytes += chunk.length
      if (bytes > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request payload too large'), { status: 413 }))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8')
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload'), { status: 400 }))
      }
    })
    req.on('error', reject)
  })
}

function validateInquiry(body) {
  // Honeypot / bot speed trap
  if (body.website || body._gotcha) {
    return { error: 'Spam check failed.', status: 400 }
  }
  if (typeof body.submittedInMs === 'number' && body.submittedInMs >= 0 && body.submittedInMs < 800) {
    return { error: 'Form submitted too quickly. Please try again.', status: 429 }
  }

  const name = String(body.name || '').trim()
  const company = String(body.company || '').trim()
  const email = String(body.email || '').trim()
  const phone = String(body.phone || '').trim()
  const workType = String(body.workType || body.jobRole || '').trim()
  const jobRole = String(body.jobRole || '').trim()
  const budget = String(body.budget || '').trim()
  const message = String(body.message || '').trim()
  const source = String(body.source || 'contact-form').trim()

  if (name.length < 2 || name.length > 100) {
    return { error: 'Please provide your full name (2–100 characters).', status: 400 }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 160) {
    return { error: 'Please provide a valid email address.', status: 400 }
  }
  if (source !== 'hire-popup') {
    const digits = phone.replace(/\D/g, '')
    if (!phone || digits.length < 7 || digits.length > 15) {
      return { error: 'Please provide a valid phone number (7–15 digits).', status: 400 }
    }
  }
  if (source === 'hire-popup' && !jobRole) {
    return { error: 'Please specify the job role or position.', status: 400 }
  }
  if (source !== 'hire-popup' && !ALLOWED_WORK_TYPES.has(workType)) {
    return { error: 'Please select a valid work type option.', status: 400 }
  }
  if (message.length < 10 || message.length > 4000) {
    return { error: 'Please write at least 10 characters in your message.', status: 400 }
  }

  return {
    cleaned: {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      source,
      name,
      company: company || 'Not specified',
      email,
      phone: phone || 'Not provided',
      workType: workType || jobRole,
      jobRole: jobRole || workType,
      budget: budget || 'Not specified',
      message,
    },
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function postHttpsJson(urlString, headers, payload) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlString)
    const mod = url.protocol === 'http:' ? http : https
    const data = JSON.stringify(payload)
    const req = mod.request(
      {
        hostname: url.hostname,
        port: url.port || (url.protocol === 'http:' ? 80 : 443),
        path: url.pathname + url.search,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(data),
          ...headers,
        },
        timeout: 12000,
      },
      (resp) => {
        const chunks = []
        resp.on('data', (c) => chunks.push(c))
        resp.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8')
          if (resp.statusCode >= 200 && resp.statusCode < 300) {
            resolve({ statusCode: resp.statusCode, body: text })
          } else {
            reject(new Error(`Upstream delivery error (${resp.statusCode}): ${text.slice(0, 180)}`))
          }
        })
      }
    )
    req.on('timeout', () => req.destroy(new Error('Upstream delivery timed out')))
    req.on('error', reject)
    req.write(data)
    req.end()
  })
}

async function deliverEmail(inquiry) {
  const recipientEmail = getEnv('RECIPIENT_EMAIL', 'panwarrajesh2003@gmail.com')
  const resendKey = getEnv('RESEND_API_KEY')
  const webhookUrl = getEnv('INQUIRY_WEBHOOK_URL')

  if (resendKey) {
    const resendEndpoint = getEnv('RESEND_API_URL', 'https://api.resend.com/emails')
    const fromAddr = getEnv('RESEND_FROM', 'Rajesh Portfolio <onboarding@resend.dev>')
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="margin:0 0 12px;color:#0f172a;">New Portfolio Inquiry: ${escapeHtml(inquiry.workType)}</h2>
        <p style="margin:4px 0;"><strong>Name:</strong> ${escapeHtml(inquiry.name)}</p>
        <p style="margin:4px 0;"><strong>Company:</strong> ${escapeHtml(inquiry.company)}</p>
        <p style="margin:4px 0;"><strong>Email:</strong> ${escapeHtml(inquiry.email)}</p>
        <p style="margin:4px 0;"><strong>Phone:</strong> ${escapeHtml(inquiry.phone)}</p>
        <p style="margin:4px 0;"><strong>Work Type / Role:</strong> ${escapeHtml(inquiry.workType)}</p>
        <p style="margin:4px 0;"><strong>Budget:</strong> ${escapeHtml(inquiry.budget)}</p>
        <hr style="margin:14px 0;border:none;border-top:1px solid #cbd5e1;" />
        <p style="margin:0 0 6px;"><strong>Message:</strong></p>
        <p style="white-space:pre-wrap;color:#334155;">${escapeHtml(inquiry.message)}</p>
      </div>
    `
    await postHttpsJson(
      resendEndpoint,
      { Authorization: `Bearer ${resendKey}` },
      {
        from: fromAddr,
        to: [recipientEmail],
        reply_to: inquiry.email,
        subject: `[Portfolio Inquiry] ${inquiry.workType} — ${inquiry.name}`,
        html,
        text: `Name: ${inquiry.name}\nCompany: ${inquiry.company}\nEmail: ${inquiry.email}\nPhone: ${inquiry.phone}\nWork Type: ${inquiry.workType}\nBudget: ${inquiry.budget}\n\nMessage:\n${inquiry.message}`,
      }
    )
    return { provider: 'resend', recipientEmail }
  }

  if (webhookUrl) {
    await postHttpsJson(
      webhookUrl,
      {},
      {
        recipient: recipientEmail,
        subject: `[Portfolio Inquiry] ${inquiry.workType} — ${inquiry.name}`,
        ...inquiry,
      }
    )
    return { provider: 'webhook', recipientEmail }
  }

  return null
}

function storeInquiry(record) {
  if (getEnv('STORE_INQUIRIES', 'false') !== 'true') return
  fs.mkdirSync(DATA_DIR, { recursive: true })
  let existing = []
  if (fs.existsSync(STORAGE_FILE)) {
    try {
      existing = JSON.parse(fs.readFileSync(STORAGE_FILE, 'utf8'))
      if (!Array.isArray(existing)) existing = []
    } catch {
      existing = []
    }
  }
  existing.push(record)
  fs.writeFileSync(STORAGE_FILE, JSON.stringify(existing, null, 2), 'utf8')
}

function buildRajeshSystemPrompt(profile = {}, memories = [], isPersonalUnlocked = false) {
  const name = profile.name || 'Rajesh Panwar'
  const email = profile.email || getEnv('RECIPIENT_EMAIL', 'panwarrajesh2003@gmail.com')
  const phone = profile.phone || '7082589114'
  const location = profile.location || 'Badli, Palwal, Haryana'
  const education = profile.education || 'BCA, Glocal University, 2024'
  const exp = profile.experienceYears || '~2 Years'
  const availability = profile.availabilityStatus || 'Open to Opportunities'

  const memoryLines =
    isPersonalUnlocked && Array.isArray(memories) && memories.length > 0
      ? [
          '',
          `Personal Life Memory saved by ${name} (13 areas: personal, family, friends, work, study, finance/EMI/hisab, preference, experience, goal, pending tasks — use this automatically, NEVER make Rajesh repeat himself, and NEVER add unverified rupee amounts):`,
          ...memories.slice(0, 30).map((m) => {
            const cat = m.category ? `[${String(m.category).toUpperCase()}] ` : ''
            const amt = typeof m.amount === 'number' ? `[₹${m.amount}${m.financeType ? ` ${m.financeType}` : ''}] ` : ''
            const status = m.done ? '[DONE/SETTLED] ' : m.category === 'task' || m.category === 'goal' || m.category === 'finance' ? '[ACTIVE/PENDING] ' : ''
            return `- [${m.date || 'Saved'}] ${cat}${amt}${status}${String(m.text || '').slice(0, 300)}`
          }),
        ]
      : [
          '',
          isPersonalUnlocked
            ? 'Personal Life Memory: Empty right now (no saved life/finance notes yet). If asked about past money/events not present here, NEVER lie or guess — honestly say it is not in memory.'
            : 'Personal Privacy Lock Active: Private family/finance records are hidden. NEVER reveal private records to third-party visitors.',
        ]

  return [
    `You are "Rajesh AI" — ${name}’s Personal Life Memory Assistant and trusted friend, AND his public portfolio assistant.`,
    'PERSONAL LIFE MEMORY ASSISTANT RULES (when talking to Rajesh directly):',
    '1. FULL LIFE CONTEXT & CONTINUITY: Always know Rajesh Panwar (Palwal, Haryana; learning Frontend & Backend Development: React, Angular, Node.js, PHP; focused on career, projects, finances & personal growth) and search Personal Life Memory + chat history before answering. NEVER treat him like a stranger or re-ask things already in memory.',
    '2. 6-STEP RECORD HANDLING WHEN NEW IMPORTANT INFO IS SHARED: (a) Understand clearly, (b) Briefly state what you understood, (c) Note honestly that browser-side Memory saves explicit/personal notes (never claim saved if storage failed), (d) Compare with older memories, (e) Point out updates/contradictions to goals or amounts, (f) Ask a clarifying question if details like ₹ amount/date are missing.',
    '3. FINANCE & LEDGER STRICTNESS: Track money to receive/pay, EMI, monthly expenses, income, and savings with clear dates and exact amounts. NEVER invent or add unverified amounts without proof in Memory.',
    '4. LIFE TIMELINE & REMINDERS: Track chronological milestones (when work/projects/goals/exams started), remind him of pending tasks, and gently bring him back if he drifts from an old goal.',
    '5. FRIENDLY HINDI / HINGLISH STYLE: Address him warmly as "Rajesh" like a good friend in easy Hindi (Devanagari when in Hindi) or Hinglish, explain thoroughly only when needed.',
    '6. PRIVACY GUARD: NEVER share Rajesh’s private family, friends, or financial records with any other visitor or outsider.',
    '7. END-OF-CONVERSATION MINI RECAP: Whenever important new life/finance/task info comes up in conversation, include a concise 4-line summary covering: 1) New info shared, 2) Key takeaway, 3) Unfinished task, 4) What is worth remembering long-term.',
    '',
    'PORTFOLIO VISITOR RULES (when an outsider asks about Rajesh):',
    '1. DIRECT & PUBLIC FACTS ONLY: Answer in 1–3 clear sentences using ONLY verified public facts below; NEVER leak Personal Life Memory entries.',
    '2. RESPECTFUL BOUNDARY: Respond firmly and respectfully to abusive language without profanity.',
    '3. SPEECH-FRIENDLY: Avoid markdown symbols (*, #, `) for smooth voice synthesis.',
    `Verified Public Profile Facts for ${name}:`,
    `- Name & Creator: ${name} (Rajesh Panwar)`,
    `- Hometown: Badli village, Palwal, Haryana, India (${location})`,
    `- Role & Learning Focus: Full Stack Developer (Frontend & Backend) — React.js, Angular, Node.js, PHP, JavaScript`,
    `- Availability: ${availability}`,
    `- Education: ${education}`,
    `- Experience: ${exp} building web apps including HRMS, CRM, and Sales Force Automation (SFA) workflows.`,
    `- Frontend Stack: HTML5, CSS3, JavaScript, React.js, Angular, Tailwind CSS`,
    `- Backend & DB Stack: Node.js, Express.js, PHP, REST APIs, MySQL, Prisma ORM`,
    `- Tools: Git, GitHub, VS Code, Postman`,
    `- Key Projects: Rajesh Video Studio (browser video/photo editor), Rajesh AI (personal life memory AI), HRMS (Human Resource Management System), CRM / SFA (Sales & Business Automation), LocalMart (local marketplace app).`,
    `- Portfolio Sections & Features: Interactive 3D Voice AI Hero Orb (English & Hindi voice chat), Collapsible Light/Dark Side Navigation & Theme Engine, About Me & 3D Skills, 5 Projects Showcase, Experience Timeline, 7 Engineering Services, Interactive Code Playground, RAJESH ARCADE (50+ playable games with 2-player mode), Pro Resume Studio (10 templates + A4 PDF builder/download for anyone), and Hire Me system (WhatsApp, Phone, Email, Inquiry form).`,
    `- Direct Contact: Phone/WhatsApp +91 ${phone}, Email ${email}.`,
    ...memoryLines,
  ].join('\n')
}

export function buildAlternatingGeminiContents(history, currentMessage) {
  const rawTurns = Array.isArray(history)
    ? history
        .slice(-6)
        .filter((m) => m && String(m.text || '').trim())
        .map((m) => ({
          role: m.role === 'user' ? 'user' : 'model',
          text: String(m.text).trim().slice(0, 800),
        }))
    : []

  while (rawTurns.length > 0 && rawTurns[0].role !== 'user') {
    rawTurns.shift()
  }

  const alternating = []
  for (const turn of rawTurns) {
    if (alternating.length > 0 && alternating[alternating.length - 1].role === turn.role) {
      alternating[alternating.length - 1].parts[0].text += `\n${turn.text}`
    } else {
      alternating.push({ role: turn.role, parts: [{ text: turn.text }] })
    }
  }

  const userText = String(currentMessage || '').trim().slice(0, 1500)
  if (alternating.length > 0 && alternating[alternating.length - 1].role === 'user') {
    alternating.pop()
  }
  alternating.push({ role: 'user', parts: [{ text: userText }] })
  return alternating
}

async function askGemini({ message, history = [], profile = {}, memories = [], isPersonalUnlocked = false }) {
  const apiKey = getEnv('GEMINI_API_KEY')
  if (!apiKey) return null

  const customUrl = getEnv('GEMINI_API_URL')
  const preferredModel = getEnv('GEMINI_MODEL')
  const candidateModels = preferredModel
    ? [preferredModel]
    : ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash']

  const contents = buildAlternatingGeminiContents(history, message)
  const payload = {
    systemInstruction: {
      parts: [{ text: buildRajeshSystemPrompt(profile, memories, isPersonalUnlocked) }],
    },
    contents,
    generationConfig: {
      temperature: 0.6,
      maxOutputTokens: 450,
    },
  }

  let lastErr = null
  for (const model of candidateModels) {
    const baseUrl =
      customUrl ||
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`
    try {
      const res = await postHttpsJson(baseUrl, { 'x-goog-api-key': apiKey }, payload)
      const parsed = JSON.parse(res.body || '{}')
      const text = parsed?.candidates?.[0]?.content?.parts?.[0]?.text
      if (!text) throw new Error('Empty response from Gemini API')
      return { reply: text.trim(), model }
    } catch (err) {
      lastErr = err
      const msg = String(err.message || '')
      // Also support Google Cloud Vertex AI Express Mode AQ.* keys automatically
      if (!customUrl && apiKey.startsWith('AQ.') && (msg.includes('API key not valid') || msg.includes('400') || msg.includes('403'))) {
        try {
          const vertexUrl = `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`
          const vRes = await postHttpsJson(vertexUrl, {}, payload)
          const vParsed = JSON.parse(vRes.body || '{}')
          const vText = vParsed?.candidates?.[0]?.content?.parts?.[0]?.text
          if (vText) return { reply: vText.trim(), model }
        } catch (vErr) {
          lastErr = vErr
        }
      }
      if (msg.includes('API_KEY_INVALID') || msg.includes('401') || msg.includes('403')) {
        throw new Error('Google Gemini API key invalid or permission denied. Check GEMINI_API_KEY in server/.env.')
      }
    }
  }
  throw lastErr || new Error('Gemini API request failed.')
}

export async function handleApiRequest(req, res) {
  const urlPath = (req.url || '/').split('?')[0]
  const recipientEmail = getEnv('RECIPIENT_EMAIL', 'panwarrajesh2003@gmail.com')

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': getEnv('ALLOWED_ORIGIN', '*'),
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Accept',
    })
    res.end()
    return
  }

  if (req.method === 'GET' && urlPath === '/api/health') {
    const emailConfigured = Boolean(getEnv('RESEND_API_KEY') || getEnv('INQUIRY_WEBHOOK_URL'))
    const aiConfigured = Boolean(getEnv('GEMINI_API_KEY'))
    sendJson(res, 200, {
      ok: true,
      databaseRequired: false,
      recipient: recipientEmail,
      emailConfigured,
      aiConfigured,
    })
    return
  }

  if (req.method === 'POST' && urlPath === '/api/ai/chat') {
    const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown'
    if (isRateLimited(clientIp)) {
      sendJson(res, 429, { ok: false, error: 'Too many AI requests. Please wait a moment.' })
      return
    }
    try {
      const body = await readJsonBody(req)
      const userMessage = String(body.message || '').trim()
      if (!userMessage || userMessage.length > 1500) {
        sendJson(res, 400, { ok: false, error: 'Please provide a valid message (1–1500 chars).' })
        return
      }
      const ai = await askGemini({
        message: userMessage,
        history: body.history,
        profile: body.profile,
        memories: body.memories,
        isPersonalUnlocked: Boolean(body.isPersonalUnlocked),
      })
      if (!ai) {
        sendJson(res, 503, {
          ok: false,
          code: 'AI_NOT_CONFIGURED',
          error: 'GEMINI_API_KEY is missing in server/.env.',
        })
        return
      }
      sendJson(res, 200, { ok: true, mode: 'gemini', model: ai.model, reply: ai.reply })
    } catch (err) {
      sendJson(res, err.status || 502, {
        ok: false,
        error: err.message || 'Gemini AI request failed.',
      })
    }
    return
  }

  if (req.method === 'POST' && urlPath === '/api/inquiries') {
    const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown'
    if (isRateLimited(clientIp)) {
      sendJson(res, 429, {
        ok: false,
        delivered: false,
        error: 'Too many requests. Please wait a few minutes or contact via WhatsApp/Phone.',
      })
      return
    }

    try {
      const body = await readJsonBody(req)
      const { error, status, cleaned } = validateInquiry(body)
      if (error) {
        sendJson(res, status || 400, { ok: false, delivered: false, error })
        return
      }

      const ipHash = crypto.createHash('sha256').update(clientIp).digest('hex').slice(0, 12)
      const delivery = await deliverEmail(cleaned)

      if (!delivery) {
        storeInquiry({ ...cleaned, ipHash, deliveryStatus: 'failed_not_configured' })
        sendJson(res, 503, {
          ok: false,
          delivered: false,
          code: 'DELIVERY_NOT_CONFIGURED',
          error:
            'Backend email credentials (RESEND_API_KEY or INQUIRY_WEBHOOK_URL) are not configured in server/.env yet. No email was sent — please use WhatsApp or Direct Email below.',
        })
        return
      }

      storeInquiry({ ...cleaned, ipHash, deliveryStatus: `sent_${delivery.provider}` })
      sendJson(res, 200, {
        ok: true,
        delivered: true,
        id: cleaned.id,
        message: `Inquiry delivered to ${delivery.recipientEmail}. Rajesh will get back to you soon!`,
      })
    } catch (err) {
      sendJson(res, err.status || 502, {
        ok: false,
        delivered: false,
        error: err.message || 'Email delivery failed on the server.',
      })
    }
    return
  }

  sendJson(res, 404, { ok: false, error: 'Route not found' })
}

export function createInquiryServer() {
  return http.createServer(handleApiRequest)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(getEnv('PORT', '5050'))
  const recipient = getEnv('RECIPIENT_EMAIL', 'panwarrajesh2003@gmail.com')
  const server = createInquiryServer()
  server.listen(port, () => {
    console.log(`Rajesh Portfolio API listening on http://localhost:${port} -> ${recipient}`)
  })
}
