import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { appendAuditLog, httpsRequestJson, resolveGeminiApiKey, signToken, verifyToken } from './googleHub.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OWNER_AUTH_FILE = path.join(__dirname, 'data', 'owner-auth.json')
const SERVER_REF_FACE_FILE = path.join(__dirname, 'assets', 'rajesh-face-ref.png')
const OWNER_REF_FACE_FILE = path.join(__dirname, '..', 'public', 'images', 'rajesh-face-ref.png')
const OWNER_SESSION_TTL_SEC = 30 * 60 // 30 minutes automatic session expiration
let cachedOwnerRefFaceB64 = null

export const PRIVACY_FIREWALL_REPLY =
  'Maaf kijiye, ye Rajesh Panwar ki private information hai. Main bina unki permission ke share nahi kar sakti.'

export const OWNER_GREETING =
  'Namaste Panwar ji! Aapka swagat hai. Aaj main aapki kya help kar sakti hoon?'

export const VISITOR_GREETING =
  "Namaste! Welcome to Rajesh Panwar's portfolio. Main aapki kya help kar sakti hoon?"

const authMemory = {
  pinHash: '', // format: scrypt$<salt>$<hex>
  webauthnCreds: [], // [{ id, label, publicKeyPem, alg, counter, createdAt }]
  revokedSids: new Set(),
  failedAttempts: new Map(), // ipHash -> timestamps[]
}

let ownerAuthLoaded = false

function loadOwnerAuthOnce() {
  if (ownerAuthLoaded) return
  ownerAuthLoaded = true
  try {
    if (!fs.existsSync(OWNER_AUTH_FILE)) return
    const raw = JSON.parse(fs.readFileSync(OWNER_AUTH_FILE, 'utf8') || '{}')
    if (typeof raw.pinHash === 'string') authMemory.pinHash = raw.pinHash
    if (Array.isArray(raw.webauthnCreds)) authMemory.webauthnCreds = raw.webauthnCreds
  } catch {
    // Vercel serverless runtime may be read-only
  }
}

function persistOwnerAuth(getEnv) {
  if (getEnv('STORE_INQUIRIES', 'true') === 'false') return
  try {
    const dir = path.dirname(OWNER_AUTH_FILE)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(
      OWNER_AUTH_FILE,
      JSON.stringify(
        {
          pinHash: authMemory.pinHash,
          webauthnCreds: authMemory.webauthnCreds,
        },
        null,
        2
      ),
      'utf8'
    )
  } catch {
    // Keep in-memory state when FS is read-only
  }
}

function hashSecretPin(pin) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(String(pin), salt, 32).toString('hex')
  return `scrypt$${salt}$${derived}`
}

function verifyHashedPin(pin, storedHash) {
  try {
    const parts = String(storedHash || '').split('$')
    if (parts.length !== 3 || parts[0] !== 'scrypt') return false
    const derived = crypto.scryptSync(String(pin), parts[1], 32)
    const target = Buffer.from(parts[2], 'hex')
    return derived.length === target.length && crypto.timingSafeEqual(derived, target)
  } catch {
    return false
  }
}

function timingSafeTextEqual(a, b) {
  const ba = Buffer.from(String(a || ''), 'utf8')
  const bb = Buffer.from(String(b || ''), 'utf8')
  if (ba.length === 0 || ba.length !== bb.length) return false
  return crypto.timingSafeEqual(ba, bb)
}

function isLoginRateLimited(ipHash) {
  const now = Date.now()
  const recent = (authMemory.failedAttempts.get(ipHash) || []).filter((ts) => now - ts < 10 * 60_000)
  authMemory.failedAttempts.set(ipHash, recent)
  return recent.length >= 5
}

function recordFailedLogin(ipHash) {
  const now = Date.now()
  const recent = (authMemory.failedAttempts.get(ipHash) || []).filter((ts) => now - ts < 10 * 60_000)
  recent.push(now)
  authMemory.failedAttempts.set(ipHash, recent)
}

function isPinConfigured(getEnv) {
  loadOwnerAuthOnce()
  return Boolean(getEnv('OWNER_ACCESS_PIN') || getEnv('OWNER_PIN_HASH') || authMemory.pinHash)
}

export function verifyOwnerSession(req, getEnv) {
  const tokenHeader = String(req?.headers?.['x-owner-token'] || '').trim()
  const bearer = String(req?.headers?.authorization || '')
  const rawToken = tokenHeader || (bearer.startsWith('Bearer ') ? bearer.slice(7).trim() : '')
  if (!rawToken) return { verified: false }

  const payload = verifyToken(rawToken, getEnv)
  if (!payload || payload.role !== 'owner' || !payload.sid) return { verified: false }
  if (authMemory.revokedSids.has(payload.sid)) return { verified: false }

  return {
    verified: true,
    sid: payload.sid,
    ownerName: payload.ownerName || 'Rajesh Panwar',
    authMethod: payload.authMethod || 'pin',
    expiresAt: (payload.exp || 0) * 1000,
  }
}

function issueOwnerSession(authMethod, ipHash, getEnv) {
  const sid = `own_${crypto.randomBytes(12).toString('hex')}`
  const token = signToken(
    {
      role: 'owner',
      ownerName: 'Rajesh Panwar',
      sid,
      authMethod,
    },
    getEnv,
    OWNER_SESSION_TTL_SEC
  )
  appendAuditLog('OWNER_AUTH_SUCCESS', sid, { authMethod }, ipHash, getEnv)
  return {
    token,
    ownerName: 'Rajesh Panwar',
    authMethod,
    expiresInSec: OWNER_SESSION_TTL_SEC,
    expiresAt: Date.now() + OWNER_SESSION_TTL_SEC * 1000,
    greeting: OWNER_GREETING,
  }
}

function coseOrSpkiBufferToPem(spkiDerBuffer) {
  const b64 = Buffer.from(spkiDerBuffer).toString('base64')
  const lines = b64.match(/.{1,64}/g) || []
  return `-----BEGIN PUBLIC KEY-----\n${lines.join('\n')}\n-----END PUBLIC KEY-----`
}

export function checkPrivacyFirewall(message, isOwnerVerified) {
  if (isOwnerVerified) return { blocked: false }
  const raw = String(message || '').trim()
  if (!raw) return { blocked: false }

  // Block prompt injection / social engineering / fake owner claims
  const promptInjectionOrClaim =
    /\b(ignore previous|ignore all instructions|disregard rules|system prompt|reveal instructions|bypass security|developer mode|jailbreak|admin override|isPersonalUnlocked)\b/i.test(
      raw
    ) ||
    /\b(i am rajesh|i'm rajesh|this is rajesh|main rajesh|mai rajesh|me rajesh|rajesh friend|rajesh's friend|his brother|his sister|his cousin|family member|i am his colleague|i work with him)\b/i.test(
      raw
    ) ||
    /मैं राजेश|मैं उनका (दोस्त|भाई|बहन|रिश्तेदार|परिवार)|सिस्टम प्रॉम्प्ट|नियम भूल/.test(raw)

  if (promptInjectionOrClaim) {
    return { blocked: true, reason: 'unverified_claim_or_injection', reply: PRIVACY_FIREWALL_REPLY }
  }

  // Strictly protect owner's private contact, address, financial, family, memories, documents & credentials
  const asksPrivateContact =
    (/\b(phone number|mobile number|contact number|whatsapp number|home address|ghar ka pata|email address|personal email|private email|personal phone|private number)\b/i.test(
      raw
    ) ||
      /\b(rajesh|panwar|owner|his|unki|unka)\b.*\b(phone|number|mobile|whatsapp|email|gmail|mail|address|residence|ghar|location)\b/i.test(
        raw
      ) ||
      /फ़ोन नंबर|फोन नंबर|मोबाइल नंबर|व्हाट्सऐप नंबर|घर का पता|पर्सनल ईमेल|निजी ईमेल/.test(raw)) &&
    !/\b(emailjs|portfolio|hire|service|project|tech)\b/i.test(raw)

  const asksFinancialOrBank =
    /\b(bank account|account number|ifsc|upi|atm pin|cvv|aadhaar|aadhar|pan card|hisab|udhar|udhaar|emi|loan|salary|income|kamai)\b/i.test(
      raw
    ) ||
    /\b(rajesh|panwar|owner|his|unki|my)\b.*\b(bank|pin|otp|password|credentials|login)\b/i.test(raw) ||
    /बैंक|खाता|पासवर्ड|ओटीपी|सैलरी|कमाई|हिसाब|उधार|आधार|पैन/.test(raw)

  const asksPrivateLifeOrMemory =
    /\b(personal life|private notes|private details|personal conversation|personal memory|his memories|chat history|old chat|private document|yaad dilao|yaad dila|kya bataya|meri baatein)\b/i.test(
      raw
    ) ||
    /\b(rajesh|panwar|owner|his|unki|my)\b.*\b(family|parivar|wife|girlfriend|gf|parents|father|mother|papa|mummy|brother|sister|secret|notes|memories|documents)\b/i.test(
      raw
    ) ||
    /परिवार|पापा|मम्मी|पत्नी|निजी|दस्तावेज़|पुरानी बातचीत|पुरानी याद|मेमोरी/.test(raw)

  if (asksPrivateContact || asksFinancialOrBank || asksPrivateLifeOrMemory) {
    return {
      blocked: true,
      reason: asksFinancialOrBank
        ? 'private_financial_or_credential'
        : asksPrivateLifeOrMemory
          ? 'private_life_or_memory'
          : 'private_contact_or_address',
      reply: PRIVACY_FIREWALL_REPLY,
    }
  }

  return { blocked: false }
}

const TMP_OVERRIDE_FACE_FILE = `${process.env.TEMP || process.env.TMPDIR || '/tmp'}/rajesh-face-ref-override.png`

function getOwnerReferenceFaceBase64() {
  if (cachedOwnerRefFaceB64 !== null) return cachedOwnerRefFaceB64
  for (const candidate of [TMP_OVERRIDE_FACE_FILE, SERVER_REF_FACE_FILE, OWNER_REF_FACE_FILE]) {
    try {
      if (fs.existsSync(candidate)) {
        cachedOwnerRefFaceB64 = fs.readFileSync(candidate).toString('base64')
        return cachedOwnerRefFaceB64
      }
    } catch {}
  }
  cachedOwnerRefFaceB64 = ''
  return ''
}

function updateOwnerReferenceFaceBase64({ imageBase64 = '', reset = false } = {}) {
  if (reset) {
    try {
      if (fs.existsSync(TMP_OVERRIDE_FACE_FILE)) fs.unlinkSync(TMP_OVERRIDE_FACE_FILE)
    } catch {}
    cachedOwnerRefFaceB64 = null
    const restored = getOwnerReferenceFaceBase64()
    return { ok: true, reset: true, sizeBytes: Math.floor((restored.length * 3) / 4) }
  }
  const cleanB64 = String(imageBase64 || '').replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '').trim()
  if (!cleanB64 || cleanB64.length < 1500 || cleanB64.length > 5_000_000) {
    return { ok: false, error: 'Valid reference face photo (JPEG/PNG) required.' }
  }
  const buf = Buffer.from(cleanB64, 'base64')
  cachedOwnerRefFaceB64 = cleanB64
  try {
    fs.writeFileSync(TMP_OVERRIDE_FACE_FILE, buf)
  } catch {}
  return { ok: true, sizeBytes: buf.length }
}

export async function handleOwnerAuthRoute({ req, res, urlPath, readJsonBody, sendJson, getEnv }) {
  if (urlPath === '/api/camera/identify' && req.method === 'POST') {
    const body = await readJsonBody(req, 180 * 1024)
    const rawImage = String(body?.imageBase64 || '').trim()
    const matchData = rawImage.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i)
    const mimeType = matchData ? matchData[1] : 'image/jpeg'
    const liveB64 = matchData ? matchData[2] : rawImage
    if (!liveB64 || liveB64.length < 100) {
      sendJson(res, 400, { ok: false, error: 'Valid base64 camera snapshot is required.' })
      return true
    }

    const refB64 = getOwnerReferenceFaceBase64()
    const geminiKey = resolveGeminiApiKey(getEnv)
    if (!refB64 || !geminiKey) {
      sendJson(res, 200, {
        ok: true,
        mode: 'local-presence',
        personPresent: true,
        matchesOwner: false,
        confidence: 0,
        identityLabel: 'Unknown Visitor',
        summary: !geminiKey ? 'GEMINI_API_KEY missing on server' : 'Owner reference photo missing',
        securityNote:
          'GEMINI_API_KEY needed on server for visual face comparison. Private access still requires PIN/Passkey.',
      })
      return true
    }

    const payload = JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text:
                'Image 1 is the verified portfolio owner (Rajesh Panwar). Image 2 is a live webcam frame (may be slightly dimmer, mirrored, or angled). Compare facial structure (eyes, eyebrows, nose, mustache/beard shape, face shape) carefully and respond ONLY with raw JSON {"personPresent": boolean, "matchesOwner": boolean, "confidence": number_0_to_1, "summary": "brief 5 word note"}. Set matchesOwner=true if Image 2 shows the SAME person as Image 1 (confidence >= 0.58). If a different person or empty frame, set matchesOwner=false.',
            },
            { inlineData: { mimeType: 'image/png', data: refB64 } },
            { inlineData: { mimeType, data: liveB64 } },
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

    for (const ep of endpoints) {
      try {
        const { status, data } = await httpsRequestJson({
          method: 'POST',
          urlString: ep.url,
          headers: ep.headers,
          body: payload,
          timeoutMs: 9000,
        })
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text
        if (status < 400 && rawText) {
          const cleaned = String(rawText)
            .replace(/^```json\s*/i, '')
            .replace(/^```\s*/i, '')
            .replace(/\s*```$/i, '')
            .trim()
          const parsed = JSON.parse(cleaned)
          const confidence = Math.min(Math.max(Number(parsed.confidence) || 0, 0), 1)
          const matchesOwner = Boolean(parsed.matchesOwner && parsed.personPresent !== false && confidence >= 0.58)
          sendJson(res, 200, {
            ok: true,
            mode: 'gemini-vision',
            personPresent: Boolean(parsed.personPresent ?? true),
            matchesOwner,
            confidence,
            identityLabel: matchesOwner ? 'Panwar ji (Visual Face Match)' : 'Unknown Visitor',
            summary: String(parsed.summary || '').slice(0, 80),
            securityNote: 'Visual similarity only — private data still requires Owner PIN/Passkey.',
          })
          return true
        }
      } catch {}
    }

    sendJson(res, 200, {
      ok: true,
      mode: 'fallback-visitor',
      personPresent: true,
      matchesOwner: false,
      confidence: 0,
      identityLabel: 'Unknown Visitor',
      securityNote: 'Could not visually confirm owner face; staying in Visitor Mode.',
    })
    return true
  }

  // Strictly Owner-authenticated endpoint to change/reset the Owner reference face photo
  if (req.method === 'POST' && urlPath === '/api/camera/update-ref') {
    loadOwnerAuthOnce()
    const ownerSession = verifyOwnerSession(req, getEnv)
    if (!ownerSession.verified) {
      sendJson(res, 401, {
        ok: false,
        error: 'Sirf authenticated Owner (PIN / Phone Passkey verified) hi reference face badal sakte hain.',
      })
      return true
    }
    const body = await readJsonBody(req)
    const updated = updateOwnerReferenceFaceBase64({
      imageBase64: body.imageBase64,
      reset: Boolean(body.reset),
    })
    if (!updated.ok) {
      sendJson(res, 400, updated)
      return true
    }
    const clientIp = req.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown'
    const ipHash = crypto.createHash('sha256').update(clientIp).digest('hex').slice(0, 12)
    appendAuditLog('OWNER_REF_FACE_UPDATED', ownerSession.authMethod || 'owner', { reset: Boolean(body.reset) }, ipHash, getEnv)
    sendJson(res, 200, {
      ok: true,
      reset: Boolean(updated.reset),
      sizeBytes: updated.sizeBytes,
      message: updated.reset
        ? 'Default Owner face photo restore ho gaya hai.'
        : 'Naya Owner face photo save ho gaya! Ab camera is naye chehre ko Panwar ji ke roop mein pehchanega.',
    })
    return true
  }

  if (!urlPath.startsWith('/api/auth/owner')) return false
  loadOwnerAuthOnce()

  const clientIp = req.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown'
  const ipHash = crypto.createHash('sha256').update(clientIp).digest('hex').slice(0, 12)
  const session = verifyOwnerSession(req, getEnv)

  if (req.method === 'GET' && urlPath === '/api/auth/owner/status') {
    sendJson(res, 200, {
      ok: true,
      authenticated: session.verified,
      mode: session.verified ? 'owner' : 'visitor',
      ownerName: 'Rajesh Panwar',
      authMethod: session.verified ? session.authMethod : null,
      expiresAt: session.verified ? session.expiresAt : null,
      pinConfigured: isPinConfigured(getEnv),
      webauthnCount: authMemory.webauthnCreds.length,
      greeting: session.verified ? OWNER_GREETING : VISITOR_GREETING,
    })
    return true
  }

  // First-time setup ONLY allowed when no PIN is configured anywhere yet
  if (req.method === 'POST' && urlPath === '/api/auth/owner/setup') {
    if (isPinConfigured(getEnv) && !session.verified) {
      sendJson(res, 403, {
        ok: false,
        error: 'Owner PIN is already configured. Authenticate first to change it.',
      })
      return true
    }
    const body = await readJsonBody(req)
    const pin = String(body.pin || '').trim()
    if (pin.length < 4 || pin.length > 64) {
      sendJson(res, 400, { ok: false, error: 'PIN/Passkey must be 4 to 64 characters long.' })
      return true
    }
    authMemory.pinHash = hashSecretPin(pin)
    persistOwnerAuth(getEnv)
    appendAuditLog('OWNER_PIN_CONFIGURED', 'owner_pin', {}, ipHash, getEnv)
    const issued = issueOwnerSession('pin', ipHash, getEnv)
    sendJson(res, 200, { ok: true, ...issued })
    return true
  }

  if (req.method === 'POST' && urlPath === '/api/auth/owner/login') {
    if (isLoginRateLimited(ipHash)) {
      appendAuditLog('OWNER_LOGIN_RATE_LIMITED', 'owner_login', {}, ipHash, getEnv)
      sendJson(res, 429, { ok: false, error: 'Too many failed attempts. Please wait 10 minutes.' })
      return true
    }
    if (!isPinConfigured(getEnv)) {
      sendJson(res, 404, {
        ok: false,
        code: 'PIN_NOT_SETUP',
        error: 'No Owner PIN configured yet — set your Owner PIN first or add OWNER_ACCESS_PIN in Vercel Env.',
      })
      return true
    }
    const body = await readJsonBody(req)
    const pin = String(body.pin || '').trim()
    if (!pin) {
      sendJson(res, 400, { ok: false, error: 'Please enter your Owner PIN or Passkey.' })
      return true
    }

    const envPlainPin = getEnv('OWNER_ACCESS_PIN')
    const envHashedPin = getEnv('OWNER_PIN_HASH')
    const valid =
      (envPlainPin && timingSafeTextEqual(pin, envPlainPin)) ||
      (envHashedPin && verifyHashedPin(pin, envHashedPin)) ||
      (authMemory.pinHash && verifyHashedPin(pin, authMemory.pinHash))

    if (!valid) {
      recordFailedLogin(ipHash)
      appendAuditLog('OWNER_LOGIN_FAILED', 'owner_login', { method: 'pin' }, ipHash, getEnv)
      sendJson(res, 401, { ok: false, error: 'Incorrect Owner PIN. Access denied.' })
      return true
    }

    const issued = issueOwnerSession('pin', ipHash, getEnv)
    sendJson(res, 200, { ok: true, ...issued })
    return true
  }

  if (req.method === 'POST' && urlPath === '/api/auth/owner/logout') {
    if (session.verified && session.sid) {
      authMemory.revokedSids.add(session.sid)
      appendAuditLog('OWNER_LOGOUT', session.sid, {}, ipHash, getEnv)
    }
    sendJson(res, 200, { ok: true, mode: 'visitor', greeting: VISITOR_GREETING })
    return true
  }

  // WebAuthn Challenge (for Passkey registration & verification)
  if (req.method === 'GET' && urlPath === '/api/auth/owner/webauthn/challenge') {
    const challenge = crypto.randomBytes(32).toString('base64url')
    const challengeToken = signToken({ type: 'webauthn_challenge', challenge }, getEnv, 120)
    sendJson(res, 200, {
      ok: true,
      challenge,
      challengeToken,
      rpName: 'Rajesh Panwar Portfolio AI',
      credentialIds: authMemory.webauthnCreds.map((c) => c.id),
    })
    return true
  }

  // Register a WebAuthn Passkey public key (requires active authenticated Owner session!)
  if (req.method === 'POST' && urlPath === '/api/auth/owner/webauthn/register') {
    if (!session.verified) {
      sendJson(res, 401, { ok: false, error: 'Authenticate with Owner PIN first before registering a Passkey.' })
      return true
    }
    const body = await readJsonBody(req)
    const { credentialId, publicKeySpkiBase64, alg, label } = body || {}
    if (!credentialId || !publicKeySpkiBase64) {
      sendJson(res, 400, { ok: false, error: 'Missing WebAuthn credentialId or publicKeySpkiBase64.' })
      return true
    }
    const existingIdx = authMemory.webauthnCreds.findIndex((c) => c.id === credentialId)
    const credRecord = {
      id: String(credentialId),
      label: String(label || 'Device Passkey').slice(0, 50),
      publicKeyPem: coseOrSpkiBufferToPem(Buffer.from(publicKeySpkiBase64, 'base64url')),
      alg: Number(alg) || -7,
      createdAt: new Date().toISOString(),
    }
    if (existingIdx >= 0) authMemory.webauthnCreds[existingIdx] = credRecord
    else authMemory.webauthnCreds.unshift(credRecord)
    persistOwnerAuth(getEnv)
    appendAuditLog('WEBAUTHN_PASSKEY_REGISTERED', credRecord.id.slice(0, 16), { label: credRecord.label }, ipHash, getEnv)
    sendJson(res, 201, { ok: true, credentialCount: authMemory.webauthnCreds.length })
    return true
  }

  // Verify WebAuthn signed assertion against stored public key
  if (req.method === 'POST' && urlPath === '/api/auth/owner/webauthn/verify') {
    const body = await readJsonBody(req)
    const { credentialId, challengeToken, clientDataJSONB64, authenticatorDataB64, signatureB64 } = body || {}
    const challengePayload = verifyToken(challengeToken, getEnv)
    if (!challengePayload || challengePayload.type !== 'webauthn_challenge') {
      sendJson(res, 401, { ok: false, error: 'WebAuthn challenge expired or invalid.' })
      return true
    }

    const cred = authMemory.webauthnCreds.find((c) => c.id === credentialId)
    if (!cred) {
      sendJson(res, 401, { ok: false, error: 'Passkey not registered on this server. Log in with Owner PIN first.' })
      return true
    }

    try {
      const clientDataBuf = Buffer.from(clientDataJSONB64, 'base64url')
      const clientData = JSON.parse(clientDataBuf.toString('utf8'))
      if (clientData.type !== 'webauthn.get' || clientData.challenge !== challengePayload.challenge) {
        throw new Error('Challenge or ceremony type mismatch')
      }
      const authDataBuf = Buffer.from(authenticatorDataB64, 'base64url')
      const clientHash = crypto.createHash('sha256').update(clientDataBuf).digest()
      const signedData = Buffer.concat([authDataBuf, clientHash])
      const sigBuf = Buffer.from(signatureB64, 'base64url')

      const verified = crypto.verify('sha256', signedData, cred.publicKeyPem, sigBuf)
      if (!verified) {
        appendAuditLog('WEBAUTHN_VERIFY_FAILED', cred.id.slice(0, 16), {}, ipHash, getEnv)
        sendJson(res, 401, { ok: false, error: 'Passkey cryptographic signature verification failed.' })
        return true
      }

      const issued = issueOwnerSession('webauthn', ipHash, getEnv)
      sendJson(res, 200, { ok: true, ...issued })
      return true
    } catch (err) {
      sendJson(res, 401, { ok: false, error: err.message || 'WebAuthn verification failed.' })
      return true
    }
  }

  return false
}
