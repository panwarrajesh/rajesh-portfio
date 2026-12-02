import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import https from 'node:https'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const HUB_STATE_FILE = path.join(__dirname, 'data', 'hub-state.json')
const EPHEMERAL_BOOT_SECRET = crypto.randomBytes(32).toString('hex')

const SERVICE_DEFINITIONS = [
  {
    slug: 'gemini',
    name: 'Google Gemini API',
    endpoint: '/api/ai/chat',
    method: 'POST',
    authType: 'api_key',
    envKeys: ['GEMINI_API_KEY'],
    description: 'Generative AI chat, reasoning, summarization & bilingual Q&A.',
  },
  {
    slug: 'books',
    name: 'Google Books API',
    endpoint: '/api/books/search',
    method: 'GET',
    authType: 'public_or_api_key',
    envKeys: ['GOOGLE_BOOKS_API_KEY', 'GOOGLE_API_KEY'],
    description: 'Official Google Books volume search with metadata, authors, ratings & previews.',
  },
  {
    slug: 'translate',
    name: 'Google Translate API',
    endpoint: '/api/translate',
    method: 'POST',
    authType: 'api_key',
    envKeys: ['GOOGLE_TRANSLATE_API_KEY', 'GOOGLE_API_KEY', 'GEMINI_API_KEY'],
    description: 'Official Cloud Translation v2 (with Gemini fallback when configured).',
  },
  {
    slug: 'youtube',
    name: 'YouTube Data API v3',
    endpoint: '/api/youtube/search',
    method: 'GET',
    authType: 'api_key',
    envKeys: ['YOUTUBE_API_KEY', 'GOOGLE_API_KEY'],
    description: 'Official YouTube video & channel search via Google Data v3.',
  },
  {
    slug: 'maps',
    name: 'Google Maps Platform',
    endpoint: '/api/maps/places',
    method: 'GET',
    authType: 'api_key',
    envKeys: ['GOOGLE_MAPS_API_KEY', 'GOOGLE_API_KEY'],
    description: 'Official Google Maps Places Text Search for locations, ratings & coordinates.',
  },
  {
    slug: 'search',
    name: 'Programmable Search API',
    endpoint: '/api/search',
    method: 'GET',
    authType: 'api_key_and_cx',
    envKeys: ['GOOGLE_SEARCH_API_KEY', 'GOOGLE_SEARCH_CX'],
    description: 'Official Google Custom Search JSON API across web indexes.',
  },
  {
    slug: 'drive',
    name: 'Google Drive API v3',
    endpoint: '/api/drive/files',
    method: 'GET',
    authType: 'oauth2',
    envKeys: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REDIRECT_URI'],
    description: 'OAuth 2.0 authenticated list of user Google Drive files.',
  },
  {
    slug: 'calendar',
    name: 'Google Calendar API v3',
    endpoint: '/api/calendar/events',
    method: 'GET',
    authType: 'oauth2',
    envKeys: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REDIRECT_URI'],
    description: 'OAuth 2.0 authenticated upcoming events from primary Google Calendar.',
  },
  {
    slug: 'gmail',
    name: 'Gmail API v1',
    endpoint: '/api/gmail/messages',
    method: 'GET',
    authType: 'oauth2',
    envKeys: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REDIRECT_URI'],
    description: 'OAuth 2.0 authenticated Gmail inbox message subjects & senders.',
  },
]

const memoryState = {
  users: [
    {
      id: 'usr_rajesh_admin',
      name: 'Rajesh Panwar',
      email: 'panwarrajesh2003@gmail.com',
      role: 'admin',
      isActive: true,
      createdAt: '2026-12-01T00:00:00.000Z',
    },
  ],
  apiKeys: [],
  oauthSessions: {},
  requests: [],
  auditLogs: [],
  dailyStats: {},
  monthlyStats: {},
}

const keyRateBuckets = new Map()
let stateLoaded = false

function loadHubStateOnce() {
  if (stateLoaded) return
  stateLoaded = true
  try {
    if (!fs.existsSync(HUB_STATE_FILE)) return
    const raw = JSON.parse(fs.readFileSync(HUB_STATE_FILE, 'utf8') || '{}')
    if (Array.isArray(raw.users) && raw.users.length) memoryState.users = raw.users
    if (Array.isArray(raw.apiKeys)) memoryState.apiKeys = raw.apiKeys
    if (Array.isArray(raw.requests)) memoryState.requests = raw.requests.slice(0, 200)
    if (Array.isArray(raw.auditLogs)) memoryState.auditLogs = raw.auditLogs.slice(0, 100)
    if (raw.dailyStats && typeof raw.dailyStats === 'object') memoryState.dailyStats = raw.dailyStats
    if (raw.monthlyStats && typeof raw.monthlyStats === 'object') memoryState.monthlyStats = raw.monthlyStats
  } catch {
    // Graceful fallback when running on read-only serverless FS
  }
}

function persistHubState(getEnv) {
  if (getEnv('STORE_INQUIRIES', 'true') === 'false') return
  try {
    const dir = path.dirname(HUB_STATE_FILE)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(
      HUB_STATE_FILE,
      JSON.stringify(
        {
          users: memoryState.users,
          apiKeys: memoryState.apiKeys,
          requests: memoryState.requests.slice(0, 200),
          auditLogs: memoryState.auditLogs.slice(0, 100),
          dailyStats: memoryState.dailyStats,
          monthlyStats: memoryState.monthlyStats,
        },
        null,
        2
      ),
      'utf8'
    )
  } catch {
    // Vercel serverless filesystem is read-only outside /tmp; keep clean in-memory state
  }
}

function hashApiKey(plaintextKey) {
  return crypto.createHash('sha256').update(String(plaintextKey || '')).digest('hex')
}

function getSigningSecret(getEnv) {
  const explicit = getEnv('JWT_SECRET')
  if (explicit) return explicit
  // Derive a shared secret across separate Vercel serverless Lambdas from existing env secrets
  const seed = [
    getEnv('OWNER_ACCESS_PIN'),
    getEnv('OWNER_PIN_HASH'),
    getEnv('GEMINI_API_KEY'),
    getEnv('VERCEL_PROJECT_ID'),
  ]
    .filter(Boolean)
    .join('|')
  if (seed) {
    return crypto.createHash('sha256').update(`rajesh-portfolio-jwt-v1:${seed}`).digest('hex')
  }
  return EPHEMERAL_BOOT_SECRET
}

export function signToken(payloadObj, getEnv, expiresSec = 900) {
  const secret = getSigningSecret(getEnv)
  const headerB64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const nowSec = Math.floor(Date.now() / 1000)
  const bodyB64 = Buffer.from(
    JSON.stringify({ ...payloadObj, iat: nowSec, exp: nowSec + expiresSec })
  ).toString('base64url')
  const sig = crypto.createHmac('sha256', secret).update(`${headerB64}.${bodyB64}`).digest('base64url')
  return `${headerB64}.${bodyB64}.${sig}`
}

export function verifyToken(token, getEnv) {
  try {
    const secret = getSigningSecret(getEnv)
    const parts = String(token || '').split('.')
    if (parts.length !== 3) return null
    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(`${parts[0]}.${parts[1]}`)
      .digest('base64url')
    const a = Buffer.from(parts[2])
    const b = Buffer.from(expectedSig)
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'))
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null
    return payload
  } catch {
    return null
  }
}

export function appendAuditLog(action, target, metadata, ipAddress, getEnv, userId = 'usr_rajesh_admin') {
  memoryState.auditLogs.unshift({
    id: `aud_${crypto.randomBytes(6).toString('hex')}`,
    userId,
    action,
    target,
    metadata,
    ipAddress,
    createdAt: new Date().toISOString(),
  })
  if (memoryState.auditLogs.length > 100) memoryState.auditLogs.length = 100
  persistHubState(getEnv)
}

export function httpsRequestJson({ method = 'GET', urlString, headers = {}, body = null, timeoutMs = 8000 }) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlString)
    const req = https.request(
      {
        hostname: u.hostname,
        path: `${u.pathname}${u.search}`,
        method,
        headers,
      },
      (res) => {
        const chunks = []
        res.on('data', (c) => chunks.push(c))
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8')
          let parsed = null
          try {
            parsed = raw ? JSON.parse(raw) : {}
          } catch {
            parsed = { raw }
          }
          resolve({ status: res.statusCode || 500, data: parsed, raw })
        })
      }
    )
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error(`Upstream timeout after ${timeoutMs}ms`))
    })
    req.on('error', reject)
    if (body) req.write(body)
    req.end()
  })
}

export function resolveGeminiApiKey(getEnv) {
  return (
    getEnv('GEMINI_API_KEY') ||
    getEnv('GOOGLE_GEMINI_API_KEY') ||
    getEnv('GOOGLE_API_KEY') ||
    getEnv('VITE_GEMINI_API_KEY') ||
    ''
  )
}

function firstConfiguredEnv(getEnv, keys) {
  for (const k of keys) {
    const v = getEnv(k)
    if (v) return { keyName: k, value: v }
  }
  return null
}

function isAdminAuthorized(req, getEnv) {
  const configuredToken = getEnv('HUB_ADMIN_TOKEN')
  if (!configuredToken) return true
  const headerToken =
    req.headers?.['x-admin-token'] ||
    (String(req.headers?.authorization || '').startsWith('Bearer ')
      ? String(req.headers.authorization).slice(7).trim()
      : '')
  return headerToken === configuredToken
}

function validateAndConsumeApiKey(req, getEnv) {
  loadHubStateOnce()
  const rawKey = String(req.headers?.['x-api-key'] || '').trim()
  if (!rawKey) return { ok: true, keyRecord: null }

  const keyHash = hashApiKey(rawKey)
  const record = memoryState.apiKeys.find((k) => k.keyHash === keyHash)
  if (!record) {
    return { ok: false, status: 401, error: 'Invalid API key provided in x-api-key header.' }
  }
  if (!record.isActive) {
    return { ok: false, status: 403, error: 'This API key is currently deactivated.' }
  }

  const now = Date.now()
  const todayKey = new Date().toISOString().slice(0, 10)
  if (record.dailyUsageDate !== todayKey) {
    record.dailyUsageDate = todayKey
    record.dailyUsageCount = 0
  }
  if (record.dailyUsageCount >= (record.dailyQuota || 1000)) {
    return {
      ok: false,
      status: 429,
      error: `Daily quota (${record.dailyQuota || 1000}) exceeded for key "${record.label}".`,
    }
  }

  const hits = (keyRateBuckets.get(record.id) || []).filter((ts) => now - ts < 60_000)
  if (hits.length >= (record.rateLimitMin || 60)) {
    keyRateBuckets.set(record.id, hits)
    return {
      ok: false,
      status: 429,
      error: `Per-minute rate limit (${record.rateLimitMin || 60}/min) exceeded.`,
    }
  }
  hits.push(now)
  keyRateBuckets.set(record.id, hits)

  record.dailyUsageCount += 1
  record.totalUsage = (record.totalUsage || 0) + 1
  record.lastUsedAt = new Date().toISOString()
  persistHubState(getEnv)
  return { ok: true, keyRecord: record }
}

export function recordHubRequest({ serviceSlug, method, path: reqPath, statusCode, latencyMs, success, errorMessage, ipAddress, apiKeyId }, getEnv) {
  loadHubStateOnce()
  const day = new Date().toISOString().slice(0, 10)
  const month = day.slice(0, 7)

  memoryState.requests.unshift({
    id: `req_${crypto.randomBytes(6).toString('hex')}`,
    serviceSlug,
    method,
    path: reqPath,
    statusCode,
    latencyMs: Math.round(latencyMs || 0),
    success: Boolean(success),
    errorMessage: errorMessage || null,
    apiKeyId: apiKeyId || null,
    ipAddress: ipAddress || 'unknown',
    createdAt: new Date().toISOString(),
  })
  if (memoryState.requests.length > 200) memoryState.requests.length = 200

  for (const [bucketMap, key] of [
    [memoryState.dailyStats, day],
    [memoryState.monthlyStats, month],
  ]) {
    if (!bucketMap[key]) {
      bucketMap[key] = { total: 0, success: 0, failed: 0, totalLatencyMs: 0 }
    }
    bucketMap[key].total += 1
    bucketMap[key][success ? 'success' : 'failed'] += 1
    bucketMap[key].totalLatencyMs += Math.round(latencyMs || 0)
  }
  persistHubState(getEnv)
}

export async function fetchGoogleBooks(query, getEnv) {
  const clean = String(query || '').trim()
  if (!clean || clean.length < 2) {
    throw Object.assign(new Error('Query parameter "q" (min 2 chars) is required.'), { status: 400 })
  }
  const keyInfo = firstConfiguredEnv(getEnv, ['GOOGLE_BOOKS_API_KEY', 'GOOGLE_API_KEY'])
  const keyParam = keyInfo ? `&key=${encodeURIComponent(keyInfo.value)}` : ''
  const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(clean)}&maxResults=6${keyParam}`
  const { status, data } = await httpsRequestJson({ urlString: url, timeoutMs: 7000 })
  if (status >= 400) {
    const rawErr = String(data?.error?.message || `Google Books API error (${status})`)
    if (/quota exceeded/i.test(rawErr) && !keyInfo) {
      throw Object.assign(
        new Error(
          'Google Books shared anonymous quota exceeded — add free GOOGLE_BOOKS_API_KEY in Vercel/server/.env for dedicated quota.'
        ),
        { status: 429, code: 'GOOGLE_BOOKS_KEYLESS_QUOTA_EXCEEDED' }
      )
    }
    throw Object.assign(new Error(rawErr), { status: status === 429 ? 429 : 502 })
  }
  const items = Array.isArray(data?.items)
    ? data.items.map((vol) => {
        const info = vol.volumeInfo || {}
        return {
          id: vol.id,
          title: info.title || 'Untitled',
          subtitle: info.subtitle || '',
          authors: info.authors || [],
          publisher: info.publisher || '',
          publishedDate: info.publishedDate || '',
          pageCount: info.pageCount || null,
          categories: info.categories || [],
          averageRating: info.averageRating || null,
          thumbnail: info.imageLinks?.thumbnail?.replace(/^http:/, 'https:') || '',
          previewLink: info.previewLink || '',
          infoLink: info.infoLink || '',
          description: info.description ? String(info.description).slice(0, 360) : '',
        }
      })
    : []
  return {
    ok: true,
    service: 'books',
    provider: 'Google Books API v1',
    authenticatedWithKey: Boolean(keyInfo),
    query: clean,
    totalItems: data?.totalItems || items.length,
    items,
  }
}

export async function translateTextViaGoogle({ text, target = 'hi', source = '' }, getEnv) {
  const cleanText = String(text || '').trim()
  const cleanTarget = String(target || 'hi').trim()
  if (!cleanText) {
    throw Object.assign(new Error('Request body field "text" is required.'), { status: 400 })
  }

  const translateKey = firstConfiguredEnv(getEnv, ['GOOGLE_TRANSLATE_API_KEY', 'GOOGLE_API_KEY'])
  if (translateKey) {
    const url = `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(translateKey.value)}`
    const payload = JSON.stringify({
      q: cleanText,
      target: cleanTarget,
      ...(source ? { source: String(source).trim() } : {}),
      format: 'text',
    })
    const { status, data } = await httpsRequestJson({
      method: 'POST',
      urlString: url,
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      timeoutMs: 7000,
    })
    if (status < 400 && data?.data?.translations?.[0]) {
      const tr = data.data.translations[0]
      return {
        ok: true,
        service: 'translate',
        provider: 'Google Cloud Translation v2',
        translatedText: tr.translatedText,
        detectedSourceLanguage: tr.detectedSourceLanguage || source || 'auto',
        targetLanguage: cleanTarget,
      }
    }
    throw Object.assign(new Error(data?.error?.message || `Google Translate error (${status})`), { status: 502 })
  }

  const geminiKey = resolveGeminiApiKey(getEnv)
  if (geminiKey) {
    const payload = JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Translate the following text accurately into language code "${cleanTarget}"${source ? ` from "${source}"` : ''}. Respond ONLY with raw JSON {"translatedText":"...","detectedSourceLanguage":"..."} without markdown.\n\nText: ${cleanText}`,
            },
          ],
        },
      ],
      generationConfig: { temperature: 0.1 },
    })

    const endpoints = [
      {
        url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey },
      },
      {
        url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey },
      },
      ...(geminiKey.startsWith('AQ.')
        ? [
            {
              url: `https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
              headers: { 'Content-Type': 'application/json' },
            },
          ]
        : []),
    ]

    let lastTranslateErr = 'Gemini translation failed'
    for (const ep of endpoints) {
      const { status, data } = await httpsRequestJson({
        method: 'POST',
        urlString: ep.url,
        headers: ep.headers,
        body: payload,
        timeoutMs: 9000,
      })
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text
      if (status < 400 && rawText) {
        const cleanedJson = String(rawText)
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim()
        const parsed = JSON.parse(cleanedJson)
        return {
          ok: true,
          service: 'translate',
          provider: 'Google Gemini Translation Engine',
          translatedText: parsed.translatedText,
          detectedSourceLanguage: parsed.detectedSourceLanguage || source || 'auto',
          targetLanguage: cleanTarget,
        }
      }
      lastTranslateErr = data?.error?.message || `Translation HTTP ${status}`
    }
    throw Object.assign(new Error(lastTranslateErr), { status: 502 })
  }

  throw Object.assign(
    new Error('GOOGLE_TRANSLATE_API_KEY (or GEMINI_API_KEY) is not configured in environment variables.'),
    { status: 503, code: 'SERVICE_NOT_CONFIGURED' }
  )
}

export async function searchYouTubeOfficial(query, getEnv) {
  const clean = String(query || '').trim()
  if (!clean) throw Object.assign(new Error('Query parameter "q" is required.'), { status: 400 })
  const keyInfo = firstConfiguredEnv(getEnv, ['YOUTUBE_API_KEY', 'GOOGLE_API_KEY'])
  if (!keyInfo) {
    throw Object.assign(
      new Error('YOUTUBE_API_KEY (or GOOGLE_API_KEY with YouTube Data API v3 enabled) is not configured.'),
      { status: 503, code: 'SERVICE_NOT_CONFIGURED' }
    )
  }
  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=5&q=${encodeURIComponent(clean)}&key=${encodeURIComponent(keyInfo.value)}`
  const { status, data } = await httpsRequestJson({ urlString: url, timeoutMs: 7000 })
  if (status >= 400) {
    throw Object.assign(new Error(data?.error?.message || `YouTube Data API v3 error (${status})`), { status: 502 })
  }
  const items = (data?.items || []).map((it) => ({
    videoId: it.id?.videoId,
    title: it.snippet?.title,
    channelTitle: it.snippet?.channelTitle,
    publishedAt: it.snippet?.publishedAt,
    description: it.snippet?.description,
    thumbnail: it.snippet?.thumbnails?.high?.url || it.snippet?.thumbnails?.default?.url || '',
    url: `https://www.youtube.com/watch?v=${it.id?.videoId}`,
  }))
  return { ok: true, service: 'youtube', provider: 'YouTube Data API v3', query: clean, items }
}

export async function searchMapsPlacesOfficial(query, getEnv) {
  const clean = String(query || '').trim()
  if (!clean) throw Object.assign(new Error('Query parameter "query" is required.'), { status: 400 })
  const keyInfo = firstConfiguredEnv(getEnv, ['GOOGLE_MAPS_API_KEY', 'GOOGLE_API_KEY'])
  if (!keyInfo) {
    throw Object.assign(
      new Error('GOOGLE_MAPS_API_KEY (or GOOGLE_API_KEY with Places API enabled) is not configured.'),
      { status: 503, code: 'SERVICE_NOT_CONFIGURED' }
    )
  }
  const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(clean)}&key=${encodeURIComponent(keyInfo.value)}`
  const { status, data } = await httpsRequestJson({ urlString: url, timeoutMs: 7000 })
  if (status >= 400 || (data?.status && !['OK', 'ZERO_RESULTS'].includes(data.status))) {
    throw Object.assign(new Error(data?.error_message || data?.status || `Google Maps error (${status})`), {
      status: 502,
    })
  }
  const places = (data?.results || []).slice(0, 6).map((p) => ({
    name: p.name,
    placeId: p.place_id,
    formattedAddress: p.formatted_address,
    rating: p.rating || null,
    userRatingsTotal: p.user_ratings_total || 0,
    location: p.geometry?.location || null,
    openNow: p.opening_hours?.open_now ?? null,
    types: p.types || [],
  }))
  return { ok: true, service: 'maps', provider: 'Google Maps Places API', query: clean, places }
}

export async function searchGoogleProgrammable(query, getEnv) {
  const clean = String(query || '').trim()
  if (!clean) throw Object.assign(new Error('Query parameter "q" is required.'), { status: 400 })
  const keyInfo = firstConfiguredEnv(getEnv, ['GOOGLE_SEARCH_API_KEY', 'GOOGLE_API_KEY'])
  const cx = getEnv('GOOGLE_SEARCH_CX')
  if (!keyInfo || !cx) {
    throw Object.assign(
      new Error('GOOGLE_SEARCH_API_KEY and GOOGLE_SEARCH_CX are required for Programmable Search API.'),
      { status: 503, code: 'SERVICE_NOT_CONFIGURED' }
    )
  }
  const url = `https://www.googleapis.com/customsearch/v1?key=${encodeURIComponent(keyInfo.value)}&cx=${encodeURIComponent(cx)}&q=${encodeURIComponent(clean)}&num=5`
  const { status, data } = await httpsRequestJson({ urlString: url, timeoutMs: 7000 })
  if (status >= 400) {
    throw Object.assign(new Error(data?.error?.message || `Google Custom Search error (${status})`), { status: 502 })
  }
  const items = (data?.items || []).map((it) => ({
    title: it.title,
    link: it.link,
    snippet: it.snippet,
    displayLink: it.displayLink,
  }))
  return { ok: true, service: 'search', provider: 'Google Custom Search JSON API', query: clean, items }
}

async function resolveOAuthAccessToken(req, getEnv) {
  const directBearer = req.headers?.['x-google-access-token']
  if (directBearer) return String(directBearer).trim()

  const authHeader = String(req.headers?.authorization || '')
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim()
    const payload = verifyToken(token, getEnv)
    if (payload?.sid && memoryState.oauthSessions[payload.sid]) {
      const sess = memoryState.oauthSessions[payload.sid]
      if (sess.expiresAt > Date.now() + 30_000) return sess.accessToken
      if (sess.refreshToken) {
        const refreshed = await refreshGoogleAccessToken(sess.refreshToken, getEnv)
        if (refreshed?.access_token) {
          sess.accessToken = refreshed.access_token
          sess.expiresAt = Date.now() + Number(refreshed.expires_in || 3600) * 1000
          return sess.accessToken
        }
      }
    }
  }
  return ''
}

async function refreshGoogleAccessToken(refreshToken, getEnv) {
  const clientId = getEnv('GOOGLE_CLIENT_ID')
  const clientSecret = getEnv('GOOGLE_CLIENT_SECRET')
  if (!clientId || !clientSecret || !refreshToken) return null
  const form = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  }).toString()
  const { status, data } = await httpsRequestJson({
    method: 'POST',
    urlString: 'https://oauth2.googleapis.com/token',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
    timeoutMs: 7000,
  })
  return status < 400 ? data : null
}

function getServiceStatusList(getEnv) {
  return SERVICE_DEFINITIONS.map((svc) => {
    const missingEnv = svc.envKeys.filter((k) => !getEnv(k))
    let configured = false
    if (svc.slug === 'books') {
      configured = true
    } else if (svc.slug === 'search') {
      configured = Boolean(firstConfiguredEnv(getEnv, ['GOOGLE_SEARCH_API_KEY', 'GOOGLE_API_KEY']) && getEnv('GOOGLE_SEARCH_CX'))
    } else if (svc.slug === 'drive' || svc.slug === 'calendar' || svc.slug === 'gmail') {
      configured = Boolean(getEnv('GOOGLE_CLIENT_ID') && getEnv('GOOGLE_CLIENT_SECRET') && getEnv('GOOGLE_REDIRECT_URI'))
    } else {
      configured = Boolean(firstConfiguredEnv(getEnv, svc.envKeys))
    }
    const reqs = memoryState.requests.filter((r) => r.serviceSlug === svc.slug)
    const failed = reqs.filter((r) => !r.success).length
    const avgLatencyMs = reqs.length
      ? Math.round(reqs.reduce((sum, r) => sum + (r.latencyMs || 0), 0) / reqs.length)
      : 0

    return {
      slug: svc.slug,
      name: svc.name,
      endpoint: svc.endpoint,
      method: svc.method,
      authType: svc.authType,
      configured,
      requiredEnvVars: svc.envKeys,
      missingEnvVars: missingEnv,
      requestsCount: reqs.length,
      failedCount: failed,
      avgLatencyMs,
      description: svc.description,
    }
  })
}

export function buildOpenApiSpec(baseUrl = '') {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Universal Google API Hub — Rajesh Panwar',
      version: '1.0.0',
      description:
        'Centralized REST API gateway integrating official Google services (Gemini, Books, Translate, Maps, YouTube Data v3, Programmable Search, Drive, Calendar, Gmail) with API key authentication, rate limiting, quotas & audit logging.',
    },
    servers: [{ url: baseUrl || '/' }],
    components: {
      securitySchemes: {
        ApiKeyAuth: { type: 'apiKey', in: 'header', name: 'x-api-key' },
        BearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
    },
    paths: {
      '/api/books/search': {
        get: {
          summary: 'Search books via Google Books API v1',
          parameters: [{ name: 'q', in: 'query', required: true, schema: { type: 'string', example: 'Clean Code' } }],
          responses: { '200': { description: 'Matched book volumes' }, '400': { description: 'Missing query parameter' } },
        },
      },
      '/api/ai/chat': {
        post: {
          summary: 'Chat with Google Gemini API (+ real-time web context)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['message'],
                  properties: { message: { type: 'string', example: 'Explain REST API caching briefly' } },
                },
              },
            },
          },
          responses: { '200': { description: 'Gemini response' }, '503': { description: 'GEMINI_API_KEY missing' } },
        },
      },
      '/api/translate': {
        post: {
          summary: 'Translate text using Google Cloud Translation v2 (or Gemini fallback)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['text', 'target'],
                  properties: {
                    text: { type: 'string', example: 'Hello, how are you?' },
                    target: { type: 'string', example: 'hi' },
                    source: { type: 'string', example: 'en' },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Translated text payload' }, '503': { description: 'Credentials missing' } },
        },
      },
      '/api/youtube/search': {
        get: {
          summary: 'Search YouTube videos via YouTube Data API v3',
          parameters: [{ name: 'q', in: 'query', required: true, schema: { type: 'string', example: 'React tutorial' } }],
          responses: { '200': { description: 'YouTube video items' }, '503': { description: 'YOUTUBE_API_KEY missing' } },
        },
      },
      '/api/maps/places': {
        get: {
          summary: 'Search places via Google Maps Places API',
          parameters: [{ name: 'query', in: 'query', required: true, schema: { type: 'string', example: 'schools in Palwal' } }],
          responses: { '200': { description: 'Places results' }, '503': { description: 'GOOGLE_MAPS_API_KEY missing' } },
        },
      },
      '/api/search': {
        get: {
          summary: 'Web search via Google Programmable Search JSON API',
          parameters: [{ name: 'q', in: 'query', required: true, schema: { type: 'string', example: 'React 19' } }],
          responses: { '200': { description: 'Search results' }, '503': { description: 'Search CX/Key missing' } },
        },
      },
      '/api/drive/files': {
        get: {
          summary: 'List user files from Google Drive API v3 (OAuth 2.0)',
          security: [{ BearerAuth: [] }],
          responses: { '200': { description: 'Drive files list' }, '401': { description: 'Google OAuth required' } },
        },
      },
      '/api/calendar/events': {
        get: {
          summary: 'List upcoming events from Google Calendar API v3 (OAuth 2.0)',
          security: [{ BearerAuth: [] }],
          responses: { '200': { description: 'Calendar events list' }, '401': { description: 'Google OAuth required' } },
        },
      },
      '/api/gmail/messages': {
        get: {
          summary: 'List recent inbox messages from Gmail API v1 (OAuth 2.0)',
          security: [{ BearerAuth: [] }],
          responses: { '200': { description: 'Gmail messages metadata' }, '401': { description: 'Google OAuth required' } },
        },
      },
      '/api/hub/status': {
        get: { summary: 'Get service readiness and health across all 9 Google APIs', responses: { '200': { description: 'Status payload' } } },
      },
      '/api/hub/keys': {
        get: { summary: 'List registered Hub API keys (masked)', responses: { '200': { description: 'API key list' } } },
        post: { summary: 'Generate a new Hub API key with quotas & rate limit', responses: { '201': { description: 'Created key' } } },
      },
    },
  }
}

export async function handleGoogleHubRoute({ req, res, urlPath, fullUrl, readJsonBody, sendJson, getEnv }) {
  loadHubStateOnce()
  const startedAt = Date.now()
  const clientIp = req.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown'
  const ipHash = crypto.createHash('sha256').update(clientIp).digest('hex').slice(0, 12)
  const parsedUrl = new URL(fullUrl || urlPath, 'http://localhost')

  // Public Docs & Status & Key Admin endpoints
  if (req.method === 'GET' && urlPath === '/api/hub/status') {
    sendJson(res, 200, {
      ok: true,
      services: getServiceStatusList(getEnv),
      oauthConfigured: Boolean(getEnv('GOOGLE_CLIENT_ID') && getEnv('GOOGLE_CLIENT_SECRET') && getEnv('GOOGLE_REDIRECT_URI')),
      databaseMode: getEnv('DATABASE_URL') ? 'postgresql-configured' : 'json-memory-fallback',
    })
    return true
  }

  if (req.method === 'GET' && urlPath === '/api/hub/openapi.json') {
    sendJson(res, 200, buildOpenApiSpec())
    return true
  }

  if (req.method === 'GET' && urlPath === '/api/hub/analytics') {
    const reqs = memoryState.requests
    const failed = reqs.filter((r) => !r.success).length
    const avgLatencyMs = reqs.length
      ? Math.round(reqs.reduce((sum, r) => sum + (r.latencyMs || 0), 0) / reqs.length)
      : 0
    sendJson(res, 200, {
      ok: true,
      summary: {
        totalRequests: reqs.length,
        failedRequests: failed,
        successRate: reqs.length ? Math.round(((reqs.length - failed) / reqs.length) * 100) : 100,
        avgLatencyMs,
        activeApiKeys: memoryState.apiKeys.filter((k) => k.isActive).length,
        totalApiKeys: memoryState.apiKeys.length,
      },
      services: getServiceStatusList(getEnv),
      dailyStats: memoryState.dailyStats,
      monthlyStats: memoryState.monthlyStats,
      recentLogs: reqs.slice(0, 40),
      auditLogs: memoryState.auditLogs.slice(0, 25),
      users: memoryState.users,
    })
    return true
  }

  if (urlPath === '/api/hub/keys' || urlPath.startsWith('/api/hub/keys/')) {
    if (!isAdminAuthorized(req, getEnv)) {
      sendJson(res, 401, { ok: false, error: 'Invalid or missing HUB_ADMIN_TOKEN.' })
      return true
    }

    if (req.method === 'GET' && urlPath === '/api/hub/keys') {
      sendJson(res, 200, {
        ok: true,
        keys: memoryState.apiKeys.map(({ keyHash, ...safe }) => safe),
      })
      return true
    }

    if (req.method === 'POST' && urlPath === '/api/hub/keys') {
      const body = await readJsonBody(req)
      const label = String(body.label || '').trim().slice(0, 60) || 'Developer App Key'
      const rateLimitMin = Math.min(Math.max(Number(body.rateLimitMin) || 60, 5), 600)
      const dailyQuota = Math.min(Math.max(Number(body.dailyQuota) || 1000, 10), 100000)
      const monthlyQuota = Math.min(Math.max(Number(body.monthlyQuota) || 25000, 100), 2000000)
      const plaintextKey = `rphub_live_${crypto.randomBytes(16).toString('hex')}`
      const record = {
        id: `key_${crypto.randomBytes(6).toString('hex')}`,
        userId: 'usr_rajesh_admin',
        label,
        keyPrefix: `${plaintextKey.slice(0, 16)}...${plaintextKey.slice(-4)}`,
        keyHash: hashApiKey(plaintextKey),
        isActive: true,
        rateLimitMin,
        dailyQuota,
        monthlyQuota,
        dailyUsageDate: new Date().toISOString().slice(0, 10),
        dailyUsageCount: 0,
        totalUsage: 0,
        lastUsedAt: null,
        createdAt: new Date().toISOString(),
      }
      memoryState.apiKeys.unshift(record)
      appendAuditLog('API_KEY_CREATED', record.id, { label, rateLimitMin, dailyQuota }, ipHash, getEnv)
      const { keyHash, ...safeRecord } = record
      sendJson(res, 201, { ok: true, apiKey: safeRecord, plaintextKey })
      return true
    }

    const keyId = urlPath.replace('/api/hub/keys/', '').trim()
    const target = memoryState.apiKeys.find((k) => k.id === keyId)
    if (!target) {
      sendJson(res, 404, { ok: false, error: 'API key not found.' })
      return true
    }

    if (req.method === 'PATCH') {
      const body = await readJsonBody(req)
      if (typeof body.isActive === 'boolean') target.isActive = body.isActive
      if (body.rateLimitMin) target.rateLimitMin = Math.min(Math.max(Number(body.rateLimitMin), 5), 600)
      if (body.dailyQuota) target.dailyQuota = Math.min(Math.max(Number(body.dailyQuota), 10), 100000)
      appendAuditLog(
        target.isActive ? 'API_KEY_ACTIVATED' : 'API_KEY_DEACTIVATED',
        target.id,
        { label: target.label },
        ipHash,
        getEnv
      )
      const { keyHash, ...safe } = target
      sendJson(res, 200, { ok: true, apiKey: safe })
      return true
    }

    if (req.method === 'DELETE') {
      memoryState.apiKeys = memoryState.apiKeys.filter((k) => k.id !== keyId)
      appendAuditLog('API_KEY_DELETED', keyId, { label: target.label }, ipHash, getEnv)
      sendJson(res, 200, { ok: true, deletedId: keyId })
      return true
    }
  }

  // Official Google OAuth 2.0 Consent & Token Callback
  if (req.method === 'GET' && urlPath === '/api/oauth/google/url') {
    const clientId = getEnv('GOOGLE_CLIENT_ID')
    const redirectUri = getEnv('GOOGLE_REDIRECT_URI')
    if (!clientId || !redirectUri) {
      sendJson(res, 503, {
        ok: false,
        code: 'OAUTH_NOT_CONFIGURED',
        error: 'Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REDIRECT_URI in environment variables.',
      })
      return true
    }
    const state = signToken({ nonce: crypto.randomBytes(8).toString('hex') }, getEnv, 600)
    const scopes = [
      'openid',
      'email',
      'profile',
      'https://www.googleapis.com/auth/drive.metadata.readonly',
      'https://www.googleapis.com/auth/calendar.readonly',
      'https://www.googleapis.com/auth/gmail.readonly',
    ].join(' ')
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scopes)}&access_type=offline&prompt=consent&state=${encodeURIComponent(state)}`
    sendJson(res, 200, { ok: true, authUrl })
    return true
  }

  if (req.method === 'GET' && urlPath === '/api/oauth/google/callback') {
    const code = parsedUrl.searchParams.get('code')
    const state = parsedUrl.searchParams.get('state')
    const oauthErr = parsedUrl.searchParams.get('error')
    if (oauthErr) {
      sendJson(res, 400, { ok: false, error: `Google OAuth denied: ${oauthErr}` })
      return true
    }
    if (!code || !verifyToken(state, getEnv)) {
      sendJson(res, 400, { ok: false, error: 'Invalid or expired OAuth state or missing authorization code.' })
      return true
    }
    const clientId = getEnv('GOOGLE_CLIENT_ID')
    const clientSecret = getEnv('GOOGLE_CLIENT_SECRET')
    const redirectUri = getEnv('GOOGLE_REDIRECT_URI')
    if (!clientId || !clientSecret || !redirectUri) {
      sendJson(res, 503, { ok: false, error: 'Google OAuth credentials missing on server.' })
      return true
    }
    const form = new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }).toString()
    const { status, data } = await httpsRequestJson({
      method: 'POST',
      urlString: 'https://oauth2.googleapis.com/token',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
      timeoutMs: 8000,
    })
    if (status >= 400 || !data?.access_token) {
      sendJson(res, 502, { ok: false, error: data?.error_description || 'Token exchange failed.' })
      return true
    }
    const sid = crypto.randomBytes(12).toString('hex')
    memoryState.oauthSessions[sid] = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token || '',
      expiresAt: Date.now() + Number(data.expires_in || 3600) * 1000,
    }
    const hubSessionJwt = signToken({ sid, scope: data.scope || '' }, getEnv, 86400)
    appendAuditLog('GOOGLE_OAUTH_CONNECTED', sid, { scope: data.scope || '' }, ipHash, getEnv)
    sendJson(res, 200, { ok: true, token: hubSessionJwt, expiresIn: data.expires_in })
    return true
  }

  // Unified Gateway Endpoints
  const serviceRouteMap = {
    '/api/books/search': 'books',
    '/api/translate': 'translate',
    '/api/youtube/search': 'youtube',
    '/api/maps/places': 'maps',
    '/api/search': 'search',
    '/api/drive/files': 'drive',
    '/api/calendar/events': 'calendar',
    '/api/gmail/messages': 'gmail',
  }
  const serviceSlug = serviceRouteMap[urlPath]
  if (!serviceSlug) return false

  const keyCheck = validateAndConsumeApiKey(req, getEnv)
  if (!keyCheck.ok) {
    recordHubRequest(
      {
        serviceSlug,
        method: req.method,
        path: urlPath,
        statusCode: keyCheck.status,
        latencyMs: Date.now() - startedAt,
        success: false,
        errorMessage: keyCheck.error,
        ipAddress: ipHash,
      },
      getEnv
    )
    sendJson(res, keyCheck.status, { ok: false, error: keyCheck.error })
    return true
  }

  try {
    let result = null
    if (req.method === 'GET' && urlPath === '/api/books/search') {
      result = await fetchGoogleBooks(parsedUrl.searchParams.get('q') || '', getEnv)
    } else if (req.method === 'POST' && urlPath === '/api/translate') {
      const body = await readJsonBody(req)
      result = await translateTextViaGoogle(body, getEnv)
    } else if (req.method === 'GET' && urlPath === '/api/youtube/search') {
      result = await searchYouTubeOfficial(parsedUrl.searchParams.get('q') || '', getEnv)
    } else if (req.method === 'GET' && urlPath === '/api/maps/places') {
      result = await searchMapsPlacesOfficial(parsedUrl.searchParams.get('query') || parsedUrl.searchParams.get('q') || '', getEnv)
    } else if (req.method === 'GET' && urlPath === '/api/search') {
      result = await searchGoogleProgrammable(parsedUrl.searchParams.get('q') || '', getEnv)
    } else if (req.method === 'GET' && urlPath === '/api/drive/files') {
      const accessToken = await resolveOAuthAccessToken(req, getEnv)
      if (!accessToken) {
        throw Object.assign(new Error('Google OAuth 2.0 session or x-google-access-token required for Drive.'), {
          status: 401,
          code: 'OAUTH_REQUIRED',
        })
      }
      const { status, data } = await httpsRequestJson({
        urlString: 'https://www.googleapis.com/drive/v3/files?pageSize=10&fields=files(id,name,mimeType,modifiedTime,webViewLink)',
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      if (status >= 400) throw Object.assign(new Error(data?.error?.message || 'Drive API failed'), { status })
      result = { ok: true, service: 'drive', files: data?.files || [] }
    } else if (req.method === 'GET' && urlPath === '/api/calendar/events') {
      const accessToken = await resolveOAuthAccessToken(req, getEnv)
      if (!accessToken) {
        throw Object.assign(new Error('Google OAuth 2.0 session or x-google-access-token required for Calendar.'), {
          status: 401,
          code: 'OAUTH_REQUIRED',
        })
      }
      const nowIso = encodeURIComponent(new Date().toISOString())
      const { status, data } = await httpsRequestJson({
        urlString: `https://www.googleapis.com/calendar/v3/calendars/primary/events?maxResults=10&singleEvents=true&orderBy=startTime&timeMin=${nowIso}`,
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      if (status >= 400) throw Object.assign(new Error(data?.error?.message || 'Calendar API failed'), { status })
      result = { ok: true, service: 'calendar', events: data?.items || [] }
    } else if (req.method === 'GET' && urlPath === '/api/gmail/messages') {
      const accessToken = await resolveOAuthAccessToken(req, getEnv)
      if (!accessToken) {
        throw Object.assign(new Error('Google OAuth 2.0 session or x-google-access-token required for Gmail.'), {
          status: 401,
          code: 'OAUTH_REQUIRED',
        })
      }
      const { status, data } = await httpsRequestJson({
        urlString: 'https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=10',
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      if (status >= 400) throw Object.assign(new Error(data?.error?.message || 'Gmail API failed'), { status })
      result = { ok: true, service: 'gmail', messages: data?.messages || [], resultSizeEstimate: data?.resultSizeEstimate || 0 }
    } else {
      throw Object.assign(new Error(`Method ${req.method} not allowed for ${urlPath}`), { status: 405 })
    }

    const latencyMs = Date.now() - startedAt
    recordHubRequest(
      {
        serviceSlug,
        method: req.method,
        path: urlPath,
        statusCode: 200,
        latencyMs,
        success: true,
        apiKeyId: keyCheck.keyRecord?.id,
        ipAddress: ipHash,
      },
      getEnv
    )
    sendJson(res, 200, { ...result, latencyMs })
    return true
  } catch (err) {
    const statusCode = err.status || 502
    recordHubRequest(
      {
        serviceSlug,
        method: req.method,
        path: urlPath,
        statusCode,
        latencyMs: Date.now() - startedAt,
        success: false,
        errorMessage: err.message,
        apiKeyId: keyCheck.keyRecord?.id,
        ipAddress: ipHash,
      },
      getEnv
    )
    sendJson(res, statusCode, { ok: false, service: serviceSlug, code: err.code || 'UPSTREAM_ERROR', error: err.message })
    return true
  }
}
