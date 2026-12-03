import React, { useState } from 'react'
import {
  Film,
  Bot,
  Users,
  BarChart3,
  ShoppingBag,
  ExternalLink,
  Github,
  SlidersHorizontal,
  X,
  CheckCircle2,
  Eye,
  Play,
  Pause,
  Sparkles,
  Plus,
} from 'lucide-react'
import { SectionHeader } from './About.jsx'
import { trackSpotlight } from '../data/portfolioData.js'
import { Reveal } from './Reveal.jsx'
import EditableText from './EditableText.jsx'

const PROJECT_ICON = {
  'video-studio': Film,
  'rajesh-ai': Bot,
  hrms: Users,
  'crm-sfa': BarChart3,
  localmart: ShoppingBag,
}

function ProjectVisual({ project }) {
  const [playing, setPlaying] = useState(true)
  const [stageIdx, setStageIdx] = useState(1)
  const [cartCount, setCartCount] = useState(2)

  if (project.screenshotUrl) {
    return (
      <div className="h-44 w-full overflow-hidden border-b border-paper-200/70 dark:border-white/10 bg-[#050814]">
        <img
          src={project.screenshotUrl}
          alt={`${project.title} screenshot`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
      </div>
    )
  }

  // 1. Rajesh Video Studio — NLE Timeline UI
  if (project.id === 'video-studio') {
    const bars = [35, 70, 50, 90, 42, 85, 60, 75, 48, 92, 65, 40]
    return (
      <div className="h-44 w-full border-b border-slate-200/80 dark:border-white/10 bg-gradient-to-br from-slate-100 via-white to-sky-50/70 dark:from-[#070B1A] dark:via-[#070B1A] dark:to-[#070B1A] p-3.5 flex flex-col justify-between">
        <div className="flex items-center justify-between font-mono text-[10px] text-sky-600 dark:text-sky-300">
          <span className="inline-flex items-center gap-1.5">
            <Film size={12} /> Timeline Studio
          </span>
          <span className="px-1.5 py-0.5 rounded bg-sky-500/15 dark:bg-sky-500/20 text-sky-600 dark:text-sky-300">1080p · 60fps</span>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-black/40 p-2.5 space-y-2 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label="Toggle studio preview"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded pro-gradient-bg text-white font-mono text-[9.5px]"
            >
              {playing ? <Pause size={10} /> : <Play size={10} />}
              {playing ? '00:14' : 'Paused'}
            </button>
            <span className="font-mono text-[9px] text-slate-500 dark:text-slate-400">Filter: Neon Boost</span>
          </div>
          <div className="h-2 w-full rounded bg-slate-200 dark:bg-white/10 overflow-hidden">
            <div className={`h-full pro-gradient-bg ${playing ? 'w-2/3 animate-pulse' : 'w-1/2'}`} />
          </div>
          <div className="flex items-end gap-1 h-7">
            {bars.map((h, i) => (
              <span
                key={i}
                className="flex-1 rounded-t bg-violet-500/45 dark:bg-violet-400/50"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>
      </div>
    )
  }

  // 2. Rajesh AI — Neural Assistant Preview
  if (project.id === 'rajesh-ai') {
    return (
      <div className="h-44 w-full border-b border-slate-200/80 dark:border-white/10 bg-gradient-to-br from-violet-50 via-white to-sky-50/70 dark:from-[#070B1A] dark:via-[#070B1A] dark:to-[#070B1A] p-3.5 flex flex-col justify-between">
        <div className="flex items-center justify-between font-mono text-[10px] text-violet-600 dark:text-violet-300">
          <span className="inline-flex items-center gap-1.5">
            <Bot size={12} /> Rajesh AI Core
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-cyan-300">
            <Sparkles size={10} /> Online
          </span>
        </div>

        <div className="space-y-2 font-mono text-[10px]">
          <div className="ml-auto max-w-[82%] rounded-lg bg-sky-500/15 dark:bg-sky-500/20 border border-sky-400/35 px-2.5 py-1.5 text-slate-800 dark:text-sky-100">
            Generate Node + Prisma REST route
          </div>
          <div className="mr-auto max-w-[88%] rounded-lg bg-violet-500/15 dark:bg-violet-500/20 border border-violet-400/35 px-2.5 py-1.5 text-slate-800 dark:text-violet-100">
            ✓ Ready: router.get(&apos;/api/items&apos;, ...)
          </div>
        </div>
      </div>
    )
  }

  // 3. HRMS — Attendance & Directory Grid
  if (project.id === 'hrms') {
    return (
      <div className="h-44 w-full border-b border-slate-200/80 dark:border-white/10 bg-gradient-to-br from-cyan-50/70 via-white to-slate-100 dark:from-[#070B1A] dark:via-[#070B1A] dark:to-[#070B1A] p-3.5 flex flex-col justify-between">
        <div className="flex items-center justify-between font-mono text-[10px] text-sky-600 dark:text-cyan-300">
          <span className="inline-flex items-center gap-1.5">
            <Users size={12} /> HRMS Console
          </span>
          <span className="text-slate-500 dark:text-slate-400">Attendance &amp; Leave</span>
        </div>

        <div className="space-y-1.5 font-mono text-[10px]">
          {[
            { dept: 'Engineering', stat: 'Active', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
            { dept: 'Operations', stat: 'Synced', cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' },
            { dept: 'Leave Queue', stat: 'Review', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
          ].map((row) => (
            <div
              key={row.dept}
              className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-white/90 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-slate-800 dark:text-slate-200"
            >
              <span>{row.dept}</span>
              <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${row.cls}`}>{row.stat}</span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // 4. CRM / SFA — Interactive Sales Pipeline
  if (project.id === 'crm-sfa') {
    const stages = ['Leads', 'Qualified', 'Proposal', 'Won']
    return (
      <div className="h-44 w-full border-b border-slate-200/80 dark:border-white/10 bg-gradient-to-br from-blue-50/70 via-white to-violet-50/60 dark:from-[#070B1A] dark:via-[#070B1A] dark:to-[#070B1A] p-3.5 flex flex-col justify-between">
        <div className="flex items-center justify-between font-mono text-[10px] text-sky-600 dark:text-sky-300">
          <span className="inline-flex items-center gap-1.5">
            <BarChart3 size={12} /> CRM / SFA Funnel
          </span>
          <span className="text-violet-600 dark:text-violet-300">Stage: {stages[stageIdx]}</span>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {stages.map((s, idx) => (
            <button
              key={s}
              type="button"
              onClick={() => setStageIdx(idx)}
              className={`rounded-lg border p-2 text-center font-mono text-[9.5px] transition-colors ${
                stageIdx === idx
                  ? 'border-sky-500 bg-sky-500/15 dark:bg-sky-500/20 text-slate-900 dark:text-white font-semibold'
                  : 'border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 text-slate-500 dark:text-slate-400 hover:border-sky-400/50'
              }`}
            >
              <div className="truncate">{s}</div>
              <div className="mt-2 h-1.5 w-full rounded pro-gradient-bg opacity-85" />
            </button>
          ))}
        </div>
      </div>
    )
  }

  // 5. LocalMart — Interactive Marketplace Preview
  if (project.id === 'localmart') {
    const Icon = PROJECT_ICON[project.id] || ShoppingBag
    return (
      <div className="h-44 w-full border-b border-slate-200/80 dark:border-white/10 bg-gradient-to-br from-emerald-50/70 via-white to-cyan-50/60 dark:from-[#070B1A] dark:via-[#070B1A] dark:to-[#070B1A] p-3.5 flex flex-col justify-between">
        <div className="flex items-center justify-between font-mono text-[10px] text-sky-600 dark:text-cyan-300">
          <span className="inline-flex items-center gap-1.5">
            <Icon size={12} /> LocalMart Store
          </span>
          <span className="px-2 py-0.5 rounded bg-violet-500/15 dark:bg-violet-500/20 text-violet-700 dark:text-violet-200">
            Cart: {cartCount}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {['Fresh Produce', 'Local Electronics'].map((item) => (
            <div key={item} className="rounded-lg border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-white/5 p-2 flex flex-col justify-between gap-2">
              <div className="font-mono text-[9.5px] text-slate-800 dark:text-slate-200 truncate">{item}</div>
              <button
                type="button"
                onClick={() => setCartCount((c) => c + 1)}
                className="inline-flex items-center justify-center gap-1 py-1 rounded bg-sky-500/15 dark:bg-sky-500/20 border border-sky-400/35 font-mono text-[9px] text-sky-700 dark:text-sky-300 hover:bg-sky-500/25"
              >
                <Plus size={10} /> Add
              </button>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="h-44 w-full border-b border-slate-200/80 dark:border-white/10 bg-gradient-to-br from-slate-100 via-white to-sky-50/70 dark:from-[#070B1A] dark:via-[#070B1A] dark:to-[#070B1A] p-4 flex flex-col justify-between">
      <div className="flex items-center justify-between font-mono text-[10px] text-sky-600 dark:text-sky-300">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles size={12} /> {project.category || 'Project'}
        </span>
        <span className="px-2 py-0.5 rounded bg-sky-500/15 dark:bg-sky-500/20 text-sky-700 dark:text-sky-200">Custom Build</span>
      </div>
      <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-white/5 p-3">
        <div className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">{project.title}</div>
        <div className="mt-1 font-mono text-[10px] text-slate-500 dark:text-slate-400 truncate">
          {(project.technologies || []).join(' · ')}
        </div>
      </div>
    </div>
  )
}

export default function Projects({ projects = [], editMode = false, onPatchProject, onOpenEditData }) {
  const [filter, setFilter] = useState('All')
  const [selected, setSelected] = useState(null)

  const categories = ['All', ...Array.from(new Set(projects.map((p) => p.category).filter(Boolean)))]
  const visible = filter === 'All' ? projects : projects.filter((p) => p.category === filter)

  return (
    <section id="projects" className="py-12 sm:py-16 border-t border-paper-200/60 dark:border-white/10">
      <div className="dev-container space-y-8">
        <SectionHeader
          index="03"
          title="Projects Showcase"
          subtitle="Interactive previews of core applications — add, edit, or upload screenshots anytime via Edit Projects."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilter(cat)}
                    className={`focus-ring px-2.5 h-8 rounded-lg font-mono text-[11px] transition-colors ${
                      filter === cat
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
                onClick={onOpenEditData}
                className="focus-ring inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-paper-200 dark:border-white/10 bg-white/80 dark:bg-white/5 font-mono text-[11px] text-ink-600 dark:text-ink-300 hover:border-sky-400/50"
              >
                <SlidersHorizontal size={12} className="text-sky-400" />
                <span>Edit Projects</span>
              </button>
            </div>
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visible.map((project, idx) => {
            const realIdx = projects.findIndex((p) => p.id === project.id)
            return (
              <Reveal key={project.id || idx} delay={idx * 70}>
                <article
                  onMouseMove={trackSpotlight}
                  className="group h-full glass-card glass-card-hover spotlight-card overflow-hidden flex flex-col hover:-translate-y-1"
                >
                  <ProjectVisual project={project} />

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-sky-400 mb-1">
                        <EditableText
                          editMode={editMode}
                          value={project.category}
                          onSave={(v) => realIdx >= 0 && onPatchProject?.(realIdx, 'category', v)}
                        />
                      </div>
                      <h3 className="font-display font-bold text-lg text-ink-900 dark:text-paper-50 group-hover:text-sky-400 transition-colors">
                        <EditableText
                          editMode={editMode}
                          value={project.title}
                          onSave={(v) => realIdx >= 0 && onPatchProject?.(realIdx, 'title', v)}
                        />
                      </h3>
                      <p className="mt-2 text-xs sm:text-sm text-ink-500 dark:text-ink-300 leading-relaxed">
                        <EditableText
                          editMode={editMode}
                          multiline
                          value={project.description}
                          onSave={(v) => realIdx >= 0 && onPatchProject?.(realIdx, 'description', v)}
                        />
                      </p>
                    </div>

                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-1.5">
                      {project.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="px-2 py-0.5 rounded-md bg-paper-100 dark:bg-white/5 border border-paper-200 dark:border-white/10 font-mono text-[10.5px] text-ink-600 dark:text-ink-300"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-paper-200/70 dark:border-white/10 flex flex-wrap items-center gap-2">
                      {project.liveUrl ? (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="focus-ring inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-gradient-to-r from-sky-500 to-violet-500 text-white text-xs font-semibold"
                        >
                          <ExternalLink size={12} />
                          <span>Live Preview</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelected(project)}
                          className="focus-ring inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-gradient-to-r from-sky-500/15 to-violet-500/15 border border-sky-400/35 text-sky-600 dark:text-sky-300 text-xs font-medium hover:border-sky-400"
                        >
                          <Eye size={12} />
                          <span>Inspect App</span>
                        </button>
                      )}

                      {project.repoUrl ? (
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="focus-ring inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-paper-200 dark:border-white/15 text-xs font-mono text-ink-700 dark:text-ink-200 hover:border-sky-400/50"
                        >
                          <Github size={12} />
                          <span>GitHub</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={onOpenEditData}
                          className="focus-ring inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-paper-200 dark:border-white/15 text-xs font-mono text-ink-600 dark:text-ink-300 hover:border-violet-400/50"
                        >
                          <Github size={12} />
                          <span>Add Repo URL</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            </Reveal>
          )
        })}
        </div>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setSelected(null)}
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-white/15 bg-white dark:bg-[#0B1024] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-paper-200 dark:border-white/10 flex items-center justify-between">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-sky-400">{selected.category}</span>
                <h3 className="font-display font-bold text-lg text-ink-900 dark:text-paper-50">{selected.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close modal"
                className="focus-ring p-1.5 rounded-lg text-ink-400 hover:text-ink-900 dark:hover:text-paper-50"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-sm text-ink-600 dark:text-ink-200 leading-relaxed">{selected.description}</p>

              <div className="space-y-2">
                <h4 className="font-mono text-xs uppercase text-ink-400">Project Highlights</h4>
                {selected.highlights?.map((h) => (
                  <div key={h} className="flex items-start gap-2 text-xs sm:text-sm text-ink-700 dark:text-ink-200">
                    <CheckCircle2 size={15} className="text-sky-400 shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs font-mono text-amber-700 dark:text-amber-300">
                Live demo / repository URL is not set yet. Click &ldquo;Configure Links&rdquo; to add your actual deployment or GitHub URL.
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelected(null)
                    onOpenEditData?.()
                  }}
                  className="px-4 h-9 rounded-xl bg-gradient-to-r from-sky-500 to-violet-500 text-white text-xs font-semibold"
                >
                  Configure Links
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
