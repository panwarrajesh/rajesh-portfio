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
  Plus,
  Trash2,
} from 'lucide-react'
import { SectionHeader } from './About.jsx'
import { trackSpotlight } from '../data/portfolioData.js'
import { Reveal } from './Reveal.jsx'
import EditableText from './EditableText.jsx'

const BASE_CATEGORIES = [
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

export default function Skills({
  skills = [],
  editMode = false,
  onUpdateSkillLevel,
  onPatchSkill,
  onAddSkill,
  onDeleteSkill,
  onOpenEditData,
}) {
  const [editLevels, setEditLevels] = useState(false)
  const [activeCat, setActiveCat] = useState('All')
  const [newName, setNewName] = useState('')
  const [newCat, setNewCat] = useState('Frontend')
  const [newLevel, setNewLevel] = useState(85)

  const extraCategories = Array.from(
    new Set(skills.map((s) => s.category).filter((c) => c && !BASE_CATEGORIES.some((b) => b.key === c)))
  ).map((key) => ({ key, icon: Code2, accent: 'from-sky-400 to-violet-500' }))

  const allCategoryMeta = [...BASE_CATEGORIES, ...extraCategories]
  const categories = activeCat === 'All' ? allCategoryMeta : allCategoryMeta.filter((c) => c.key === activeCat)
  const isEditing = editLevels || editMode

  const submitNewSkill = (e) => {
    e.preventDefault()
    if (!newName.trim()) return
    onAddSkill?.({
      id: `skill-${Date.now()}`,
      name: newName.trim(),
      category: newCat.trim() || 'Frontend',
      level: Number(newLevel) || 80,
    })
    setNewName('')
  }

  return (
    <section
      id="skills"
      className="py-12 sm:py-16 border-t border-paper-200/60 dark:border-white/10 bg-paper-100/40 dark:bg-white/[0.015]"
    >
      <div className="dev-container space-y-8">
        <SectionHeader
          index="02"
          title="Skills & Technologies"
          subtitle="Interactive 3D skill ecosystem — levels, names aur categories sab live edit kar sakte hain."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1">
                {['All', ...allCategoryMeta.map((c) => c.key)].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCat(cat)}
                    className={`focus-ring px-2.5 h-8 rounded-lg font-mono text-[11px] transition-colors ${
                      activeCat === cat
                        ? 'pro-gradient-bg text-white font-semibold'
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
                <span>{editLevels ? 'Done Editing' : 'Edit Skills'}</span>
              </button>

              {onOpenEditData && (
                <button
                  type="button"
                  onClick={onOpenEditData}
                  className="focus-ring inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-paper-200 dark:border-white/10 bg-white/80 dark:bg-white/5 font-mono text-[11px] text-ink-600 dark:text-ink-300 hover:border-sky-400/50"
                >
                  <span>Studio</span>
                </button>
              )}
            </div>
          }
        />

        {isEditing && onAddSkill && (
          <form
            onSubmit={submitNewSkill}
            className="glass-card p-3.5 flex flex-wrap items-center gap-2.5 border border-sky-400/35"
          >
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New skill name (e.g. TypeScript)"
              className="focus-ring flex-1 min-w-[160px] h-8 px-3 rounded-lg border border-paper-200 dark:border-white/15 bg-white/90 dark:bg-[#050814] text-xs"
            />
            <input
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              placeholder="Category"
              className="focus-ring w-32 h-8 px-2.5 rounded-lg border border-paper-200 dark:border-white/15 bg-white/90 dark:bg-[#050814] text-xs"
            />
            <div className="flex items-center gap-2 font-mono text-xs">
              <input
                type="range"
                min={10}
                max={100}
                value={newLevel}
                onChange={(e) => setNewLevel(Number(e.target.value))}
                className="w-24 accent-sky-400"
              />
              <span className="text-sky-400 w-8">{newLevel}%</span>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 h-8 rounded-lg pro-gradient-bg text-white font-mono text-xs font-semibold"
            >
              <Plus size={13} /> Add Skill
            </button>
          </form>
        )}

        <div className="grid md:grid-cols-2 gap-5">
          {categories.map(({ key, icon: CatIcon, accent }, idx) => {
            const list = skills.filter((s) => s.category === key)
            if (list.length === 0) return null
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
                      const skillIdx = skills.findIndex((item) => item.id === sk.id)
                      const Icon = SKILL_ICON[sk.name] || Code2
                      return (
                        <div key={sk.id} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs font-mono">
                            <span className="inline-flex items-center gap-2 text-ink-800 dark:text-paper-100 font-medium">
                              <Icon size={13} className="text-sky-400" />
                              <EditableText
                                editMode={editMode}
                                value={sk.name}
                                onSave={(v) => skillIdx >= 0 && onPatchSkill?.(skillIdx, 'name', v)}
                              />
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-sky-500 dark:text-sky-400">{sk.level}%</span>
                              {isEditing && onDeleteSkill && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteSkill(sk.id)}
                                  aria-label={`Delete ${sk.name}`}
                                  className="text-rose-400 hover:text-rose-300"
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                          </div>

                          {isEditing ? (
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
