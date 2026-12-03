import React, { useEffect, useRef, useState } from 'react'
import {
  FileEdit,
  Download,
  Sparkles,
  ArrowRight,
  LayoutTemplate,
  Loader2,
  Mail,
  MapPin,
  FilePlus2,
  Printer,
  UploadCloud,
  Table2,
} from 'lucide-react'
import { SectionHeader } from './About.jsx'
import { trackSpotlight } from '../data/portfolioData.js'
import { Reveal } from './Reveal.jsx'
import {
  DEFAULT_RESUME_DATA,
  exportResumePdf,
  loadSavedResume,
  printResumeElement,
} from '../utils/resumeHelpers.js'

const FEATURES = [
  { icon: LayoutTemplate, text: '10 designer templates + custom accent color picker (Modern, Corporate, Creative, Classic & more)' },
  { icon: FileEdit, text: 'Build new blank OR upload existing PDF / DOCX / TXT / JSON resume & edit every field' },
  { icon: Table2, text: 'Add Academic Marks Tables, Custom Columns/Rows, Certifications & Custom Sections' },
  { icon: Download, text: 'Instant A4 PDF download (Single-Page Fit or Multi-Page) + 1-click Crisp Print' },
]

const STYLES = [
  { id: 'modern', label: 'Modern' },
  { id: 'corporate', label: 'Corporate' },
  { id: 'creative', label: 'Creative' },
  { id: 'minimal', label: 'Minimal' },
]

export default function Resume({ onOpen, onOpenBlank, onOpenUpload, resumeOpen = false }) {
  const [style, setStyle] = useState('modern')
  const [downloading, setDownloading] = useState(false)
  const [imgErr, setImgErr] = useState(false)
  const [previewData, setPreviewData] = useState(() => loadSavedResume() || DEFAULT_RESUME_DATA)
  const sheetRef = useRef(null)

  useEffect(() => {
    const saved = loadSavedResume()
    if (saved) setPreviewData(saved)
  }, [resumeOpen])

  const downloadQuickPdf = async () => {
    if (!sheetRef.current) return
    setDownloading(true)
    try {
      await exportResumePdf(
        sheetRef.current,
        `${(previewData.name || 'Resume').replace(/\s+/g, '_')}_Resume.pdf`,
        { fitMode: 'single' }
      )
    } catch (err) {
      console.error(err)
      onOpen?.()
    } finally {
      setDownloading(false)
    }
  }

  const handleQuickPrint = () => {
    if (!sheetRef.current) return
    printResumeElement(sheetRef.current, `${previewData.name || 'Resume'} — Resume`)
  }

  return (
    <section
      id="resume"
      className="py-12 sm:py-16 border-t border-paper-200/60 dark:border-white/10"
    >
      <div className="dev-container space-y-8">
        <SectionHeader
          index="06B"
          title="Pro Resume Studio & Print / PDF"
          subtitle="Build a brand-new resume, upload & update any existing PDF/DOCX, add qualification tables, print cleanly, or export an A4 PDF."
        />

        <Reveal>
          <div
            onMouseMove={trackSpotlight}
            className="glass-card glass-card-hover spotlight-card p-5 sm:p-8 grid lg:grid-cols-12 gap-8 items-center"
          >
            {/* Left Controls */}
            <div className="lg:col-span-6 space-y-4">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 font-mono text-[10.5px] text-sky-400">
                <Sparkles size={11} /> Interactive Resume Studio
              </span>

              <h3 className="text-xl sm:text-2xl font-display font-bold text-ink-900 dark:text-paper-50 leading-snug">
                Naya Resume, Existing Update, Custom Tables, Print aur A4 PDF Export.
              </h3>

              <p className="text-xs sm:text-sm text-ink-500 dark:text-ink-300 leading-relaxed">
                Koi bhi apna purana resume upload karke ya bilkul naya blank resume lekar saari details aur tables edit kar sakta hai, aur seedhe PDF download ya Print kar sakta hai.
              </p>

              {/* Quick Style Switcher */}
              <div className="space-y-1.5">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-400">
                  Preview Style
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {STYLES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStyle(st.id)}
                      className={`focus-ring px-3 py-1 rounded-lg font-mono text-xs transition-colors ${
                        style === st.id
                          ? 'pro-gradient-bg text-white font-semibold'
                          : 'border border-paper-200 dark:border-white/10 bg-white/70 dark:bg-white/5 text-ink-600 dark:text-slate-300'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              <ul className="space-y-2 pt-1">
                {FEATURES.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-start gap-2.5 text-xs text-ink-600 dark:text-ink-200">
                    <span className="w-6 h-6 rounded-lg bg-sky-500/10 border border-sky-400/20 text-sky-400 flex items-center justify-center shrink-0">
                      <Icon size={12} />
                    </span>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={downloadQuickPdf}
                  disabled={downloading}
                  className="focus-ring inline-flex items-center gap-2 px-4 h-10 rounded-xl pro-gradient-bg text-white text-xs sm:text-sm font-semibold shadow-lg hover:opacity-95 disabled:opacity-60"
                >
                  {downloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                  <span>{downloading ? 'Generating PDF…' : 'Download PDF'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleQuickPrint}
                  className="focus-ring inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl border border-emerald-400/40 bg-emerald-500/10 text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20"
                >
                  <Printer size={14} />
                  <span>Print</span>
                </button>

                <button
                  type="button"
                  onClick={() => (onOpenBlank ? onOpenBlank() : onOpen?.())}
                  className="focus-ring inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl border border-sky-400/40 bg-sky-500/10 text-xs sm:text-sm font-semibold text-sky-600 dark:text-sky-300 hover:bg-sky-500/20"
                >
                  <FilePlus2 size={14} />
                  <span>New Blank</span>
                </button>

                <button
                  type="button"
                  onClick={() => (onOpenUpload ? onOpenUpload() : onOpen?.())}
                  className="focus-ring inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl border border-violet-400/40 bg-violet-500/10 text-xs sm:text-sm font-semibold text-violet-600 dark:text-violet-300 hover:bg-violet-500/20"
                >
                  <UploadCloud size={14} />
                  <span>Upload Resume</span>
                </button>

                <button
                  type="button"
                  onClick={onOpen}
                  className="focus-ring inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl border border-paper-200 dark:border-white/15 bg-white/80 dark:bg-white/5 text-xs sm:text-sm font-medium text-ink-800 dark:text-paper-50 hover:border-sky-400/60"
                >
                  <span>Full Studio</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>

            {/* Right Live Formatted A4 Sheet synced with saved resume */}
            <div className="lg:col-span-6 flex justify-center">
              <div
                ref={sheetRef}
                className="w-full max-w-[440px] rounded-xl bg-white text-[#1A1F2B] shadow-2xl border border-slate-200 overflow-hidden text-[11px] leading-relaxed"
              >
                {style === 'corporate' ? (
                  <div className="bg-[#0B1024] text-white px-5 py-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-lg overflow-hidden bg-sky-500/20 border border-sky-400/40 shrink-0 flex items-center justify-center font-bold text-sky-300">
                        {!imgErr && previewData.photo ? (
                          <img src={previewData.photo} alt={previewData.name} className="w-full h-full object-cover" onError={() => setImgErr(true)} />
                        ) : (
                          (previewData.name || 'YN').slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-display font-bold text-base truncate">{(previewData.name || 'Your Name').toUpperCase()}</div>
                        <div className="text-[10px] text-sky-300 font-mono truncate">{previewData.title}</div>
                      </div>
                    </div>
                    <div className="text-right text-[9.5px] text-slate-300 font-mono shrink-0">
                      <div>{previewData.email}</div>
                      <div>{previewData.location}</div>
                    </div>
                  </div>
                ) : style === 'creative' ? (
                  <div className="bg-gradient-to-r from-sky-600 via-indigo-600 to-violet-600 text-white px-5 py-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-display font-bold text-base truncate">{previewData.name || 'Your Name'}</div>
                      <div className="text-[10px] text-white/85 truncate">{previewData.title}</div>
                    </div>
                    <div className="text-right text-[9.5px] text-white/90 font-mono shrink-0">
                      <div>{previewData.email}</div>
                      <div>{previewData.phone}</div>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`px-5 pt-5 pb-3 border-b-2 ${
                      style === 'minimal' ? 'border-slate-300' : 'border-sky-500'
                    } flex items-start justify-between gap-3`}
                  >
                    <div className="min-w-0">
                      <div className="font-display font-bold text-lg text-[#0F172A] truncate">{previewData.name || 'Your Name'}</div>
                      <div className={`text-[11px] font-semibold truncate ${style === 'minimal' ? 'text-slate-600' : 'text-sky-600'}`}>
                        {previewData.title}
                      </div>
                    </div>
                    <div className="text-right text-[9.5px] text-slate-500 space-y-0.5 shrink-0">
                      {previewData.email && (
                        <div className="flex items-center justify-end gap-1"><Mail size={9} /> {previewData.email}</div>
                      )}
                      {previewData.location && (
                        <div className="flex items-center justify-end gap-1"><MapPin size={9} /> {previewData.location}</div>
                      )}
                    </div>
                  </div>
                )}

                {/* Body Content */}
                <div className="p-5 space-y-3.5">
                  {previewData.summary && (
                    <div>
                      <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        Summary
                      </div>
                      <p className="text-[10.5px] text-slate-600 line-clamp-3">{previewData.summary}</p>
                    </div>
                  )}

                  {previewData.skills?.length > 0 && (
                    <div>
                      <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        Skills
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {previewData.skills.slice(0, 10).map((s, idx) => (
                          <span
                            key={idx}
                            className={`px-1.5 py-0.5 rounded text-[9px] font-mono ${
                              style === 'minimal'
                                ? 'bg-slate-100 text-slate-700'
                                : 'bg-sky-50 text-sky-700 border border-sky-200/70'
                            }`}
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {previewData.tables?.length > 0 && (
                    <div>
                      <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        {previewData.tables[0].title}
                      </div>
                      <table className="w-full border-collapse text-[9px] border border-slate-200">
                        <thead>
                          <tr className="bg-slate-100">
                            {previewData.tables[0].columns.map((c, ci) => (
                              <th key={ci} className="border border-slate-200 px-1.5 py-1 text-left font-semibold">{c}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {previewData.tables[0].rows.slice(0, 3).map((r, ri) => (
                            <tr key={ri}>
                              {previewData.tables[0].columns.map((_, ci) => (
                                <td key={ci} className="border border-slate-200 px-1.5 py-0.5 text-slate-600">{r[ci] || ''}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    {previewData.experience?.[0] && (
                      <div>
                        <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                          Experience
                        </div>
                        <div className="font-semibold text-[10.5px] text-slate-800 truncate">{previewData.experience[0].role}</div>
                        <div className="text-[9.5px] text-slate-500 truncate">{previewData.experience[0].duration || previewData.experience[0].company}</div>
                      </div>
                    )}
                    {previewData.education?.[0] && (
                      <div>
                        <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                          Education
                        </div>
                        <div className="font-semibold text-[10.5px] text-slate-800 truncate">{previewData.education[0].degree}</div>
                        <div className="text-[9.5px] text-slate-500 truncate">{previewData.education[0].institute}</div>
                      </div>
                    )}
                  </div>

                  {previewData.projects?.length > 0 && (
                    <div>
                      <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        Key Projects
                      </div>
                      <div className="text-[10px] text-slate-600 truncate">
                        {previewData.projects.map((p) => p.title).filter(Boolean).join(' · ')}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
