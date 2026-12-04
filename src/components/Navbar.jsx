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
  Sparkles,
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
  ui = {},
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
  const roleShort = profile.roleLine || 'Full-Stack Developer'
  const avatarSrc = profile.avatarUrl || '/images/rajesh-face-ref.png'
  const availabilityLabel = profile.availabilityStatus || 'Open to Opportunities'
  const activePresetName = ui?.preset || 'Cobalt Aurora'
  const isRail = collapsed || sidebarLayout === 'compact-rail'
  const isTopBar = sidebarLayout === 'top-bar'

  const scrollToContact = () => {
    setDrawerOpen(false)
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })
  }

  const launchSidebarGame = (gameId) => {
    unlockArcadeAudio()
    setDrawerOpen(false)
    onOpenGame?.(gameId)
  }

  const BrandAvatar = ({ size = 'w-10 h-10' }) => (
    <span className={`relative ${size} rounded-xl p-[2px] pro-gradient-bg shadow-[0_0_18px_rgba(var(--accent-rgb),0.45)] shrink-0 block`}>
      <img
        src={avatarSrc}
        alt={brandPrefix}
        className="w-full h-full rounded-[10px] object-cover object-top bg-[#050814]"
      />
      <span
        aria-hidden="true"
        className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-[#060916]"
      />
    </span>
  )

  return (
    <>
      {/* 1. Desktop Top Floating Navigation Bar (when sidebarLayout === 'top-bar') */}
      {isTopBar ? (
        <header
          aria-label="Primary top navigation"
          className="hidden lg:block sticky top-0 z-50 border-b pro-topbar-surface"
        >
          <div className="dev-container h-16 flex items-center justify-between gap-3">
            <a
              href="#top"
              className="focus-ring flex items-center gap-2.5 font-display font-bold text-base text-ink-900 dark:text-paper-50 shrink-0"
            >
              <BrandAvatar size="w-9 h-9" />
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
                title="Play Grandmaster Chess"
                className="px-2 h-8 rounded-lg border border-sky-400/35 bg-sky-500/10 text-sky-600 dark:text-sky-300 font-mono text-[11px] font-semibold"
              >
                ♟️ Chess
              </button>
              <button
                type="button"
                onClick={() => launchSidebarGame('tekken-3')}
                title="Play Tekken 3D"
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
                title="Open UI Engine Live Studio"
                className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-sky-400/45 bg-gradient-to-r from-sky-500/15 to-violet-500/15 font-mono text-[11px] font-semibold theme-accent-text hover:opacity-90"
              >
                <Palette size={13} />
                <span>UI Engine</span>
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
        /* 2. Pro Floating Glass-Card Sidebar (Transparent unblurred background matching right side) */
        <aside
          aria-label="Primary side navigation"
          className={`hidden lg:flex fixed inset-y-0 left-0 z-50 flex-col justify-between p-2.5 gap-2.5 pro-sidebar-surface ${
            isRail ? 'w-[76px]' : 'w-[228px]'
          }`}
        >
          {/* Top Profile Glass Card + Collapse Toggle */}
          <div className="glass-card p-2.5 space-y-2 shrink-0">
            <div className={`flex items-center ${isRail ? 'justify-center' : 'justify-between'} gap-2`}>
              <a
                href="#top"
                title="Rajesh Panwar — Top"
                className="focus-ring flex items-center gap-2.5 font-display font-bold text-ink-900 dark:text-paper-50 min-w-0"
              >
                <BrandAvatar size="w-9 h-9" />
                {!isRail && (
                  <div className="min-w-0 leading-tight">
                    <div className="text-[15px] tracking-tight truncate">
                      {brandPrefix}<span className="gradient-text">{brandSuffix}</span>
                    </div>
                    <div className="font-mono text-[9.5px] font-normal text-ink-500 dark:text-slate-400 truncate">
                      {roleShort}
                    </div>
                  </div>
                )}
              </a>

              {!isRail && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-label="Collapse sidebar"
                  title="Collapse sidebar"
                  className="focus-ring w-7 h-7 rounded-lg border border-paper-200 dark:border-white/10 bg-paper-100/70 dark:bg-white/[0.04] flex items-center justify-center text-ink-500 dark:text-ink-300 hover:border-sky-400/50 hover:text-sky-400 transition-colors shrink-0"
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
                  className="focus-ring w-full h-7 rounded-lg border border-paper-200 dark:border-white/10 bg-paper-100/60 dark:bg-white/[0.04] flex items-center justify-center text-ink-500 dark:text-ink-300 hover:border-sky-400/50 hover:text-sky-400 transition-colors"
                >
                  <ChevronRight size={14} />
                </button>
              )
            ) : (
              <div className="space-y-1.5">
                <a
                  href="#contact"
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/10 font-mono text-[10px] font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 transition-colors"
                >
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                  </span>
                  <span className="truncate">{availabilityLabel}</span>
                </a>

                <button
                  type="button"
                  onClick={onOpenUiModal}
                  title="Open UI Engine Side Studio (Themes, Wallpapers & 60FPS FX)"
                  className="focus-ring w-full flex items-center justify-between gap-2 px-2.5 py-2 pro-sidebar-card text-left border border-sky-400/35 hover:border-sky-400 transition-all"
                >
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] theme-accent-text font-bold truncate">
                    <Palette size={12} className="shrink-0" />
                    <span className="truncate">UI Engine</span>
                  </span>
                  <span className="px-1.5 py-0.5 rounded pro-gradient-bg text-white font-mono text-[8.5px] font-bold uppercase shrink-0 truncate max-w-[92px]">
                    {activePresetName}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Navigation Links inside Floating Glass Card */}
          <nav className="glass-card flex-1 min-h-0 overflow-y-auto p-2 space-y-1 font-mono text-xs">
            {!isRail && (
              <div className="px-2 pb-1 font-mono text-[9.5px] uppercase tracking-[0.2em] text-ink-400 dark:text-slate-500">
                Navigation
              </div>
            )}
            {visibleLinks.map((l) => {
              const Icon = l.icon
              const isActive = activeSection === l.href.slice(1)
              return (
                <a
                  key={l.href}
                  href={l.href}
                  title={isRail ? l.label : undefined}
                  className={`focus-ring group relative flex items-center ${
                    isRail ? 'justify-center px-1.5' : 'gap-2.5 px-2'
                  } h-9 rounded-xl transition-all duration-200 ${
                    isActive
                      ? 'pro-sidebar-nav-active text-ink-900 dark:text-white font-semibold'
                      : 'text-ink-600 dark:text-slate-300 hover:bg-paper-100/80 dark:hover:bg-white/[0.06] hover:text-ink-900 dark:hover:text-white border border-transparent'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all ${
                      isActive
                        ? 'pro-gradient-bg text-white shadow-[0_0_12px_rgba(var(--accent-rgb),0.45)]'
                        : 'bg-paper-100 dark:bg-white/[0.06] text-ink-500 dark:text-slate-400 group-hover:text-sky-500 dark:group-hover:text-sky-300'
                    }`}
                  >
                    <Icon size={14} />
                  </span>
                  {!isRail && (
                    <>
                      <span className="truncate flex-1">{l.label}</span>
                      {isActive && <span className="w-1.5 h-1.5 rounded-full pro-gradient-bg shrink-0" />}
                    </>
                  )}
                </a>
              )
            })}
          </nav>

          {/* Bottom Glass Card: Arcade + Actions Deck */}
          <div className="glass-card p-2.5 space-y-2 shrink-0">
            {/* Arcade Highlight Card */}
            <div className={`${isRail ? 'space-y-1.5' : 'p-2 pro-sidebar-card space-y-1.5 shadow-sm'}`}>
              <button
                type="button"
                onClick={onOpenGames}
                aria-label="Open RAJESH ARCADE"
                title="Play 51+ Games (RAJESH ARCADE)"
                className={`focus-ring w-full inline-flex items-center justify-center ${
                  isRail ? 'px-0 h-9 rounded-xl' : 'justify-between px-2.5 h-8 rounded-xl'
                } border theme-accent-soft text-[11px] font-mono font-bold hover:opacity-90 transition-opacity`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Gamepad2 size={14} className="theme-accent-text shrink-0" />
                  {!isRail && <span>ARCADE 51+</span>}
                </span>
                {!isRail && <Sparkles size={11} className="text-amber-400 animate-pulse" />}
              </button>

              {/* Direct 2 Featured Sidebar Games: Chess & Tekken 3 */}
              <div className={`grid ${isRail ? 'grid-cols-1 gap-1.5' : 'grid-cols-2 gap-1.5'}`}>
                <button
                  type="button"
                  onClick={() => launchSidebarGame('chess')}
                  aria-label="Play Chess"
                  title="Play Grandmaster Chess"
                  className="focus-ring h-8 rounded-xl border border-sky-400/35 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 font-mono text-[10.5px] font-semibold flex items-center justify-center gap-1 transition-colors"
                >
                  <span>♟️</span>
                  {!isRail && <span>Chess</span>}
                </button>
                <button
                  type="button"
                  onClick={() => launchSidebarGame('tekken-3')}
                  aria-label="Play Tekken 3"
                  title="Play Tekken 3D Arcade"
                  className="focus-ring h-8 rounded-xl border border-amber-400/45 bg-gradient-to-r from-amber-500/15 to-rose-500/15 hover:border-amber-400 text-amber-700 dark:text-amber-300 font-mono text-[10.5px] font-semibold flex items-center justify-center gap-1 transition-colors"
                >
                  <span>🥊</span>
                  {!isRail && <span>Tekken 3</span>}
                </button>
              </div>
            </div>

            {/* Primary CTA Pair: Hire & Resume */}
            <div className={`grid ${isRail ? 'grid-cols-1 gap-1.5' : 'grid-cols-2 gap-1.5'}`}>
              <button
                type="button"
                onClick={scrollToContact}
                title="HIRE RAJESH"
                className="focus-ring h-8 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[11px] font-mono font-bold shadow-[0_4px_14px_rgba(16,185,129,0.3)] hover:opacity-95 transition-opacity flex items-center justify-center gap-1"
              >
                <Briefcase size={13} className="shrink-0" />
                {!isRail && <span>Hire Me</span>}
              </button>
              <button
                type="button"
                onClick={onOpenResume}
                title="Open Resume Builder & PDF"
                className="focus-ring h-8 rounded-xl pro-gradient-bg text-white text-[11px] font-mono font-bold shadow-[0_4px_14px_rgba(var(--accent-rgb),0.3)] hover:opacity-95 transition-opacity flex items-center justify-center gap-1"
              >
                <FileText size={13} className="shrink-0" />
                {!isRail && <span>Resume</span>}
              </button>
            </div>

            {/* Labeled Pro Workspace Tools Grid */}
            <div className={`grid ${isRail ? 'grid-cols-1 gap-1' : 'grid-cols-2 gap-1.5'}`}>
              <button
                type="button"
                onClick={onToggleEditMode}
                title="Live Inline Edit Mode ON/OFF"
                aria-label="Toggle Inline Edit Mode"
                className={`focus-ring h-7 rounded-lg border flex items-center justify-center gap-1 text-[10px] font-mono transition-colors ${
                  editMode
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-500 dark:text-emerald-300 font-bold'
                    : 'border-paper-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] text-ink-600 dark:text-sky-300 hover:border-sky-400/50'
                }`}
              >
                <Pencil size={11} />
                {!isRail && <span>{editMode ? 'Editing' : 'Edit UI'}</span>}
              </button>

              <button
                type="button"
                onClick={onOpenUiModal}
                title="Open Pro UI Engine Modal"
                aria-label="Open Pro UI Engine Modal"
                className="focus-ring h-7 rounded-lg border border-paper-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] flex items-center justify-center gap-1 text-[10px] font-mono theme-accent-text hover:border-sky-400/50"
              >
                <Palette size={11} />
                {!isRail && <span>Themes</span>}
              </button>

              <button
                type="button"
                onClick={onOpenEditData}
                title="Open Full Portfolio Studio"
                aria-label="Edit Portfolio Details"
                className="focus-ring h-7 rounded-lg border border-paper-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] flex items-center justify-center gap-1 text-[10px] font-mono text-violet-600 dark:text-violet-300 hover:border-violet-400/50 transition-colors"
              >
                <SlidersHorizontal size={11} />
                {!isRail && <span>Studio</span>}
              </button>

              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('open-command-palette'))}
                aria-label="Open command palette"
                title="Command Palette (Ctrl+K)"
                className="focus-ring h-7 rounded-lg border border-paper-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] flex items-center justify-center gap-1 text-[10px] font-mono text-ink-600 dark:text-slate-300 hover:border-sky-400/50 transition-colors"
              >
                <Search size={11} className="theme-accent-text" />
                {!isRail && <span>Search</span>}
              </button>
            </div>

            {/* Clean Light / Dark Switcher */}
            {isRail ? (
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle dark or light theme"
                title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                className="focus-ring w-full h-8 rounded-xl border border-paper-200 dark:border-white/10 flex items-center justify-center text-ink-600 dark:text-paper-100 hover:border-sky-400/50 transition-colors"
              >
                {theme === 'dark' ? <Sun size={14} className="text-amber-400" /> : <Moon size={14} className="text-blue-600" />}
              </button>
            ) : (
              <div
                role="group"
                aria-label="Theme mode switcher"
                className="grid grid-cols-2 gap-1 p-1 rounded-xl border border-paper-200 dark:border-white/10 bg-paper-100/80 dark:bg-black/30"
              >
                <button
                  type="button"
                  onClick={() => theme === 'dark' && toggleTheme()}
                  className={`focus-ring inline-flex items-center justify-center gap-1.5 h-7 rounded-lg font-mono text-[10.5px] transition-all ${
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
                  className={`focus-ring inline-flex items-center justify-center gap-1.5 h-7 rounded-lg font-mono text-[10.5px] transition-all ${
                    theme === 'dark'
                      ? 'bg-[#0B1024] text-sky-300 border border-sky-400/35 shadow-sm font-semibold'
                      : 'text-ink-500 hover:text-ink-900'
                  }`}
                >
                  <Moon size={12} className="text-sky-400" />
                  <span>Dark</span>
                </button>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* 3. Mobile / Tablet Compact Top Bar + Crisp Floating Glass Drawer */}
      <header className="lg:hidden sticky top-0 z-50 border-b pro-topbar-surface">
        <div className="dev-container h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="focus-ring w-9 h-9 rounded-xl border border-paper-200 dark:border-white/10 bg-paper-100/70 dark:bg-white/[0.04] flex items-center justify-center text-ink-700 dark:text-paper-100 shrink-0"
            >
              <Menu size={17} />
            </button>

            <a
              href="#top"
              className="focus-ring flex items-center gap-2 font-display font-bold text-sm sm:text-base text-ink-900 dark:text-paper-50 truncate"
            >
              <BrandAvatar size="w-8 h-8" />
              <span className="truncate">
                {brandPrefix}<span className="gradient-text">{brandSuffix}</span>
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
              onClick={onOpenUiModal}
              aria-label="Open UI Engine"
              className="focus-ring inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-violet-400/50 bg-gradient-to-r from-violet-500/20 via-sky-500/20 to-cyan-400/20 text-[11px] font-mono font-bold text-violet-700 dark:text-violet-200"
            >
              <Palette size={13} className="text-sky-400" />
              <span>UI Engine</span>
            </button>

            <button
              type="button"
              onClick={onOpenGames}
              aria-label="Open RAJESH ARCADE"
              className="focus-ring inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-sky-400/50 bg-gradient-to-r from-sky-500/20 via-violet-500/20 to-cyan-400/20 text-[11px] font-mono font-semibold text-sky-700 dark:text-cyan-200"
            >
              <Gamepad2 size={14} className="text-sky-400 animate-pulse" />
              <span>GAMES</span>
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

      {/* Mobile Left Side Drawer — Unified Pro UI */}
      {drawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-[95] flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile side navigation"
        >
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/25"
          />

          <div className="relative z-10 w-72 max-w-[85vw] h-full p-2.5 gap-2.5 pro-sidebar-surface flex flex-col justify-between overflow-y-auto">
            <div className="glass-card p-3 space-y-2.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <a
                  href="#top"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-2.5 font-display font-bold text-ink-900 dark:text-paper-50 min-w-0"
                >
                  <BrandAvatar size="w-9 h-9" />
                  <div className="min-w-0 leading-tight">
                    <div className="text-base truncate">
                      {brandPrefix}<span className="gradient-text">{brandSuffix}</span>
                    </div>
                    <div className="font-mono text-[10px] font-normal text-ink-500 dark:text-slate-400 truncate">
                      {roleShort}
                    </div>
                  </div>
                </a>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="focus-ring w-8 h-8 rounded-lg border border-paper-200 dark:border-white/10 flex items-center justify-center text-ink-500 dark:text-ink-300 shrink-0"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-emerald-400/35 bg-emerald-500/10 font-mono text-[10.5px] text-emerald-700 dark:text-emerald-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{availabilityLabel}</span>
                </div>
                <button
                  type="button"
                  onClick={() => { setDrawerOpen(false); onOpenUiModal?.() }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 pro-sidebar-card font-mono text-[10.5px] theme-accent-text font-semibold"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Palette size={12} />
                    <span className="truncate">{activePresetName}</span>
                  </span>
                  <span className="text-[9px] text-ink-400">UI/BG</span>
                </button>
              </div>
            </div>

            <nav className="glass-card flex-1 p-2.5 space-y-1 font-mono text-xs overflow-y-auto min-h-0">
              {visibleLinks.map((l) => {
                const Icon = l.icon
                const isActive = activeSection === l.href.slice(1)
                return (
                  <a
                    key={l.href}
                    href={l.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-2.5 px-2.5 h-10 rounded-xl transition-all ${
                      isActive
                        ? 'pro-sidebar-nav-active text-ink-900 dark:text-white font-semibold'
                        : 'text-ink-700 dark:text-slate-300 hover:bg-paper-100 dark:hover:bg-white/5'
                    }`}
                  >
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${isActive ? 'pro-gradient-bg text-white' : 'bg-paper-100 dark:bg-white/[0.06] text-ink-500 dark:text-slate-400'}`}>
                      <Icon size={14} />
                    </span>
                    <span className="flex-1">{l.label}</span>
                  </a>
                )
              })}
            </nav>

            <div className="glass-card p-3 space-y-2.5 shrink-0">
              <div className="p-2.5 pro-sidebar-card space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false)
                    onOpenGames?.()
                  }}
                  className="w-full flex items-center justify-between px-3 h-9 rounded-xl border theme-accent-soft font-mono text-xs font-bold"
                >
                  <span className="inline-flex items-center gap-2">
                    <Gamepad2 size={15} />
                    <span>ARCADE 51+</span>
                  </span>
                  <Sparkles size={12} className="text-amber-400" />
                </button>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => launchSidebarGame('chess')}
                    className="flex items-center justify-center gap-1.5 h-9 rounded-xl border border-sky-400/40 bg-sky-500/10 text-sky-700 dark:text-sky-300 font-mono text-xs font-semibold"
                  >
                    <span>♟️</span>
                    <span>Chess</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => launchSidebarGame('tekken-3')}
                    className="flex items-center justify-center gap-1.5 h-9 rounded-xl border border-amber-400/50 bg-gradient-to-r from-amber-500/20 to-rose-500/20 text-amber-700 dark:text-amber-300 font-mono text-xs font-semibold"
                  >
                    <span>🥊</span>
                    <span>Tekken 3</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={scrollToContact}
                  className="flex items-center justify-center gap-1.5 h-9 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-mono text-xs font-bold"
                >
                  <Briefcase size={13} />
                  <span>Hire Me</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false)
                    onOpenResume?.()
                  }}
                  className="flex items-center justify-center gap-1.5 h-9 rounded-xl pro-gradient-bg text-white text-xs font-semibold"
                >
                  <FileText size={13} />
                  <span>Resume</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false)
                    onToggleEditMode?.()
                  }}
                  className={`flex items-center justify-center gap-1 h-8 rounded-xl border font-mono text-[10.5px] ${
                    editMode
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-400 font-semibold'
                      : 'border-sky-400/40 text-sky-600 dark:text-sky-400'
                  }`}
                >
                  <Pencil size={11} />
                  <span>{editMode ? 'Done' : 'Edit UI'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false)
                    onOpenUiModal?.()
                  }}
                  className="flex items-center justify-center gap-1 h-8 rounded-xl border border-paper-200 dark:border-white/15 theme-accent-text font-mono text-[10.5px]"
                >
                  <Palette size={11} />
                  <span>Themes</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false)
                    onOpenEditData?.()
                  }}
                  className="flex items-center justify-center gap-1 h-8 rounded-xl border border-violet-400/40 text-violet-600 dark:text-violet-400 font-mono text-[10.5px]"
                >
                  <SlidersHorizontal size={11} />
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
                  <span>Light</span>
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
                  <span>Dark</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
