import React, { useEffect, useState } from 'react'
import { X, RotateCcw, Save, Check } from 'lucide-react'
import { DEFAULT_PORTFOLIO_DATA } from '../data/portfolioData.js'

export default function EditDataModal({ open, onClose, data, onSave }) {
  const [tab, setTab] = useState('profile') // profile | projects | experience
  const [draft, setDraft] = useState(data)
  const [savedToast, setSavedToast] = useState(false)

  useEffect(() => {
    if (open) setDraft(data)
  }, [open, data])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const updateProfile = (key, val) => {
    setDraft((d) => ({ ...d, profile: { ...d.profile, [key]: val } }))
  }

  const updateProject = (idx, key, val) => {
    setDraft((d) => {
      const next = [...d.projects]
      next[idx] = { ...next[idx], [key]: val }
      return { ...d, projects: next }
    })
  }

  const updateExp = (idx, key, val) => {
    setDraft((d) => {
      const next = [...d.experience]
      next[idx] = { ...next[idx], [key]: val }
      return { ...d, experience: next }
    })
  }

  const handleSave = () => {
    onSave(draft)
    setSavedToast(true)
    setTimeout(() => {
      setSavedToast(false)
      onClose()
    }, 650)
  }

  const handleReset = () => {
    setDraft(DEFAULT_PORTFOLIO_DATA)
    onSave(DEFAULT_PORTFOLIO_DATA)
  }

  const inputCls =
    'focus-ring w-full h-9 px-3 rounded-lg border border-paper-200 dark:border-white/15 bg-paper-50 dark:bg-[#050814] text-xs text-ink-900 dark:text-paper-50'

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Edit portfolio data"
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-paper-200 dark:border-white/15 bg-white dark:bg-[#0B1024] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-paper-200 dark:border-white/10 flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-base text-ink-900 dark:text-paper-50">
              Verify &amp; Edit Portfolio Details
            </h3>
            <p className="font-mono text-[10.5px] text-ink-400">
              Changes save automatically in your browser (localStorage)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="focus-ring p-1.5 rounded-lg text-ink-400 hover:text-ink-900 dark:hover:text-paper-50"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-2.5 border-b border-paper-200 dark:border-white/10 flex gap-2">
          {[
            { id: 'profile', label: 'Profile & Contact' },
            { id: 'experience', label: 'Experience Timeline' },
            { id: 'projects', label: 'Projects & Links' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1 rounded-lg font-mono text-xs transition-colors ${
                tab === t.id
                  ? 'bg-gradient-to-r from-sky-500 to-violet-500 text-white font-semibold'
                  : 'text-ink-500 dark:text-ink-300 hover:bg-paper-100 dark:hover:bg-white/5'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'profile' && (
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-mono text-[10.5px] text-ink-400 mb-1">Experience Summary</label>
                <input
                  value={draft.profile.experienceYears}
                  onChange={(e) => updateProfile('experienceYears', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block font-mono text-[10.5px] text-ink-400 mb-1">Education</label>
                <input
                  value={draft.profile.education}
                  onChange={(e) => updateProfile('education', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block font-mono text-[10.5px] text-ink-400 mb-1">Email</label>
                <input
                  value={draft.profile.email || ''}
                  onChange={(e) => updateProfile('email', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block font-mono text-[10.5px] text-ink-400 mb-1">Phone / WhatsApp</label>
                <input
                  value={draft.profile.phone || ''}
                  onChange={(e) => updateProfile('phone', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block font-mono text-[10.5px] text-ink-400 mb-1">Availability Status</label>
                <input
                  value={draft.profile.availabilityStatus || ''}
                  onChange={(e) => updateProfile('availabilityStatus', e.target.value)}
                  placeholder="Open to Opportunities"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block font-mono text-[10.5px] text-ink-400 mb-1">Availability Indicator</label>
                <select
                  value={draft.profile.isAvailable === false ? 'busy' : 'open'}
                  onChange={(e) => updateProfile('isAvailable', e.target.value === 'open')}
                  className={inputCls}
                >
                  <option value="open">Green Glow (Available / Open)</option>
                  <option value="busy">Amber (Limited / Busy)</option>
                </select>
              </div>
              <div>
                <label className="block font-mono text-[10.5px] text-ink-400 mb-1">GitHub URL</label>
                <input
                  value={draft.profile.githubUrl || ''}
                  onChange={(e) => updateProfile('githubUrl', e.target.value)}
                  placeholder="https://github.com/your-username"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block font-mono text-[10.5px] text-ink-400 mb-1">LinkedIn URL</label>
                <input
                  value={draft.profile.linkedinUrl || ''}
                  onChange={(e) => updateProfile('linkedinUrl', e.target.value)}
                  placeholder="https://linkedin.com/in/your-profile"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block font-mono text-[10.5px] text-ink-400 mb-1">
                  Contact Form Endpoint (Formspree / API URL)
                </label>
                <input
                  value={draft.profile.contactEndpoint}
                  onChange={(e) => updateProfile('contactEndpoint', e.target.value)}
                  placeholder="https://formspree.io/f/..."
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {tab === 'experience' && (
            <div className="space-y-4">
              {draft.experience.map((exp, idx) => (
                <div key={exp.id} className="rounded-xl border border-paper-200 dark:border-white/10 p-4 space-y-2.5">
                  <div className="grid sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block font-mono text-[10px] text-ink-400 mb-1">Job Title / Degree</label>
                      <input
                        value={exp.title}
                        onChange={(e) => updateExp(idx, 'title', e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] text-ink-400 mb-1">Company / University</label>
                      <input
                        value={exp.company}
                        onChange={(e) => updateExp(idx, 'company', e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] text-ink-400 mb-1">Dates / Period</label>
                      <input
                        value={exp.period}
                        onChange={(e) => updateExp(idx, 'period', e.target.value)}
                        className={inputCls}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'projects' && (
            <div className="space-y-4">
              {draft.projects.map((proj, idx) => (
                <div key={proj.id} className="rounded-xl border border-paper-200 dark:border-white/10 p-4 space-y-2.5">
                  <div className="font-display font-bold text-sm text-sky-400">{proj.title}</div>
                  <div className="grid sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block font-mono text-[10px] text-ink-400 mb-1">Live Demo URL</label>
                      <input
                        value={proj.liveUrl}
                        onChange={(e) => updateProject(idx, 'liveUrl', e.target.value)}
                        placeholder="https://..."
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] text-ink-400 mb-1">GitHub Repo URL</label>
                      <input
                        value={proj.repoUrl}
                        onChange={(e) => updateProject(idx, 'repoUrl', e.target.value)}
                        placeholder="https://github.com/..."
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] text-ink-400 mb-1">Screenshot Image URL</label>
                      <input
                        value={proj.screenshotUrl}
                        onChange={(e) => updateProject(idx, 'screenshotUrl', e.target.value)}
                        placeholder="/images/..."
                        className={inputCls}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-paper-200 dark:border-white/10 flex items-center justify-between">
          <button
            type="button"
            onClick={handleReset}
            className="focus-ring inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-paper-200 dark:border-white/15 font-mono text-xs text-ink-500 dark:text-ink-300"
          >
            <RotateCcw size={13} />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="focus-ring inline-flex items-center gap-1.5 px-4 h-9 rounded-lg bg-gradient-to-r from-sky-500 to-violet-500 text-white text-xs font-semibold"
          >
            {savedToast ? <Check size={14} /> : <Save size={14} />}
            <span>{savedToast ? 'Saved!' : 'Save Changes'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
