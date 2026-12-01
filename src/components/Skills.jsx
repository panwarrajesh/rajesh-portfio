import React, { useState } from 'react'
import {
  LayoutTemplate,
  ServerCog,
  Database,
  Wrench,
  GitBranch,
  Terminal,
  Send,
  Code2,
  SlidersHorizontal,
  Check,
} from 'lucide-react'
import { SectionHeader } from './About.jsx'
import { trackSpotlight } from '../data/portfolioData.js'
import { Reveal } from './Reveal.jsx'

const CATEGORY_META = [
  { key: 'Frontend', icon: LayoutTemplate, accent: 'from-sky-400 to-cyan-300' },
  { key: 'Backend', icon: ServerCog, accent: 'from-violet-400 to-indigo-400' },
  { key: 'Database', icon: Database, accent: 'from-cyan-400 to-blue-500' },
  { key: 'Tools', icon: Wrench, accent: 'from-blue-400 to-violet-400' },
]

const SKILL_ICON = {
  Git: GitBranch,
  GitHub: GitBranch,
  'VS Code': Terminal,
  Postman: Send,
}

function TiltCard({ children, className = '' }) {
  const onMove = (e) => {
    trackSpotlight(e)
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    e.currentTarget.style.transform = `perspective(900px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg)`
  }
  const onLeave = (e) => {
    e.currentTarget.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)'
  }

  return (
    <div
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={`transition-transform duration-200 will-change-transform ${className}`}
    >
      {children}
    </div>
  )
}

export default function Skills({ skills, onUpdateSkillLevel }) {
  const [editLevels, setEditLevels] = useState(false)
  const [activeCat, setActiveCat] = useState('All')

  const categories = activeCat === 'All' ? CATEGORY_META : CATEGORY_META.filter((c) => c.key === activeCat)

  return (
    <section
      id="skills"
      className="py-12 sm:py-16 border-t border-paper-200/60 dark:border-white/10 bg-paper-100/40 dark:bg-white/[0.015]"
    >
      <div className="dev-container space-y-8">
        <SectionHeader
          index="02"
          title="Skills & Technologies"
          subtitle="Interactive 3D skill ecosystem — toggle Edit Levels anytime to adjust proficiency."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1">
                {['All', ...CATEGORY_META.map((c) => c.key)].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCat(cat)}
                    className={`focus-ring px-2.5 h-8 rounded-lg font-mono text-[11px] transition-colors ${
                      activeCat === cat
                        ? 'bg-gradient-to-r from-sky-500 to-violet-500 text-white font-semibold'
                        : 'border border-paper-200 dark:border-white/10 bg-white/80 dark:bg-white/5 text-ink-600 dark:text-ink-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setEditLevels((v) => !v)}
                className={`focus-ring inline-flex items-center gap-1.5 px-3 h-8 rounded-lg font-mono text-[11px] border transition-colors ${
                  editLevels
                    ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                    : 'border-paper-200 dark:border-white/10 bg-white/80 dark:bg-white/5 text-ink-600 dark:text-ink-300'
                }`}
              >
                {editLevels ? <Check size={12} /> : <SlidersHorizontal size={12} />}
                <span>{editLevels ? 'Done Editing' : 'Edit Levels'}</span>
              </button>
            </div>
          }
        />

        <div className="grid md:grid-cols-2 gap-5">
          {categories.map(({ key, icon: CatIcon, accent }, idx) => {
            const list = skills.filter((s) => s.category === key)
            return (
              <Reveal key={key} delay={idx * 65}>
                <TiltCard className="h-full glass-card glass-card-hover spotlight-card p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500/20 to-violet-500/20 border border-sky-400/30 flex items-center justify-center text-sky-400">
                      <CatIcon size={19} />
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-base sm:text-lg text-ink-900 dark:text-paper-50">
                        {key}
                      </h3>
                      <p className="font-mono text-[11px] text-ink-400">{list.length} Technologies</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3.5">
                  {list.map((sk) => {
                    const Icon = SKILL_ICON[sk.name] || Code2
                    return (
                      <div key={sk.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs font-mono">
                          <span className="inline-flex items-center gap-2 text-ink-800 dark:text-paper-100 font-medium">
                            <Icon size={13} className="text-sky-400" />
                            <span>{sk.name}</span>
                          </span>
                          <span className="text-sky-500 dark:text-sky-400">{sk.level}%</span>
                        </div>

                        {editLevels ? (
                          <input
                            type="range"
                            min={10}
                            max={100}
                            value={sk.level}
                            aria-label={`${sk.name} proficiency`}
                            onChange={(e) => onUpdateSkillLevel(sk.id, Number(e.target.value))}
                            className="w-full accent-sky-400 cursor-pointer"
                          />
                        ) : (
                          <div className="h-2 w-full rounded-full bg-paper-200 dark:bg-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full bg-gradient-to-r ${accent} transition-all duration-500`}
                              style={{ width: `${sk.level}%` }}
                            />
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </TiltCard>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
