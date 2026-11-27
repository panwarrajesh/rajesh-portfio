import React from 'react'
import {
  Layout,
  Server,
  Layers,
  Plug,
  Smartphone,
  AppWindow,
  Database,
} from 'lucide-react'
import { SectionHeader } from './About.jsx'
import { trackSpotlight } from '../data/portfolioData.js'
import { Reveal } from './Reveal.jsx'

const SERVICES = [
  {
    icon: Layout,
    title: 'Frontend Development',
    desc: 'Interactive, accessible user interfaces built with React.js, Angular, modern JavaScript, and Tailwind CSS.',
  },
  {
    icon: Server,
    title: 'Backend Development',
    desc: 'Clean, maintainable server-side architectures and business logic powered by Node.js and Express.js.',
  },
  {
    icon: Layers,
    title: 'Full Stack Development',
    desc: 'End-to-end web products connecting intuitive frontends with reliable APIs and relational databases.',
  },
  {
    icon: Plug,
    title: 'API Integration',
    desc: 'Structured REST API design, authentication flows, error handling, and seamless third-party integrations.',
  },
  {
    icon: Smartphone,
    title: 'Responsive Website Development',
    desc: 'Mobile-first layouts tuned for sharp rendering across smartphones, tablets, laptops, and wide monitors.',
  },
  {
    icon: AppWindow,
    title: 'Web Application Development',
    desc: 'Custom dashboards, HRMS, CRM, SFA tools, and data-rich single-page applications built for daily scale.',
  },
  {
    icon: Database,
    title: 'Database Integration',
    desc: 'Clean relational schema modeling, migrations, and type-safe queries with MySQL and Prisma ORM.',
  },
]

export default function Services() {
  return (
    <section id="services" className="py-12 sm:py-16 border-t border-paper-200/60 dark:border-white/10">
      <div className="dev-container space-y-8">
        <SectionHeader
          index="05"
          title="My Services"
          subtitle="End-to-end web engineering capabilities from responsive interfaces to database-backed APIs."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {SERVICES.map(({ icon: Icon, title, desc }, idx) => (
            <Reveal key={title} delay={idx * 55}>
              <div
                onMouseMove={trackSpotlight}
                className="group h-full glass-card glass-card-hover spotlight-card p-5 flex flex-col justify-between gap-4 hover:-translate-y-1"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500/20 via-violet-500/15 to-cyan-400/20 border border-sky-400/30 flex items-center justify-center text-sky-400 group-hover:scale-105 transition-transform">
                    <Icon size={19} />
                  </div>
                  <h3 className="font-display font-bold text-base text-ink-900 dark:text-paper-50">
                    {title}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-ink-500 dark:text-ink-300 leading-relaxed">
                    {desc}
                  </p>
                </div>
                <div className="h-0.5 w-10 rounded-full bg-gradient-to-r from-sky-400 to-violet-500 group-hover:w-full transition-all duration-300" />
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
