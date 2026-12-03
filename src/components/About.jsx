import React from 'react'
import { GraduationCap, Briefcase, Code2, Cpu, Compass, SlidersHorizontal } from 'lucide-react'
import { trackSpotlight } from '../data/portfolioData.js'
import { Reveal } from './Reveal.jsx'
import EditableText from './EditableText.jsx'

export function SectionHeader({ index, title, subtitle, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div>
        <div className="flex items-center gap-2 font-mono text-xs text-sky-500 dark:text-sky-400">
          <span>{index}</span>
          <span className="h-px w-8 pro-gradient-bg" />
          <span className="uppercase tracking-wider text-ink-400">Section</span>
        </div>
        <h2 className="mt-1 font-display font-bold text-2xl sm:text-3xl text-ink-900 dark:text-paper-50 tracking-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1.5 text-sm text-ink-500 dark:text-ink-300 max-w-2xl">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  )
}

export default function About({
  profile,
  about = {},
  projectCount,
  editMode = false,
  onPatchProfile,
  onPatchAbout,
  onOpenEditData,
}) {
  const stats = [
    {
      icon: Briefcase,
      label: 'Experience',
      value: profile.experienceYears,
      onSave: (v) => onPatchProfile?.('experienceYears', v),
    },
    {
      icon: GraduationCap,
      label: 'Education',
      value: profile.education,
      onSave: (v) => onPatchProfile?.('education', v),
    },
    {
      icon: Code2,
      label: 'Core Stack',
      value: about.coreStackSummary || 'React · Node · JS · Angular',
      onSave: (v) => onPatchAbout?.('coreStackSummary', v),
    },
    {
      icon: Cpu,
      label: 'Domain Focus',
      value: about.domainFocusSummary || `${projectCount} Projects (HRMS / CRM / SFA)`,
      onSave: (v) => onPatchAbout?.('domainFocusSummary', v),
    },
  ]

  return (
    <section id="about" className="py-12 sm:py-16 border-t border-paper-200/60 dark:border-white/10">
      <div className="dev-container space-y-8">
        <SectionHeader
          index="01"
          title={
            <EditableText
              editMode={editMode}
              value={about.sectionTitle || 'About Me'}
              onSave={(v) => onPatchAbout?.('sectionTitle', v)}
            />
          }
          subtitle={
            <EditableText
              editMode={editMode}
              value={about.sectionSubtitle || 'Developer journey, technical interests, and clean problem-solving mindset.'}
              onSave={(v) => onPatchAbout?.('sectionSubtitle', v)}
            />
          }
          action={
            <button
              type="button"
              onClick={onOpenEditData}
              className="focus-ring self-start sm:self-auto inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-paper-200 dark:border-white/10 bg-white/80 dark:bg-white/5 font-mono text-[11px] text-ink-600 dark:text-ink-300 hover:border-sky-400/50 transition-colors"
            >
              <SlidersHorizontal size={12} className="text-sky-400" />
              <span>Edit About</span>
            </button>
          }
        />

        <Reveal>
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Narrative Cards */}
            <div className="lg:col-span-7 space-y-4">
              <div onMouseMove={trackSpotlight} className="glass-card glass-card-hover spotlight-card p-6 space-y-3">
                <p className="font-display font-semibold text-lg sm:text-xl text-ink-900 dark:text-paper-50 leading-snug">
                  <EditableText
                    editMode={editMode}
                    multiline
                    value={
                      about.introHeading ||
                      `Hi, I'm ${profile.name} — a Full Stack Developer building clean, scalable web applications from UI components to relational databases.`
                    }
                    onSave={(v) => onPatchAbout?.('introHeading', v)}
                  />
                </p>
                <p className="text-sm text-ink-500 dark:text-ink-300 leading-relaxed">
                  <EditableText
                    editMode={editMode}
                    multiline
                    value={
                      about.storyParagraph1 ||
                      `After completing my ${profile.education}, I focused on combining modern frontend frameworks like React.js and Angular with Node.js, Express.js, MySQL, and Prisma ORM.`
                    }
                    onSave={(v) => onPatchAbout?.('storyParagraph1', v)}
                  />
                </p>
                <p className="text-sm text-ink-500 dark:text-ink-300 leading-relaxed">
                  <EditableText
                    editMode={editMode}
                    multiline
                    value={
                      about.storyParagraph2 ||
                      'Across roughly two years of practical development work, I have contributed to HRMS, CRM, and SFA workflows alongside creative full-stack builds like Rajesh Video Studio, Rajesh AI, and LocalMart.'
                    }
                    onSave={(v) => onPatchAbout?.('storyParagraph2', v)}
                  />
                </p>
              </div>

              <div onMouseMove={trackSpotlight} className="glass-card glass-card-hover spotlight-card p-5 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500/20 to-violet-500/20 border border-sky-400/30 flex items-center justify-center text-sky-400 shrink-0">
                  <Compass size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-semibold text-sm text-ink-900 dark:text-paper-50">
                    <EditableText
                      editMode={editMode}
                      value={about.mindsetTitle || 'Problem-Solving Mindset & Technical Interests'}
                      onSave={(v) => onPatchAbout?.('mindsetTitle', v)}
                    />
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-ink-500 dark:text-ink-300 leading-relaxed">
                    <EditableText
                      editMode={editMode}
                      multiline
                      value={
                        about.mindsetBody ||
                        'I enjoy breaking complex business logic into modular components, clean REST endpoints, and intuitive interfaces — keeping code readable, responsive, and easy for teams to extend.'
                      }
                      onSave={(v) => onPatchAbout?.('mindsetBody', v)}
                    />
                  </p>
                </div>
              </div>
            </div>

            {/* Verified & Editable Fact Cards */}
            <div className="lg:col-span-5 grid sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
              {stats.map(({ icon: Icon, label, value, onSave }) => (
                <div
                  key={label}
                  onMouseMove={trackSpotlight}
                  className="glass-card glass-card-hover spotlight-card p-4 flex items-center gap-3.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500/15 to-violet-500/15 border border-sky-400/25 flex items-center justify-center text-sky-400 shrink-0">
                    <Icon size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-[10.5px] uppercase tracking-wider text-ink-400">{label}</div>
                    <div className="font-display font-semibold text-sm sm:text-base text-ink-900 dark:text-paper-50 truncate">
                      <EditableText editMode={editMode} value={value} onSave={onSave} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
