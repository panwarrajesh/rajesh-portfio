import React from 'react'
import { GraduationCap, Briefcase, Code2, Cpu, Compass, SlidersHorizontal } from 'lucide-react'
import { trackSpotlight } from '../data/portfolioData.js'
import { Reveal } from './Reveal.jsx'

export function SectionHeader({ index, title, subtitle, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div>
        <div className="flex items-center gap-2 font-mono text-xs text-sky-500 dark:text-sky-400">
          <span>{index}</span>
          <span className="h-px w-8 bg-gradient-to-r from-sky-400 to-violet-500" />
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

export default function About({ profile, projectCount, onOpenEditData }) {
  const stats = [
    { icon: Briefcase, label: 'Experience', value: profile.experienceYears },
    { icon: GraduationCap, label: 'Education', value: profile.education },
    { icon: Code2, label: 'Core Stack', value: 'React · Node · JS · Angular' },
    { icon: Cpu, label: 'Domain Focus', value: `${projectCount} Projects (HRMS / CRM / SFA)` },
  ]

  return (
    <section id="about" className="py-12 sm:py-16 border-t border-paper-200/60 dark:border-white/10">
      <div className="dev-container space-y-8">
        <SectionHeader
          index="01"
          title="About Me"
          subtitle="Developer journey, technical interests, and clean problem-solving mindset."
          action={
            <button
              type="button"
              onClick={onOpenEditData}
              className="focus-ring self-start sm:self-auto inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-paper-200 dark:border-white/10 bg-white/80 dark:bg-white/5 font-mono text-[11px] text-ink-600 dark:text-ink-300 hover:border-sky-400/50 transition-colors"
            >
              <SlidersHorizontal size={12} className="text-sky-400" />
              <span>Edit Info</span>
            </button>
          }
        />

        <Reveal>
          <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Narrative Cards */}
          <div className="lg:col-span-7 space-y-4">
            <div onMouseMove={trackSpotlight} className="glass-card glass-card-hover spotlight-card p-6 space-y-3">
              <p className="font-display font-semibold text-lg sm:text-xl text-ink-900 dark:text-paper-50 leading-snug">
                Hi, I&apos;m {profile.name} — a Full Stack Developer building clean, scalable
                web applications from UI components to relational databases.
              </p>
              <p className="text-sm text-ink-500 dark:text-ink-300 leading-relaxed">
                After completing my <strong className="text-ink-800 dark:text-paper-100 font-medium">{profile.education}</strong>,
                I focused on combining modern frontend frameworks like <strong className="text-ink-800 dark:text-paper-100 font-medium">React.js</strong> and{' '}
                <strong className="text-ink-800 dark:text-paper-100 font-medium">Angular</strong> with{' '}
                <strong className="text-ink-800 dark:text-paper-100 font-medium">Node.js</strong>, Express.js, MySQL, and Prisma ORM.
              </p>
              <p className="text-sm text-ink-500 dark:text-ink-300 leading-relaxed">
                Across roughly two years of practical development work, I have contributed to{' '}
                <strong className="text-ink-800 dark:text-paper-100 font-medium">HRMS, CRM, and SFA</strong> workflows
                alongside creative full-stack builds like Rajesh Video Studio, Rajesh AI, and LocalMart.
              </p>
            </div>

            <div onMouseMove={trackSpotlight} className="glass-card glass-card-hover spotlight-card p-5 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500/20 to-violet-500/20 border border-sky-400/30 flex items-center justify-center text-sky-400 shrink-0">
                <Compass size={17} />
              </div>
              <div>
                <h3 className="font-display font-semibold text-sm text-ink-900 dark:text-paper-50">
                  Problem-Solving Mindset &amp; Technical Interests
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-ink-500 dark:text-ink-300 leading-relaxed">
                  I enjoy breaking complex business logic into modular components, clean REST
                  endpoints, and intuitive interfaces — keeping code readable, responsive, and easy
                  for teams to extend.
                </p>
              </div>
            </div>
          </div>

          {/* Verified & Editable Fact Cards */}
          <div className="lg:col-span-5 grid sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
            {stats.map(({ icon: Icon, label, value }) => (
              <div
                key={label}
                onMouseMove={trackSpotlight}
                className="glass-card glass-card-hover spotlight-card p-4 flex items-center gap-3.5"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500/15 to-violet-500/15 border border-sky-400/25 flex items-center justify-center text-sky-400 shrink-0">
                  <Icon size={18} />
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-[10.5px] uppercase tracking-wider text-ink-400">{label}</div>
                  <div className="font-display font-semibold text-sm sm:text-base text-ink-900 dark:text-paper-50 truncate">
                    {value}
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
