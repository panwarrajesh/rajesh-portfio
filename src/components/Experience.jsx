import React from 'react'
import { Briefcase, CheckCircle2, SlidersHorizontal, FolderGit2 } from 'lucide-react'
import { SectionHeader } from './About.jsx'
import { trackSpotlight } from '../data/portfolioData.js'
import { Reveal } from './Reveal.jsx'
import EditableText from './EditableText.jsx'

export default function Experience({
  experience = [],
  editMode = false,
  onPatchExperience,
  onOpenEditData,
}) {
  return (
    <section
      id="experience"
      className="py-12 sm:py-16 border-t border-paper-200/60 dark:border-white/10 bg-paper-100/40 dark:bg-white/[0.015]"
    >
      <div className="dev-container space-y-8">
        <SectionHeader
          index="04"
          title="Experience Timeline"
          subtitle="Professional development journey, responsibilities, technologies, and projects — editable anytime."
          action={
            <button
              type="button"
              onClick={onOpenEditData}
              className="focus-ring self-start sm:self-auto inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-paper-200 dark:border-white/10 bg-white/80 dark:bg-white/5 font-mono text-[11px] text-ink-600 dark:text-ink-300 hover:border-violet-400/50 transition-colors"
            >
              <SlidersHorizontal size={12} className="text-violet-400" />
              <span>Edit Timeline</span>
            </button>
          }
        />

        <div className="relative pl-6 sm:pl-8 space-y-6">
          <div
            aria-hidden="true"
            className="absolute left-2 sm:left-3 top-2 bottom-2 w-0.5 pro-gradient-bg opacity-70"
          />

          {experience.map((item, idx) => (
            <Reveal key={item.id || idx} delay={idx * 80}>
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[22px] sm:-left-[26px] top-6 w-3.5 h-3.5 rounded-full pro-gradient-bg ring-4 ring-paper-50 dark:ring-[#050814] shadow-[0_0_14px_rgba(56,189,248,0.6)]"
                />

                <div
                  onMouseMove={trackSpotlight}
                  className="glass-card glass-card-hover spotlight-card p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-sky-400 font-mono text-xs">
                        <Briefcase size={13} />
                        <EditableText
                          editMode={editMode}
                          value={item.company}
                          onSave={(v) => onPatchExperience?.(idx, 'company', v)}
                        />
                      </div>
                      <h3 className="mt-1 font-display font-bold text-lg text-ink-900 dark:text-paper-50">
                        <EditableText
                          editMode={editMode}
                          value={item.title}
                          onSave={(v) => onPatchExperience?.(idx, 'title', v)}
                        />
                      </h3>
                    </div>

                    <span className="px-2.5 py-1 rounded-lg bg-sky-500/10 border border-sky-400/30 font-mono text-[11px] text-sky-600 dark:text-sky-300">
                      <EditableText
                        editMode={editMode}
                        value={item.period}
                        onSave={(v) => onPatchExperience?.(idx, 'period', v)}
                      />
                    </span>
                  </div>

                  <ul className="space-y-2">
                    {(item.responsibilities || []).map((resp, rIdx) => (
                      <li key={rIdx} className="flex items-start gap-2.5 text-sm text-ink-600 dark:text-ink-300">
                        <CheckCircle2 size={15} className="text-sky-400 shrink-0 mt-0.5" />
                        <span className="flex-1">
                          <EditableText
                            editMode={editMode}
                            multiline
                            value={resp}
                            onSave={(v) => {
                              const nextList = [...(item.responsibilities || [])]
                              nextList[rIdx] = v
                              onPatchExperience?.(idx, 'responsibilities', nextList)
                            }}
                          />
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-3 border-t border-paper-200/70 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {(item.technologies || []).map((tech) => (
                        <span
                          key={tech}
                          className="px-2.5 py-0.5 rounded-md bg-paper-100 dark:bg-white/5 border border-paper-200 dark:border-white/10 font-mono text-[11px] text-ink-600 dark:text-ink-200"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>

                    {item.projectsDeveloped?.length > 0 && (
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-violet-500 dark:text-violet-300">
                        <FolderGit2 size={13} />
                        <span>{item.projectsDeveloped.join(' · ')}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
