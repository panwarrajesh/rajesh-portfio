import React, { useEffect, useState } from 'react'
import {
  Terminal,
  LayoutGrid,
  Briefcase,
  Cpu,
  FolderGit2,
  FileText,
  Mail,
  Gamepad2,
  Sun,
  Moon,
  Github,
  Linkedin,
  Copy,
  Check,
  Search,
  MapPin,
} from 'lucide-react'

const ROLES = [
  'Full Stack Developer',
  'React & Angular Engineer',
  'Node.js API Architect',
  'Dashboard & CRM Builder',
]

const NAV_ITEMS = [
  { id: 'top', label: 'Overview', code: '00', icon: LayoutGrid },
  { id: 'about', label: 'Experience', code: '01', icon: Briefcase },
  { id: 'skills', label: 'Tech Stack', code: '02', icon: Cpu },
  { id: 'projects', label: 'Projects', code: '03', icon: FolderGit2 },
  { id: 'resume', label: 'Resume Studio', code: '04', icon: FileText },
  { id: 'contact', label: 'Contact', code: '05', icon: Mail },
]

export default function Sidebar({ activeSection, theme, toggleTheme, onOpenResume, onOpenGames }) {
  const [roleIdx, setRoleIdx] = useState(0)
  const [imgError, setImgError] = useState(false)
  const [copied, setCopied] = useState(false)
  const [timeStr, setTimeStr] = useState('')

  useEffect(() => {
    const t = setInterval(() => setRoleIdx((i) => (i + 1) % ROLES.length), 2600)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    const updateClock = () => {
      try {
        setTimeStr(
          new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
          })
        )
      } catch {
        setTimeStr('')
      }
    }
    updateClock()
    const id = setInterval(updateClock, 30000)
    return () => clearInterval(id)
  }, [])

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText('panwarrajesh2003@gmail.com')
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {}
  }

  return (
    <aside className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-[264px] xl:w-[276px] flex-col justify-between border-r border-paper-200 dark:border-ink-800/90 bg-white/90 dark:bg-ink-950/95 backdrop-blur-xl px-4 py-4">
      <div className="space-y-4">
        {/* Brand + Command Trigger */}
        <div className="flex items-center justify-between">
          <a href="#top" className="flex items-center gap-2 font-display font-bold text-sm text-ink-900 dark:text-paper-50">
            <span className="w-7 h-7 rounded-lg bg-ink-900 dark:bg-mint-500/15 border border-mint-500/40 flex items-center justify-center text-mint-500">
              <Terminal size={13} strokeWidth={2.3} />
            </span>
            <span>
              rajesh<span className="text-mint-500">.</span>dev
            </span>
          </a>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('open-command-palette'))}
            title="Command Palette (Ctrl+K)"
            className="focus-ring inline-flex items-center gap-1 px-2 py-1 rounded-md border border-paper-200 dark:border-ink-800 bg-paper-50 dark:bg-ink-900 text-[10px] font-mono text-ink-400 hover:text-mint-500 hover:border-mint-500/50 transition-colors"
          >
            <Search size={10} />
            <span>⌘K</span>
          </button>
        </div>

        {/* Profile Identity Card */}
        <div className="rounded-xl border border-paper-200 dark:border-ink-800 bg-paper-50/70 dark:bg-ink-900/70 p-3 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <div className="relative w-10 h-10 rounded-xl border border-mint-500/40 bg-mint-500/10 overflow-hidden shrink-0 flex items-center justify-center">
              {!imgError ? (
                <img
                  src="/images/profile.jpg"
                  alt="Rajesh Panwar"
                  className="w-full h-full object-cover"
                  onError={() => setImgError(true)}
                />
              ) : (
                <span className="font-display font-bold text-xs text-mint-600 dark:text-mint-400">RP</span>
              )}
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-mint-500 ring-2 ring-white dark:ring-ink-900" />
            </div>
            <div className="min-w-0">
              <p className="font-display font-bold text-sm text-ink-900 dark:text-paper-50 truncate">
                Rajesh Panwar
              </p>
              <p className="font-mono text-[10.5px] text-mint-600 dark:text-mint-400 truncate">
                {ROLES[roleIdx]}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-ink-400 pt-2 border-t border-paper-200 dark:border-ink-800">
            <span className="inline-flex items-center gap-1">
              <MapPin size={10} className="text-mint-500" />
              Palwal · Noida
            </span>
            <span>{timeStr || 'IST'}</span>
          </div>
        </div>

        {/* Scrollspy Navigation */}
        <nav className="space-y-1" aria-label="Primary sidebar navigation">
          <div className="px-2 pb-1 font-mono text-[10px] uppercase tracking-wider text-ink-400">
            Workspace
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activeSection === item.id
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`focus-ring group flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-mint-500/12 text-ink-900 dark:text-paper-50 border border-mint-500/35'
                    : 'text-ink-500 dark:text-ink-400 hover:bg-paper-100 dark:hover:bg-ink-900 hover:text-ink-900 dark:hover:text-paper-100 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon size={14} className={isActive ? 'text-mint-500' : 'text-ink-400 group-hover:text-mint-500'} />
                  <span>{item.label}</span>
                </span>
                <span className={`font-mono text-[10px] ${isActive ? 'text-mint-500' : 'text-ink-400'}`}>
                  {item.code}
                </span>
              </a>
            )
          })}
        </nav>

        {/* Quick Tools */}
        <div className="space-y-1.5 pt-2 border-t border-paper-200 dark:border-ink-800">
          <div className="px-2 pb-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-400">
            Interactive Apps
          </div>
          <button
            type="button"
            onClick={onOpenGames}
            className="focus-ring w-full flex items-center justify-between px-2.5 py-2 rounded-lg border border-mint-500/30 bg-mint-500/8 text-xs font-mono text-mint-600 dark:text-mint-400 hover:bg-mint-500/15 transition-colors"
          >
            <span className="flex items-center gap-2">
              <Gamepad2 size={14} />
              <span>111+ Zero-Cost Games</span>
            </span>
            <span className="text-[10px]">PLAY</span>
          </button>

          <button
            type="button"
            onClick={onOpenResume}
            className="focus-ring w-full flex items-center justify-between px-2.5 py-2 rounded-lg border border-paper-200 dark:border-ink-800 bg-paper-50/70 dark:bg-ink-900/60 text-xs font-mono text-ink-600 dark:text-ink-300 hover:border-mint-500/40 transition-colors"
          >
            <span className="flex items-center gap-2">
              <FileText size={14} className="text-mint-500" />
              <span>Pro Resume Studio</span>
            </span>
            <span className="text-[10px]">PDF</span>
          </button>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="pt-3 border-t border-paper-200 dark:border-ink-800 space-y-2.5">
        <button
          type="button"
          onClick={copyEmail}
          className="focus-ring w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-paper-200 dark:border-ink-800 text-[11px] font-mono text-ink-500 dark:text-ink-300 hover:border-mint-500/50 transition-colors"
        >
          <span className="truncate">{copied ? 'Copied email!' : 'panwarrajesh2003@gmail.com'}</span>
          {copied ? <Check size={12} className="text-mint-500 shrink-0" /> : <Copy size={12} className="shrink-0" />}
        </button>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {[
              { icon: Github, href: 'https://github.com/', label: 'GitHub' },
              { icon: Linkedin, href: 'https://linkedin.com/', label: 'LinkedIn' },
              { icon: Mail, href: 'mailto:panwarrajesh2003@gmail.com', label: 'Email' },
            ].map(({ icon: Icon, href, label }) => (
              <a
                key={label}
                href={href}
                target={href.startsWith('http') ? '_blank' : undefined}
                rel={href.startsWith('http') ? 'noreferrer' : undefined}
                aria-label={label}
                className="focus-ring w-8 h-8 rounded-lg border border-paper-200 dark:border-ink-800 flex items-center justify-center text-ink-500 dark:text-ink-400 hover:text-mint-500 hover:border-mint-500/50 transition-colors"
              >
                <Icon size={14} />
              </a>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="focus-ring w-8 h-8 rounded-lg border border-paper-200 dark:border-ink-800 flex items-center justify-center text-ink-600 dark:text-paper-100 hover:text-mint-500 hover:border-mint-500/50 transition-colors"
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </div>
    </aside>
  )
}
