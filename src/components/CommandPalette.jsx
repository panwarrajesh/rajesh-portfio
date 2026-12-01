import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Search,
  X,
  ArrowRight,
  Sun,
  Moon,
  FileText,
  FileEdit,
  Copy,
  Check,
  Terminal,
  Gamepad2,
  SlidersHorizontal,
} from 'lucide-react'

export default function CommandPalette({ theme, toggleTheme, onOpenResume, onOpenGames, onOpenEditData, email }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [copied, setCopied] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((prev) => !prev)
      } else if (e.key === 'Escape') {
        setOpen(false)
      }
    }
    const onCustomOpen = () => setOpen(true)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('open-command-palette', onCustomOpen)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('open-command-palette', onCustomOpen)
    }
  }, [])

  useEffect(() => {
    if (open) {
      setQuery('')
      setTimeout(() => inputRef.current?.focus(), 20)
    }
  }, [open])

  const targetEmail = email || 'panwarrajesh2003@gmail.com'

  const actions = useMemo(
    () => [
      { id: 'top', label: 'Go to Hero', hint: '#top', icon: Terminal, run: () => document.getElementById('top')?.scrollIntoView({ behavior: 'smooth' }) },
      { id: 'about', label: 'Go to About Me', hint: '01', icon: ArrowRight, run: () => document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' }) },
      { id: 'skills', label: 'Go to Skills & Technologies', hint: '02', icon: ArrowRight, run: () => document.getElementById('skills')?.scrollIntoView({ behavior: 'smooth' }) },
      { id: 'projects', label: 'Go to Projects Showcase', hint: '03', icon: ArrowRight, run: () => document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' }) },
      { id: 'experience', label: 'Go to Experience Timeline', hint: '04', icon: ArrowRight, run: () => document.getElementById('experience')?.scrollIntoView({ behavior: 'smooth' }) },
      { id: 'services', label: 'Go to My Services', hint: '05', icon: ArrowRight, run: () => document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' }) },
      { id: 'playground', label: 'Go to Interactive Playground', hint: '06', icon: ArrowRight, run: () => document.getElementById('playground')?.scrollIntoView({ behavior: 'smooth' }) },
      { id: 'contact', label: 'Go to Contact', hint: '07', icon: ArrowRight, run: () => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' }) },
      { id: 'resume-builder', label: 'Open Resume PDF Builder', hint: 'modal', icon: FileText, run: () => onOpenResume?.() },
      { id: 'resume-editor', label: 'Open Quick Resume Editor', hint: 'modal', icon: FileEdit, run: () => window.dispatchEvent(new CustomEvent('open-resume-editor')) },
      { id: 'edit-data', label: 'Verify / Edit Portfolio Details & Links', hint: 'editor', icon: SlidersHorizontal, run: () => onOpenEditData?.() },
      { id: 'games', label: '🎮 PLAY GAMES — Launch RAJESH ARCADE (50 Games)', hint: 'arcade', icon: Gamepad2, run: () => onOpenGames?.() },
      { id: 'theme', label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`, hint: 'theme', icon: theme === 'dark' ? Sun : Moon, run: () => toggleTheme?.() },
      {
        id: 'copy-email',
        label: copied ? `Copied: ${targetEmail}` : `Copy Email (${targetEmail})`,
        hint: 'clipboard',
        icon: copied ? Check : Copy,
        keepOpen: true,
        run: async () => {
          try {
            await navigator.clipboard.writeText(targetEmail)
            setCopied(true)
            setTimeout(() => setCopied(false), 1800)
          } catch {}
        },
      },
    ],
    [theme, toggleTheme, onOpenResume, onOpenGames, onOpenEditData, targetEmail, copied]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return actions
    return actions.filter((a) => a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q))
  }, [actions, query])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[140] flex items-start justify-center pt-20 sm:pt-28 px-4 bg-black/70 backdrop-blur-sm"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-paper-200 dark:border-white/15 bg-white dark:bg-[#0B1024] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-paper-200 dark:border-white/10">
          <Search size={17} className="text-sky-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to section, open resume, launch 111+ games..."
            className="w-full bg-transparent text-sm text-ink-900 dark:text-paper-50 placeholder:text-ink-400 outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close command palette"
            className="focus-ring p-1 rounded text-ink-400 hover:text-ink-900 dark:hover:text-paper-50"
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  item.run()
                  if (!item.keepOpen) setOpen(false)
                }}
                className="focus-ring w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left text-xs sm:text-sm text-ink-700 dark:text-paper-100 hover:bg-paper-100 dark:hover:bg-white/5 transition-colors"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon size={14} className="text-sky-400 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="text-[11px] font-mono text-ink-400 shrink-0">{item.hint}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
