import React, { useEffect, useRef, useState } from 'react'
import {
  X,
  Plus,
  Trash2,
  Download,
  Save,
  RotateCcw,
  Loader2,
  Check,
  User,
  FileText,
  Wrench,
  GraduationCap,
  Briefcase,
  FolderKanban,
  FilePlus2,
  UploadCloud,
  ArrowLeft,
  Sparkles,
  AlertCircle,
  Camera,
  Languages as LanguagesIcon,
  ClipboardCheck,
  Printer,
  Table2,
  ListPlus,
  ClipboardPaste,
  FileJson,
  Columns,
  Rows,
} from 'lucide-react'
import { resizeImageFileToDataUrl } from '../data/portfolioData.js'
import {
  DEFAULT_RESUME_DATA,
  EMPTY_RESUME_DATA,
  RESUME_ACCENT_SWATCHES,
  createAcademicTablePreset,
  createCustomTablePreset,
  exportResumePdf,
  hexToRgbTuple,
  importResumeFile,
  loadSavedResume,
  normalizeResumeData,
  parseResumeText,
  printResumeElement,
  saveResumeToStorage,
} from '../utils/resumeHelpers.js'

const TEMPLATES = [
  { id: 'modern', name: 'Modern', desc: 'Accent header, crisp sans' },
  { id: 'minimal', name: 'Minimal', desc: 'Monochrome clean layout' },
  { id: 'classic', name: 'Classic', desc: 'Centered serif executive' },
  { id: 'sidebar', name: 'Sidebar', desc: 'Photo + 2-column split' },
  { id: 'elegant', name: 'Elegant', desc: 'Refined serif + photo' },
  { id: 'compact', name: 'Compact', desc: 'Dense single-page ATS' },
  { id: 'timeline', name: 'Timeline', desc: 'Vertical timeline spine' },
  { id: 'bold', name: 'Bold', desc: 'Vibrant color header band' },
  { id: 'corporate', name: 'Corporate', desc: 'Dark slate executive bar' },
  { id: 'creative', name: 'Creative', desc: 'Full-height accent rail' },
]

const EDITOR_GROUPS = [
  { id: 'all', label: 'All Sections' },
  { id: 'personal', label: 'Personal' },
  { id: 'skills', label: 'Skills & Lang' },
  { id: 'career', label: 'Exp & Projects' },
  { id: 'tables', label: 'Tables' },
  { id: 'custom', label: 'Custom & Decl' },
]

function getInitials(name) {
  if (!name) return 'YN'
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'YN'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default function ResumeEngine({ open, onClose, initialMode = 'landing' }) {
  const [stage, setStage] = useState('landing')
  const [template, setTemplate] = useState('modern')
  const [mobileTab, setMobileTab] = useState('edit') // 'edit' | 'preview'
  const [editorGroup, setEditorGroup] = useState('all')
  const [data, setData] = useState(() => normalizeResumeData(loadSavedResume() || DEFAULT_RESUME_DATA))
  const [saved, setSaved] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [pdfFitMode, setPdfFitMode] = useState('single') // 'single' | 'a4-pages'
  const [previewZoom, setPreviewZoom] = useState(100)
  const [importBanner, setImportBanner] = useState(false)
  const [importPartial, setImportPartial] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [downloadError, setDownloadError] = useState('')
  const [pasteOpen, setPasteOpen] = useState(false)
  const [pasteText, setPasteText] = useState('')

  const previewRef = useRef(null)
  const fileInputRef = useRef(null)
  const photoInputRef = useRef(null)
  const skipNextAutoSaveRef = useRef(false)
  const hasSaved = Boolean(loadSavedResume())

  useEffect(() => {
    if (!open) return
    setUploadError('')
    setDownloadError('')
    setMobileTab('edit')
    setPasteOpen(false)
    if (initialMode === 'blank') {
      skipNextAutoSaveRef.current = true
      setData(EMPTY_RESUME_DATA)
      setImportBanner(false)
      setStage('editor')
    } else if (initialMode === 'upload') {
      setStage('landing')
      setTimeout(() => fileInputRef.current?.click(), 180)
    } else {
      setStage('landing')
    }
  }, [open, initialMode])

  useEffect(() => {
    if (!open || stage !== 'editor') return
    if (skipNextAutoSaveRef.current) {
      skipNextAutoSaveRef.current = false
      return
    }
    const timer = setTimeout(() => {
      saveResumeToStorage(data)
    }, 400)
    return () => clearTimeout(timer)
  }, [data, open, stage])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (pasteOpen) setPasteOpen(false)
        else onClose()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose, pasteOpen])

  const startWithSaved = () => {
    skipNextAutoSaveRef.current = true
    setData(loadSavedResume() || DEFAULT_RESUME_DATA)
    setImportBanner(false)
    setStage('editor')
  }

  const startBlank = () => {
    skipNextAutoSaveRef.current = true
    setData(EMPTY_RESUME_DATA)
    setImportBanner(false)
    setStage('editor')
  }

  const loadSample = () => {
    skipNextAutoSaveRef.current = true
    setData(DEFAULT_RESUME_DATA)
    setImportBanner(false)
  }

  const triggerUpload = () => fileInputRef.current?.click()

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    setUploadError('')
    try {
      const res = await importResumeFile(file)
      setData(res.data)
      setImportPartial(res.partial)
      setImportBanner(true)
      setStage('editor')
    } catch (err) {
      console.error(err)
      setUploadError(err?.message || 'File read nahi ho payi — PDF, DOCX, TXT ya JSON try karein ya Paste Text use karein.')
      setStage('editor')
    } finally {
      setUploading(false)
    }
  }

  const handleParsePasted = () => {
    const clean = pasteText.trim()
    if (!clean) return
    const parsed = parseResumeText(clean)
    if (parsed) {
      setData(parsed)
      setImportPartial(false)
    } else {
      setData(normalizeResumeData({ ...EMPTY_RESUME_DATA, summary: clean.slice(0, 6000) }))
      setImportPartial(true)
    }
    setImportBanner(true)
    setPasteOpen(false)
    setPasteText('')
    setStage('editor')
  }

  const update = (key, value) => setData((d) => ({ ...d, [key]: value }))

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPhotoError('')
    try {
      const url = await resizeImageFileToDataUrl(file, 400, 0.86)
      update('photo', url)
    } catch {
      setPhotoError('Valid image file (PNG/JPG/WebP) chunein.')
    }
  }

  const [skillInput, setSkillInput] = useState('')
  const addSkill = () => {
    const v = skillInput.trim()
    if (!v) return
    setData((d) => ({ ...d, skills: [...d.skills, v] }))
    setSkillInput('')
  }
  const removeSkill = (i) => setData((d) => ({ ...d, skills: d.skills.filter((_, idx) => idx !== i) }))

  const [languageInput, setLanguageInput] = useState('')
  const addLanguage = () => {
    const v = languageInput.trim()
    if (!v) return
    setData((d) => ({ ...d, languages: [...d.languages, v] }))
    setLanguageInput('')
  }
  const removeLanguage = (i) => setData((d) => ({ ...d, languages: d.languages.filter((_, idx) => idx !== i) }))

  const addEducation = () => setData((d) => ({ ...d, education: [...d.education, { degree: '', institute: '' }] }))
  const updateEducation = (i, key, value) =>
    setData((d) => {
      const arr = [...d.education]
      arr[i] = { ...arr[i], [key]: value }
      return { ...d, education: arr }
    })
  const removeEducation = (i) => setData((d) => ({ ...d, education: d.education.filter((_, idx) => idx !== i) }))

  const addExperience = () =>
    setData((d) => ({ ...d, experience: [...d.experience, { role: '', company: '', duration: '', desc: '' }] }))
  const updateExperience = (i, key, value) =>
    setData((d) => {
      const arr = [...d.experience]
      arr[i] = { ...arr[i], [key]: value }
      return { ...d, experience: arr }
    })
  const removeExperience = (i) => setData((d) => ({ ...d, experience: d.experience.filter((_, idx) => idx !== i) }))

  const addProject = () => setData((d) => ({ ...d, projects: [...d.projects, { title: '', desc: '' }] }))
  const updateProject = (i, key, value) =>
    setData((d) => {
      const arr = [...d.projects]
      arr[i] = { ...arr[i], [key]: value }
      return { ...d, projects: arr }
    })
  const removeProject = (i) => setData((d) => ({ ...d, projects: d.projects.filter((_, idx) => idx !== i) }))

  /* ---- Full Tables CRUD ---- */
  const addTable = (presetFn) => {
    setData((d) => ({ ...d, tables: [...(d.tables || []), presetFn()] }))
    setEditorGroup('all')
  }
  const removeTable = (tIdx) => setData((d) => ({ ...d, tables: d.tables.filter((_, i) => i !== tIdx) }))
  const updateTableTitle = (tIdx, title) =>
    setData((d) => {
      const next = [...d.tables]
      next[tIdx] = { ...next[tIdx], title }
      return { ...d, tables: next }
    })
  const updateTableCol = (tIdx, cIdx, val) =>
    setData((d) => {
      const next = [...d.tables]
      const cols = [...next[tIdx].columns]
      cols[cIdx] = val
      next[tIdx] = { ...next[tIdx], columns: cols }
      return { ...d, tables: next }
    })
  const addTableCol = (tIdx) =>
    setData((d) => {
      const next = [...d.tables]
      const tbl = next[tIdx]
      next[tIdx] = {
        ...tbl,
        columns: [...tbl.columns, `Col ${tbl.columns.length + 1}`],
        rows: tbl.rows.map((r) => [...r, '']),
      }
      return { ...d, tables: next }
    })
  const removeTableCol = (tIdx, cIdx) =>
    setData((d) => {
      const next = [...d.tables]
      const tbl = next[tIdx]
      if (tbl.columns.length <= 1) return d
      next[tIdx] = {
        ...tbl,
        columns: tbl.columns.filter((_, i) => i !== cIdx),
        rows: tbl.rows.map((r) => r.filter((_, i) => i !== cIdx)),
      }
      return { ...d, tables: next }
    })
  const addTableRow = (tIdx) =>
    setData((d) => {
      const next = [...d.tables]
      const tbl = next[tIdx]
      next[tIdx] = { ...tbl, rows: [...tbl.rows, tbl.columns.map(() => '')] }
      return { ...d, tables: next }
    })
  const removeTableRow = (tIdx, rIdx) =>
    setData((d) => {
      const next = [...d.tables]
      next[tIdx] = { ...next[tIdx], rows: next[tIdx].rows.filter((_, i) => i !== rIdx) }
      return { ...d, tables: next }
    })
  const updateTableCell = (tIdx, rIdx, cIdx, val) =>
    setData((d) => {
      const next = [...d.tables]
      const rows = next[tIdx].rows.map((r, ri) => (ri === rIdx ? r.map((c, ci) => (ci === cIdx ? val : c)) : r))
      next[tIdx] = { ...next[tIdx], rows }
      return { ...d, tables: next }
    })

  /* ---- Custom Sections CRUD ---- */
  const addCustomSection = () =>
    setData((d) => ({
      ...d,
      customSections: [
        ...(d.customSections || []),
        { id: `sec-${Date.now()}`, title: 'Certifications / Achievements', items: ['Achievement or certificate detail'] },
      ],
    }))
  const removeCustomSection = (sIdx) =>
    setData((d) => ({ ...d, customSections: d.customSections.filter((_, i) => i !== sIdx) }))
  const updateCustomSectionTitle = (sIdx, title) =>
    setData((d) => {
      const next = [...d.customSections]
      next[sIdx] = { ...next[sIdx], title }
      return { ...d, customSections: next }
    })
  const updateCustomSectionItems = (sIdx, textVal) =>
    setData((d) => {
      const next = [...d.customSections]
      next[sIdx] = {
        ...next[sIdx],
        items: String(textVal || '').split('\n'),
      }
      return { ...d, customSections: next }
    })

  const handleSave = () => {
    saveResumeToStorage(data)
    setSaved(true)
    setTimeout(() => setSaved(false), 1800)
  }

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(data.name || 'Resume').replace(/\s+/g, '_')}_Data.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleDownload = async () => {
    if (!previewRef.current) return
    setDownloading(true)
    setDownloadError('')
    try {
      await exportResumePdf(
        previewRef.current,
        `${(data.name || 'Resume').replace(/\s+/g, '_')}_Resume.pdf`,
        { fitMode: pdfFitMode }
      )
    } catch (err) {
      console.error(err)
      setDownloadError('PDF generate nahi ho paya — Print button se "Save as PDF" bhi use kar sakte hain.')
    } finally {
      setDownloading(false)
    }
  }

  const handlePrint = () => {
    if (!previewRef.current) return
    const ok = printResumeElement(previewRef.current, `${data.name || 'Resume'} — Resume`)
    if (!ok) {
      setDownloadError('Print preview open nahi ho paya; Download PDF use karein.')
    }
  }

  if (!open) return null

  const showGroup = (groupKey) => editorGroup === 'all' || editorGroup === groupKey

  return (
    <div className="fixed inset-0 z-[120] bg-paper-50 dark:bg-[#050814] flex flex-col overflow-x-hidden">
      <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt,.json" className="hidden" onChange={handleFile} />
      <input ref={photoInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />

      {/* Pro Glass Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2.5 border-b border-paper-200 dark:border-white/10 bg-white/90 dark:bg-[#080C1D]/95 backdrop-blur-2xl shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {stage === 'editor' && (
            <button
              type="button"
              onClick={() => setStage('landing')}
              aria-label="Back to templates"
              className="focus-ring w-8 h-8 sm:w-9 sm:h-9 rounded-xl border border-paper-200 dark:border-white/15 flex items-center justify-center text-ink-500 dark:text-ink-300 shrink-0 hover:border-sky-400"
            >
              <ArrowLeft size={15} />
            </button>
          )}
          <div className="min-w-0">
            <h2 className="font-display font-bold text-sm sm:text-base text-ink-900 dark:text-paper-50 truncate flex items-center gap-2">
              <span className="w-2 h-2 rounded-full pro-gradient-bg shrink-0" />
              Pro Resume Studio
            </h2>
            <p className="text-[11px] text-ink-400 font-mono hidden sm:block">
              New Blank / Upload Any Resume · Tables &amp; Custom Sections · Print &amp; A4 PDF
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {stage === 'editor' && (
            <>
              <button
                type="button"
                onClick={triggerUpload}
                disabled={uploading}
                title="Upload existing PDF, DOCX, TXT, or JSON resume"
                className="focus-ring inline-flex items-center gap-1.5 px-2.5 h-8 sm:h-9 rounded-xl border border-sky-400/40 bg-sky-500/10 text-sky-600 dark:text-sky-300 text-xs font-mono hover:bg-sky-500/20"
              >
                {uploading ? <Loader2 size={13} className="animate-spin" /> : <UploadCloud size={13} />}
                <span className="hidden md:inline">Import File</span>
              </button>

              <button
                type="button"
                onClick={() => setPasteOpen(true)}
                title="Paste resume text and auto-fill"
                className="focus-ring hidden sm:inline-flex items-center gap-1.5 px-2.5 h-8 sm:h-9 rounded-xl border border-paper-200 dark:border-white/15 text-ink-600 dark:text-paper-100 text-xs font-mono hover:border-sky-400"
              >
                <ClipboardPaste size={13} />
                <span className="hidden xl:inline">Paste Text</span>
              </button>

              <button
                type="button"
                onClick={startBlank}
                title="Start a brand new blank resume"
                className="focus-ring hidden md:inline-flex items-center gap-1.5 px-2.5 h-9 rounded-xl border border-paper-200 dark:border-white/15 text-ink-600 dark:text-paper-100 text-xs font-mono hover:border-sky-400"
              >
                <FilePlus2 size={13} />
                <span>Blank</span>
              </button>

              <button
                type="button"
                onClick={loadSample}
                title="Load Rajesh sample resume"
                className="focus-ring hidden xl:inline-flex items-center gap-1.5 px-2.5 h-9 rounded-xl border border-paper-200 dark:border-white/15 text-ink-600 dark:text-paper-100 text-xs font-mono hover:border-sky-400"
              >
                <Sparkles size={13} />
                <span>Sample</span>
              </button>

              <button
                type="button"
                onClick={handleExportJson}
                title="Download JSON backup"
                className="focus-ring hidden lg:inline-flex items-center gap-1 px-2.5 h-9 rounded-xl border border-paper-200 dark:border-white/15 text-ink-600 dark:text-paper-100 text-xs font-mono hover:border-violet-400"
              >
                <FileJson size={13} />
                <span>JSON</span>
              </button>

              <button
                type="button"
                onClick={handleSave}
                className="focus-ring inline-flex items-center gap-1.5 px-2.5 h-8 sm:h-9 rounded-xl border border-paper-200 dark:border-white/15 text-ink-600 dark:text-paper-100 text-xs font-mono hover:border-sky-400"
              >
                {saved ? <Check size={14} className="text-emerald-400" /> : <Save size={14} />}
                <span className="hidden sm:inline">{saved ? 'Saved' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                title="Print Resume cleanly"
                className="focus-ring inline-flex items-center gap-1.5 px-3 h-8 sm:h-9 rounded-xl border border-emerald-400/45 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-500/25"
              >
                <Printer size={14} />
                <span>Print</span>
              </button>

              <button
                type="button"
                onClick={handleDownload}
                disabled={downloading}
                className="focus-ring inline-flex items-center gap-1.5 px-3 sm:px-4 h-8 sm:h-9 rounded-xl pro-gradient-bg text-white text-xs sm:text-sm font-semibold hover:opacity-95 disabled:opacity-60 shadow-lg"
              >
                {downloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                <span>{downloading ? 'Preparing…' : 'PDF'}</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close resume studio"
            className="focus-ring w-8 h-8 sm:w-9 sm:h-9 rounded-xl border border-paper-200 dark:border-white/15 flex items-center justify-center text-ink-500 dark:text-ink-300 hover:text-ink-900 dark:hover:text-paper-50"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Paste Resume Text Modal */}
      {pasteOpen && (
        <div
          className="fixed inset-0 z-[140] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPasteOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-paper-200 dark:border-white/15 bg-white dark:bg-[#0B1024] p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-base text-ink-900 dark:text-paper-50">
                  Paste Existing Resume Text
                </h3>
                <p className="font-mono text-[11px] text-ink-400">
                  Kisi ka bhi resume text paste karein — Summary, Skills, Experience, Education auto-fill ho jayega!
                </p>
              </div>
              <button type="button" onClick={() => setPasteOpen(false)} className="text-ink-400 hover:text-ink-900 dark:hover:text-white">
                <X size={16} />
              </button>
            </div>
            <textarea
              rows={9}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Apna pura resume text yahan paste karein..."
              className="focus-ring w-full p-3 rounded-xl border border-paper-200 dark:border-white/15 bg-paper-50 dark:bg-[#050814] text-xs font-mono text-ink-900 dark:text-paper-50"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPasteOpen(false)}
                className="px-3 h-9 rounded-lg border border-paper-200 dark:border-white/15 font-mono text-xs text-ink-500"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleParsePasted}
                className="px-4 h-9 rounded-lg pro-gradient-bg text-white text-xs font-semibold"
              >
                Auto-Fill Resume
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Edit / Preview Switcher */}
      {stage === 'editor' && (
        <div className="lg:hidden px-4 py-2 border-b border-paper-200 dark:border-white/10 bg-paper-100/70 dark:bg-[#060916] flex gap-2">
          <button
            type="button"
            onClick={() => setMobileTab('edit')}
            className={`flex-1 h-8 rounded-lg font-mono text-xs transition-colors ${
              mobileTab === 'edit'
                ? 'pro-gradient-bg text-white font-semibold'
                : 'border border-paper-200 dark:border-white/10 text-ink-500 dark:text-ink-300'
            }`}
          >
            Edit Fields &amp; Tables
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('preview')}
            className={`flex-1 h-8 rounded-lg font-mono text-xs transition-colors ${
              mobileTab === 'preview'
                ? 'pro-gradient-bg text-white font-semibold'
                : 'border border-paper-200 dark:border-white/10 text-ink-500 dark:text-ink-300'
            }`}
          >
            A4 Preview / Print
          </button>
        </div>
      )}

      {/* LANDING VIEW */}
      {stage === 'landing' && (
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-8">
            <div className="rounded-2xl border border-sky-400/25 bg-gradient-to-br from-sky-500/10 via-violet-500/5 to-transparent p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 font-mono text-[10.5px] text-sky-500 dark:text-sky-300">
                  <Sparkles size={11} /> Complete Resume Builder &amp; Updater
                </span>
                <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink-900 dark:text-paper-50">
                  Naya Resume Banayein ya Purana Upload Karke Edit Karein
                </h1>
                <p className="text-xs sm:text-sm text-ink-500 dark:text-ink-300 max-w-2xl">
                  10 ATS &amp; Designer templates · Custom Education &amp; Marks Tables · Unlimited Sections · Crisp A4 PDF Download &amp; Direct Print.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={startBlank}
                  className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl pro-gradient-bg text-white text-xs font-semibold shadow-lg"
                >
                  <FilePlus2 size={14} /> New Blank Resume
                </button>
                <button
                  type="button"
                  onClick={triggerUpload}
                  className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl border border-sky-400/40 bg-sky-500/15 text-sky-600 dark:text-sky-300 text-xs font-semibold"
                >
                  <UploadCloud size={14} /> Upload Resume
                </button>
              </div>
            </div>

            <div>
              <p className="font-mono text-xs text-sky-500 dark:text-sky-400 uppercase tracking-wider mb-3">
                01 · Pick Any Resume Template (10 Pro Designs)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                {TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTemplate(t.id)}
                    className={`focus-ring text-left rounded-2xl border p-3.5 transition-all ${
                      template === t.id
                        ? 'border-sky-400 bg-sky-500/10 shadow-[0_0_24px_rgba(56,189,248,0.2)]'
                        : 'border-paper-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] hover:border-sky-400/45'
                    }`}
                  >
                    <TemplateSwatch id={t.id} accentHex={data.accentHex} />
                    <div className="mt-3 flex items-center justify-between">
                      <span className="font-display font-semibold text-sm text-ink-900 dark:text-paper-50">{t.name}</span>
                      {template === t.id && <Check size={14} className="text-sky-400 shrink-0" />}
                    </div>
                    <p className="text-[11px] text-ink-400 mt-0.5">{t.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="font-mono text-xs text-sky-500 dark:text-sky-400 uppercase tracking-wider mb-3">
                02 · Start or Update Any Resume
              </p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <LandingCard
                  icon={hasSaved ? RotateCcw : Sparkles}
                  title={hasSaved ? 'Continue Saved Resume' : 'Use Portfolio Sample'}
                  desc={hasSaved ? 'Jo pehle edit kiya tha wahin se shuru karein.' : 'Rajesh Panwar sample data ke saath start karein.'}
                  onClick={startWithSaved}
                />
                <LandingCard
                  icon={FilePlus2}
                  title="New Blank Resume"
                  desc="Bilkul naya resume — koi bhi apna details & tables khud bhar sakta hai."
                  onClick={startBlank}
                />
                <LandingCard
                  icon={uploading ? Loader2 : UploadCloud}
                  title="Upload Existing Resume"
                  desc="PDF, DOCX, TXT ya JSON upload karein — auto-fill & edit karein."
                  onClick={triggerUpload}
                  iconSpin={uploading}
                />
                <LandingCard
                  icon={ClipboardPaste}
                  title="Paste Resume Text"
                  desc="Purana text paste karein aur 1 click mein structured sections banayein."
                  onClick={() => setPasteOpen(true)}
                />
              </div>
            </div>

            {uploadError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-400/40 bg-rose-500/10 p-3.5 text-sm text-rose-500 dark:text-rose-300">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{uploadError}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* EDITOR + LIVE A4 PREVIEW */}
      {stage === 'editor' && (
        <div className="flex-1 min-h-0 grid lg:grid-cols-[1.02fr_1.05fr] overflow-hidden">
          {/* LEFT EDITOR PANE */}
          <div className={`${mobileTab === 'edit' ? 'flex flex-col' : 'hidden'} lg:flex lg:flex-col min-w-0 overflow-hidden border-b lg:border-b-0 lg:border-r border-paper-200 dark:border-white/10`}>
            {/* Section Filter Pills */}
            <div className="px-4 py-2.5 border-b border-paper-200 dark:border-white/10 bg-paper-50/70 dark:bg-white/[0.02] flex items-center gap-1.5 overflow-x-auto shrink-0">
              {EDITOR_GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setEditorGroup(g.id)}
                  className={`px-3 h-7 rounded-lg font-mono text-[11px] whitespace-nowrap transition-colors ${
                    editorGroup === g.id
                      ? 'pro-gradient-bg text-white font-semibold'
                      : 'border border-paper-200 dark:border-white/10 text-ink-500 dark:text-ink-300 hover:border-sky-400/40'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6">
              {downloadError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-xs text-rose-500 dark:text-rose-300">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <div className="flex-1">
                    {downloadError}
                    <button type="button" onClick={() => setDownloadError('')} className="block mt-1 underline">
                      dismiss
                    </button>
                  </div>
                </div>
              )}

              {importBanner && (
                <div className="flex items-start gap-2.5 rounded-xl border border-sky-400/35 bg-sky-500/10 p-3.5 text-xs text-ink-700 dark:text-slate-200">
                  <Sparkles size={15} className="text-sky-400 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    {importPartial ? (
                      <>Resume headings detect nahi hue, isliye pura text <strong>Summary</strong> mein rakha gaya hai — aap ise sections mein baant sakte hain.</>
                    ) : (
                      <>Aapka resume <strong>Personal Details, Summary, Skills, Education, Experience, aur Projects</strong> mein set ho gaya hai — kuch bhi edit ya add karein!</>
                    )}
                    <button type="button" onClick={() => setImportBanner(false)} className="block mt-1 text-sky-400 underline">
                      dismiss
                    </button>
                  </div>
                </div>
              )}

              {/* PERSONAL DETAILS */}
              {showGroup('personal') && (
                <Field icon={User} title="Personal Details & Photo">
                  <div className="flex items-center gap-3.5 mb-4">
                    <Avatar photo={data.photo} name={data.name} size={60} />
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          className="focus-ring inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-sky-400/40 bg-sky-500/10 text-xs font-mono text-sky-500 dark:text-sky-300"
                        >
                          <Camera size={12} /> {data.photo ? 'Change Photo' : 'Upload Photo'}
                        </button>
                        {data.photo && (
                          <button
                            type="button"
                            onClick={() => update('photo', '')}
                            className="focus-ring inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-rose-400/30 text-xs font-mono text-rose-400"
                          >
                            <Trash2 size={12} /> Remove
                          </button>
                        )}
                      </div>
                      <p className="text-[10.5px] text-ink-400 font-mono">
                        Photo templates (Sidebar, Bold, Corporate, Creative, etc.) mein auto dikhta hai
                      </p>
                      {photoError && <p className="text-[11px] text-rose-400">{photoError}</p>}
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <Input label="Full Name" value={data.name} onChange={(v) => update('name', v)} placeholder="e.g. Rajesh Panwar" />
                    <Input label="Role / Headline" value={data.title} onChange={(v) => update('title', v)} placeholder="e.g. Full Stack Developer" />
                    <Input label="Email" value={data.email} onChange={(v) => update('email', v)} placeholder="name@email.com" />
                    <Input label="Phone" value={data.phone} onChange={(v) => update('phone', v)} placeholder="+91 ..." />
                    <Input label="Location" value={data.location} onChange={(v) => update('location', v)} placeholder="City, State" />
                    <Input label="GitHub / LinkedIn / Website" value={data.links} onChange={(v) => update('links', v)} placeholder="github.com/... · linkedin.com/..." />
                  </div>
                </Field>
              )}

              {/* SUMMARY */}
              {showGroup('personal') && (
                <Field icon={FileText} title="Career Summary / Objective">
                  <TextArea value={data.summary} onChange={(v) => update('summary', v)} rows={4} placeholder="Write a strong 2-4 line summary..." />
                </Field>
              )}

              {/* SKILLS & LANGUAGES */}
              {showGroup('skills') && (
                <>
                  <Field icon={Wrench} title="Skills">
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {data.skills.map((s, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-sky-500/10 border border-sky-400/25 text-xs font-mono text-ink-800 dark:text-sky-200"
                        >
                          <span>{s}</span>
                          <button type="button" onClick={() => removeSkill(i)} aria-label={`Remove ${s}`} className="text-ink-400 hover:text-rose-400">
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        value={skillInput}
                        onChange={(e) => setSkillInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                        placeholder="Add skill (press Enter)..."
                        className="focus-ring flex-1 h-9 px-3 rounded-lg border border-paper-200 dark:border-white/15 bg-white dark:bg-[#050814] text-xs"
                      />
                      <button type="button" onClick={addSkill} className="px-3 h-9 rounded-lg pro-gradient-bg text-white flex items-center gap-1 text-xs font-semibold">
                        <Plus size={14} /> Add
                      </button>
                    </div>
                  </Field>

                  <Field icon={LanguagesIcon} title="Languages">
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {data.languages.map((s, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-violet-500/10 border border-violet-400/25 text-xs font-mono text-ink-800 dark:text-violet-200"
                        >
                          <span>{s}</span>
                          <button type="button" onClick={() => removeLanguage(i)} aria-label={`Remove ${s}`} className="text-ink-400 hover:text-rose-400">
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        value={languageInput}
                        onChange={(e) => setLanguageInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addLanguage())}
                        placeholder="Add language (press Enter)..."
                        className="focus-ring flex-1 h-9 px-3 rounded-lg border border-paper-200 dark:border-white/15 bg-white dark:bg-[#050814] text-xs"
                      />
                      <button type="button" onClick={addLanguage} className="px-3 h-9 rounded-lg pro-gradient-bg text-white flex items-center gap-1 text-xs font-semibold">
                        <Plus size={14} /> Add
                      </button>
                    </div>
                  </Field>
                </>
              )}

              {/* EXPERIENCE, EDUCATION, PROJECTS */}
              {showGroup('career') && (
                <>
                  <Field icon={Briefcase} title="Work Experience" onAdd={addExperience} addLabel="Add Role">
                    <div className="space-y-3">
                      {data.experience.map((ex, i) => (
                        <div key={i} className="rounded-xl border border-paper-200 dark:border-white/10 p-3.5 relative bg-white/50 dark:bg-white/[0.02]">
                          <button type="button" onClick={() => removeExperience(i)} aria-label="Remove experience" className="absolute top-3 right-3 text-ink-400 hover:text-rose-400">
                            <Trash2 size={14} />
                          </button>
                          <div className="grid sm:grid-cols-2 gap-2.5 pr-7">
                            <Input label="Role / Job Title" value={ex.role} onChange={(v) => updateExperience(i, 'role', v)} />
                            <Input label="Company / Organization" value={ex.company} onChange={(v) => updateExperience(i, 'company', v)} />
                            <Input label="Duration / Dates" value={ex.duration} onChange={(v) => updateExperience(i, 'duration', v)} className="sm:col-span-2" />
                          </div>
                          <div className="mt-2.5">
                            <TextArea label="Key Work / Achievements" value={ex.desc} onChange={(v) => updateExperience(i, 'desc', v)} rows={2} />
                          </div>
                        </div>
                      ))}
                      {data.experience.length === 0 && <EmptyRow label="No experience added yet — click Add Role." />}
                    </div>
                  </Field>

                  <Field icon={GraduationCap} title="Education (List)" onAdd={addEducation} addLabel="Add Degree">
                    <div className="space-y-3">
                      {data.education.map((ed, i) => (
                        <div key={i} className="rounded-xl border border-paper-200 dark:border-white/10 p-3.5 relative bg-white/50 dark:bg-white/[0.02]">
                          <button type="button" onClick={() => removeEducation(i)} aria-label="Remove education" className="absolute top-3 right-3 text-ink-400 hover:text-rose-400">
                            <Trash2 size={14} />
                          </button>
                          <div className="grid sm:grid-cols-2 gap-2.5 pr-7">
                            <Input label="Degree / Course" value={ed.degree} onChange={(v) => updateEducation(i, 'degree', v)} />
                            <Input label="Institute & Year" value={ed.institute} onChange={(v) => updateEducation(i, 'institute', v)} />
                          </div>
                        </div>
                      ))}
                      {data.education.length === 0 && <EmptyRow label="No list education yet (or niche Table add kar sakte hain)." />}
                    </div>
                  </Field>

                  <Field icon={FolderKanban} title="Projects" onAdd={addProject} addLabel="Add Project">
                    <div className="space-y-3">
                      {data.projects.map((p, i) => (
                        <div key={i} className="rounded-xl border border-paper-200 dark:border-white/10 p-3.5 relative bg-white/50 dark:bg-white/[0.02]">
                          <button type="button" onClick={() => removeProject(i)} aria-label="Remove project" className="absolute top-3 right-3 text-ink-400 hover:text-rose-400">
                            <Trash2 size={14} />
                          </button>
                          <div className="pr-7 space-y-2.5">
                            <Input label="Project Title" value={p.title} onChange={(v) => updateProject(i, 'title', v)} />
                            <TextArea label="Description" value={p.desc} onChange={(v) => updateProject(i, 'desc', v)} rows={2} />
                          </div>
                        </div>
                      ))}
                      {data.projects.length === 0 && <EmptyRow label="No projects added yet." />}
                    </div>
                  </Field>
                </>
              )}

              {/* CUSTOM TABLES & QUALIFICATION MATRIX */}
              {showGroup('tables') && (
                <Field
                  icon={Table2}
                  title="Custom Tables (Academic Marks / Qualifications)"
                  extraActions={
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => addTable(createAcademicTablePreset)}
                        className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg border border-sky-400/40 bg-sky-500/10 font-mono text-[10.5px] text-sky-500 dark:text-sky-300"
                      >
                        <Plus size={11} /> Marks Table
                      </button>
                      <button
                        type="button"
                        onClick={() => addTable(createCustomTablePreset)}
                        className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg border border-violet-400/40 bg-violet-500/10 font-mono text-[10.5px] text-violet-500 dark:text-violet-300"
                      >
                        <Plus size={11} /> Custom Table
                      </button>
                    </div>
                  }
                >
                  <div className="space-y-4">
                    {(data.tables || []).map((tbl, tIdx) => (
                      <div key={tbl.id || tIdx} className="rounded-xl border border-paper-200 dark:border-white/15 p-3.5 space-y-3 bg-white/60 dark:bg-white/[0.02]">
                        <div className="flex items-center gap-2">
                          <input
                            value={tbl.title}
                            onChange={(e) => updateTableTitle(tIdx, e.target.value)}
                            placeholder="Table Title (e.g. Academic Qualifications)"
                            className="focus-ring flex-1 h-8 px-2.5 rounded-lg border border-paper-200 dark:border-white/15 bg-white dark:bg-[#050814] font-display font-semibold text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => addTableCol(tIdx)}
                            title="Add Column"
                            className="inline-flex items-center gap-1 px-2 h-8 rounded-lg border border-sky-400/35 text-sky-500 dark:text-sky-300 font-mono text-[10.5px]"
                          >
                            <Columns size={11} /> +Col
                          </button>
                          <button
                            type="button"
                            onClick={() => addTableRow(tIdx)}
                            title="Add Row"
                            className="inline-flex items-center gap-1 px-2 h-8 rounded-lg border border-emerald-400/35 text-emerald-500 dark:text-emerald-300 font-mono text-[10.5px]"
                          >
                            <Rows size={11} /> +Row
                          </button>
                          <button
                            type="button"
                            onClick={() => removeTable(tIdx)}
                            aria-label="Delete table"
                            className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-xs">
                            <thead>
                              <tr>
                                {tbl.columns.map((col, cIdx) => (
                                  <th key={cIdx} className="p-1 min-w-[110px]">
                                    <div className="flex items-center gap-1">
                                      <input
                                        value={col}
                                        onChange={(e) => updateTableCol(tIdx, cIdx, e.target.value)}
                                        className="w-full h-7 px-2 rounded border border-sky-400/40 bg-sky-500/10 font-mono text-[11px] font-semibold"
                                      />
                                      {tbl.columns.length > 1 && (
                                        <button
                                          type="button"
                                          onClick={() => removeTableCol(tIdx, cIdx)}
                                          title="Remove column"
                                          className="text-ink-400 hover:text-rose-400 shrink-0"
                                        >
                                          <X size={11} />
                                        </button>
                                      )}
                                    </div>
                                  </th>
                                ))}
                                <th className="w-7" />
                              </tr>
                            </thead>
                            <tbody>
                              {tbl.rows.map((row, rIdx) => (
                                <tr key={rIdx}>
                                  {tbl.columns.map((_, cIdx) => (
                                    <td key={cIdx} className="p-1">
                                      <input
                                        value={row[cIdx] ?? ''}
                                        onChange={(e) => updateTableCell(tIdx, rIdx, cIdx, e.target.value)}
                                        placeholder="Value..."
                                        className="w-full h-7 px-2 rounded border border-paper-200 dark:border-white/15 bg-white dark:bg-[#050814] text-[11px]"
                                      />
                                    </td>
                                  ))}
                                  <td className="p-1 text-center">
                                    <button
                                      type="button"
                                      onClick={() => removeTableRow(tIdx, rIdx)}
                                      aria-label="Delete row"
                                      className="text-ink-400 hover:text-rose-400"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                    {(!data.tables || data.tables.length === 0) && (
                      <EmptyRow label='Koi table abhi add nahi hai — upar "+ Marks Table" ya "+ Custom Table" par click karein!' />
                    )}
                  </div>
                </Field>
              )}

              {/* CUSTOM SECTIONS & DECLARATION */}
              {showGroup('custom') && (
                <>
                  <Field icon={ListPlus} title="Custom Sections (Certifications / Awards / Hobbies)" onAdd={addCustomSection} addLabel="Add Section">
                    <div className="space-y-3">
                      {(data.customSections || []).map((sec, sIdx) => (
                        <div key={sec.id || sIdx} className="rounded-xl border border-paper-200 dark:border-white/10 p-3.5 space-y-2.5 bg-white/50 dark:bg-white/[0.02]">
                          <div className="flex items-center gap-2">
                            <input
                              value={sec.title}
                              onChange={(e) => updateCustomSectionTitle(sIdx, e.target.value)}
                              placeholder="Section Title"
                              className="focus-ring flex-1 h-8 px-2.5 rounded-lg border border-paper-200 dark:border-white/15 bg-white dark:bg-[#050814] font-display font-semibold text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => removeCustomSection(sIdx)}
                              className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                          <TextArea
                            label="Items (har line ek bullet)"
                            value={(sec.items || []).join('\n')}
                            onChange={(v) => updateCustomSectionItems(sIdx, v)}
                            rows={3}
                          />
                        </div>
                      ))}
                      {(!data.customSections || data.customSections.length === 0) && (
                        <EmptyRow label="Extra sections like Certifications, Awards, Strengths yahan + Add Section se jodein." />
                      )}
                    </div>
                  </Field>

                  <Field icon={ClipboardCheck} title="Declaration">
                    <TextArea value={data.declaration} onChange={(v) => update('declaration', v)} rows={3} />
                  </Field>
                </>
              )}
            </div>
          </div>

          {/* RIGHT LIVE A4 PREVIEW PANE */}
          <div
            data-resume-pane="true"
            className={`${
              mobileTab === 'preview'
                ? 'flex flex-col min-w-0 overflow-hidden bg-paper-100/80 dark:bg-[#070B1A]'
                : 'fixed -left-[9999px] top-0 w-[794px] pointer-events-none lg:static lg:flex lg:flex-col lg:w-auto lg:min-w-0 lg:overflow-hidden lg:bg-paper-100/80 lg:dark:bg-[#070B1A] lg:pointer-events-auto'
            }`}
          >
            {/* Preview Controls Bar: Template Pills + Accent Swatches + Print & PDF Fit */}
            <div className="px-4 py-2.5 border-b border-paper-200 dark:border-white/10 bg-white/80 dark:bg-[#0B1024]/85 backdrop-blur-xl space-y-2 shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTemplate(t.id)}
                    className={`focus-ring px-2.5 py-1 rounded-lg font-mono text-[11px] whitespace-nowrap transition-colors ${
                      template === t.id
                        ? 'pro-gradient-bg text-white font-semibold'
                        : 'border border-paper-200 dark:border-white/10 bg-white/70 dark:bg-white/5 text-ink-600 dark:text-slate-300'
                    }`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] text-ink-400 mr-1">Color:</span>
                  {RESUME_ACCENT_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.name}
                      onClick={() => update('accentHex', sw.hex)}
                      className="w-5 h-5 rounded-full border border-white/40 flex items-center justify-center transition-transform hover:scale-110"
                      style={{ backgroundColor: sw.hex }}
                    >
                      {(data.accentHex || '#0284C7').toLowerCase() === sw.hex.toLowerCase() && (
                        <Check size={10} className="text-white" />
                      )}
                    </button>
                  ))}
                  <label className="w-5 h-5 rounded-full border border-dashed border-ink-400 flex items-center justify-center cursor-pointer text-[9px] text-ink-400" title="Custom accent">
                    +
                    <input
                      type="color"
                      value={data.accentHex || '#0284C7'}
                      onChange={(e) => update('accentHex', e.target.value)}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-2 font-mono text-[10.5px]">
                  <select
                    value={pdfFitMode}
                    onChange={(e) => setPdfFitMode(e.target.value)}
                    aria-label="PDF page mode"
                    className="h-7 px-2 rounded-lg border border-paper-200 dark:border-white/15 bg-white dark:bg-[#050814] text-ink-700 dark:text-slate-200"
                  >
                    <option value="single">PDF: Single-Page Fit</option>
                    <option value="a4-pages">PDF: Multi-Page A4</option>
                  </select>

                  <select
                    value={previewZoom}
                    onChange={(e) => setPreviewZoom(Number(e.target.value))}
                    aria-label="Preview zoom"
                    className="hidden sm:block h-7 px-2 rounded-lg border border-paper-200 dark:border-white/15 bg-white dark:bg-[#050814] text-ink-700 dark:text-slate-200"
                  >
                    <option value={80}>80%</option>
                    <option value={90}>90%</option>
                    <option value={100}>100%</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Scrollable A4 Paper Canvas */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-6">
              <div
                style={{
                  transform: previewZoom === 100 ? undefined : `scale(${previewZoom / 100})`,
                  transformOrigin: 'top center',
                }}
              >
                <ResumePreview data={data} template={template} previewRef={previewRef} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------------------------------------------------------------- */
/* Shared preview building blocks                                    */
/* ---------------------------------------------------------------- */

function Avatar({ photo, name, size = 64, square = false, ring = false }) {
  const [broken, setBroken] = useState(false)
  useEffect(() => {
    setBroken(false)
  }, [photo])

  const shapeClass = square ? 'rounded-lg' : 'rounded-full'
  const ringStyle = ring ? { boxShadow: '0 0 0 4px rgba(255,255,255,0.9)' } : undefined

  if (photo && !broken) {
    return (
      <img
        src={photo}
        alt={name || 'Photo'}
        onError={() => setBroken(true)}
        className={`object-cover shrink-0 ${shapeClass}`}
        style={{ width: size, height: size, ...ringStyle }}
      />
    )
  }
  return (
    <div
      className={`flex items-center justify-center font-display font-bold shrink-0 ${shapeClass}`}
      style={{ width: size, height: size, backgroundColor: '#E4E8EF', color: '#64748B', fontSize: size / 2.6, ...ringStyle }}
    >
      {getInitials(name)}
    </div>
  )
}

function skillsInline(skills) {
  if (!skills.length) return null
  return <p className="text-sm leading-relaxed">{skills.join(', ')}</p>
}

function skillsChips(skills, chipClassName) {
  if (!skills.length) return null
  return (
    <div className="flex flex-wrap gap-1.5">
      {skills.map((s, i) => (
        <span key={i} className={chipClassName}>{s}</span>
      ))}
    </div>
  )
}

function educationSimple(education) {
  if (!education.length) return null
  return (
    <div className="space-y-1.5">
      {education.map((ed, i) => (
        <div key={i} className="text-sm">
          <span className="font-semibold">{ed.degree}</span>
          {ed.institute && <span className="text-[#4B5468]"> — {ed.institute}</span>}
        </div>
      ))}
    </div>
  )
}

function experienceSimple(experience) {
  if (!experience.length) return null
  return (
    <div className="space-y-3">
      {experience.map((ex, i) => (
        <div key={i}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-sm font-semibold">
              {ex.role}{ex.company ? ` — ${ex.company}` : ''}
            </span>
            {ex.duration && <span className="text-xs text-[#8891A5]">{ex.duration}</span>}
          </div>
          {ex.desc && <p className="text-sm text-[#4B5468] leading-relaxed whitespace-pre-line">{ex.desc}</p>}
        </div>
      ))}
    </div>
  )
}

function projectsSimple(projects) {
  if (!projects.length) return null
  return (
    <div className="space-y-2.5">
      {projects.map((p, i) => (
        <div key={i}>
          <div className="text-sm font-semibold">{p.title}</div>
          {p.desc && <div className="text-sm text-[#4B5468] leading-relaxed whitespace-pre-line">{p.desc}</div>}
        </div>
      ))}
    </div>
  )
}

function tablesBlock(tables = [], accentHex = '#0284C7') {
  if (!Array.isArray(tables) || tables.length === 0) return null
  return (
    <div className="space-y-4">
      {tables.map((tbl, tIdx) => (
        <div key={tbl.id || tIdx}>
          <h3 className="font-display font-semibold text-xs tracking-wide uppercase mb-2" style={{ color: accentHex }}>
            {tbl.title || 'Qualifications'}
          </h3>
          <table className="w-full border-collapse text-xs border border-[#CBD5E1]">
            <thead>
              <tr style={{ backgroundColor: '#F1F5F9' }}>
                {(tbl.columns || []).map((col, cIdx) => (
                  <th
                    key={cIdx}
                    className="border border-[#CBD5E1] px-2.5 py-1.5 text-left font-semibold text-[#0F172A]"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(tbl.rows || []).map((row, rIdx) => (
                <tr key={rIdx}>
                  {(tbl.columns || []).map((_, cIdx) => (
                    <td key={cIdx} className="border border-[#CBD5E1] px-2.5 py-1.5 text-[#334155]">
                      {row[cIdx] || ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  )
}

function customSectionsBlock(customSections = [], accentHex = '#8891A5') {
  if (!Array.isArray(customSections) || customSections.length === 0) return null
  return (
    <div className="space-y-4">
      {customSections.map((sec, sIdx) => {
        const cleanItems = (sec.items || []).map((s) => s.trim()).filter(Boolean)
        if (!sec.title && cleanItems.length === 0) return null
        return (
          <div key={sec.id || sIdx}>
            <h3 className="font-display font-semibold text-xs tracking-wide uppercase mb-1.5" style={{ color: accentHex }}>
              {sec.title || 'Additional Details'}
            </h3>
            <ul className="list-disc pl-4 space-y-1 text-sm text-[#4B5468]">
              {cleanItems.map((it, idx) => (
                <li key={idx}>{it}</li>
              ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}

function declarationText(declaration) {
  if (!declaration) return null
  return <p className="text-sm italic leading-relaxed text-[#4B5468] whitespace-pre-line">{declaration}</p>
}

/* ---------------------------------------------------------------- */
/* Main preview switch (all 10 templates + tables + custom sections)*/
/* ---------------------------------------------------------------- */

function ResumePreview({ data, template, previewRef }) {
  const accentHex = data.accentHex || '#0284C7'
  const accentRgb = hexToRgbTuple(accentHex)
  const paperClass = 'mx-auto bg-white text-[#1A1F2B] w-full max-w-[740px] rounded-md shadow-xl font-body'
  const contactItems = [data.email, data.phone, data.location, data.links].filter(Boolean)

  /* ---------------- SIDEBAR ---------------- */
  if (template === 'sidebar') {
    return (
      <div ref={previewRef} className={`${paperClass} p-5 sm:p-8 md:p-10`} style={{ '--res-accent': accentRgb }}>
        <div className="flex gap-4 sm:gap-5 items-start pb-5 border-b-2" style={{ borderColor: accentHex }}>
          <Avatar photo={data.photo} name={data.name} size={72} />
          <div className="min-w-0 flex-1">
            <div className="font-display font-bold text-xl sm:text-3xl break-words">{data.name || 'Your Name'}</div>
            <div className="mt-0.5 text-sm sm:text-base font-medium" style={{ color: accentHex }}>{data.title}</div>
          </div>
        </div>
        {contactItems.length > 0 && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs sm:text-sm text-[#4B5468] py-3 border-b border-[#E4E8EF]">
            {contactItems.map((c, i) => <span key={i} className="break-words">{c}</span>)}
          </div>
        )}
        <div className="grid sm:grid-cols-[1fr_1.6fr] gap-x-6 gap-y-5 mt-5">
          <div className="space-y-5">
            {data.skills.length > 0 && (
              <div>
                <h3 className="font-display font-semibold text-xs tracking-wide uppercase text-[#8891A5]">Skills</h3>
                <div className="mt-2">{skillsChips(data.skills, 'inline-block px-2 py-1 rounded text-[11px] font-mono bg-[#F2F4F8] text-[#4B5468]')}</div>
              </div>
            )}
            {data.education.length > 0 && (
              <div>
                <h3 className="font-display font-semibold text-xs tracking-wide uppercase text-[#8891A5]">Education</h3>
                <div className="mt-2">{educationSimple(data.education)}</div>
              </div>
            )}
            {data.languages.length > 0 && (
              <div>
                <h3 className="font-display font-semibold text-xs tracking-wide uppercase text-[#8891A5]">Languages</h3>
                <div className="mt-2">{skillsChips(data.languages, 'inline-block px-2 py-1 rounded text-[11px] font-mono bg-[#F2F4F8] text-[#4B5468]')}</div>
              </div>
            )}
          </div>
          <div className="space-y-5 min-w-0">
            {data.summary && (
              <div>
                <h3 className="font-display font-semibold text-xs tracking-wide uppercase text-[#8891A5]">Summary</h3>
                <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line">{data.summary}</p>
              </div>
            )}
            {data.experience.length > 0 && (
              <div>
                <h3 className="font-display font-semibold text-xs tracking-wide uppercase text-[#8891A5]">Experience</h3>
                <div className="mt-1.5">{experienceSimple(data.experience)}</div>
              </div>
            )}
            {data.projects.length > 0 && (
              <div>
                <h3 className="font-display font-semibold text-xs tracking-wide uppercase text-[#8891A5]">Projects</h3>
                <div className="mt-1.5">{projectsSimple(data.projects)}</div>
              </div>
            )}
            {tablesBlock(data.tables, accentHex)}
            {customSectionsBlock(data.customSections, '#8891A5')}
            {data.declaration && (
              <div>
                <h3 className="font-display font-semibold text-xs tracking-wide uppercase text-[#8891A5]">Declaration</h3>
                <div className="mt-1.5">{declarationText(data.declaration)}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  /* ---------------- ELEGANT ---------------- */
  if (template === 'elegant') {
    return (
      <div ref={previewRef} className={`${paperClass} p-6 sm:p-10 md:p-12`} style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}>
        <div className="flex flex-col items-center text-center">
          <Avatar photo={data.photo} name={data.name} size={72} />
          <div className="mt-3 font-display font-bold text-2xl sm:text-3xl tracking-wide">{data.name || 'Your Name'}</div>
          <div className="mt-1 text-sm sm:text-base italic" style={{ color: accentHex }}>{data.title}</div>
          <div className="mt-2 text-xs sm:text-sm text-[#8891A5]">
            {contactItems.join('   ·   ')}
          </div>
          <div className="w-16 h-px bg-[#D8DBE2] mt-5" />
        </div>

        <div className="space-y-6 mt-6">
          {data.summary && (
            <div className="text-center">
              <h3 className="text-[11px] tracking-[0.2em] uppercase text-[#8891A5]">Summary</h3>
              <p className="mt-2 text-sm leading-relaxed max-w-xl mx-auto whitespace-pre-line">{data.summary}</p>
            </div>
          )}
          {data.skills.length > 0 && (
            <div className="text-center">
              <h3 className="text-[11px] tracking-[0.2em] uppercase text-[#8891A5]">Skills</h3>
              <p className="mt-2 text-sm">{data.skills.join('  ·  ')}</p>
            </div>
          )}
          {data.experience.length > 0 && (
            <div>
              <h3 className="text-[11px] tracking-[0.2em] uppercase text-[#8891A5] text-center mb-2">Experience</h3>
              {experienceSimple(data.experience)}
            </div>
          )}
          {data.education.length > 0 && (
            <div>
              <h3 className="text-[11px] tracking-[0.2em] uppercase text-[#8891A5] text-center mb-2">Education</h3>
              {educationSimple(data.education)}
            </div>
          )}
          {tablesBlock(data.tables, accentHex)}
          {data.projects.length > 0 && (
            <div>
              <h3 className="text-[11px] tracking-[0.2em] uppercase text-[#8891A5] text-center mb-2">Projects</h3>
              {projectsSimple(data.projects)}
            </div>
          )}
          {customSectionsBlock(data.customSections, '#8891A5')}
          {data.languages.length > 0 && (
            <div className="text-center">
              <h3 className="text-[11px] tracking-[0.2em] uppercase text-[#8891A5]">Languages</h3>
              <p className="mt-2 text-sm">{data.languages.join('  ·  ')}</p>
            </div>
          )}
          {data.declaration && (
            <div className="text-center">
              <h3 className="text-[11px] tracking-[0.2em] uppercase text-[#8891A5]">Declaration</h3>
              <p className="mt-2 text-sm max-w-xl mx-auto">{data.declaration}</p>
            </div>
          )}
        </div>
      </div>
    )
  }

  /* ---------------- COMPACT ---------------- */
  if (template === 'compact') {
    return (
      <div ref={previewRef} className={`${paperClass} p-5 sm:p-7 space-y-3`}>
        <div className="flex items-start justify-between gap-3 pb-2 border-b" style={{ borderColor: accentHex }}>
          <div className="flex items-center gap-2.5 min-w-0">
            {data.photo && <Avatar photo={data.photo} name={data.name} size={36} />}
            <div className="min-w-0">
              <div className="font-display font-bold text-base sm:text-lg break-words">{data.name || 'Your Name'}</div>
              <div className="text-xs font-medium" style={{ color: accentHex }}>{data.title}</div>
            </div>
          </div>
          <div className="text-[11px] text-[#4B5468] text-right shrink-0 leading-tight">
            {contactItems.map((c, i) => <div key={i}>{c}</div>)}
          </div>
        </div>

        {data.summary && <p className="text-xs leading-snug text-[#4B5468] whitespace-pre-line">{data.summary}</p>}
        {data.skills.length > 0 && (
          <div className="text-xs">
            <span className="font-semibold uppercase tracking-wide text-[10px] text-[#8891A5] mr-1.5">Skills:</span>
            {data.skills.join(', ')}
          </div>
        )}
        {data.experience.length > 0 && (
          <div>
            <h3 className="font-semibold uppercase tracking-wide text-[10px] text-[#8891A5] mb-1">Experience</h3>
            {experienceSimple(data.experience)}
          </div>
        )}
        {data.education.length > 0 && (
          <div>
            <h3 className="font-semibold uppercase tracking-wide text-[10px] text-[#8891A5] mb-1">Education</h3>
            {educationSimple(data.education)}
          </div>
        )}
        {tablesBlock(data.tables, accentHex)}
        {data.projects.length > 0 && (
          <div>
            <h3 className="font-semibold uppercase tracking-wide text-[10px] text-[#8891A5] mb-1">Projects</h3>
            {projectsSimple(data.projects)}
          </div>
        )}
        {customSectionsBlock(data.customSections, accentHex)}
        {data.languages.length > 0 && (
          <div className="text-xs">
            <span className="font-semibold uppercase tracking-wide text-[10px] text-[#8891A5] mr-1.5">Languages:</span>
            {data.languages.join(', ')}
          </div>
        )}
        {data.declaration && (
          <div>
            <h3 className="font-semibold uppercase tracking-wide text-[10px] text-[#8891A5]">Declaration</h3>
            <p className="mt-0.5 text-xs text-[#4B5468] leading-snug">{data.declaration}</p>
          </div>
        )}
      </div>
    )
  }

  /* ---------------- TIMELINE ---------------- */
  if (template === 'timeline') {
    return (
      <div ref={previewRef} className={`${paperClass} p-5 sm:p-8 md:p-10 space-y-5`}>
        <div className="flex gap-4 items-center pb-5 border-b-2" style={{ borderColor: accentHex }}>
          <Avatar photo={data.photo} name={data.name} size={64} />
          <div className="min-w-0">
            <div className="font-display font-bold text-xl sm:text-2xl break-words">{data.name || 'Your Name'}</div>
            <div className="text-sm font-medium" style={{ color: accentHex }}>{data.title}</div>
            <div className="mt-1 text-xs text-[#8891A5]">{contactItems.join('  ·  ')}</div>
          </div>
        </div>

        {data.summary && <p className="text-sm leading-relaxed text-[#4B5468] whitespace-pre-line">{data.summary}</p>}
        {data.skills.length > 0 && <div>{skillsInline(data.skills)}</div>}

        {data.experience.length > 0 && (
          <div>
            <h3 className="font-display font-semibold text-xs tracking-wide uppercase text-[#8891A5] mb-3">Experience</h3>
            <div className="relative pl-5 border-l-2 border-[#E4E8EF]">
              {data.experience.map((ex, i) => (
                <div key={i} className="relative pb-4 last:pb-0">
                  <span className="absolute -left-[25px] top-1 w-2.5 h-2.5 rounded-full" style={{ backgroundColor: accentHex }} />
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold">{ex.role}{ex.company ? ` — ${ex.company}` : ''}</span>
                    {ex.duration && <span className="text-xs text-[#8891A5]">{ex.duration}</span>}
                  </div>
                  {ex.desc && <p className="text-sm text-[#4B5468] leading-relaxed">{ex.desc}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {data.education.length > 0 && (
          <div>
            <h3 className="font-display font-semibold text-xs tracking-wide uppercase text-[#8891A5] mb-3">Education</h3>
            <div className="relative pl-5 border-l-2 border-[#E4E8EF]">
              {data.education.map((ed, i) => (
                <div key={i} className="relative pb-3 last:pb-0">
                  <span className="absolute -left-[25px] top-1 w-2.5 h-2.5 rounded-full bg-[#8891A5]" />
                  <div className="text-sm font-semibold">{ed.degree}</div>
                  {ed.institute && <div className="text-xs text-[#4B5468]">{ed.institute}</div>}
                </div>
              ))}
            </div>
          </div>
        )}

        {tablesBlock(data.tables, accentHex)}
        {data.projects.length > 0 && (
          <div>
            <h3 className="font-display font-semibold text-xs tracking-wide uppercase text-[#8891A5] mb-2">Projects</h3>
            {projectsSimple(data.projects)}
          </div>
        )}
        {customSectionsBlock(data.customSections, '#8891A5')}
        {data.languages.length > 0 && (
          <div>
            <h3 className="font-display font-semibold text-xs tracking-wide uppercase text-[#8891A5] mb-1">Languages</h3>
            <p className="text-sm text-[#4B5468]">{data.languages.join(', ')}</p>
          </div>
        )}
        {data.declaration && (
          <div>
            <h3 className="font-display font-semibold text-xs tracking-wide uppercase text-[#8891A5] mb-1">Declaration</h3>
            <p className="text-sm text-[#4B5468] leading-relaxed">{data.declaration}</p>
          </div>
        )}
      </div>
    )
  }

  /* ---------------- BOLD ---------------- */
  if (template === 'bold') {
    return (
      <div ref={previewRef} className={paperClass} style={{ overflow: 'hidden' }}>
        <div className="px-6 sm:px-10 pt-8 sm:pt-10 pb-10 sm:pb-12 relative" style={{ backgroundColor: accentHex }}>
          <div className="font-display font-bold text-2xl sm:text-4xl text-white pr-20">{data.name || 'Your Name'}</div>
          <div className="mt-1 text-sm sm:text-base text-white/90">{data.title}</div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs sm:text-sm text-white/90">
            {contactItems.map((c, i) => <span key={i}>{c}</span>)}
          </div>
          <div className="absolute -bottom-8 right-6 sm:right-10">
            <Avatar photo={data.photo} name={data.name} size={72} ring />
          </div>
        </div>

        <div className="px-6 sm:px-10 pt-12 sm:pt-14 pb-8 sm:pb-10 space-y-5">
          {data.summary && (
            <div>
              <h3 className="font-display font-bold text-xs tracking-wide uppercase" style={{ color: accentHex }}>Summary</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4B5468] whitespace-pre-line">{data.summary}</p>
            </div>
          )}
          {data.skills.length > 0 && (
            <div>
              <h3 className="font-display font-bold text-xs tracking-wide uppercase" style={{ color: accentHex }}>Skills</h3>
              <div className="mt-1.5">{skillsChips(data.skills, 'inline-block px-2.5 py-1 rounded-full text-[11px] font-mono bg-[#F2F4F8] text-[#4B5468]')}</div>
            </div>
          )}
          {data.experience.length > 0 && (
            <div>
              <h3 className="font-display font-bold text-xs tracking-wide uppercase" style={{ color: accentHex }}>Experience</h3>
              <div className="mt-1.5">{experienceSimple(data.experience)}</div>
            </div>
          )}
          {data.education.length > 0 && (
            <div>
              <h3 className="font-display font-bold text-xs tracking-wide uppercase" style={{ color: accentHex }}>Education</h3>
              <div className="mt-1.5">{educationSimple(data.education)}</div>
            </div>
          )}
          {tablesBlock(data.tables, accentHex)}
          {data.projects.length > 0 && (
            <div>
              <h3 className="font-display font-bold text-xs tracking-wide uppercase" style={{ color: accentHex }}>Projects</h3>
              <div className="mt-1.5">{projectsSimple(data.projects)}</div>
            </div>
          )}
          {customSectionsBlock(data.customSections, accentHex)}
          {data.languages.length > 0 && (
            <div>
              <h3 className="font-display font-bold text-xs tracking-wide uppercase" style={{ color: accentHex }}>Languages</h3>
              <p className="mt-1.5 text-sm text-[#4B5468]">{data.languages.join(', ')}</p>
            </div>
          )}
          {data.declaration && (
            <div>
              <h3 className="font-display font-bold text-xs tracking-wide uppercase" style={{ color: accentHex }}>Declaration</h3>
              <p className="mt-1.5 text-sm text-[#4B5468] leading-relaxed">{data.declaration}</p>
            </div>
          )}
        </div>
      </div>
    )
  }

  /* ---------------- CORPORATE ---------------- */
  if (template === 'corporate') {
    return (
      <div ref={previewRef} className={paperClass} style={{ overflow: 'hidden' }}>
        <div className="px-6 sm:px-10 py-6 sm:py-8 flex items-center gap-4 bg-[#1A1F2B]">
          <Avatar photo={data.photo} name={data.name} size={64} square />
          <div className="min-w-0">
            <div className="font-display font-bold text-lg sm:text-2xl text-white break-words">{data.name || 'Your Name'}</div>
            <div className="text-xs sm:text-sm mt-0.5" style={{ color: accentHex }}>{data.title}</div>
          </div>
        </div>
        {contactItems.length > 0 && (
          <div className="px-6 sm:px-10 py-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#4B5468] border-b border-[#E4E8EF]">
            {contactItems.map((c, i) => <span key={i}>{c}</span>)}
          </div>
        )}

        <div className="px-6 sm:px-10 py-6 grid sm:grid-cols-[1.5fr_1fr] gap-x-6 gap-y-5">
          <div className="space-y-5 min-w-0">
            {data.summary && (
              <div>
                <h3 className="font-display font-bold text-xs tracking-wide uppercase text-[#1A1F2B] border-b border-[#E4E8EF] pb-1">01 · Summary</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5468] whitespace-pre-line">{data.summary}</p>
              </div>
            )}
            {data.experience.length > 0 && (
              <div>
                <h3 className="font-display font-bold text-xs tracking-wide uppercase text-[#1A1F2B] border-b border-[#E4E8EF] pb-1">02 · Experience</h3>
                <div className="mt-2">{experienceSimple(data.experience)}</div>
              </div>
            )}
            {tablesBlock(data.tables, accentHex)}
            {data.projects.length > 0 && (
              <div>
                <h3 className="font-display font-bold text-xs tracking-wide uppercase text-[#1A1F2B] border-b border-[#E4E8EF] pb-1">03 · Projects</h3>
                <div className="mt-2">{projectsSimple(data.projects)}</div>
              </div>
            )}
            {customSectionsBlock(data.customSections, '#1A1F2B')}
            {data.declaration && (
              <div>
                <h3 className="font-display font-bold text-xs tracking-wide uppercase text-[#1A1F2B] border-b border-[#E4E8EF] pb-1">Declaration</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5468]">{data.declaration}</p>
              </div>
            )}
          </div>
          <div className="space-y-5">
            {data.skills.length > 0 && (
              <div>
                <h3 className="font-display font-bold text-xs tracking-wide uppercase text-[#1A1F2B] border-b border-[#E4E8EF] pb-1">Skills</h3>
                <div className="mt-2">{skillsChips(data.skills, 'inline-block px-2 py-1 rounded text-[11px] font-mono bg-[#F2F4F8] text-[#4B5468]')}</div>
              </div>
            )}
            {data.education.length > 0 && (
              <div>
                <h3 className="font-display font-bold text-xs tracking-wide uppercase text-[#1A1F2B] border-b border-[#E4E8EF] pb-1">Education</h3>
                <div className="mt-2">{educationSimple(data.education)}</div>
              </div>
            )}
            {data.languages.length > 0 && (
              <div>
                <h3 className="font-display font-bold text-xs tracking-wide uppercase text-[#1A1F2B] border-b border-[#E4E8EF] pb-1">Languages</h3>
                <p className="mt-2 text-sm text-[#4B5468]">{data.languages.join(', ')}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  /* ---------------- CREATIVE ---------------- */
  if (template === 'creative') {
    return (
      <div ref={previewRef} className={`${paperClass} grid sm:grid-cols-[1fr_1.7fr]`} style={{ overflow: 'hidden' }}>
        <div className="p-5 sm:p-7 text-white flex flex-col gap-5" style={{ backgroundColor: accentHex }}>
          <Avatar photo={data.photo} name={data.name} size={64} square />
          <div>
            <div className="font-display font-bold text-lg">{data.name || 'Your Name'}</div>
            <div className="text-xs text-white/90 mt-0.5">{data.title}</div>
          </div>
          <div className="text-[11px] text-white/90 space-y-1 leading-relaxed">
            {contactItems.map((c, i) => <div key={i} className="break-words">{c}</div>)}
          </div>
          {data.skills.length > 0 && (
            <div>
              <h3 className="text-[10px] tracking-wide uppercase text-white/75 mb-1.5">Skills</h3>
              <div className="flex flex-wrap gap-1.5">
                {data.skills.map((s, i) => (
                  <span key={i} className="inline-block px-2 py-0.5 rounded text-[10px] font-mono bg-white/15">{s}</span>
                ))}
              </div>
            </div>
          )}
          {data.education.length > 0 && (
            <div>
              <h3 className="text-[10px] tracking-wide uppercase text-white/75 mb-1.5">Education</h3>
              <div className="space-y-1.5">
                {data.education.map((ed, i) => (
                  <div key={i} className="text-xs">
                    <div className="font-semibold">{ed.degree}</div>
                    {ed.institute && <div className="text-white/75 text-[10px]">{ed.institute}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}
          {data.languages.length > 0 && (
            <div>
              <h3 className="text-[10px] tracking-wide uppercase text-white/75 mb-1.5">Languages</h3>
              <p className="text-xs text-white/90">{data.languages.join(', ')}</p>
            </div>
          )}
        </div>

        <div className="p-5 sm:p-7 space-y-5 min-w-0">
          {data.summary && (
            <div>
              <h3 className="flex items-center gap-1.5 font-display font-semibold text-xs tracking-wide uppercase text-[#1A1F2B]">
                <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: accentHex }} /> Summary
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4B5468] whitespace-pre-line">{data.summary}</p>
            </div>
          )}
          {data.experience.length > 0 && (
            <div>
              <h3 className="flex items-center gap-1.5 font-display font-semibold text-xs tracking-wide uppercase text-[#1A1F2B]">
                <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: accentHex }} /> Experience
              </h3>
              <div className="mt-2">{experienceSimple(data.experience)}</div>
            </div>
          )}
          {tablesBlock(data.tables, accentHex)}
          {data.projects.length > 0 && (
            <div>
              <h3 className="flex items-center gap-1.5 font-display font-semibold text-xs tracking-wide uppercase text-[#1A1F2B]">
                <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: accentHex }} /> Projects
              </h3>
              <div className="mt-2">{projectsSimple(data.projects)}</div>
            </div>
          )}
          {customSectionsBlock(data.customSections, accentHex)}
          {data.declaration && (
            <div>
              <h3 className="flex items-center gap-1.5 font-display font-semibold text-xs tracking-wide uppercase text-[#1A1F2B]">
                <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: accentHex }} /> Declaration
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4B5468]">{data.declaration}</p>
            </div>
          )}
        </div>
      </div>
    )
  }

  /* ---------------- MODERN / MINIMAL / CLASSIC ---------------- */
  const isClassic = template === 'classic'
  const isMinimal = template === 'minimal'
  const titleColor = isMinimal ? '#1A1F2B' : accentHex
  const borderColor = isMinimal ? '#D8DBE2' : accentHex

  return (
    <div
      ref={previewRef}
      className={`${paperClass} p-5 sm:p-8 md:p-10`}
      style={isClassic ? { fontFamily: 'Georgia, "Times New Roman", serif' } : undefined}
    >
      <div
        className={`flex gap-4 border-b-2 pb-5 ${
          isClassic ? 'flex-col items-center text-center' : 'flex-wrap items-start justify-between'
        }`}
        style={{ borderColor }}
      >
        <div className={isClassic ? 'flex flex-col items-center' : 'flex items-center gap-4 min-w-0'}>
          {data.photo && <Avatar photo={data.photo} name={data.name} size={isClassic ? 64 : 56} />}
          <div className="min-w-0">
            <div className={`font-display font-bold ${isClassic ? 'text-2xl sm:text-3xl tracking-wide mt-2' : 'text-xl sm:text-3xl'}`}>
              {data.name || 'Your Name'}
            </div>
            <div className="mt-1 text-sm sm:text-base font-medium" style={{ color: titleColor }}>
              {data.title}
            </div>
          </div>
        </div>
        <div className={`text-xs sm:text-sm text-[#4B5468] ${isClassic ? 'sm:space-x-3' : 'text-right space-y-0.5'}`}>
          {isClassic ? (
            <span>{contactItems.join('  ·  ')}</span>
          ) : (
            contactItems.map((c, i) => <div key={i} className="break-words">{c}</div>)
          )}
        </div>
      </div>

      {data.summary && (
        <PreviewSection title="Summary" isMinimal={isMinimal} accentHex={titleColor}>
          <p className="text-sm leading-relaxed whitespace-pre-line">{data.summary}</p>
        </PreviewSection>
      )}
      {data.skills.length > 0 && (
        <PreviewSection title="Skills" isMinimal={isMinimal} accentHex={titleColor}>
          {skillsInline(data.skills)}
        </PreviewSection>
      )}
      {data.experience.length > 0 && (
        <PreviewSection title="Experience" isMinimal={isMinimal} accentHex={titleColor}>
          {experienceSimple(data.experience)}
        </PreviewSection>
      )}
      {data.education.length > 0 && (
        <PreviewSection title="Education" isMinimal={isMinimal} accentHex={titleColor}>
          {educationSimple(data.education)}
        </PreviewSection>
      )}
      {Array.isArray(data.tables) && data.tables.length > 0 && (
        <div className="mt-5">{tablesBlock(data.tables, titleColor)}</div>
      )}
      {data.projects.length > 0 && (
        <PreviewSection title="Projects" isMinimal={isMinimal} accentHex={titleColor}>
          {projectsSimple(data.projects)}
        </PreviewSection>
      )}
      {Array.isArray(data.customSections) && data.customSections.length > 0 && (
        <div className="mt-5">{customSectionsBlock(data.customSections, titleColor)}</div>
      )}
      {data.languages.length > 0 && (
        <PreviewSection title="Languages" isMinimal={isMinimal} accentHex={titleColor}>
          {skillsInline(data.languages)}
        </PreviewSection>
      )}
      {data.declaration && (
        <PreviewSection title="Declaration" isMinimal={isMinimal} accentHex={titleColor}>
          {declarationText(data.declaration)}
        </PreviewSection>
      )}
    </div>
  )
}

function TemplateSwatch({ id, accentHex = '#0EA5E9' }) {
  const barStyle = { backgroundColor: accentHex }
  if (id === 'minimal') {
    return (
      <div className="h-20 rounded-xl bg-slate-100 dark:bg-white/5 p-3 space-y-1.5 border border-slate-200 dark:border-white/10">
        <div className="h-2 w-1/2 rounded bg-slate-400/50" />
        <div className="h-1.5 w-1/3 rounded bg-slate-400/30" />
        <div className="h-1 w-full rounded bg-slate-400/20 mt-2" />
        <div className="h-1 w-4/5 rounded bg-slate-400/20" />
      </div>
    )
  }
  if (id === 'bold') {
    return (
      <div className="h-20 rounded-xl bg-slate-100 dark:bg-white/5 overflow-hidden flex flex-col border border-slate-200 dark:border-white/10">
        <div className="h-9 px-3 flex items-center" style={barStyle}>
          <div className="h-1.5 w-2/3 rounded bg-white/80" />
        </div>
        <div className="flex-1 p-2.5 space-y-1">
          <div className="h-1 w-full rounded bg-slate-400/25" />
          <div className="h-1 w-4/5 rounded bg-slate-400/25" />
        </div>
      </div>
    )
  }
  if (id === 'corporate') {
    return (
      <div className="h-20 rounded-xl bg-slate-100 dark:bg-white/5 overflow-hidden flex flex-col border border-slate-200 dark:border-white/10">
        <div className="h-8 bg-[#1A1F2B] px-3 flex items-center gap-1.5">
          <div className="w-3.5 h-3.5 rounded" style={barStyle} />
          <div className="h-1.5 w-1/2 rounded bg-white/75" />
        </div>
        <div className="flex-1 p-2.5 flex gap-2">
          <div className="flex-1 space-y-1">
            <div className="h-1 w-full rounded bg-slate-400/25" />
            <div className="h-1 w-4/5 rounded bg-slate-400/25" />
          </div>
          <div className="w-1/3 h-full rounded bg-slate-400/15" />
        </div>
      </div>
    )
  }
  if (id === 'creative') {
    return (
      <div className="h-20 rounded-xl bg-slate-100 dark:bg-white/5 overflow-hidden flex border border-slate-200 dark:border-white/10">
        <div className="w-1/3 p-2 flex flex-col gap-1" style={barStyle}>
          <div className="w-4 h-4 rounded bg-white/80" />
          <div className="h-1 w-full rounded bg-white/50 mt-1" />
        </div>
        <div className="flex-1 p-2.5 space-y-1">
          <div className="h-1 w-full rounded bg-slate-400/25" />
          <div className="h-1 w-4/5 rounded bg-slate-400/25" />
        </div>
      </div>
    )
  }
  return (
    <div className="h-20 rounded-xl bg-slate-100 dark:bg-white/5 p-3 space-y-1.5 border border-slate-200 dark:border-white/10">
      <div className="h-1 w-full rounded-full" style={barStyle} />
      <div className="h-2 w-1/2 rounded bg-slate-400/50 mt-1" />
      <div className="h-1.5 w-1/3 rounded bg-slate-400/30" />
      <div className="h-1 w-full rounded bg-slate-400/20 mt-1.5" />
    </div>
  )
}

function LandingCard({ icon: Icon, title, desc, onClick, iconSpin }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="focus-ring glass-card glass-card-hover text-left p-4 sm:p-5 transition-all hover:-translate-y-0.5"
    >
      <span className="w-10 h-10 rounded-xl pro-gradient-bg text-white flex items-center justify-center shadow-sm">
        <Icon size={18} className={iconSpin ? 'animate-spin' : ''} />
      </span>
      <p className="mt-3 font-display font-semibold text-sm text-ink-900 dark:text-paper-50">{title}</p>
      <p className="mt-1 text-xs text-ink-500 dark:text-ink-300 leading-relaxed">{desc}</p>
    </button>
  )
}

function Field({ icon: Icon, title, onAdd, addLabel = 'Add', extraActions, children }) {
  return (
    <div className="rounded-2xl border border-paper-200/80 dark:border-white/10 bg-white/65 dark:bg-white/[0.03] p-4 space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-ink-900 dark:text-paper-50">
          <Icon size={15} className="text-sky-400" />
          <h3 className="font-display font-bold text-sm">{title}</h3>
        </div>
        {extraActions ||
          (onAdd && (
            <button
              type="button"
              onClick={onAdd}
              className="focus-ring inline-flex items-center gap-1 px-2.5 h-7 rounded-lg border border-sky-400/40 bg-sky-500/10 text-xs font-mono text-sky-500 dark:text-sky-300 hover:bg-sky-500/20"
            >
              <Plus size={12} /> {addLabel}
            </button>
          ))}
      </div>
      {children}
    </div>
  )
}

function Input({ label, value, onChange, placeholder = '', className = '' }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      {label && <span className="block text-[10.5px] font-mono text-ink-400 mb-1">{label}</span>}
      <input
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="focus-ring w-full h-9 px-3 rounded-lg border border-paper-200 dark:border-white/15 bg-white dark:bg-[#050814] text-xs text-ink-900 dark:text-paper-50"
      />
    </label>
  )
}

function TextArea({ label, value, onChange, rows = 3, placeholder = '' }) {
  return (
    <label className="block min-w-0">
      {label && <span className="block text-[10.5px] font-mono text-ink-400 mb-1">{label}</span>}
      <textarea
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        className="focus-ring w-full px-3 py-2 rounded-lg border border-paper-200 dark:border-white/15 bg-white dark:bg-[#050814] text-xs text-ink-900 dark:text-paper-50 leading-relaxed resize-y"
      />
    </label>
  )
}

function EmptyRow({ label }) {
  return <p className="text-xs text-ink-400 font-mono italic">{label}</p>
}

function PreviewSection({ title, children, isMinimal, accentHex }) {
  return (
    <div className="mt-5">
      <h3
        className={`font-display font-semibold text-xs tracking-wide uppercase ${
          isMinimal ? 'text-[#1A1F2B] border-b border-[#E4E8EF] pb-1' : ''
        }`}
        style={isMinimal ? undefined : { color: accentHex || '#8891A5' }}
      >
        {title}
      </h3>
      <div className="mt-1.5">{children}</div>
    </div>
  )
}
