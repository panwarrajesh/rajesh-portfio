const OWNER_SESSION_KEY = 'rajesh_owner_session_v1'
export const OWNER_SESSION_EVENT = 'rajesh-owner-session-changed'

function bufToBase64Url(buf) {
  const bytes = new Uint8Array(buf)
  let bin = ''
  for (let i = 0; i < bytes.byteLength; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function base64UrlToBuf(b64url) {
  const b64 = String(b64url || '').replace(/-/g, '+').replace(/_/g, '/')
  const pad = b64.length % 4 ? '='.repeat(4 - (b64.length % 4)) : ''
  const bin = atob(`${b64}${pad}`)
  const arr = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
  return arr.buffer
}

export function getStoredOwnerSession() {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(OWNER_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.token || !parsed?.expiresAt || Number(parsed.expiresAt) <= Date.now()) {
      window.localStorage.removeItem(OWNER_SESSION_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function saveOwnerSession(sessionObj) {
  if (typeof window === 'undefined' || !sessionObj?.token) return
  try {
    window.localStorage.setItem(
      OWNER_SESSION_KEY,
      JSON.stringify({
        token: sessionObj.token,
        ownerName: sessionObj.ownerName || 'Rajesh Panwar',
        authMethod: sessionObj.authMethod || 'pin',
        expiresAt: sessionObj.expiresAt,
      })
    )
    window.dispatchEvent(new CustomEvent(OWNER_SESSION_EVENT))
  } catch {}
}

export function clearOwnerSessionLocal() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(OWNER_SESSION_KEY)
    window.dispatchEvent(new CustomEvent(OWNER_SESSION_EVENT))
  } catch {}
}

export async function fetchOwnerStatus() {
  const stored = getStoredOwnerSession()
  const headers = stored?.token ? { 'x-owner-token': stored.token } : {}
  const res = await fetch('/api/auth/owner/status', { headers })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data) return null
  if (!data.authenticated && stored?.token) {
    clearOwnerSessionLocal()
  }
  return data
}

export async function loginOwnerWithPin(pin) {
  const res = await fetch('/api/auth/owner/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin }),
  })
  const data = await res.json().catch(() => ({}))
  if (res.ok && data?.ok && data?.token) {
    saveOwnerSession(data)
    return { ok: true, ...data }
  }
  return { ok: false, code: data?.code, error: data?.error || 'Owner authentication failed.' }
}

export async function setupOwnerPin(pin) {
  const stored = getStoredOwnerSession()
  const headers = { 'Content-Type': 'application/json' }
  if (stored?.token) headers['x-owner-token'] = stored.token
  const res = await fetch('/api/auth/owner/setup', {
    method: 'POST',
    headers,
    body: JSON.stringify({ pin }),
  })
  const data = await res.json().catch(() => ({}))
  if (res.ok && data?.ok && data?.token) {
    saveOwnerSession(data)
    return { ok: true, ...data }
  }
  return { ok: false, error: data?.error || 'Failed to configure Owner PIN.' }
}

export async function logoutOwnerSession() {
  const stored = getStoredOwnerSession()
  try {
    await fetch('/api/auth/owner/logout', {
      method: 'POST',
      headers: stored?.token ? { 'x-owner-token': stored.token } : {},
    })
  } catch {}
  clearOwnerSessionLocal()
}

export async function registerOwnerPasskey(label = 'Rajesh Passkey') {
  if (typeof window === 'undefined' || !navigator.credentials?.create) {
    return { ok: false, error: 'WebAuthn Passkeys are not supported in this browser.' }
  }
  const stored = getStoredOwnerSession()
  if (!stored?.token) {
    return { ok: false, error: 'Sign in with your Owner PIN first to register a Passkey.' }
  }

  const chRes = await fetch('/api/auth/owner/webauthn/challenge').then((r) => r.json()).catch(() => null)
  if (!chRes?.ok) return { ok: false, error: 'Failed to get WebAuthn challenge.' }

  const userId = new Uint8Array(16)
  crypto.getRandomValues(userId)

  const cred = await navigator.credentials.create({
    publicKey: {
      challenge: base64UrlToBuf(chRes.challenge),
      rp: { name: chRes.rpName || 'Rajesh Panwar Portfolio', id: window.location.hostname },
      user: {
        id: userId,
        name: 'panwarrajesh2003@gmail.com',
        displayName: 'Rajesh Panwar (Owner)',
      },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        residentKey: 'preferred',
        userVerification: 'preferred',
      },
      timeout: 60000,
    },
  })

  if (!cred || !cred.response?.getPublicKey) {
    return { ok: false, error: 'Browser did not return a WebAuthn ES256 public key.' }
  }

  const spkiBuf = cred.response.getPublicKey()
  const regRes = await fetch('/api/auth/owner/webauthn/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-owner-token': stored.token,
    },
    body: JSON.stringify({
      credentialId: bufToBase64Url(cred.rawId),
      publicKeySpkiBase64: bufToBase64Url(spkiBuf),
      alg: -7,
      label,
    }),
  })
  const data = await regRes.json().catch(() => ({}))
  if (!regRes.ok || !data?.ok) return { ok: false, error: data?.error || 'Passkey registration failed.' }
  return { ok: true, credentialCount: data.credentialCount }
}

export async function loginOwnerWithPasskey() {
  if (typeof window === 'undefined' || !navigator.credentials?.get) {
    return { ok: false, error: 'WebAuthn Passkeys are not supported in this browser.' }
  }
  const chRes = await fetch('/api/auth/owner/webauthn/challenge').then((r) => r.json()).catch(() => null)
  if (!chRes?.ok || !Array.isArray(chRes.credentialIds) || !chRes.credentialIds.length) {
    return { ok: false, error: 'No Passkey registered yet. Sign in with Owner PIN first and register one.' }
  }

  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge: base64UrlToBuf(chRes.challenge),
      rpId: window.location.hostname,
      allowCredentials: chRes.credentialIds.map((id) => ({
        type: 'public-key',
        id: base64UrlToBuf(id),
      })),
      userVerification: 'preferred',
      timeout: 60000,
    },
  })
  if (!assertion) return { ok: false, error: 'Passkey sign-in cancelled.' }

  const res = await fetch('/api/auth/owner/webauthn/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      credentialId: bufToBase64Url(assertion.rawId),
      challengeToken: chRes.challengeToken,
      clientDataJSONB64: bufToBase64Url(assertion.response.clientDataJSON),
      authenticatorDataB64: bufToBase64Url(assertion.response.authenticatorData),
      signatureB64: bufToBase64Url(assertion.response.signature),
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (res.ok && data?.ok && data?.token) {
    saveOwnerSession(data)
    return { ok: true, ...data }
  }
  return { ok: false, error: data?.error || 'Passkey verification failed.' }
}
