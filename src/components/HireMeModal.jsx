import React, { useEffect, useRef, useState } from 'react'
import {
  X,
  Briefcase,
  Building2,
  User,
  Mail,
  MessageSquare,
  Send,
  Loader2,
  AlertCircle,
  CheckCircle2,
  MessageCircle,
} from 'lucide-react'
import {
  HIRE_CONFIG,
  buildMailtoUrl,
  buildWhatsAppUrl,
  submitInquiryRequest,
  validateEmail,
} from '../config/hireConfig.js'

const INITIAL_POPUP = {
  name: '',
  company: '',
  jobRole: '',
  email: '',
  message: '',
  website: '', // honeypot spam trap
}

export default function HireMeModal({ open, onClose, profile }) {
  const [form, setForm] = useState(INITIAL_POPUP)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState({ type: '', text: '' }) // '' | 'sending' | 'success' | 'error'
  const openedAtRef = useRef(Date.now())

  useEffect(() => {
    if (open) {
      openedAtRef.current = Date.now()
      setErrors({})
      setStatus({ type: '', text: '' })
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const recipientEmail = profile?.email || HIRE_CONFIG.contact.email

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
    if (status.type) setStatus({ type: '', text: '' })
  }

  const validate = () => {
    const next = {}
    if (form.name.trim().length < 2) next.name = 'Please enter your name.'
    if (form.jobRole.trim().length < 2) next.jobRole = 'Please enter the role or opportunity.'
    if (!validateEmail(form.email)) next.email = 'Please enter a valid email address.'
    if (form.message.trim().length < 10) next.message = 'Please add at least 10 characters.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) {
      setStatus({ type: 'error', text: 'Please fix the highlighted fields before submitting.' })
      return
    }

    setStatus({ type: 'sending', text: 'Sending hiring inquiry...' })
    try {
      const res = await submitInquiryRequest(
        {
          source: 'hire-popup',
          name: form.name.trim(),
          company: form.company.trim(),
          jobRole: form.jobRole.trim(),
          workType: form.jobRole.trim(),
          email: form.email.trim(),
          message: form.message.trim(),
          website: form.website,
          submittedInMs: Date.now() - openedAtRef.current,
        },
        profile?.contactEndpoint
      )
      setStatus({
        type: 'success',
        text: res.message || `Inquiry delivered to ${recipientEmail}! Rajesh will respond shortly.`,
      })
      setForm(INITIAL_POPUP)
    } catch (err) {
      setStatus({
        type: 'error',
        text: err.message || 'Could not deliver inquiry right now. Try WhatsApp or Direct Email below.',
      })
    }
  }

  const directMailHref = buildMailtoUrl({
    email: recipientEmail,
    subject: `Hiring Inquiry: ${form.jobRole.trim() || 'Opportunity'} — ${form.name.trim() || 'Recruiter'}`,
    body: `Hi Rajesh,\n\nName: ${form.name}\nCompany: ${form.company || 'N/A'}\nJob Role: ${form.jobRole}\nEmail: ${form.email}\n\nMessage:\n${form.message}`,
  })

  const directWaHref = buildWhatsAppUrl(
    `Hello Rajesh, I'm ${form.name || 'interested in hiring you'}${form.company ? ` from ${form.company}` : ''} regarding ${form.jobRole || 'a job/project opportunity'}. ${form.message}`
  )

  const inputCls =
    'focus-ring w-full h-10 px-3.5 rounded-xl border border-paper-200 dark:border-white/10 bg-paper-50/90 dark:bg-[#050814]/90 text-xs sm:text-sm text-ink-900 dark:text-paper-50 placeholder:text-ink-400'

  return (
    <div
      className="fixed inset-0 z-[135] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Hire Rajesh Panwar inquiry dialog"
    >
      <div
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl border border-sky-400/25 bg-white dark:bg-[#080D1F] shadow-[0_0_60px_rgba(56,189,248,0.2)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-paper-200 dark:border-white/10 bg-gradient-to-r from-sky-500/10 via-violet-500/10 to-cyan-500/10 flex items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-sky-400">
              <Briefcase size={11} /> Quick Hiring Popup
            </span>
            <h3 className="font-display font-bold text-lg text-ink-900 dark:text-paper-50">
              Hire Rajesh Panwar
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close hiring dialog"
            className="focus-ring w-8 h-8 rounded-lg border border-paper-200 dark:border-white/15 flex items-center justify-center text-ink-400 hover:text-ink-900 dark:hover:text-paper-50"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex-1 overflow-y-auto p-5 space-y-3.5">
          {/* Honeypot */}
          <input
            type="text"
            name="website"
            value={form.website}
            onChange={handleChange}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="hm-name" className="flex items-center gap-1 font-mono text-[11px] text-ink-400 mb-1">
                <User size={11} className="text-sky-400" /> Name *
              </label>
              <input
                id="hm-name"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Recruiter / Client name"
                className={inputCls}
              />
              {errors.name && <p className="mt-1 text-[11px] text-rose-400 font-mono">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="hm-company" className="flex items-center gap-1 font-mono text-[11px] text-ink-400 mb-1">
                <Building2 size={11} className="text-violet-400" /> Company
              </label>
              <input
                id="hm-company"
                name="company"
                value={form.company}
                onChange={handleChange}
                placeholder="Company / Startup (optional)"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="hm-role" className="flex items-center gap-1 font-mono text-[11px] text-ink-400 mb-1">
                <Briefcase size={11} className="text-cyan-400" /> Job Role *
              </label>
              <input
                id="hm-role"
                name="jobRole"
                value={form.jobRole}
                onChange={handleChange}
                placeholder="e.g. React / Full Stack Developer"
                className={inputCls}
              />
              {errors.jobRole && <p className="mt-1 text-[11px] text-rose-400 font-mono">{errors.jobRole}</p>}
            </div>

            <div>
              <label htmlFor="hm-email" className="flex items-center gap-1 font-mono text-[11px] text-ink-400 mb-1">
                <Mail size={11} className="text-sky-400" /> Email *
              </label>
              <input
                id="hm-email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@company.com"
                className={inputCls}
              />
              {errors.email && <p className="mt-1 text-[11px] text-rose-400 font-mono">{errors.email}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="hm-msg" className="flex items-center gap-1 font-mono text-[11px] text-ink-400 mb-1">
              <MessageSquare size={11} className="text-violet-400" /> Message *
            </label>
            <textarea
              id="hm-msg"
              name="message"
              rows={4}
              value={form.message}
              onChange={handleChange}
              placeholder="Role details, project scope, timeline, or interview schedule..."
              className="focus-ring w-full px-3.5 py-2.5 rounded-xl border border-paper-200 dark:border-white/10 bg-paper-50/90 dark:bg-[#050814]/90 text-xs sm:text-sm text-ink-900 dark:text-paper-50 placeholder:text-ink-400 resize-none"
            />
            {errors.message && <p className="mt-1 text-[11px] text-rose-400 font-mono">{errors.message}</p>}
          </div>

          {status.text && (
            <div
              role="status"
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-mono space-y-2 ${
                status.type === 'error'
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-400'
                  : status.type === 'sending'
                    ? 'border-sky-400/40 bg-sky-500/10 text-sky-300'
                    : 'border-emerald-400/40 bg-emerald-500/10 text-emerald-400'
              }`}
            >
              <div className="flex items-start gap-2">
                {status.type === 'error' ? (
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                ) : status.type === 'sending' ? (
                  <Loader2 size={15} className="shrink-0 mt-0.5 animate-spin" />
                ) : (
                  <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                )}
                <span>{status.text}</span>
              </div>

              {status.type === 'error' && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <a
                    href={directWaHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/30"
                  >
                    <MessageCircle size={12} /> Send on WhatsApp
                  </a>
                  <a
                    href={directMailHref}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 hover:bg-sky-500/30"
                  >
                    <Mail size={12} /> Open Email App
                  </a>
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={status.type === 'sending'}
            className="focus-ring w-full inline-flex items-center justify-center gap-2 h-10 rounded-xl bg-gradient-to-r from-sky-500 via-blue-600 to-violet-600 text-white text-xs sm:text-sm font-semibold shadow-[0_0_24px_rgba(56,189,248,0.3)] hover:opacity-95 disabled:opacity-60"
          >
            {status.type === 'sending' ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            <span>{status.type === 'sending' ? 'Submitting...' : 'Submit Inquiry'}</span>
          </button>
        </form>
      </div>
    </div>
  )
}
