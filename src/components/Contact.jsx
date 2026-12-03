import React, { useRef, useState } from 'react'
import {
  Mail,
  Phone,
  MessageCircle,
  Github,
  Linkedin,
  Send,
  Copy,
  Check,
  AlertCircle,
  CheckCircle2,
  Briefcase,
  Sparkles,
  Loader2,
  ArrowUpRight,
  SlidersHorizontal,
} from 'lucide-react'
import { SectionHeader } from './About.jsx'
import { trackSpotlight } from '../data/portfolioData.js'
import EditableText from './EditableText.jsx'
import {
  HIRE_CONFIG,
  buildMailtoUrl,
  buildWhatsAppUrl,
  isConfiguredSocialUrl,
  submitInquiryRequest,
  validateEmail,
  validatePhone,
} from '../config/hireConfig.js'

const INITIAL_FORM = {
  name: '',
  company: '',
  email: '',
  phone: '',
  workType: HIRE_CONFIG.workTypes[0],
  budget: '',
  message: '',
  website: '', // honeypot spam trap
}

export default function Contact({
  profile,
  contactSection = {},
  editMode = false,
  onPatchContact,
  onOpenEditData,
  onOpenHireModal,
}) {
  const [form, setForm] = useState(INITIAL_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [copied, setCopied] = useState(false)
  const [status, setStatus] = useState({ type: '', text: '' }) // '' | 'sending' | 'success' | 'error'
  const loadedAtRef = useRef(Date.now())

  const email = profile?.email || HIRE_CONFIG.contact.email
  const phoneDisplay = profile?.phone || HIRE_CONFIG.contact.phoneDisplay
  const phoneDigits = phoneDisplay.replace(/\D/g, '')
  const formattedPhone = phoneDigits.length === 10 ? `+91 ${phoneDigits}` : phoneDisplay
  const telHref = phoneDigits.length === 10 ? `tel:+91${phoneDigits}` : `tel:${phoneDigits || '+917082589114'}`
  const waHref = buildWhatsAppUrl()
  const mailHref = buildMailtoUrl({ email, subject: HIRE_CONFIG.contact.emailSubject })

  const availabilityText = profile?.availabilityStatus || HIRE_CONFIG.availability.status
  const isAvailable = profile?.isAvailable !== false
  const hasGithub = isConfiguredSocialUrl(profile?.githubUrl)
  const hasLinkedin = isConfiguredSocialUrl(profile?.linkedinUrl)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    if (status.type) setStatus({ type: '', text: '' })
  }

  const handleCopyEmail = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(email)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {}
  }

  const validateForm = () => {
    const next = {}
    if (form.name.trim().length < 2) next.name = 'Full name is required (min 2 characters).'
    if (!validateEmail(form.email)) next.email = 'Enter a valid email address (e.g. name@company.com).'
    if (!validatePhone(form.phone)) next.phone = 'Enter a valid phone number (7–15 digits).'
    if (!form.workType) next.workType = 'Please choose what type of work you need.'
    if (form.message.trim().length < 10) next.message = 'Please share project details or requirements (min 10 characters).'
    setFieldErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateForm()) {
      setStatus({ type: 'error', text: 'Please check the highlighted required fields before sending.' })
      return
    }

    setStatus({ type: 'sending', text: 'Delivering inquiry to Rajesh Panwar...' })
    try {
      const result = await submitInquiryRequest(
        {
          source: 'contact-form',
          name: form.name.trim(),
          company: form.company.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          workType: form.workType,
          budget: form.budget.trim(),
          message: form.message.trim(),
          website: form.website,
          submittedInMs: Date.now() - loadedAtRef.current,
        },
        profile?.contactEndpoint
      )

      setStatus({
        type: 'success',
        text: result.message || `Inquiry delivered to ${email}! Thank you for reaching out.`,
      })
      setForm(INITIAL_FORM)
      setFieldErrors({})
    } catch (err) {
      setStatus({
        type: 'error',
        text:
          err.message ||
          'Direct email delivery failed or backend is not connected yet. Please send immediately via WhatsApp or Email below.',
      })
    }
  }

  const fallbackMailHref = buildMailtoUrl({
    email,
    subject: `[${form.workType}] Inquiry from ${form.name.trim() || 'Portfolio Visitor'}`,
    body: `Name: ${form.name}\nCompany: ${form.company || 'N/A'}\nPhone: ${form.phone}\nEmail: ${form.email}\nWork Type: ${form.workType}\nBudget: ${form.budget || 'Not specified'}\n\nProject Details:\n${form.message}`,
  })

  const fallbackWaHref = buildWhatsAppUrl(
    `Hello Rajesh, I'm ${form.name.trim() || 'visiting your portfolio'}${form.company.trim() ? ` (${form.company.trim()})` : ''}. Inquiry for: ${form.workType}${form.budget ? `, Budget: ${form.budget}` : ''}. Details: ${form.message.trim() || 'Would like to discuss a work opportunity.'}`
  )

  const inputCls =
    'focus-ring w-full h-10 px-3.5 rounded-xl border border-paper-200 dark:border-white/10 bg-paper-50/85 dark:bg-[#050814]/85 text-xs sm:text-sm text-ink-900 dark:text-paper-50 placeholder:text-ink-400 transition-colors focus:border-sky-400/70'

  return (
    <section id="contact" className="py-12 sm:py-16 border-t border-paper-200/60 dark:border-white/10">
      <div className="dev-container space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <SectionHeader
            index="07"
            title={
              <EditableText
                editMode={editMode}
                value={contactSection.sectionTitle || 'Hire Me & Work With Me'}
                onSave={(v) => onPatchContact?.('sectionTitle', v)}
              />
            }
            subtitle={
              <EditableText
                editMode={editMode}
                value={contactSection.sectionSubtitle || "Companies, recruiters, founders & clients — let's collaborate on impactful software."}
                onSave={(v) => onPatchContact?.('sectionSubtitle', v)}
              />
            }
          />

          {/* Editable Glowing Availability Indicator */}
          <div className="inline-flex items-center gap-2.5 self-start sm:self-auto px-3.5 py-2 rounded-full border border-emerald-400/35 bg-emerald-500/10 shadow-[0_0_24px_rgba(16,185,129,0.2)]">
            <span className="relative flex h-2.5 w-2.5">
              {isAvailable && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                  isAvailable ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]' : 'bg-amber-400'
                }`}
              />
            </span>
            <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-300">
              {availabilityText}
            </span>
            <button
              type="button"
              onClick={onOpenEditData}
              title="Edit availability status"
              aria-label="Edit availability status"
              className="text-ink-400 hover:text-sky-400 transition-colors"
            >
              <SlidersHorizontal size={12} />
            </button>
          </div>
        </div>

        {/* Premium Hire Me Hero Banner */}
        <div
          onMouseMove={trackSpotlight}
          className="relative glass-card glass-card-hover spotlight-card p-6 sm:p-9 overflow-hidden border border-sky-400/20"
        >
          <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-sky-500/15 blur-[90px]" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-violet-500/15 blur-[90px]" />

          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-sky-400/30 bg-sky-500/10 font-mono text-[11px] text-sky-400">
                <Sparkles size={12} />
                {profile?.roleLine || HIRE_CONFIG.contact.role}
              </span>
              <h3 className="font-display font-bold text-2xl sm:text-3xl lg:text-[2.1rem] leading-tight text-ink-900 dark:text-paper-50">
                <EditableText
                  editMode={editMode}
                  value={contactSection.bannerTitle || 'Have a Project in Mind?'}
                  onSave={(v) => onPatchContact?.('bannerTitle', v)}
                />{' '}
                <span className="gradient-text">
                  <EditableText
                    editMode={editMode}
                    value={contactSection.bannerAccent || "Let's Build Something Amazing Together."}
                    onSave={(v) => onPatchContact?.('bannerAccent', v)}
                  />
                </span>
              </h3>
              <p className="text-xs sm:text-sm text-ink-500 dark:text-ink-300 leading-relaxed">
                <EditableText
                  editMode={editMode}
                  multiline
                  value={
                    contactSection.bannerDesc ||
                    "I'm open to exciting job opportunities, freelance projects, collaborations and innovative development ideas. Let's connect and create something impactful."
                  }
                  onSave={(v) => onPatchContact?.('bannerDesc', v)}
                />
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenHireModal}
                className="focus-ring inline-flex items-center gap-2 px-5 h-11 rounded-xl bg-gradient-to-r from-sky-500 via-blue-600 to-violet-600 text-white text-xs sm:text-sm font-semibold shadow-[0_0_28px_rgba(56,189,248,0.4)] hover:scale-[1.03] transition-transform"
              >
                <Briefcase size={16} />
                <span>Hire Me</span>
              </button>

              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="focus-ring inline-flex items-center gap-2 px-4 h-11 rounded-xl border border-emerald-400/40 bg-emerald-500/10 text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20 hover:scale-[1.03] transition-all"
              >
                <MessageCircle size={16} />
                <span>WhatsApp Me</span>
              </a>

              <a
                href={mailHref}
                className="focus-ring inline-flex items-center gap-2 px-4 h-11 rounded-xl border border-paper-200 dark:border-white/15 bg-white/80 dark:bg-white/5 text-xs sm:text-sm font-semibold text-ink-800 dark:text-paper-50 hover:border-sky-400/60 hover:text-sky-400 hover:scale-[1.03] transition-all"
              >
                <Mail size={16} className="text-sky-400" />
                <span>Send Email</span>
              </a>
            </div>
          </div>
        </div>

        {/* Three Interactive Contact Option Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* WhatsApp Card */}
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            onMouseMove={trackSpotlight}
            className="group glass-card glass-card-hover spotlight-card p-5 flex items-start justify-between gap-4 border border-emerald-400/20 hover:border-emerald-400/50 transition-all"
          >
            <div className="space-y-2 min-w-0">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-emerald-400">
                <span className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center">
                  <MessageCircle size={16} />
                </span>
                <span>WhatsApp Direct</span>
              </div>
              <div className="font-display font-bold text-lg text-ink-900 dark:text-paper-50">
                {phoneDisplay}
              </div>
              <p className="text-xs text-ink-500 dark:text-ink-300">
                Opens WhatsApp with a ready-to-send work opportunity message.
              </p>
            </div>
            <ArrowUpRight
              size={18}
              className="text-ink-400 group-hover:text-emerald-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0"
            />
          </a>

          {/* Email Card */}
          <a
            href={mailHref}
            onMouseMove={trackSpotlight}
            className="group glass-card glass-card-hover spotlight-card p-5 flex items-start justify-between gap-3 border border-sky-400/20 hover:border-sky-400/50 transition-all"
          >
            <div className="space-y-2 min-w-0 flex-1">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-sky-400">
                <span className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center">
                  <Mail size={16} />
                </span>
                <span>Email</span>
              </div>
              <div className="font-display font-bold text-sm sm:text-base text-ink-900 dark:text-paper-50 truncate">
                {email}
              </div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-ink-500 dark:text-ink-300 truncate">
                  Opens default mail app pre-addressed.
                </p>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="focus-ring shrink-0 px-2 py-0.5 rounded-lg border border-paper-200 dark:border-white/15 font-mono text-[10.5px] text-ink-500 dark:text-ink-300 hover:border-sky-400/50 inline-flex items-center gap-1"
                >
                  {copied ? <Check size={11} className="text-sky-400" /> : <Copy size={11} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
            <ArrowUpRight
              size={18}
              className="text-ink-400 group-hover:text-sky-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0"
            />
          </a>

          {/* Phone Card */}
          <a
            href={telHref}
            onMouseMove={trackSpotlight}
            className="group sm:col-span-2 lg:col-span-1 glass-card glass-card-hover spotlight-card p-5 flex items-start justify-between gap-4 border border-violet-400/20 hover:border-violet-400/50 transition-all"
          >
            <div className="space-y-2 min-w-0">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-violet-400">
                <span className="w-8 h-8 rounded-xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-center">
                  <Phone size={16} />
                </span>
                <span>Phone Call</span>
              </div>
              <div className="font-display font-bold text-lg text-ink-900 dark:text-paper-50">
                {formattedPhone}
              </div>
              <p className="text-xs text-ink-500 dark:text-ink-300">
                Tap to launch phone dialer directly for calls &amp; interviews.
              </p>
            </div>
            <ArrowUpRight
              size={18}
              className="text-ink-400 group-hover:text-violet-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0"
            />
          </a>
        </div>

        {/* Main Grid: Profile Summary + Professional Inquiry Form */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-4">
            <div onMouseMove={trackSpotlight} className="glass-card glass-card-hover spotlight-card p-6 space-y-4">
              <div>
                <p className="font-mono text-[11px] text-sky-400 uppercase tracking-wider">Direct Profile</p>
                <h3 className="font-display font-bold text-xl text-ink-900 dark:text-paper-50 mt-1">
                  {profile?.name || HIRE_CONFIG.contact.name}
                </h3>
                <p className="text-xs font-mono text-violet-400 mt-0.5">
                  {profile?.roleLine || HIRE_CONFIG.contact.role}
                </p>
              </div>

              <div className="space-y-2 text-xs text-ink-500 dark:text-ink-300 border-t border-paper-200/70 dark:border-white/10 pt-3">
                <div>
                  <span className="font-mono text-ink-400">Response time:</span>{' '}
                  <span className="text-ink-800 dark:text-paper-100">{HIRE_CONFIG.availability.responseTime}</span>
                </div>
                <div>
                  <span className="font-mono text-ink-400">Phone / WhatsApp:</span>{' '}
                  <a href={telHref} className="text-sky-400 hover:underline font-mono">
                    {phoneDisplay}
                  </a>
                </div>
                <div className="truncate">
                  <span className="font-mono text-ink-400">Email:</span>{' '}
                  <a href={mailHref} className="text-sky-400 hover:underline font-mono">
                    {email}
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-paper-200/70 dark:border-white/10">
                {hasGithub ? (
                  <a
                    href={profile.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="focus-ring inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-paper-200 dark:border-white/15 font-mono text-xs text-ink-700 dark:text-ink-200 hover:border-sky-400/60 hover:text-sky-400"
                  >
                    <Github size={14} /> GitHub
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenEditData}
                    title="Add your real GitHub URL in Edit Data"
                    className="focus-ring inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-dashed border-paper-200 dark:border-white/15 font-mono text-xs text-ink-400 hover:border-sky-400/50 hover:text-sky-400"
                  >
                    <Github size={14} /> Add GitHub
                  </button>
                )}

                {hasLinkedin ? (
                  <a
                    href={profile.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="focus-ring inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-paper-200 dark:border-white/15 font-mono text-xs text-ink-700 dark:text-ink-200 hover:border-violet-400/60 hover:text-violet-400"
                  >
                    <Linkedin size={14} /> LinkedIn
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenEditData}
                    title="Add your real LinkedIn URL in Edit Data"
                    className="focus-ring inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-dashed border-paper-200 dark:border-white/15 font-mono text-xs text-ink-400 hover:border-violet-400/50 hover:text-violet-400"
                  >
                    <Linkedin size={14} /> Add LinkedIn
                  </button>
                )}
              </div>

              <div className="pt-1 text-[11px] font-mono text-ink-400">
                Delivery routed via secure backend API (<code className="text-sky-400">/api/inquiries</code>) or
                configured endpoint in{' '}
                <button type="button" onClick={onOpenEditData} className="text-sky-400 underline">
                  Edit Data
                </button>
                .
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            onMouseMove={trackSpotlight}
            noValidate
            className="lg:col-span-8 glass-card glass-card-hover spotlight-card p-6 sm:p-7 space-y-4"
          >
            {/* Hidden spam honeypot field */}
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

            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-paper-200/70 dark:border-white/10">
              <div>
                <h4 className="font-display font-bold text-base sm:text-lg text-ink-900 dark:text-paper-50">
                  Project &amp; Hiring Inquiry Form
                </h4>
                <p className="text-xs text-ink-400 font-mono">
                  Delivered straight to {email} · spam-protected
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenHireModal}
                className="focus-ring px-3 py-1.5 rounded-lg border border-sky-400/35 bg-sky-500/10 font-mono text-[11px] text-sky-400 hover:bg-sky-500/20"
              >
                Quick Hiring Popup
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="c-name" className="block font-mono text-[11px] text-ink-400 mb-1">
                  Full Name *
                </label>
                <input
                  id="c-name"
                  name="name"
                  required
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Your full name"
                  className={inputCls}
                />
                {fieldErrors.name && <p className="mt-1 text-[11px] text-rose-400 font-mono">{fieldErrors.name}</p>}
              </div>

              <div>
                <label htmlFor="c-company" className="block font-mono text-[11px] text-ink-400 mb-1">
                  Company Name <span className="text-ink-500">(optional)</span>
                </label>
                <input
                  id="c-company"
                  name="company"
                  value={form.company}
                  onChange={handleChange}
                  placeholder="Company / Startup / Agency"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="c-email" className="block font-mono text-[11px] text-ink-400 mb-1">
                  Email Address *
                </label>
                <input
                  id="c-email"
                  name="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@company.com"
                  className={inputCls}
                />
                {fieldErrors.email && <p className="mt-1 text-[11px] text-rose-400 font-mono">{fieldErrors.email}</p>}
              </div>

              <div>
                <label htmlFor="c-phone" className="block font-mono text-[11px] text-ink-400 mb-1">
                  Phone Number *
                </label>
                <input
                  id="c-phone"
                  name="phone"
                  type="tel"
                  required
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+91 98XXXXXXXX"
                  className={inputCls}
                />
                {fieldErrors.phone && <p className="mt-1 text-[11px] text-rose-400 font-mono">{fieldErrors.phone}</p>}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="c-workType" className="block font-mono text-[11px] text-ink-400 mb-1">
                  What type of work do you need? *
                </label>
                <select
                  id="c-workType"
                  name="workType"
                  required
                  value={form.workType}
                  onChange={handleChange}
                  className={inputCls}
                >
                  {HIRE_CONFIG.workTypes.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                {fieldErrors.workType && (
                  <p className="mt-1 text-[11px] text-rose-400 font-mono">{fieldErrors.workType}</p>
                )}
              </div>

              <div>
                <label htmlFor="c-budget" className="block font-mono text-[11px] text-ink-400 mb-1">
                  Project Budget <span className="text-ink-500">(optional)</span>
                </label>
                <select
                  id="c-budget"
                  name="budget"
                  value={form.budget}
                  onChange={handleChange}
                  className={inputCls}
                >
                  <option value="">Select estimated budget (optional)</option>
                  {HIRE_CONFIG.budgetOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="c-message" className="block font-mono text-[11px] text-ink-400 mb-1">
                Project Details / Message *
              </label>
              <textarea
                id="c-message"
                name="message"
                required
                rows={4}
                value={form.message}
                onChange={handleChange}
                placeholder="Tell me about the role, project goals, timeline, or collaboration idea..."
                className="focus-ring w-full px-3.5 py-2.5 rounded-xl border border-paper-200 dark:border-white/10 bg-paper-50/85 dark:bg-[#050814]/85 text-xs sm:text-sm text-ink-900 dark:text-paper-50 placeholder:text-ink-400 resize-none transition-colors focus:border-sky-400/70"
              />
              {fieldErrors.message && (
                <p className="mt-1 text-[11px] text-rose-400 font-mono">{fieldErrors.message}</p>
              )}
            </div>

            {status.text && (
              <div
                role="status"
                className={`rounded-xl border px-4 py-3 text-xs font-mono space-y-2 ${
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
                      href={fallbackWaHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/30"
                    >
                      <MessageCircle size={12} /> Send via WhatsApp
                    </a>
                    <a
                      href={fallbackMailHref}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 hover:bg-sky-500/30"
                    >
                      <Mail size={12} /> Send via Email App
                    </a>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={status.type === 'sending'}
              className="focus-ring w-full inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-gradient-to-r from-sky-500 via-blue-600 to-violet-600 text-white text-xs sm:text-sm font-semibold shadow-[0_0_24px_rgba(56,189,248,0.3)] hover:opacity-95 transition-opacity disabled:opacity-60"
            >
              {status.type === 'sending' ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
              <span>{status.type === 'sending' ? 'Delivering Inquiry...' : 'Send Inquiry'}</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  )
}
