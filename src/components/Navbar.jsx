import React, { useState } from 'react'
import {
  Sun,
  Moon,
  Menu,
  X,
  Search,
  Gamepad2,
  SlidersHorizontal,
  Briefcase,
  User,
  Cpu,
  FolderKanban,
  Clock,
  Layers,
  Terminal,
  Mail,
  FileText,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Palette,
} from 'lucide-react'
import { unlockArcadeAudio } from '../services/arcadeSound.js'

const LINKS = [
  { href: '#about', key: 'about', label: 'About', icon: User },
  { href: '#skills', key: 'skills', label: 'Skills', icon: Cpu },
  { href: '#projects', key: 'projects', label: 'Projects', icon: FolderKanban },
  { href: '#experience', key: 'experience', label: 'Experience', icon: Clock },
  { href: '#services', key: 'services', label: 'Services', icon: Layers },
  { href: '#playground', key: 'playground', label: 'Playground', icon: Terminal },
  { href: '#contact', key: 'contact', label: 'Contact', icon: Mail },
]

export default function Navbar({
  activeSection = 'top',
  theme,
  toggleTheme,
  profile = {},
  sections = {},
  sidebarLayout = 'left-glass',
  editMode = false,
  onToggleEditMode,
  onOpenResume,
  onOpenGames,
  onOpenGame,
  onOpenEditData,
  onOpenUiModal,
  collapsed = false,
  onToggleCollapse,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const visibleLinks = LINKS.filter((l) => sections[l.key] !== false)
  const brandPrefix = profile.brandPrefix || 'Rajesh'
  const brandSuffix = profile.brandSuffix || '.dev'
  const availabilityLabel = profile.availabilityStatus || 'Open to Opportunities'
  const isRail = collapsed || sidebarLayout === 'compact-rail'
  const isTopBar = sidebarLayout === 'top-bar'

  const launchSidebarGame = (gameId) => {
    unlockArcadeAudio()
    setDrawerOpen(false)
    onOpenGame?.(gameId)
  }

  const scrollToContact = () => {
    setDrawerOpen(false)
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <>
      {/* Desktop Top Floating Navigation Bar (when sidebarLayout === 'top-bar') */}
      {isTopBar ? (
        <header
          aria-label="Primary top navigation"
          className="hidden lg:block sticky top-0 z-50 border-b border-paper-200/80 dark:border-white/10 bg-white/90 dark:bg-[#050814]/90 backdrop-blur-2xl shadow-sm"
        >
          <div className="dev-container h-16 flex items-center justify-between gap-3">
            <a
              href="#top"
              className="focus-ring flex items-center gap-2.5 font-display font-bold text-base text-ink-900 dark:text-paper-50 shrink-0"
            >
              <span className="w-9 h-9 rounded-xl pro-gradient-bg flex items-center justify-center text-white font-mono text-xs font-bold shadow">
                RP
              </span>
              <span className="tracking-tight">
                {brandPrefix}<span className="gradient-text">{brandSuffix}</span>
              </span>
            </a>

            <nav className="flex items-center gap-1 font-mono text-xs overflow-x-auto">
              {visibleLinks.map((l) => {
                const isActive = activeSection === l.href.slice(1)
                return (
                  <a
                    key={l.href}
                    href={l.href}
                    className={`px-2.5 h-8 rounded-lg inline-flex items-center whitespace-nowrap transition-colors ${
                      isActive
                        ? 'pro-gradient-bg text-white font-semibold shadow-sm'
                        : 'text-ink-600 dark:text-ink-300 hover:bg-paper-100 dark:hover:bg-white/5'
                    }`}
                  >
                    {l.label}
                  </a>
                )
              })}
            </nav>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={scrollToContact}
                className="px-3 h-8 rounded-lg pro-gradient-bg text-white font-mono text-[11px] font-bold shadow-sm"
              >
                HIRE
              </button>
              <button
                type="button"
                onClick={() => launchSidebarGame('chess')}
                title="Play Chess"
                className="px-2 h-8 rounded-lg border border-sky-400/35 bg-sky-500/10 text-sky-600 dark:text-sky-300 font-mono text-[11px] font-semibold"
              >
                ♟️ Chess
              </button>
              <button
                type="button"
                onClick={() => launchSidebarGame('tekken-3')}
                title="Play Tekken 3"
                className="px-2 h-8 rounded-lg border border-amber-400/45 bg-amber-500/15 text-amber-600 dark:text-amber-300 font-mono text-[11px] font-semibold"
              >
                🥊 Tekken 3
              </button>
              <button
                type="button"
                onClick={onOpenGames}
                className="px-2.5 h-8 rounded-lg border border-sky-400/40 bg-sky-500/10 text-sky-600 dark:text-cyan-200 font-mono text-[11px]"
              >
                Games
              </button>
              <button
                type="button"
                onClick={onOpenResume}
                className="px-2.5 h-8 rounded-lg border border-paper-200 dark:border-white/15 font-mono text-[11px]"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={onToggleEditMode}
                title="Live Inline Edit Mode"
                className={`px-2 h-8 rounded-lg border font-mono text-[11px] inline-flex items-center gap-1 ${
                  editMode ? 'border-emerald-400 bg-emerald-500/20 text-emerald-500' : 'border-paper-200 dark:border-white/15'
                }`}
              >
                <Pencil size={12} />
              </button>
              <button
                type="button"
                onClick={onOpenUiModal}
                title="Open Pro UI Engine Modal"
                className="w-8 h-8 rounded-lg border border-paper-200 dark:border-white/15 flex items-center justify-center theme-accent-text hover:border-sky-400"
              >
                <Palette size={13} />
              </button>
              <button
                type="button"
                onClick={onOpenEditData}
                title="Open Portfolio Studio"
                className="w-8 h-8 rounded-lg border border-paper-200 dark:border-white/15 flex items-center justify-center text-violet-500 dark:text-violet-300"
              >
                <SlidersHorizontal size={13} />
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle Light or Dark"
                className="w-8 h-8 rounded-lg border border-paper-200 dark:border-white/15 flex items-center justify-center"
              >
                {theme === 'dark' ? <Sun size={14} className="text-amber-400" /> : <Moon size={14} className="text-blue-600" />}
              </button>
            </div>
          </div>
        </header>
      ) : (
        /* Desktop / Laptop Fixed Left Side Navbar (left-glass or compact-rail) */
        <aside
          aria-label="Primary side navigation"
          className={`hidden lg:flex fixed inset-y-0 left-0 z-50 flex-col justify-between border-r border-paper-200/80 dark:border-white/10 bg-white/95 dark:bg-[#050814]/95 backdrop-blur-2xl transition-[width,background-color,border-color] duration-300 shadow-sm dark:shadow-[4px_0_30px_rgba(0,0,0,0.45)] ${
            isRail ? 'w-[76px]' : 'w-[224px]'
          }`}
        >
        {/* Top Brand + Collapse Toggle */}
        <div className="p-3 space-y-3 border-b border-paper-200/70 dark:border-white/10">
          <div className={`flex items-center ${isRail ? 'justify-center' : 'justify-between'} gap-2`}>
            <a
              href="#top"
              title="Rajesh Panwar — Top"
              className="focus-ring flex items-center gap-2.5 font-display font-bold text-base text-ink-900 dark:text-paper-50 min-w-0"
            >
              <span className="w-9 h-9 rounded-xl pro-gradient-bg flex items-center justify-center text-white font-mono text-xs font-bold shadow-[0_0_20px_rgba(var(--accent-rgb),0.4)] shrink-0">
                RP
              </span>
              {!isRail && (
                <span className="tracking-tight truncate">
                  {brandPrefix}<span className="gradient-text">{brandSuffix}</span>
                </span>
              )}
            </a>

            {!isRail && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="focus-ring w-7 h-7 rounded-lg border border-paper-200 dark:border-white/10 flex items-center justify-center text-ink-500 dark:text-ink-300 hover:border-sky-400/50 hover:text-sky-400 transition-colors shrink-0"
              >
                <ChevronLeft size={14} />
              </button>
            )}
          </div>

          {isRail ? (
            sidebarLayout !== 'compact-rail' && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Expand sidebar"
                title="Expand sidebar"
                className="focus-ring w-full h-7 rounded-lg border border-paper-200 dark:border-white/10 flex items-center justify-center text-ink-500 dark:text-ink-300 hover:border-sky-400/50 hover:text-sky-400 transition-colors"
              >
                <ChevronRight size={14} />
              </button>
            )
          ) : (
            <a
              href="#contact"
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 font-mono text-[10.5px] text-emerald-600 dark:text-emerald-300"
            >
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              <span className="truncate">{availabilityLabel}</span>
            </a>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1 font-mono text-xs">
          {visibleLinks.map((l) => {
            const Icon = l.icon
            const isActive = activeSection === l.href.slice(1)
            return (
              <a
                key={l.href}
                href={l.href}
                title={isRail ? l.label : undefined}
                className={`focus-ring relative flex items-center ${
                  isRail ? 'justify-center px-2' : 'gap-3 px-3'
                } h-9 rounded-xl transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-sky-500/20 via-violet-500/15 to-transparent theme-accent-text font-semibold border border-sky-400/30 shadow-[0_0_16px_rgba(var(--accent-rgb),0.16)]'
                    : 'text-ink-600 dark:text-ink-300 hover:bg-paper-100/80 dark:hover:bg-white/5 hover:text-sky-500 dark:hover:text-sky-400'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full pro-gradient-bg"
                  />
                )}
                <Icon size={15} className={`shrink-0 ${isActive ? 'theme-accent-text' : ''}`} />
                {!isRail && <span className="truncate">{l.label}</span>}
              </a>
            )
          })}
        </nav>

        {/* Bottom Actions Deck */}
        <div className="p-2.5 border-t border-paper-200/70 dark:border-white/10 space-y-2">
          <button
            type="button"
            onClick={scrollToContact}
            title="HIRE RAJESH"
            className={`focus-ring w-full inline-flex items-center justify-center ${
              isRail ? 'px-0' : 'gap-2 px-3'
            } h-9 rounded-xl bg-gradient-to-r from-emerald-500 via-sky-500 to-violet-500 text-white text-[11px] font-mono font-bold tracking-wide shadow-[0_0_20px_rgba(16,185,129,0.35)] hover:opacity-95 transition-opacity`}
          >
            <Briefcase size={14} className="shrink-0" />
            {!isRail && <span>HIRE RAJESH</span>}
          </button>

          <button
            type="button"
            onClick={onOpenGames}
            aria-label="Open RAJESH ARCADE"
            title="Play 50+ Games (RAJESH ARCADE)"
            className={`focus-ring w-full inline-flex items-center justify-center ${
              isRail ? 'px-0' : 'gap-2 px-3'
            } h-9 rounded-xl border border-sky-400/45 bg-gradient-to-r from-sky-500/15 via-violet-500/15 to-cyan-400/15 text-[11px] font-mono font-semibold text-sky-600 dark:text-cyan-200 hover:border-sky-400 transition-colors`}
          >
            <Gamepad2 size={15} className="theme-accent-text animate-pulse shrink-0" />
            {!isRail && <span>PLAY GAMES</span>}
          </button>

          {/* Direct 2 Featured Sidebar Games: Chess & Tekken 3 */}
          <div className={`grid ${isRail ? 'grid-cols-1 gap-1.5' : 'grid-cols-2 gap-1.5'}`}>
            <button
              type="button"
              onClick={() => launchSidebarGame('chess')}
              aria-label="Play Chess"
              title="Play Chess"
              className="focus-ring h-8 rounded-xl border border-sky-400/35 bg-sky-500/10 hover:bg-sky-500/20 text-sky-600 dark:text-sky-300 font-mono text-[10.5px] font-semibold flex items-center justify-center gap-1 transition-colors"
            >
              <span>♟️</span>
              {!isRail && <span>Chess</span>}
            </button>
            <button
              type="button"
              onClick={() => launchSidebarGame('tekken-3')}
              aria-label="Play Tekken 3"
              title="Play Tekken 3 Arcade"
              className="focus-ring h-8 rounded-xl border border-amber-400/45 bg-gradient-to-r from-amber-500/15 to-rose-500/15 hover:border-amber-400 text-amber-600 dark:text-amber-300 font-mono text-[10.5px] font-semibold flex items-center justify-center gap-1 transition-colors"
            >
              <span>🥊</span>
              {!isRail && <span>Tekken 3</span>}
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenResume}
            title="Open Resume Builder & PDF"
            className={`focus-ring w-full inline-flex items-center justify-center ${
              isRail ? 'px-0' : 'gap-2 px-3'
            } h-9 rounded-xl pro-gradient-bg text-white text-xs font-semibold hover:opacity-90 transition-opacity`}
          >
            <FileText size={14} className="shrink-0" />
            {!isRail && <span>Resume PDF</span>}
          </button>

          {isRail ? (
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark or light theme"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="focus-ring w-full h-8 rounded-lg border border-paper-200 dark:border-white/10 flex items-center justify-center text-ink-600 dark:text-paper-100 hover:border-sky-400/50 transition-colors"
            >
              {theme === 'dark' ? <Sun size={14} className="text-amber-400" /> : <Moon size={14} className="text-blue-600" />}
            </button>
          ) : (
            <div
              role="group"
              aria-label="Theme mode switcher"
              className="grid grid-cols-2 gap-1 p-1 rounded-xl border border-paper-200 dark:border-white/10 bg-paper-100/70 dark:bg-white/5"
            >
              <button
                type="button"
                onClick={() => theme === 'dark' && toggleTheme()}
                className={`focus-ring inline-flex items-center justify-center gap-1.5 h-7 rounded-lg font-mono text-[11px] transition-all ${
                  theme === 'light'
                    ? 'bg-white text-ink-900 shadow-sm font-semibold'
                    : 'text-ink-400 hover:text-paper-100'
                }`}
              >
                <Sun size={12} className="text-amber-500" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => theme === 'light' && toggleTheme()}
                className={`focus-ring inline-flex items-center justify-center gap-1.5 h-7 rounded-lg font-mono text-[11px] transition-all ${
                  theme === 'dark'
                    ? 'bg-[#0B1024] text-sky-300 border border-sky-400/30 shadow-sm font-semibold'
                    : 'text-ink-500 hover:text-ink-900'
                }`}
              >
                <Moon size={12} className="text-sky-400" />
                <span>Dark</span>
              </button>
            </div>
          )}

          <div className={`grid ${isRail ? 'grid-cols-1 gap-1.5' : 'grid-cols-4 gap-1'} pt-0.5`}>
            <button
              type="button"
              onClick={onToggleEditMode}
              title="Live Inline Edit Mode ON/OFF"
              aria-label="Toggle Inline Edit Mode"
              className={`focus-ring h-8 rounded-lg border flex items-center justify-center text-[10px] font-mono transition-colors ${
                editMode
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-400 font-semibold'
                  : 'border-paper-200 dark:border-white/10 text-sky-500 dark:text-sky-300 hover:border-sky-400/50'
              }`}
            >
              <Pencil size={12} />
            </button>

            <button
              type="button"
              onClick={onOpenUiModal}
              title="Open Pro UI Engine Modal"
              aria-label="Open Pro UI Engine Modal"
              className="focus-ring h-8 rounded-lg border border-paper-200 dark:border-white/10 flex items-center justify-center text-[10px] font-mono theme-accent-text hover:border-sky-400/50"
            >
              <Palette size={12} />
            </button>

            <button
              type="button"
              onClick={onOpenEditData}
              title="Open Full Portfolio Studio"
              aria-label="Edit Portfolio Details"
              className="focus-ring h-8 rounded-lg border border-paper-200 dark:border-white/10 flex items-center justify-center text-[10px] font-mono text-violet-500 dark:text-violet-300 hover:border-violet-400/50 transition-colors"
            >
              <SlidersHorizontal size={12} />
            </button>

            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('open-command-palette'))}
              aria-label="Open command palette"
              title="Command Palette (Ctrl+K)"
              className="focus-ring h-8 rounded-lg border border-paper-200 dark:border-white/10 flex items-center justify-center text-[10px] font-mono text-ink-500 dark:text-ink-300 hover:border-sky-400/50 transition-colors"
            >
              <Search size={12} className="theme-accent-text" />
            </button>
          </div>
        </div>
      </aside>
      )}

      {/* Mobile / Tablet Compact Top Bar + Side Slide-Over Drawer */}
      <header className="lg:hidden sticky top-0 z-50 border-b border-paper-200/70 dark:border-white/10 bg-white/85 dark:bg-[#050814]/85 backdrop-blur-xl">
        <div className="dev-container h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="focus-ring w-9 h-9 rounded-xl border border-paper-200 dark:border-white/10 flex items-center justify-center text-ink-700 dark:text-paper-100 shrink-0"
            >
              <Menu size={17} />
            </button>

            <a
              href="#top"
              className="focus-ring flex items-center gap-2 font-display font-bold text-sm sm:text-base text-ink-900 dark:text-paper-50 truncate"
            >
              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 via-violet-500 to-cyan-400 flex items-center justify-center text-white font-mono text-xs font-bold shrink-0">
                RP
              </span>
              <span className="truncate">
                Rajesh<span className="gradient-text">.dev</span>
              </span>
            </a>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={scrollToContact}
              className="focus-ring hidden sm:inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg bg-gradient-to-r from-emerald-500 via-sky-500 to-violet-500 text-white text-[11px] font-mono font-bold"
            >
              <Briefcase size={12} />
              <span>HIRE</span>
            </button>

            <button
              type="button"
              onClick={onOpenGames}
              aria-label="Open RAJESH ARCADE"
              className="focus-ring inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-sky-400/50 bg-gradient-to-r from-sky-500/20 via-violet-500/20 to-cyan-400/20 text-[11px] font-mono font-semibold text-sky-600 dark:text-cyan-200"
            >
              <Gamepad2 size={14} className="text-sky-400 animate-pulse" />
              <span>🎮 GAMES</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark or light theme"
              className="focus-ring w-8 h-8 rounded-lg border border-paper-200 dark:border-white/10 flex items-center justify-center text-ink-600 dark:text-paper-100"
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Left Side Drawer */}
      {drawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-[95] flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile side navigation"
        >
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
          />

          <div className="relative z-10 w-72 max-w-[85vw] h-full border-r border-paper-200 dark:border-white/10 bg-white dark:bg-[#050814] flex flex-col justify-between shadow-2xl overflow-y-auto">
            <div className="p-4 space-y-3 border-b border-paper-200 dark:border-white/10">
              <div className="flex items-center justify-between">
                <a
                  href="#top"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-2 font-display font-bold text-base text-ink-900 dark:text-paper-50"
                >
                  <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 via-violet-500 to-cyan-400 flex items-center justify-center text-white font-mono text-xs font-bold">
                    RP
                  </span>
                  <span>
                    Rajesh<span className="gradient-text">.dev</span>
                  </span>
                </a>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="focus-ring w-8 h-8 rounded-lg border border-paper-200 dark:border-white/10 flex items-center justify-center text-ink-500 dark:text-ink-300"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-emerald-400/30 bg-emerald-500/10 font-mono text-[10.5px] text-emerald-500 dark:text-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Open to Opportunities</span>
              </div>
            </div>

            <nav className="flex-1 p-3 space-y-1 font-mono text-xs">
              {visibleLinks.map((l) => {
                const Icon = l.icon
                const isActive = activeSection === l.href.slice(1)
                return (
                  <a
                    key={l.href}
                    href={l.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-3 px-3 h-10 rounded-xl transition-colors ${
                      isActive
                        ? 'bg-sky-500/15 border border-sky-400/35 text-sky-600 dark:text-sky-400 font-semibold'
                        : 'text-ink-700 dark:text-ink-200 hover:bg-paper-100 dark:hover:bg-white/5 hover:text-sky-500 dark:hover:text-sky-400'
                    }`}
                  >
                    <Icon size={15} />
                    <span>{l.label}</span>
                  </a>
                )
              })}
            </nav>

            <div className="p-3.5 border-t border-paper-200 dark:border-white/10 space-y-2">
              <button
                type="button"
                onClick={scrollToContact}
                className="w-full flex items-center justify-center gap-2 h-10 rounded-xl bg-gradient-to-r from-emerald-500 via-sky-500 to-violet-500 text-white font-mono text-xs font-bold"
              >
                <Briefcase size={14} />
                <span>HIRE RAJESH</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false)
                  onOpenGames?.()
                }}
                className="w-full flex items-center justify-center gap-2 h-10 rounded-xl border border-sky-400/45 bg-sky-500/15 text-sky-400 font-mono text-xs font-semibold"
              >
                <Gamepad2 size={15} />
                <span>🎮 PLAY GAMES</span>
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => launchSidebarGame('chess')}
                  className="flex items-center justify-center gap-1.5 h-9 rounded-xl border border-sky-400/40 bg-sky-500/10 text-sky-400 font-mono text-xs font-semibold"
                >
                  <span>♟️</span>
                  <span>Chess</span>
                </button>
                <button
                  type="button"
                  onClick={() => launchSidebarGame('tekken-3')}
                  className="flex items-center justify-center gap-1.5 h-9 rounded-xl border border-amber-400/50 bg-gradient-to-r from-amber-500/20 to-rose-500/20 text-amber-300 font-mono text-xs font-semibold"
                >
                  <span>🥊</span>
                  <span>Tekken 3</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false)
                    onOpenResume?.()
                  }}
                  className="flex items-center justify-center gap-1 h-9 rounded-xl pro-gradient-bg text-white text-[11px] font-semibold"
                >
                  <FileText size={12} />
                  <span>Resume</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false)
                    onToggleEditMode?.()
                  }}
                  className={`flex items-center justify-center gap-1 h-9 rounded-xl border font-mono text-[11px] ${
                    editMode
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-400 font-semibold'
                      : 'border-sky-400/40 text-sky-400'
                  }`}
                >
                  <Pencil size={12} />
                  <span>{editMode ? 'Done' : 'Inline'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false)
                    onOpenEditData?.()
                  }}
                  className="flex items-center justify-center gap-1 h-9 rounded-xl border border-violet-400/40 text-violet-400 font-mono text-[11px]"
                >
                  <SlidersHorizontal size={12} />
                  <span>Studio</span>
                </button>
              </div>

              <div
                role="group"
                aria-label="Mobile theme mode switcher"
                className="grid grid-cols-2 gap-1 p-1 rounded-xl border border-paper-200 dark:border-white/10 bg-paper-100/70 dark:bg-white/5"
              >
                <button
                  type="button"
                  onClick={() => theme === 'dark' && toggleTheme()}
                  className={`flex items-center justify-center gap-1.5 h-8 rounded-lg font-mono text-xs transition-all ${
                    theme === 'light'
                      ? 'bg-white text-ink-900 shadow-sm font-semibold'
                      : 'text-ink-400'
                  }`}
                >
                  <Sun size={13} className="text-amber-500" />
                  <span>Light Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => theme === 'light' && toggleTheme()}
                  className={`flex items-center justify-center gap-1.5 h-8 rounded-lg font-mono text-xs transition-all ${
                    theme === 'dark'
                      ? 'bg-[#0B1024] text-sky-300 border border-sky-400/30 shadow-sm font-semibold'
                      : 'text-ink-500'
                  }`}
                >
                  <Moon size={13} className="text-sky-400" />
                  <span>Dark Mode</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
