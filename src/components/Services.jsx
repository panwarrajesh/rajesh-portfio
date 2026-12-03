import React from 'react'
import {
  Layout,
  Server,
  Layers,
  Plug,
  Smartphone,
  AppWindow,
  Database,
  Bot,
  Sparkles,
  ShieldCheck,
  Code2,
  Globe2,
  SlidersHorizontal,
} from 'lucide-react'
import { SectionHeader } from './About.jsx'
import { trackSpotlight } from '../data/portfolioData.js'
import { Reveal } from './Reveal.jsx'
import EditableText from './EditableText.jsx'

const ICON_MAP = {
  Layout,
  Server,
  Layers,
  Plug,
  Smartphone,
  AppWindow,
  Database,
  Bot,
  Sparkles,
  ShieldCheck,
  Code2,
  Globe2,
}

export default function Services({
  services = [],
  editMode = false,
  onPatchService,
  onOpenEditData,
}) {
  return (
    <section id="services" className="py-12 sm:py-16 border-t border-paper-200/60 dark:border-white/10">
      <div className="dev-container space-y-8">
        <SectionHeader
          index="05"
          title="My Services"
          subtitle="End-to-end web engineering capabilities from responsive interfaces to database-backed APIs."
          action={
            <button
              type="button"
              onClick={onOpenEditData}
              className="focus-ring self-start sm:self-auto inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-paper-200 dark:border-white/10 bg-white/80 dark:bg-white/5 font-mono text-[11px] text-ink-600 dark:text-ink-300 hover:border-sky-400/50 transition-colors"
            >
              <SlidersHorizontal size={12} className="text-sky-400" />
              <span>Edit Services</span>
            </button>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {services.map((srv, idx) => {
            const Icon = ICON_MAP[srv.icon] || Layout
            return (
              <Reveal key={srv.id || srv.title || idx} delay={idx * 55}>
                <div
                  onMouseMove={trackSpotlight}
                  className="group h-full glass-card glass-card-hover spotlight-card p-5 flex flex-col justify-between gap-4 hover:-translate-y-1"
                >
                  <div className="space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500/20 via-violet-500/15 to-cyan-400/20 border border-sky-400/30 flex items-center justify-center text-sky-400 group-hover:scale-105 transition-transform">
                      <Icon size={19} />
                    </div>
                    <h3 className="font-display font-bold text-base text-ink-900 dark:text-paper-50">
                      <EditableText
                        editMode={editMode}
                        value={srv.title}
                        onSave={(v) => onPatchService?.(idx, 'title', v)}
                      />
                    </h3>
                    <p className="text-xs sm:text-[13px] text-ink-500 dark:text-ink-300 leading-relaxed">
                      <EditableText
                        editMode={editMode}
                        multiline
                        value={srv.desc}
                        onSave={(v) => onPatchService?.(idx, 'desc', v)}
                      />
                    </p>
                  </div>
                  <div className="h-0.5 w-10 rounded-full pro-gradient-bg group-hover:w-full transition-all duration-300" />
                </div>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
