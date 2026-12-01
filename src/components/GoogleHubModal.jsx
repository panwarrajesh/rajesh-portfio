import React, { useEffect, useState } from 'react'
import {
  Activity,
  Check,
  Code2,
  Copy,
  FileJson,
  Globe,
  KeyRound,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  X,
} from 'lucide-react'
import { copyTextToClipboard } from '../utils/rajeshVoiceAI.js'

const ENDPOINT_PRESETS = [
  {
    slug: 'books',
    label: 'Google Books',
    method: 'GET',
    path: '/api/books/search',
    paramName: 'q',
    defaultParam: 'Clean Code',
    sampleBody: '',
  },
  {
    slug: 'gemini',
    label: 'Gemini AI',
    method: 'POST',
    path: '/api/ai/chat',
    paramName: '',
    defaultParam: '',
    sampleBody: JSON.stringify({ message: 'Explain REST API caching in 2 lines.' }, null, 2),
  },
  {
    slug: 'translate',
    label: 'Google Translate',
    method: 'POST',
    path: '/api/translate',
    paramName: '',
    defaultParam: '',
    sampleBody: JSON.stringify({ text: 'Hello, welcome to Rajesh Portfolio!', target: 'hi', source: 'en' }, null, 2),
  },
  {
    slug: 'youtube',
    label: 'YouTube Data v3',
    method: 'GET',
    path: '/api/youtube/search',
    paramName: 'q',
    defaultParam: 'React full course',
    sampleBody: '',
  },
  {
    slug: 'maps',
    label: 'Maps Places',
    method: 'GET',
    path: '/api/maps/places',
    paramName: 'query',
    defaultParam: 'schools in Palwal',
    sampleBody: '',
  },
  {
    slug: 'search',
    label: 'Custom Search',
    method: 'GET',
    path: '/api/search',
    paramName: 'q',
    defaultParam: 'React 19 docs',
    sampleBody: '',
  },
  {
    slug: 'drive',
    label: 'Google Drive',
    method: 'GET',
    path: '/api/drive/files',
    paramName: '',
    defaultParam: '',
    sampleBody: '',
  },
  {
    slug: 'calendar',
    label: 'Google Calendar',
    method: 'GET',
    path: '/api/calendar/events',
    paramName: '',
    defaultParam: '',
    sampleBody: '',
  },
  {
    slug: 'gmail',
    label: 'Gmail API',
    method: 'GET',
    path: '/api/gmail/messages',
    paramName: '',
    defaultParam: '',
    sampleBody: '',
  },
]

export default function GoogleHubModal({ open, onClose }) {
  const [tab, setTab] = useState('tester')
  const [selectedSlug, setSelectedSlug] = useState('books')
  const [queryVal, setQueryVal] = useState('Clean Code')
  const [bodyText, setBodyText] = useState('')
  const [apiKeyHeader, setApiKeyHeader] = useState('')
  const [adminToken, setAdminToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [responseBox, setResponseBox] = useState(null)
  const [copiedId, setCopiedId] = useState('')

  const [analytics, setAnalytics] = useState(null)
  const [keysList, setKeysList] = useState([])
  const [newKeyLabel, setNewKeyLabel] = useState('Mobile Client Key')
  const [newKeyLimit, setNewKeyLimit] = useState(60)
  const [newKeyQuota, setNewKeyQuota] = useState(1000)
  const [revealedKey, setRevealedKey] = useState('')
  const [keyError, setKeyError] = useState('')
  const [openApiDoc, setOpenApiDoc] = useState(null)

  const preset = ENDPOINT_PRESETS.find((p) => p.slug === selectedSlug) || ENDPOINT_PRESETS[0]

  const flashCopy = async (id, text) => {
    const ok = await copyTextToClipboard(text)
    if (ok) {
      setCopiedId(id)
      setTimeout(() => setCopiedId((cur) => (cur === id ? '' : cur)), 1800)
    }
  }

  const loadDashboardData = async () => {
    try {
      const headers = adminToken ? { 'x-admin-token': adminToken } : {}
      const [anRes, keysRes, docRes] = await Promise.all([
        fetch('/api/hub/analytics').then((r) => r.json()).catch(() => null),
        fetch('/api/hub/keys', { headers }).then((r) => r.json()).catch(() => null),
        fetch('/api/hub/openapi.json').then((r) => r.json()).catch(() => null),
      ])
      if (anRes?.ok) setAnalytics(anRes)
      if (keysRes?.ok && Array.isArray(keysRes.keys)) setKeysList(keysRes.keys)
      if (docRes?.openapi) setOpenApiDoc(docRes)
    } catch {}
  }

  useEffect(() => {
    if (open) loadDashboardData()
  }, [open])

  if (!open) return null

  const selectPreset = (p) => {
    setSelectedSlug(p.slug)
    setQueryVal(p.defaultParam || '')
    setBodyText(p.sampleBody || '')
    setResponseBox(null)
  }

  const runLiveTest = async () => {
    setLoading(true)
    const started = performance.now()
    try {
      const url = preset.paramName
        ? `${preset.path}?${preset.paramName}=${encodeURIComponent(queryVal.trim())}`
        : preset.path
      const headers = { 'Content-Type': 'application/json' }
      if (apiKeyHeader.trim()) headers['x-api-key'] = apiKeyHeader.trim()

      const res = await fetch(url, {
        method: preset.method,
        headers,
        ...(preset.method === 'POST' ? { body: bodyText || '{}' } : {}),
      })
      const json = await res.json().catch(() => ({ error: 'Invalid JSON response' }))
      setResponseBox({
        status: res.status,
        latencyMs: Math.round(performance.now() - started),
        url,
        json,
      })
      loadDashboardData()
    } catch (err) {
      setResponseBox({
        status: 0,
        latencyMs: Math.round(performance.now() - started),
        url: preset.path,
        json: { ok: false, error: err.message || 'Network request failed' },
      })
    } finally {
      setLoading(false)
    }
  }

  const createNewKey = async (e) => {
    e.preventDefault()
    setKeyError('')
    try {
      const headers = { 'Content-Type': 'application/json' }
      if (adminToken.trim()) headers['x-admin-token'] = adminToken.trim()
      const res = await fetch('/api/hub/keys', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          label: newKeyLabel,
          rateLimitMin: Number(newKeyLimit) || 60,
          dailyQuota: Number(newKeyQuota) || 1000,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) {
        setKeyError(data.error || 'Could not generate key')
        return
      }
      setRevealedKey(data.plaintextKey || '')
      if (data.plaintextKey) setApiKeyHeader(data.plaintextKey)
      loadDashboardData()
    } catch {
      setKeyError('Backend unreachable while creating key')
    }
  }

  const toggleKeyActive = async (keyItem) => {
    const headers = { 'Content-Type': 'application/json' }
    if (adminToken.trim()) headers['x-admin-token'] = adminToken.trim()
    await fetch(`/api/hub/keys/${keyItem.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ isActive: !keyItem.isActive }),
    })
    loadDashboardData()
  }

  const deleteKey = async (id) => {
    const headers = adminToken.trim() ? { 'x-admin-token': adminToken.trim() } : {}
    await fetch(`/api/hub/keys/${id}`, { method: 'DELETE', headers })
    loadDashboardData()
  }

  const connectGoogleOAuth = async () => {
    const res = await fetch('/api/oauth/google/url').then((r) => r.json()).catch(() => null)
    if (res?.ok && res.authUrl) {
      window.open(res.authUrl, '_blank', 'noopener,noreferrer')
    } else {
      setResponseBox({
        status: 503,
        latencyMs: 0,
        url: '/api/oauth/google/url',
        json: res || { ok: false, error: 'Google OAuth credentials not configured yet.' },
      })
      setTab('tester')
    }
  }

  const jsSnippet = `const res = await fetch('${
    preset.paramName ? `${preset.path}?${preset.paramName}=${encodeURIComponent(queryVal || preset.defaultParam)}` : preset.path
  }', {\n  method: '${preset.method}',\n  headers: {\n    'Content-Type': 'application/json'${
    apiKeyHeader ? `,\n    'x-api-key': '${apiKeyHeader}'` : ''
  }\n  }${preset.method === 'POST' ? `,\n  body: JSON.stringify(${bodyText || '{}'})` : ''}\n});\nconst data = await res.json();`

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Universal Google API Hub"
      className="fixed inset-0 z-[95] flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-md"
    >
      <div className="w-full max-w-5xl max-h-[92dvh] rounded-2xl border border-sky-400/30 bg-white dark:bg-[#070B1E] shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 border-b border-paper-200 dark:border-white/10 bg-gradient-to-r from-sky-500/15 via-violet-500/15 to-emerald-500/15 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 via-violet-500 to-emerald-400 text-white flex items-center justify-center shrink-0">
              <Globe size={16} />
            </span>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-sm sm:text-base text-ink-900 dark:text-white truncate">
                Universal Google API Hub
              </h3>
              <p className="font-mono text-[10px] text-sky-500 dark:text-sky-300 truncate">
                Unified Gateway · API Key Quotas · Admin & Dev Playground · OpenAPI 3.0
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={loadDashboardData}
              title="Refresh live status"
              className="focus-ring p-1.5 rounded-lg border border-paper-200 dark:border-white/10 text-ink-500 dark:text-slate-300 hover:border-sky-400/50"
            >
              <RefreshCw size={14} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Google API Hub"
              className="focus-ring p-1.5 rounded-lg border border-paper-200 dark:border-white/10 text-ink-500 dark:text-slate-300 hover:border-rose-400/50 hover:text-rose-400"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 py-2 border-b border-paper-200 dark:border-white/10 bg-paper-50 dark:bg-white/[0.02] flex items-center gap-1.5 overflow-x-auto shrink-0 font-mono text-xs">
          {[
            { id: 'tester', label: 'Developer Tester', icon: Code2 },
            { id: 'keys', label: 'API Keys & Quotas', icon: KeyRound },
            { id: 'admin', label: 'Admin Analytics', icon: Activity },
            { id: 'docs', label: 'OpenAPI Docs', icon: FileJson },
          ].map((t) => {
            const Icon = t.icon
            const active = tab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`focus-ring inline-flex items-center gap-1.5 px-3 h-8 rounded-lg whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-gradient-to-r from-sky-500 to-violet-500 text-white font-semibold'
                    : 'text-ink-600 dark:text-slate-300 hover:bg-paper-200/70 dark:hover:bg-white/5'
                }`}
              >
                <Icon size={13} />
                <span>{t.label}</span>
              </button>
            )
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs sm:text-sm">
          {tab === 'tester' && (
            <div className="space-y-4">
              {/* Endpoint selector pills */}
              <div className="flex flex-wrap gap-1.5">
                {ENDPOINT_PRESETS.map((p) => {
                  const svc = analytics?.services?.find((s) => s.slug === p.slug)
                  return (
                    <button
                      key={p.slug}
                      type="button"
                      onClick={() => selectPreset(p)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono text-[11px] transition-colors ${
                        selectedSlug === p.slug
                          ? 'border-sky-400 bg-sky-500/15 text-sky-600 dark:text-sky-300 font-semibold'
                          : 'border-paper-200 dark:border-white/10 text-ink-600 dark:text-slate-300 hover:border-sky-400/40'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          svc?.configured ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                      />
                      <span>{p.label}</span>
                    </button>
                  )
                })}
              </div>

              {/* Request builder */}
              <div className="rounded-xl border border-paper-200 dark:border-white/10 bg-paper-50 dark:bg-white/[0.02] p-3 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 dark:text-emerald-300 font-bold">
                      {preset.method}
                    </span>
                    <code className="text-ink-900 dark:text-white font-semibold">{preset.path}</code>
                  </div>

                  <div className="flex items-center gap-2">
                    {['drive', 'calendar', 'gmail'].includes(preset.slug) && (
                      <button
                        type="button"
                        onClick={connectGoogleOAuth}
                        className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-amber-400/40 bg-amber-500/10 font-mono text-[11px] text-amber-500 dark:text-amber-300"
                      >
                        <Shield size={12} />
                        <span>Connect Google OAuth</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={runLiveTest}
                      disabled={loading}
                      className="inline-flex items-center gap-1.5 px-3.5 h-8 rounded-lg bg-gradient-to-r from-sky-500 to-violet-500 text-white font-mono text-xs font-semibold disabled:opacity-60"
                    >
                      {loading ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}
                      <span>Test Live Endpoint</span>
                    </button>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-2.5">
                  {preset.paramName && (
                    <label className="block space-y-1 font-mono text-[11px]">
                      <span className="text-ink-500 dark:text-slate-400">Query param (?{preset.paramName}=)</span>
                      <input
                        type="text"
                        value={queryVal}
                        onChange={(e) => setQueryVal(e.target.value)}
                        className="w-full h-8 px-2.5 rounded-lg border border-paper-200 dark:border-white/15 bg-white dark:bg-[#0B1024] text-ink-900 dark:text-white"
                      />
                    </label>
                  )}

                  <label className="block space-y-1 font-mono text-[11px]">
                    <span className="text-ink-500 dark:text-slate-400">Optional x-api-key header (track quota)</span>
                    <input
                      type="text"
                      value={apiKeyHeader}
                      onChange={(e) => setApiKeyHeader(e.target.value)}
                      placeholder="rphub_live_..."
                      className="w-full h-8 px-2.5 rounded-lg border border-paper-200 dark:border-white/15 bg-white dark:bg-[#0B1024] text-ink-900 dark:text-white"
                    />
                  </label>
                </div>

                {preset.method === 'POST' && (
                  <label className="block space-y-1 font-mono text-[11px]">
                    <span className="text-ink-500 dark:text-slate-400">JSON Request Body</span>
                    <textarea
                      rows={3}
                      value={bodyText}
                      onChange={(e) => setBodyText(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-paper-200 dark:border-white/15 bg-white dark:bg-[#0B1024] text-ink-900 dark:text-white text-xs"
                    />
                  </label>
                )}
              </div>

              {/* Response & Code Example */}
              <div className="grid lg:grid-cols-2 gap-3">
                <div className="rounded-xl border border-paper-200 dark:border-white/10 bg-[#050814] text-slate-200 overflow-hidden flex flex-col">
                  <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between font-mono text-[11px]">
                    <div className="flex items-center gap-2">
                      <span>JSON Response</span>
                      {responseBox && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            responseBox.status >= 200 && responseBox.status < 300
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          HTTP {responseBox.status} · {responseBox.latencyMs}ms
                        </span>
                      )}
                    </div>
                    {responseBox && (
                      <button
                        type="button"
                        onClick={() => flashCopy('resp', JSON.stringify(responseBox.json, null, 2))}
                        className="inline-flex items-center gap-1 text-sky-300 hover:underline"
                      >
                        {copiedId === 'resp' ? <Check size={11} /> : <Copy size={11} />}
                        <span>{copiedId === 'resp' ? 'Copied' : 'Copy'}</span>
                      </button>
                    )}
                  </div>
                  <pre className="p-3 text-[11px] font-mono overflow-auto max-h-64 whitespace-pre-wrap">
                    {responseBox
                      ? JSON.stringify(responseBox.json, null, 2)
                      : '// Click "Test Live Endpoint" above to inspect the live Google response.'}
                  </pre>
                </div>

                <div className="rounded-xl border border-paper-200 dark:border-white/10 bg-[#050814] text-cyan-200 overflow-hidden flex flex-col">
                  <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between font-mono text-[11px]">
                    <span>JavaScript Fetch Example</span>
                    <button
                      type="button"
                      onClick={() => flashCopy('js', jsSnippet)}
                      className="inline-flex items-center gap-1 text-sky-300 hover:underline"
                    >
                      {copiedId === 'js' ? <Check size={11} /> : <Copy size={11} />}
                      <span>{copiedId === 'js' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="p-3 text-[11px] font-mono overflow-auto max-h-64 whitespace-pre-wrap">
                    {jsSnippet}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {tab === 'keys' && (
            <div className="space-y-4">
              <form
                onSubmit={createNewKey}
                className="rounded-xl border border-paper-200 dark:border-white/10 bg-paper-50 dark:bg-white/[0.02] p-3 grid sm:grid-cols-4 gap-2.5 items-end"
              >
                <label className="block font-mono text-[11px] space-y-1">
                  <span>Key Label</span>
                  <input
                    type="text"
                    value={newKeyLabel}
                    onChange={(e) => setNewKeyLabel(e.target.value)}
                    className="w-full h-8 px-2.5 rounded-lg border border-paper-200 dark:border-white/15 bg-white dark:bg-[#0B1024] text-ink-900 dark:text-white"
                  />
                </label>
                <label className="block font-mono text-[11px] space-y-1">
                  <span>Rate Limit (/min)</span>
                  <input
                    type="number"
                    min={5}
                    max={600}
                    value={newKeyLimit}
                    onChange={(e) => setNewKeyLimit(e.target.value)}
                    className="w-full h-8 px-2.5 rounded-lg border border-paper-200 dark:border-white/15 bg-white dark:bg-[#0B1024] text-ink-900 dark:text-white"
                  />
                </label>
                <label className="block font-mono text-[11px] space-y-1">
                  <span>Daily Quota</span>
                  <input
                    type="number"
                    min={10}
                    max={100000}
                    value={newKeyQuota}
                    onChange={(e) => setNewKeyQuota(e.target.value)}
                    className="w-full h-8 px-2.5 rounded-lg border border-paper-200 dark:border-white/15 bg-white dark:bg-[#0B1024] text-ink-900 dark:text-white"
                  />
                </label>
                <button
                  type="submit"
                  className="h-8 px-3 rounded-lg bg-gradient-to-r from-sky-500 to-violet-500 text-white font-mono text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Plus size={13} />
                  <span>Generate API Key</span>
                </button>
              </form>

              <label className="block font-mono text-[11px] space-y-1">
                <span className="text-ink-500 dark:text-slate-400">
                  Admin Token (optional — only needed if HUB_ADMIN_TOKEN is set on server)
                </span>
                <input
                  type="password"
                  value={adminToken}
                  onChange={(e) => setAdminToken(e.target.value)}
                  placeholder="Optional HUB_ADMIN_TOKEN"
                  className="w-full sm:w-80 h-8 px-2.5 rounded-lg border border-paper-200 dark:border-white/15 bg-white dark:bg-[#0B1024] text-ink-900 dark:text-white"
                />
              </label>

              {keyError && <p className="font-mono text-xs text-rose-400">{keyError}</p>}

              {revealedKey && (
                <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-xs">
                    <div className="text-emerald-500 dark:text-emerald-300 font-bold">
                      New API Key Created (copy now — shown only once):
                    </div>
                    <code className="text-ink-900 dark:text-white break-all">{revealedKey}</code>
                  </div>
                  <button
                    type="button"
                    onClick={() => flashCopy('newkey', revealedKey)}
                    className="px-2.5 h-7 rounded-lg bg-emerald-500 text-white font-mono text-[11px] inline-flex items-center gap-1"
                  >
                    {copiedId === 'newkey' ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedId === 'newkey' ? 'Copied' : 'Copy Key'}</span>
                  </button>
                </div>
              )}

              <div className="space-y-2">
                {keysList.length === 0 ? (
                  <p className="font-mono text-xs text-ink-400">
                    No API keys generated yet — click "Generate API Key" to issue one and test rate limiting.
                  </p>
                ) : (
                  keysList.map((k) => (
                    <div
                      key={k.id}
                      className="rounded-xl border border-paper-200 dark:border-white/10 p-3 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-ink-900 dark:text-white">{k.label}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded font-mono text-[10px] ${
                              k.isActive
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'bg-rose-500/15 text-rose-400'
                            }`}
                          >
                            {k.isActive ? 'ACTIVE' : 'DISABLED'}
                          </span>
                        </div>
                        <div className="font-mono text-[10.5px] text-ink-400">
                          {k.keyPrefix} · Used {k.dailyUsageCount || 0}/{k.dailyQuota} today · Limit {k.rateLimitMin}/min
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 font-mono text-[11px]">
                        <button
                          type="button"
                          onClick={() => toggleKeyActive(k)}
                          className="px-2.5 h-7 rounded-lg border border-paper-200 dark:border-white/15 hover:border-sky-400/50"
                        >
                          {k.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteKey(k.id)}
                          aria-label="Revoke key"
                          className="p-1.5 rounded-lg border border-rose-400/30 text-rose-400 hover:bg-rose-500/10"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'admin' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { label: 'Total Requests', val: analytics?.summary?.totalRequests ?? 0 },
                  { label: 'Active API Keys', val: analytics?.summary?.activeApiKeys ?? 0 },
                  { label: 'Failed Requests', val: analytics?.summary?.failedRequests ?? 0 },
                  { label: 'Avg Latency', val: `${analytics?.summary?.avgLatencyMs ?? 0} ms` },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="rounded-xl border border-paper-200 dark:border-white/10 bg-paper-50 dark:bg-white/[0.02] p-3"
                  >
                    <div className="font-mono text-[10px] text-ink-400">{card.label}</div>
                    <div className="font-display font-bold text-lg text-ink-900 dark:text-white mt-0.5">
                      {card.val}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="font-mono text-xs font-bold text-ink-700 dark:text-slate-200">
                  Google Services Status (9 Official APIs)
                </div>
                <div className="grid sm:grid-cols-3 gap-2">
                  {(analytics?.services || []).map((svc) => (
                    <div
                      key={svc.slug}
                      className="rounded-xl border border-paper-200 dark:border-white/10 p-2.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-xs text-ink-900 dark:text-white truncate">
                          {svc.name}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded font-mono text-[9.5px] shrink-0 ${
                            svc.configured
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-amber-500/15 text-amber-400'
                          }`}
                        >
                          {svc.configured ? 'READY' : 'NEEDS KEY'}
                        </span>
                      </div>
                      <div className="font-mono text-[10px] text-ink-400 truncate">
                        {svc.method} {svc.endpoint}
                      </div>
                      {!svc.configured && svc.missingEnvVars?.length > 0 && (
                        <div className="font-mono text-[9.5px] text-amber-400 truncate">
                          Env: {svc.missingEnvVars.join(', ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {analytics?.recentLogs?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-mono text-xs font-bold text-ink-700 dark:text-slate-200">
                    Recent API Request Logs
                  </div>
                  <div className="rounded-xl border border-paper-200 dark:border-white/10 overflow-x-auto">
                    <table className="w-full text-left font-mono text-[11px]">
                      <thead className="bg-paper-100 dark:bg-white/5 text-ink-500 dark:text-slate-300">
                        <tr>
                          <th className="p-2">Service</th>
                          <th className="p-2">Endpoint</th>
                          <th className="p-2">Status</th>
                          <th className="p-2">Latency</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analytics.recentLogs.slice(0, 12).map((log) => (
                          <tr key={log.id} className="border-t border-paper-200/60 dark:border-white/5">
                            <td className="p-2">{log.serviceSlug}</td>
                            <td className="p-2">{log.method} {log.path}</td>
                            <td className={`p-2 ${log.success ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {log.statusCode}
                            </td>
                            <td className="p-2">{log.latencyMs}ms</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'docs' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-ink-900 dark:text-white">
                    {openApiDoc?.info?.title || 'Universal Google API Hub — OpenAPI 3.0.3'}
                  </div>
                  <p className="font-mono text-[11px] text-ink-400">
                    Live OpenAPI specification served at <code>/api/hub/openapi.json</code>
                  </p>
                </div>
                {openApiDoc && (
                  <button
                    type="button"
                    onClick={() => flashCopy('openapi', JSON.stringify(openApiDoc, null, 2))}
                    className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg bg-sky-500/15 border border-sky-400/30 font-mono text-xs text-sky-400"
                  >
                    {copiedId === 'openapi' ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedId === 'openapi' ? 'Copied Spec' : 'Copy OpenAPI JSON'}</span>
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {Object.entries(openApiDoc?.paths || {}).map(([pathUrl, methodsObj]) =>
                  Object.entries(methodsObj).map(([method, spec]) => (
                    <div
                      key={`${method}-${pathUrl}`}
                      className="rounded-xl border border-paper-200 dark:border-white/10 p-2.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 font-mono text-xs">
                        <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-400 font-bold uppercase">
                          {method}
                        </span>
                        <code className="text-ink-900 dark:text-white">{pathUrl}</code>
                      </div>
                      <span className="text-xs text-ink-500 dark:text-slate-300">{spec.summary}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
