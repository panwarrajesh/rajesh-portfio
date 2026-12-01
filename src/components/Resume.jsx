import React, { useRef, useState } from 'react'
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
} from 'lucide-react'
import { SectionHeader } from './About.jsx'
import { trackSpotlight } from '../data/portfolioData.js'
import { Reveal } from './Reveal.jsx'

const FEATURES = [
  { icon: LayoutTemplate, text: '10 recruiter-ready templates (Modern, Corporate, Creative, Minimal & more)' },
  { icon: FileEdit, text: 'Edit every field live — skills, education, experience, projects, photo' },
  { icon: Sparkles, text: 'Import existing PDF / DOCX resumes and auto-parse sections' },
  { icon: Download, text: 'Instant 1-click A4 PDF download right from the portfolio' },
]

const STYLES = [
  { id: 'modern', label: 'Modern' },
  { id: 'corporate', label: 'Corporate' },
  { id: 'creative', label: 'Creative' },
  { id: 'minimal', label: 'Minimal' },
]

export default function Resume({ onOpen, onOpenBlank }) {
  const [style, setStyle] = useState('modern')
  const [downloading, setDownloading] = useState(false)
  const [imgErr, setImgErr] = useState(false)
  const sheetRef = useRef(null)

  const downloadQuickPdf = async () => {
    if (!sheetRef.current) return
    setDownloading(true)
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ])
      const canvas = await html2canvas(sheetRef.current, {
        scale: 2.5,
        backgroundColor: '#ffffff',
        useCORS: true,
        allowTaint: true,
        onclone: (_doc, el) => {
          el.style.width = '794px'
          el.style.maxWidth = '794px'
          el.style.minWidth = '794px'
          el.style.padding = '40px'
          el.style.borderRadius = '0'
        },
      })
      const imgData = canvas.toDataURL('image/png')
      const pageW = 210
      const pageH = (canvas.height * pageW) / canvas.width
      const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: [pageW, pageH] })
      pdf.addImage(imgData, 'PNG', 0, 0, pageW, pageH)
      pdf.save('Rajesh_Panwar_Resume.pdf')
    } catch (err) {
      console.error(err)
      onOpen?.()
    } finally {
      setDownloading(false)
    }
  }

  return (
    <section
      id="resume"
      className="py-12 sm:py-16 border-t border-paper-200/60 dark:border-white/10"
    >
      <div className="dev-container space-y-8">
        <SectionHeader
          index="06B"
          title="Pro Resume & PDF Export"
          subtitle="Preview live templates, download a crisp A4 PDF in one click, or customize every section in the full studio."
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
                Executive-grade resume builder with instant A4 PDF export.
              </h3>

              <p className="text-xs sm:text-sm text-ink-500 dark:text-ink-300 leading-relaxed">
                Preview styles below, download your PDF directly, or launch the full 10-template
                studio to import/edit every detail.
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
                          ? 'bg-gradient-to-r from-sky-500 to-violet-500 text-white font-semibold'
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
                  className="focus-ring inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-gradient-to-r from-sky-500 via-blue-600 to-violet-600 text-white text-xs sm:text-sm font-semibold shadow-[0_0_24px_rgba(56,189,248,0.3)] hover:opacity-95 disabled:opacity-60"
                >
                  {downloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                  <span>{downloading ? 'Generating PDF…' : 'Download Resume PDF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => (onOpenBlank ? onOpenBlank() : onOpen?.())}
                  className="focus-ring inline-flex items-center gap-1.5 px-4 h-10 rounded-xl border border-sky-400/40 bg-sky-500/10 text-xs sm:text-sm font-semibold text-sky-600 dark:text-sky-300 hover:bg-sky-500/20"
                >
                  <FilePlus2 size={14} />
                  <span>Create Your Own Resume</span>
                </button>

                <button
                  type="button"
                  onClick={onOpen}
                  className="focus-ring inline-flex items-center gap-1.5 px-4 h-10 rounded-xl border border-paper-200 dark:border-white/15 bg-white/80 dark:bg-white/5 text-xs sm:text-sm font-medium text-ink-800 dark:text-paper-50 hover:border-sky-400/60"
                >
                  <span>Full Studio (10 Templates)</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>

            {/* Right Live Formatted A4 Sheet */}
            <div className="lg:col-span-6 flex justify-center">
              <div
                ref={sheetRef}
                className="w-full max-w-[440px] rounded-xl bg-white text-[#1A1F2B] shadow-2xl border border-slate-200 overflow-hidden text-[11px] leading-relaxed"
              >
                {/* Dynamic Header by Style */}
                {style === 'corporate' ? (
                  <div className="bg-[#0B1024] text-white px-5 py-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-lg overflow-hidden bg-sky-500/20 border border-sky-400/40 shrink-0 flex items-center justify-center font-bold text-sky-300">
                        {!imgErr ? (
                          <img src="/images/profile.jpg" alt="Rajesh Panwar" className="w-full h-full object-cover" onError={() => setImgErr(true)} />
                        ) : 'RP'}
                      </div>
                      <div>
                        <div className="font-display font-bold text-base">RAJESH PANWAR</div>
                        <div className="text-[10px] text-sky-300 font-mono">Full Stack Developer · React · Node</div>
                      </div>
                    </div>
                    <div className="text-right text-[9.5px] text-slate-300 font-mono">
                      <div>panwarrajesh2003@gmail.com</div>
                      <div>India</div>
                    </div>
                  </div>
                ) : style === 'creative' ? (
                  <div className="bg-gradient-to-r from-sky-600 via-indigo-600 to-violet-600 text-white px-5 py-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-display font-bold text-base">Rajesh Panwar</div>
                      <div className="text-[10px] text-white/85">Full Stack Developer | React.js · Node.js</div>
                    </div>
                    <div className="text-right text-[9.5px] text-white/90 font-mono">
                      <div>panwarrajesh2003@gmail.com</div>
                      <div>BCA, Glocal Univ. 2024</div>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`px-5 pt-5 pb-3 border-b-2 ${
                      style === 'minimal' ? 'border-slate-300' : 'border-sky-500'
                    } flex items-start justify-between gap-3`}
                  >
                    <div>
                      <div className="font-display font-bold text-lg text-[#0F172A]">Rajesh Panwar</div>
                      <div className={`text-[11px] font-semibold ${style === 'minimal' ? 'text-slate-600' : 'text-sky-600'}`}>
                        Full Stack Developer | React.js · Node.js · JavaScript
                      </div>
                    </div>
                    <div className="text-right text-[9.5px] text-slate-500 space-y-0.5">
                      <div className="flex items-center justify-end gap-1"><Mail size={9} /> panwarrajesh2003@gmail.com</div>
                      <div className="flex items-center justify-end gap-1"><MapPin size={9} /> India</div>
                    </div>
                  </div>
                )}

                {/* Body Content */}
                <div className="p-5 space-y-3.5">
                  <div>
                    <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Summary
                    </div>
                    <p className="text-[10.5px] text-slate-600">
                      Full Stack Developer (BCA, Glocal University, 2024) with ~2 years of experience
                      building scalable web applications using React.js, Angular, Node.js, Express.js, MySQL, and Prisma ORM.
                    </p>
                  </div>

                  <div>
                    <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Technical Skills
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {['React.js', 'Angular', 'JavaScript', 'Node.js', 'Express.js', 'MySQL', 'Prisma ORM', 'Tailwind CSS'].map((s) => (
                        <span
                          key={s}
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

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        Experience
                      </div>
                      <div className="font-semibold text-[10.5px] text-slate-800">Full Stack Developer</div>
                      <div className="text-[9.5px] text-slate-500">~2 Years · HRMS, CRM &amp; SFA</div>
                    </div>
                    <div>
                      <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        Education
                      </div>
                      <div className="font-semibold text-[10.5px] text-slate-800">BCA</div>
                      <div className="text-[9.5px] text-slate-500">Glocal University · 2024</div>
                    </div>
                  </div>

                  <div>
                    <div className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Key Projects
                    </div>
                    <div className="text-[10px] text-slate-600">
                      Rajesh Video Studio · Rajesh AI · HRMS · CRM / SFA · LocalMart
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
