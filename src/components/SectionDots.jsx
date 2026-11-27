import React from 'react'

const DOTS = [
  { id: 'top', label: 'Hero' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'services', label: 'Services' },
  { id: 'playground', label: 'Playground' },
  { id: 'contact', label: 'Contact' },
]

export default function SectionDots({ activeSection }) {
  return (
    <nav
      aria-label="Section quick navigation"
      className="hidden 2xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-40 flex-col items-end gap-2.5"
    >
      {DOTS.map((d) => {
        const active = activeSection === d.id
        return (
          <a
            key={d.id}
            href={`#${d.id}`}
            aria-label={`Jump to ${d.label}`}
            className="group flex items-center gap-2 focus-ring rounded-full px-1 py-0.5"
          >
            <span
              className={`font-mono text-[10px] transition-all ${
                active
                  ? 'opacity-100 text-sky-400 translate-x-0'
                  : 'opacity-0 group-hover:opacity-100 text-ink-400 translate-x-1 group-hover:translate-x-0'
              }`}
            >
              {d.label}
            </span>
            <span
              className={`block rounded-full transition-all duration-300 ${
                active
                  ? 'w-2.5 h-6 bg-gradient-to-b from-sky-400 to-violet-500 shadow-[0_0_12px_rgba(56,189,248,0.8)]'
                  : 'w-2 h-2 bg-ink-300/60 dark:bg-white/20 group-hover:bg-sky-400'
              }`}
            />
          </a>
        )
      })}
    </nav>
  )
}
