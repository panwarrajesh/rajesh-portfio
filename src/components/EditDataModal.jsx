import React, { useEffect, useRef, useState } from 'react'
import {
  X,
  RotateCcw,
  Save,
  Check,
  Plus,
  Trash2,
  Upload,
  Download,
  Palette,
  User,
  BookOpen,
  Cpu,
  FolderKanban,
  Briefcase,
  Layers,
  Mail,
} from 'lucide-react'
import {
  BG_ANIMATIONS,
  DEFAULT_PORTFOLIO_DATA,
  FONT_PRESETS,
  UI_PRESETS,
  mergePortfolioData,
  resizeImageFileToDataUrl,
} from '../data/portfolioData.js'

const TABS = [
  { id: 'profile', label: 'Hero & Identity', icon: User },
  { id: 'about', label: 'About Story', icon: BookOpen },
  { id: 'skills', label: 'Skills', icon: Cpu },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'experience', label: 'Experience', icon: Briefcase },
  { id: 'services', label: 'Services', icon: Layers },
  { id: 'contact', label: 'Contact & Footer', icon: Mail },
  { id: 'ui', label: 'UI Engine & Backup', icon: Palette },
]

const SERVICE_ICONS = [
  'Layout',
  'Server',
  'Layers',
  'Plug',
  'Smartphone',
  'AppWindow',
  'Database',
  'Bot',
  'Sparkles',
  'ShieldCheck',
  'Code2',
  'Globe2',
]

const toCsv = (arr) => (Array.isArray(arr) ? arr.join(', ') : '')
const fromCsv = (str) =>
  String(str || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

const toLines = (arr) => (Array.isArray(arr) ? arr.join('\n') : '')
const fromLines = (str) =>
  String(str || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)

export default function EditDataModal({ open, onClose, data, onSave, initialTab = 'profile' }) {
  const [tab, setTab] = useState(initialTab || 'profile')
  const [draft, setDraft] = useState(() => mergePortfolioData(data))
  const [savedToast, setSavedToast] = useState(false)
  const [notice, setNotice] = useState('')
  const importRef = useRef(null)

  useEffect(() => {
    if (open) {
      setDraft(mergePortfolioData(data))
      setTab(initialTab || 'profile')
      setNotice('')
    }
  }, [open, data, initialTab])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const patchSection = (sectionKey, key, val) => {
    setDraft((d) => ({ ...d, [sectionKey]: { ...d[sectionKey], [key]: val } }))
  }

  const updateArrayItem = (arrayKey, idx, key, val) => {
    setDraft((d) => {
      const next = [...(d[arrayKey] || [])]
      next[idx] = { ...next[idx], [key]: val }
      return { ...d, [arrayKey]: next }
    })
  }

  const deleteArrayItem = (arrayKey, idx) => {
    setDraft((d) => ({
      ...d,
      [arrayKey]: (d[arrayKey] || []).filter((_, i) => i !== idx),
    }))
  }

  const handleSave = () => {
    onSave(draft)
    setSavedToast(true)
    setTimeout(() => {
      setSavedToast(false)
      onClose()
    }, 550)
  }

  const handleReset = () => {
    setDraft(DEFAULT_PORTFOLIO_DATA)
    onSave(DEFAULT_PORTFOLIO_DATA)
    setNotice('Sab kuch default settings par reset ho gaya.')
  }

  const handleUploadImage = async (file, onSuccess, maxDim = 760) => {
    if (!file) return
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, maxDim, 0.84)
      onSuccess(dataUrl)
      setNotice('Photo upload ho gayi! Save Changes dabayein.')
    } catch {
      setNotice('Valid image file (PNG/JPG/WebP) chunein.')
    }
  }

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `rajesh-portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportJson = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'))
        const merged = mergePortfolioData(parsed)
        setDraft(merged)
        setNotice('Backup import ho gaya! Apply karne ke liye Save Changes dabayein.')
      } catch {
        setNotice('Invalid JSON backup file.')
      }
    }
    reader.readAsText(file)
  }

  const inputCls =
    'focus-ring w-full h-9 px-3 rounded-lg border border-paper-200 dark:border-white/15 bg-paper-50 dark:bg-[#050814] text-xs text-ink-900 dark:text-paper-50'
  const areaCls =
    'focus-ring w-full p-2.5 rounded-lg border border-paper-200 dark:border-white/15 bg-paper-50 dark:bg-[#050814] text-xs text-ink-900 dark:text-paper-50 leading-relaxed'
  const labelCls = 'block font-mono text-[10px] uppercase tracking-wider text-ink-400 mb-1'

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Pro Portfolio Studio"
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-paper-200 dark:border-white/15 bg-white dark:bg-[#0B1024] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-paper-200 dark:border-white/10 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-base sm:text-lg text-ink-900 dark:text-paper-50">
              Pro Portfolio Studio — Edit Everything
            </h3>
            <p className="font-mono text-[10.5px] text-ink-400">
              Har section, text, photo, skill, project, service aur UI design yahin se live edit karein
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Studio"
            className="focus-ring p-1.5 rounded-lg text-ink-400 hover:text-ink-900 dark:hover:text-paper-50"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-paper-200 dark:border-white/10 flex flex-wrap gap-1.5 bg-paper-50/60 dark:bg-white/[0.02]">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-mono text-[11px] transition-all ${
                tab === id
                  ? 'pro-gradient-bg text-white font-semibold shadow-sm'
                  : 'text-ink-600 dark:text-ink-300 hover:bg-paper-100 dark:hover:bg-white/5'
              }`}
            >
              <Icon size={12} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {notice && (
          <div className="px-5 py-2 bg-sky-500/15 border-b border-sky-400/25 font-mono text-[11px] text-sky-500 dark:text-sky-300">
            {notice}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {tab === 'profile' && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelCls}>Full Name</label>
                  <input value={draft.profile.name || ''} onChange={(e) => patchSection('profile', 'name', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Brand Name</label>
                  <input value={draft.profile.brandPrefix || ''} onChange={(e) => patchSection('profile', 'brandPrefix', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Brand Tag</label>
                  <input value={draft.profile.brandSuffix || ''} onChange={(e) => patchSection('profile', 'brandSuffix', e.target.value)} className={inputCls} />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Role Line</label>
                  <input value={draft.profile.roleLine || ''} onChange={(e) => patchSection('profile', 'roleLine', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Location</label>
                  <input value={draft.profile.location || ''} onChange={(e) => patchSection('profile', 'location', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Hero Headline (Start)</label>
                  <input value={draft.hero.headlinePrefix || ''} onChange={(e) => patchSection('hero', 'headlinePrefix', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Hero Headline (Gradient Accent)</label>
                  <input value={draft.hero.headlineAccent || ''} onChange={(e) => patchSection('hero', 'headlineAccent', e.target.value)} className={inputCls} />
                </div>
              </div>

              <div>
                <label className={labelCls}>Hero Supporting Paragraph</label>
                <textarea rows={2} value={draft.profile.supporting || ''} onChange={(e) => patchSection('profile', 'supporting', e.target.value)} className={areaCls} />
              </div>

              <div>
                <label className={labelCls}>Typing Animation Lines (Har line ek phrase)</label>
                <textarea
                  rows={3}
                  value={toLines(draft.hero.typingPhrases)}
                  onChange={(e) => patchSection('hero', 'typingPhrases', fromLines(e.target.value))}
                  className={areaCls}
                />
              </div>

              <div className="grid sm:grid-cols-4 gap-2.5">
                <div>
                  <label className={labelCls}>Hire Button</label>
                  <input value={draft.hero.hireCtaLabel || ''} onChange={(e) => patchSection('hero', 'hireCtaLabel', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Projects Button</label>
                  <input value={draft.hero.projectsCtaLabel || ''} onChange={(e) => patchSection('hero', 'projectsCtaLabel', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Resume Button</label>
                  <input value={draft.hero.resumeCtaLabel || ''} onChange={(e) => patchSection('hero', 'resumeCtaLabel', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Contact Button</label>
                  <input value={draft.hero.contactCtaLabel || ''} onChange={(e) => patchSection('hero', 'contactCtaLabel', e.target.value)} className={inputCls} />
                </div>
              </div>

              {/* Hero Metrics */}
              <div className="grid sm:grid-cols-3 gap-2.5">
                {(draft.hero.highlights || []).map((h, i) => (
                  <div key={h.id || i} className="rounded-xl border border-paper-200 dark:border-white/10 p-2.5 space-y-1.5">
                    <input
                      value={h.label}
                      placeholder="Label"
                      onChange={(e) => {
                        const next = [...draft.hero.highlights]
                        next[i] = { ...next[i], label: e.target.value }
                        patchSection('hero', 'highlights', next)
                      }}
                      className={inputCls}
                    />
                    <input
                      value={h.value}
                      placeholder="Value"
                      onChange={(e) => {
                        const next = [...draft.hero.highlights]
                        next[i] = { ...next[i], value: e.target.value }
                        patchSection('hero', 'highlights', next)
                      }}
                      className={inputCls}
                    />
                  </div>
                ))}
              </div>

              {/* Avatar Photo Upload */}
              <div className="rounded-xl border border-paper-200 dark:border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {draft.profile.avatarUrl && (
                    <img src={draft.profile.avatarUrl} alt="Profile preview" className="w-12 h-12 rounded-xl object-cover border border-sky-400/40 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-semibold text-ink-900 dark:text-paper-50">Profile Avatar Photo</div>
                    <label className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-ink-400 cursor-pointer mt-0.5">
                      <input
                        type="checkbox"
                        checked={draft.hero.showAvatarInHero !== false}
                        onChange={(e) => patchSection('hero', 'showAvatarInHero', e.target.checked)}
                        className="accent-sky-400"
                      />
                      <span>Hero mein profile photo dikhayein</span>
                    </label>
                  </div>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-sky-400/40 bg-sky-500/15 text-sky-500 dark:text-sky-300 font-mono text-[11px] font-semibold cursor-pointer">
                  <Upload size={12} />
                  <span>Upload Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUploadImage(e.target.files?.[0], (url) => patchSection('profile', 'avatarUrl', url), 420)}
                  />
                </label>
              </div>
            </div>
          )}

          {tab === 'about' && (
            <div className="space-y-3.5">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Section Title</label>
                  <input value={draft.about.sectionTitle || ''} onChange={(e) => patchSection('about', 'sectionTitle', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Section Subtitle</label>
                  <input value={draft.about.sectionSubtitle || ''} onChange={(e) => patchSection('about', 'sectionSubtitle', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Experience Stat</label>
                  <input value={draft.profile.experienceYears || ''} onChange={(e) => patchSection('profile', 'experienceYears', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Education Stat</label>
                  <input value={draft.profile.education || ''} onChange={(e) => patchSection('profile', 'education', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Core Stack Summary</label>
                  <input value={draft.about.coreStackSummary || ''} onChange={(e) => patchSection('about', 'coreStackSummary', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Domain Focus Summary</label>
                  <input value={draft.about.domainFocusSummary || ''} onChange={(e) => patchSection('about', 'domainFocusSummary', e.target.value)} className={inputCls} />
                </div>
              </div>

              <div>
                <label className={labelCls}>About Intro Heading</label>
                <textarea rows={2} value={draft.about.introHeading || ''} onChange={(e) => patchSection('about', 'introHeading', e.target.value)} className={areaCls} />
              </div>
              <div>
                <label className={labelCls}>Story Paragraph 1</label>
                <textarea rows={2} value={draft.about.storyParagraph1 || ''} onChange={(e) => patchSection('about', 'storyParagraph1', e.target.value)} className={areaCls} />
              </div>
              <div>
                <label className={labelCls}>Story Paragraph 2</label>
                <textarea rows={2} value={draft.about.storyParagraph2 || ''} onChange={(e) => patchSection('about', 'storyParagraph2', e.target.value)} className={areaCls} />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Mindset Card Title</label>
                  <input value={draft.about.mindsetTitle || ''} onChange={(e) => patchSection('about', 'mindsetTitle', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Mindset Card Text</label>
                  <textarea rows={2} value={draft.about.mindsetBody || ''} onChange={(e) => patchSection('about', 'mindsetBody', e.target.value)} className={areaCls} />
                </div>
              </div>
            </div>
          )}

          {tab === 'skills' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-ink-400">
                  Total Skills: {draft.skills.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      skills: [
                        ...d.skills,
                        { id: `skill-${Date.now()}`, name: 'New Technology', category: 'Frontend', level: 85 },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg pro-gradient-bg text-white font-mono text-xs font-semibold"
                >
                  <Plus size={13} /> Add Skill
                </button>
              </div>

              <div className="space-y-2">
                {draft.skills.map((sk, idx) => (
                  <div key={sk.id || idx} className="rounded-xl border border-paper-200 dark:border-white/10 p-3 grid sm:grid-cols-12 gap-2.5 items-center">
                    <div className="sm:col-span-4">
                      <input
                        value={sk.name}
                        onChange={(e) => updateArrayItem('skills', idx, 'name', e.target.value)}
                        placeholder="Skill name"
                        className={inputCls}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <input
                        value={sk.category}
                        list="skill-cat-list"
                        onChange={(e) => updateArrayItem('skills', idx, 'category', e.target.value)}
                        placeholder="Category"
                        className={inputCls}
                      />
                    </div>
                    <div className="sm:col-span-4 flex items-center gap-2">
                      <input
                        type="range"
                        min={10}
                        max={100}
                        value={sk.level}
                        onChange={(e) => updateArrayItem('skills', idx, 'level', Number(e.target.value))}
                        className="flex-1 accent-sky-400"
                      />
                      <span className="font-mono text-xs text-sky-400 w-9 text-right">{sk.level}%</span>
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => deleteArrayItem('skills', idx)}
                        aria-label="Delete skill"
                        className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/15"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
                <datalist id="skill-cat-list">
                  <option value="Frontend" />
                  <option value="Backend" />
                  <option value="Database" />
                  <option value="Tools" />
                  <option value="AI & Cloud" />
                </datalist>
              </div>
            </div>
          )}

          {tab === 'projects' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-ink-400">
                  Total Projects: {draft.projects.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      projects: [
                        {
                          id: `proj-${Date.now()}`,
                          title: 'New Project',
                          category: 'Full Stack',
                          description: 'Describe what you built and the impact it created.',
                          technologies: ['React.js', 'Node.js', 'Tailwind CSS'],
                          liveUrl: '',
                          repoUrl: '',
                          screenshotUrl: '',
                          highlights: ['Key feature 1', 'Key feature 2'],
                        },
                        ...d.projects,
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg pro-gradient-bg text-white font-mono text-xs font-semibold"
                >
                  <Plus size={13} /> Add Project
                </button>
              </div>

              {draft.projects.map((proj, idx) => (
                <div key={proj.id || idx} className="rounded-xl border border-paper-200 dark:border-white/10 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-sky-400">{proj.title || `Project ${idx + 1}`}</span>
                    <button
                      type="button"
                      onClick={() => deleteArrayItem('projects', idx)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-rose-400 hover:bg-rose-500/15 font-mono text-[10.5px]"
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className={labelCls}>Project Title</label>
                      <input value={proj.title || ''} onChange={(e) => updateArrayItem('projects', idx, 'title', e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Category</label>
                      <input value={proj.category || ''} onChange={(e) => updateArrayItem('projects', idx, 'category', e.target.value)} className={inputCls} />
                    </div>
                  </div>

                  <div>
                    <label className={labelCls}>Description</label>
                    <textarea rows={2} value={proj.description || ''} onChange={(e) => updateArrayItem('projects', idx, 'description', e.target.value)} className={areaCls} />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className={labelCls}>Technologies (comma separated)</label>
                      <input
                        value={toCsv(proj.technologies)}
                        onChange={(e) => updateArrayItem('projects', idx, 'technologies', fromCsv(e.target.value))}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Highlights (har line ek bullet)</label>
                      <textarea
                        rows={2}
                        value={toLines(proj.highlights)}
                        onChange={(e) => updateArrayItem('projects', idx, 'highlights', fromLines(e.target.value))}
                        className={areaCls}
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-2.5 items-end">
                    <div>
                      <label className={labelCls}>Live Demo URL</label>
                      <input value={proj.liveUrl || ''} onChange={(e) => updateArrayItem('projects', idx, 'liveUrl', e.target.value)} placeholder="https://..." className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>GitHub Repo URL</label>
                      <input value={proj.repoUrl || ''} onChange={(e) => updateArrayItem('projects', idx, 'repoUrl', e.target.value)} placeholder="https://github.com/..." className={inputCls} />
                    </div>
                    <div className="flex gap-1.5 items-center">
                      <div className="flex-1 min-w-0">
                        <label className={labelCls}>Screenshot URL / Upload</label>
                        <input value={proj.screenshotUrl || ''} onChange={(e) => updateArrayItem('projects', idx, 'screenshotUrl', e.target.value)} placeholder="URL or Upload" className={inputCls} />
                      </div>
                      <label className="mt-4 px-2.5 h-9 rounded-lg border border-sky-400/40 bg-sky-500/15 text-sky-400 inline-flex items-center cursor-pointer shrink-0" title="Upload Screenshot">
                        <Upload size={13} />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadImage(e.target.files?.[0], (url) => updateArrayItem('projects', idx, 'screenshotUrl', url), 820)}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'experience' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-ink-400">
                  Total Timeline Entries: {draft.experience.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      experience: [
                        {
                          id: `exp-${Date.now()}`,
                          title: 'Software Engineer',
                          company: 'Company Name',
                          period: '2024 – Present',
                          technologies: ['React.js', 'Node.js'],
                          responsibilities: ['Built scalable web applications and REST APIs.'],
                          projectsDeveloped: ['Client Portal'],
                        },
                        ...d.experience,
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg pro-gradient-bg text-white font-mono text-xs font-semibold"
                >
                  <Plus size={13} /> Add Timeline Item
                </button>
              </div>

              {draft.experience.map((exp, idx) => (
                <div key={exp.id || idx} className="rounded-xl border border-paper-200 dark:border-white/10 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-sm text-sky-400">{exp.title || 'Experience'}</span>
                    <button
                      type="button"
                      onClick={() => deleteArrayItem('experience', idx)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-rose-400 hover:bg-rose-500/15 font-mono text-[10.5px]"
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className={labelCls}>Title / Degree</label>
                      <input value={exp.title || ''} onChange={(e) => updateArrayItem('experience', idx, 'title', e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Company / University</label>
                      <input value={exp.company || ''} onChange={(e) => updateArrayItem('experience', idx, 'company', e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Period / Dates</label>
                      <input value={exp.period || ''} onChange={(e) => updateArrayItem('experience', idx, 'period', e.target.value)} className={inputCls} />
                    </div>
                  </div>

                  <div>
                    <label className={labelCls}>Responsibilities (har line ek bullet)</label>
                    <textarea
                      rows={3}
                      value={toLines(exp.responsibilities)}
                      onChange={(e) => updateArrayItem('experience', idx, 'responsibilities', fromLines(e.target.value))}
                      className={areaCls}
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className={labelCls}>Technologies (comma separated)</label>
                      <input value={toCsv(exp.technologies)} onChange={(e) => updateArrayItem('experience', idx, 'technologies', fromCsv(e.target.value))} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Projects Developed (comma separated)</label>
                      <input value={toCsv(exp.projectsDeveloped)} onChange={(e) => updateArrayItem('experience', idx, 'projectsDeveloped', fromCsv(e.target.value))} className={inputCls} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'services' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-ink-400">
                  Total Services: {draft.services.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      services: [
                        ...d.services,
                        {
                          id: `srv-${Date.now()}`,
                          icon: 'Sparkles',
                          title: 'New Service',
                          desc: 'Describe what you deliver for clients or teams.',
                        },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg pro-gradient-bg text-white font-mono text-xs font-semibold"
                >
                  <Plus size={13} /> Add Service
                </button>
              </div>

              {draft.services.map((srv, idx) => (
                <div key={srv.id || idx} className="rounded-xl border border-paper-200 dark:border-white/10 p-3.5 space-y-2.5">
                  <div className="grid sm:grid-cols-12 gap-2.5 items-end">
                    <div className="sm:col-span-3">
                      <label className={labelCls}>Icon</label>
                      <select
                        value={srv.icon || 'Layout'}
                        onChange={(e) => updateArrayItem('services', idx, 'icon', e.target.value)}
                        className={inputCls}
                      >
                        {SERVICE_ICONS.map((ic) => (
                          <option key={ic} value={ic}>{ic}</option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-8">
                      <label className={labelCls}>Service Title</label>
                      <input value={srv.title || ''} onChange={(e) => updateArrayItem('services', idx, 'title', e.target.value)} className={inputCls} />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => deleteArrayItem('services', idx)}
                        className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/15"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Description</label>
                    <textarea rows={2} value={srv.desc || ''} onChange={(e) => updateArrayItem('services', idx, 'desc', e.target.value)} className={areaCls} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'contact' && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Email</label>
                  <input value={draft.profile.email || ''} onChange={(e) => patchSection('profile', 'email', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Phone / WhatsApp</label>
                  <input value={draft.profile.phone || ''} onChange={(e) => patchSection('profile', 'phone', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Availability Text</label>
                  <input value={draft.profile.availabilityStatus || ''} onChange={(e) => patchSection('profile', 'availabilityStatus', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Availability Dot</label>
                  <select
                    value={draft.profile.isAvailable === false ? 'busy' : 'open'}
                    onChange={(e) => patchSection('profile', 'isAvailable', e.target.value === 'open')}
                    className={inputCls}
                  >
                    <option value="open">Green Glow (Available)</option>
                    <option value="busy">Amber (Busy / Limited)</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>GitHub URL</label>
                  <input value={draft.profile.githubUrl || ''} onChange={(e) => patchSection('profile', 'githubUrl', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>LinkedIn URL</label>
                  <input value={draft.profile.linkedinUrl || ''} onChange={(e) => patchSection('profile', 'linkedinUrl', e.target.value)} className={inputCls} />
                </div>
              </div>

              <div>
                <label className={labelCls}>Contact Form Endpoint (Formspree / Custom API URL)</label>
                <input value={draft.profile.contactEndpoint || ''} onChange={(e) => patchSection('profile', 'contactEndpoint', e.target.value)} placeholder="https://formspree.io/f/..." className={inputCls} />
              </div>

              <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-paper-200/70 dark:border-white/10">
                <div>
                  <label className={labelCls}>Hire Banner Heading</label>
                  <input value={draft.contactSection.bannerTitle || ''} onChange={(e) => patchSection('contactSection', 'bannerTitle', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Hire Banner Gradient Accent</label>
                  <input value={draft.contactSection.bannerAccent || ''} onChange={(e) => patchSection('contactSection', 'bannerAccent', e.target.value)} className={inputCls} />
                </div>
              </div>
              <div>
                <label className={labelCls}>Hire Banner Description</label>
                <textarea rows={2} value={draft.contactSection.bannerDesc || ''} onChange={(e) => patchSection('contactSection', 'bannerDesc', e.target.value)} className={areaCls} />
              </div>

              <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-paper-200/70 dark:border-white/10">
                <div>
                  <label className={labelCls}>Footer Role Badge</label>
                  <input value={draft.footer.roleBadge || ''} onChange={(e) => patchSection('footer', 'roleBadge', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Footer Tech Tagline</label>
                  <input value={draft.footer.techBadge || ''} onChange={(e) => patchSection('footer', 'techBadge', e.target.value)} className={inputCls} />
                </div>
              </div>
            </div>
          )}

          {tab === 'ui' && (
            <div className="space-y-5">
              <div>
                <label className={labelCls}>Pro Theme Presets (10 Signature Dark &amp; Light Themes)</label>
                <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {UI_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          ui: {
                            ...d.ui,
                            preset: p.name,
                            accentRgb: p.accentRgb,
                            accent2Rgb: p.accent2Rgb,
                            bgDark: p.bgDark,
                            bgLight: p.bgLight,
                            bgAnimation: p.bgAnimation || d.ui.bgAnimation,
                            cardStyle: p.cardStyle || d.ui.cardStyle,
                          },
                        }))
                      }
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        draft.ui.preset === p.name
                          ? 'border-sky-500 bg-sky-500/15 text-ink-900 dark:text-white font-semibold'
                          : 'border-paper-200 dark:border-white/10 text-ink-600 dark:text-ink-300'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className={`h-2 flex-1 rounded-full bg-gradient-to-r ${p.swatch}`} />
                        <span className="font-mono text-[9px] uppercase px-1 rounded bg-paper-200/70 dark:bg-white/10">
                          {p.mode}
                        </span>
                      </div>
                      <div className="font-mono text-xs truncate">{p.name}</div>
                      <div className="text-[9.5px] text-ink-400 truncate">{p.tag}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Background Animation Scene & Motion */}
              <div className="rounded-xl border border-paper-200 dark:border-white/10 p-3.5 space-y-3">
                <label className={labelCls}>Live Background Animation Scene</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {BG_ANIMATIONS.map((scene) => (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => patchSection('ui', 'bgAnimation', scene.id)}
                      className={`p-2 rounded-xl border text-left transition-all ${
                        (draft.ui.bgAnimation || 'aurora') === scene.id
                          ? 'border-sky-400 bg-sky-500/15 text-ink-900 dark:text-white'
                          : 'border-paper-200 dark:border-white/10 text-ink-600 dark:text-ink-300'
                      }`}
                    >
                      <div className="font-mono text-[11px] font-semibold truncate">{scene.label}</div>
                      <div className="text-[9.5px] text-ink-400 truncate">{scene.hint}</div>
                    </button>
                  ))}
                </div>

                <div className="grid sm:grid-cols-3 gap-3 pt-1">
                  <div>
                    <label className={labelCls}>Animation Speed</label>
                    <select
                      value={String(draft.ui.bgSpeed ?? 1)}
                      onChange={(e) => patchSection('ui', 'bgSpeed', Number(e.target.value))}
                      className={inputCls}
                    >
                      <option value="0">Paused (Static)</option>
                      <option value="0.5">Slow Calm</option>
                      <option value="1">Normal Smooth</option>
                      <option value="1.8">Fast Dynamic</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Glow Intensity ({draft.ui.bgIntensity ?? 78}%)</label>
                    <input
                      type="range"
                      min={20}
                      max={100}
                      value={Number(draft.ui.bgIntensity ?? 78)}
                      onChange={(e) => patchSection('ui', 'bgIntensity', Number(e.target.value))}
                      className="w-full mt-2 accent-sky-400"
                    />
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="inline-flex items-center gap-2 font-mono text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.ui.bgGrid !== false}
                        onChange={(e) => patchSection('ui', 'bgGrid', e.target.checked)}
                        className="accent-sky-400"
                      />
                      <span>Cyber Grid Overlay</span>
                    </label>
                  </div>
                </div>

                {/* Custom Background Wallpaper */}
                <div className="grid sm:grid-cols-12 gap-2.5 items-end pt-2 border-t border-paper-200/70 dark:border-white/10">
                  <div className="sm:col-span-6">
                    <label className={labelCls}>Background Wallpaper URL / Upload</label>
                    <input
                      value={draft.ui.bgImageUrl || ''}
                      onChange={(e) => patchSection('ui', 'bgImageUrl', e.target.value)}
                      placeholder="https://... ya Upload dabayein"
                      className={inputCls}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className={labelCls}>Opacity ({draft.ui.bgImageOpacity ?? 35}%)</label>
                    <input
                      type="range"
                      min={10}
                      max={85}
                      value={Number(draft.ui.bgImageOpacity ?? 35)}
                      onChange={(e) => patchSection('ui', 'bgImageOpacity', Number(e.target.value))}
                      className="w-full mt-2 accent-sky-400"
                    />
                  </div>
                  <div className="sm:col-span-3 flex gap-1.5">
                    <label className="flex-1 h-9 px-2.5 rounded-lg border border-sky-400/40 bg-sky-500/15 text-sky-500 dark:text-sky-300 font-mono text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer">
                      <Upload size={12} /> Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleUploadImage(e.target.files?.[0], (url) => patchSection('ui', 'bgImageUrl', url), 1400)}
                      />
                    </label>
                    {draft.ui.bgImageUrl && (
                      <button
                        type="button"
                        onClick={() => patchSection('ui', 'bgImageUrl', '')}
                        className="px-2.5 h-9 rounded-lg border border-rose-400/40 text-rose-400"
                        title="Clear Wallpaper"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelCls}>Font Pairing</label>
                  <select value={draft.ui.font || 'Code (default)'} onChange={(e) => patchSection('ui', 'font', e.target.value)} className={inputCls}>
                    {FONT_PRESETS.map((f) => (
                      <option key={f.name} value={f.name}>{f.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Card Surface Style</label>
                  <select value={draft.ui.cardStyle || 'glass'} onChange={(e) => patchSection('ui', 'cardStyle', e.target.value)} className={inputCls}>
                    <option value="glass">Glass Blur (Default Pro)</option>
                    <option value="frosted">Frosted Ultra Blur</option>
                    <option value="solid">Crisp Solid</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Corner Radius ({draft.ui.cardRadius || 18}px)</label>
                  <input
                    type="range"
                    min={6}
                    max={28}
                    value={Number(draft.ui.cardRadius || 18)}
                    onChange={(e) => patchSection('ui', 'cardRadius', Number(e.target.value))}
                    className="w-full mt-2 accent-sky-400"
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Sections Show / Hide (Jise chahein ON/OFF karein)</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { key: 'about', label: 'About' },
                    { key: 'skills', label: 'Skills' },
                    { key: 'projects', label: 'Projects' },
                    { key: 'experience', label: 'Experience' },
                    { key: 'services', label: 'Services' },
                    { key: 'playground', label: 'Playground' },
                    { key: 'resume', label: 'Resume PDF' },
                    { key: 'contact', label: 'Contact' },
                  ].map((s) => (
                    <label
                      key={s.key}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl border border-paper-200 dark:border-white/10 font-mono text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={draft.sections[s.key] !== false}
                        onChange={(e) => patchSection('sections', s.key, e.target.checked)}
                        className="accent-sky-400"
                      />
                      <span>{s.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-paper-200/70 dark:border-white/10 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-sky-400/40 bg-sky-500/10 font-mono text-xs text-sky-500 dark:text-sky-300"
                >
                  <Download size={13} /> Export JSON Backup
                </button>
                <button
                  type="button"
                  onClick={() => importRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-violet-400/40 bg-violet-500/10 font-mono text-xs text-violet-500 dark:text-violet-300"
                >
                  <Upload size={13} /> Import JSON Backup
                </button>
                <input ref={importRef} type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-paper-200 dark:border-white/10 flex items-center justify-between">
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
            className="focus-ring inline-flex items-center gap-1.5 px-5 h-9 rounded-lg pro-gradient-bg text-white text-xs font-semibold shadow-lg"
          >
            {savedToast ? <Check size={14} /> : <Save size={14} />}
            <span>{savedToast ? 'Saved!' : 'Save Changes'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
