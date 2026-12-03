import React from 'react'
import { ArrowUp, Mail, Phone, MessageCircle, Github, Linkedin } from 'lucide-react'
import EditableText from './EditableText.jsx'
import {
  HIRE_CONFIG,
  buildMailtoUrl,
  buildWhatsAppUrl,
  isConfiguredSocialUrl,
} from '../config/hireConfig.js'

export default function Footer({
  profile,
  footer = {},
  editMode = false,
  onPatchFooter,
  onPatchProfile,
  onPreview404,
  onOpenEditData,
}) {
  const name = profile?.name || HIRE_CONFIG.contact.name
  const phone = profile?.phone || HIRE_CONFIG.contact.phoneDisplay
  const phoneDigits = phone.replace(/\D/g, '')
  const telHref = phoneDigits.length === 10 ? `tel:+91${phoneDigits}` : `tel:${phoneDigits || '+917082589114'}`
  const email = profile?.email || HIRE_CONFIG.contact.email
  const mailHref = buildMailtoUrl({ email, subject: HIRE_CONFIG.contact.emailSubject })
  const waHref = buildWhatsAppUrl()

  const hasGithub = isConfiguredSocialUrl(profile?.githubUrl)
  const hasLinkedin = isConfiguredSocialUrl(profile?.linkedinUrl)

  const iconBtnCls =
    'focus-ring w-9 h-9 rounded-xl border border-paper-200 dark:border-white/10 bg-white/75 dark:bg-white/5 flex items-center justify-center text-ink-600 dark:text-ink-200 transition-all hover:scale-105'

  return (
    <footer className="relative border-t border-paper-200/70 dark:border-white/10 py-10 overflow-hidden bg-white/40 dark:bg-[#040712]/80">
      <div
        aria-hidden="true"
        className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-px bg-gradient-to-r from-transparent via-sky-400/70 to-transparent"
      />

      <div className="dev-container space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-display font-bold text-lg text-ink-900 dark:text-paper-50">
                <EditableText
                  editMode={editMode}
                  value={name}
                  onSave={(v) => onPatchProfile?.('name', v)}
                />
              </span>
              <span className="px-2.5 py-0.5 rounded-full border border-sky-400/30 bg-sky-500/10 font-mono text-[11px] text-sky-400">
                <EditableText
                  editMode={editMode}
                  value={footer.roleBadge || 'Full Stack Developer'}
                  onSave={(v) => onPatchFooter?.('roleBadge', v)}
                />
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-mono text-ink-500 dark:text-ink-300">
              <a href={telHref} className="hover:text-sky-400 transition-colors">
                Phone: {phone}
              </a>
              <a href={mailHref} className="hover:text-sky-400 transition-colors">
                Email: {email}
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5" aria-label="Footer contact and social links">
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp Rajesh Panwar"
              title={`WhatsApp ${phone}`}
              className={`${iconBtnCls} hover:border-emerald-400/60 hover:text-emerald-400`}
            >
              <MessageCircle size={16} />
            </a>

            <a
              href={mailHref}
              aria-label="Email Rajesh Panwar"
              title={`Email ${email}`}
              className={`${iconBtnCls} hover:border-sky-400/60 hover:text-sky-400`}
            >
              <Mail size={16} />
            </a>

            <a
              href={telHref}
              aria-label="Call Rajesh Panwar"
              title={`Call ${phone}`}
              className={`${iconBtnCls} hover:border-violet-400/60 hover:text-violet-400`}
            >
              <Phone size={16} />
            </a>

            {hasLinkedin ? (
              <a
                href={profile.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn profile"
                title="LinkedIn"
                className={`${iconBtnCls} hover:border-sky-400/60 hover:text-sky-400`}
              >
                <Linkedin size={16} />
              </a>
            ) : (
              <button
                type="button"
                onClick={onOpenEditData}
                aria-label="Add LinkedIn profile URL"
                title="Set actual LinkedIn URL in Edit Data"
                className={`${iconBtnCls} opacity-75 hover:opacity-100 hover:border-sky-400/60 hover:text-sky-400`}
              >
                <Linkedin size={16} />
              </button>
            )}

            {hasGithub ? (
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub profile"
                title="GitHub"
                className={`${iconBtnCls} hover:border-violet-400/60 hover:text-violet-400`}
              >
                <Github size={16} />
              </a>
            ) : (
              <button
                type="button"
                onClick={onOpenEditData}
                aria-label="Add GitHub profile URL"
                title="Set actual GitHub URL in Edit Data"
                className={`${iconBtnCls} opacity-75 hover:opacity-100 hover:border-violet-400/60 hover:text-violet-400`}
              >
                <Github size={16} />
              </button>
            )}
          </div>
        </div>

        <div className="pt-5 border-t border-paper-200/70 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-ink-500 dark:text-ink-400">
          <span>© {new Date().getFullYear()} {name} · Full Stack Developer</span>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onPreview404}
              className="focus-ring hover:text-sky-400 transition-colors"
            >
              404 Page
            </button>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <EditableText
                editMode={editMode}
                value={footer.techBadge || 'Built with React, Vite & Tailwind'}
                onSave={(v) => onPatchFooter?.('techBadge', v)}
              />
            </span>
            <a
              href="#top"
              className="focus-ring inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-paper-200 dark:border-white/10 hover:border-sky-400/50 hover:text-sky-400 transition-colors"
            >
              Top <ArrowUp size={12} />
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
