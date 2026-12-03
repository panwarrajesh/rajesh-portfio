import React, { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Gamepad2,
  Search,
  Shuffle,
  Star,
  Trophy,
  Play,
  Users,
  Sparkles,
} from 'lucide-react'
import { ARCADE_NAV, GAMES_50 } from '../games/catalog50.js'
import {
  loadArcadeProfile,
  saveArcadeProfile,
  getLevelInfo,
  recordGameOutcome,
} from '../services/arcadeProfile.js'
import { playSfx } from '../services/arcadeSound.js'
import GamePlayer from './arcade/GamePlayer.jsx'
import {
  ProfileView,
  AchievementsView,
  LeaderboardView,
  MultiplayerView,
  SettingsView,
} from './arcade/ArcadeViews.jsx'

function GameCard({ game, best, isFav, onToggleFav, onPlay }) {
  return (
    <div className="group relative rounded-2xl border border-white/10 bg-[#0A0E1C]/90 backdrop-blur-xl overflow-hidden flex flex-col justify-between hover:border-sky-400/60 hover:-translate-y-1 hover:shadow-[0_12px_36px_-12px_rgba(56,189,248,0.35)] transition-all duration-300">
      {/* Cover Artwork */}
      <div className={`h-28 p-3.5 bg-gradient-to-br ${game.grad} border-b border-white/10 flex flex-col justify-between relative`}>
        <div className="flex items-center justify-between">
          <span className="px-2 py-0.5 rounded-md bg-black/50 border border-white/10 font-mono text-[10px] text-sky-300">
            #{String(game.num).padStart(2, '0')} · {game.cat}
          </span>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onToggleFav(game.id) }}
            aria-label={`Favorite ${game.title}`}
            className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
              isFav ? 'bg-amber-400/20 text-amber-300' : 'bg-black/40 text-slate-300 hover:text-amber-300'
            }`}
          >
            <Star size={13} className={isFav ? 'fill-amber-300' : ''} />
          </button>
        </div>

        <div className="flex items-end justify-between">
          <span className="text-4xl drop-shadow group-hover:scale-110 transition-transform">{game.icon}</span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/50 font-mono text-[10px] text-slate-200">
            <Users size={10} className="text-sky-400" />
            {game.players}
          </span>
        </div>
      </div>

      {/* Info & PLAY NOW */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-sm sm:text-base text-white group-hover:text-sky-300 transition-colors">
            {game.title}
          </h3>
          <p className="mt-1 text-xs text-slate-400 line-clamp-2 leading-relaxed">{game.desc}</p>
        </div>

        <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-amber-300">
            <Trophy size={12} />
            {best > 0 ? best : '—'}
          </span>
          <button
            type="button"
            onClick={() => { playSfx('click'); onPlay(game) }}
            className="focus-ring inline-flex items-center gap-1.5 px-3.5 h-8 rounded-lg bg-gradient-to-r from-sky-500 to-violet-500 text-white text-xs font-semibold hover:opacity-95 transition-opacity"
          >
            <Play size={11} className="fill-white" />
            <span>PLAY NOW</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default function GameArena({ open, onClose, initialGameId = null, onConsumeInitialGame }) {
  const [section, setSection] = useState('home')
  const [query, setQuery] = useState('')
  const [activeGame, setActiveGame] = useState(null)
  const [profile, setProfile] = useState(loadArcadeProfile)

  useEffect(() => {
    if (!open) {
      setActiveGame(null)
      return
    }
    if (initialGameId) {
      const found = GAMES_50.find((g) => g.id === initialGameId)
      if (found) setActiveGame(found)
      onConsumeInitialGame?.()
    }
  }, [open, initialGameId, onConsumeInitialGame])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (activeGame) setActiveGame(null)
        else onClose()
      }
    }
    const onLaunchGame = (e) => {
      const targetId = e.detail
      const found = GAMES_50.find((g) => g.id === targetId)
      if (found) setActiveGame(found)
    }
    window.addEventListener('launch-arcade-game', onLaunchGame)
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('launch-arcade-game', onLaunchGame)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, activeGame, onClose])

  const updateProfile = (next) => {
    setProfile(next)
    saveArcadeProfile(next)
  }

  const toggleFav = (id) => {
    const exists = profile.favorites.includes(id)
    const favorites = exists ? profile.favorites.filter((x) => x !== id) : [...profile.favorites, id]
    updateProfile({ ...profile, favorites })
  }

  const handleRecordOutcome = (payload) => {
    const res = recordGameOutcome(profile, payload)
    setProfile(res.profile)
    return res
  }

  const filteredGames = useMemo(() => {
    let base = GAMES_50
    if (section === 'popular') base = GAMES_50.filter((g) => g.popular)
    else if (section === 'two-player') base = GAMES_50.filter((g) => g.players.includes('2P'))
    else if (section === 'puzzle') base = GAMES_50.filter((g) => g.cat === 'Puzzle')
    else if (section === 'racing') base = GAMES_50.filter((g) => g.cat === 'Racing')
    else if (section === 'arcade') base = GAMES_50.filter((g) => g.cat === 'Arcade')
    else if (section === 'brain') base = GAMES_50.filter((g) => g.cat === 'Brain')
    else if (section === 'recent') {
      base = profile.recentlyPlayed.map((id) => GAMES_50.find((g) => g.id === id)).filter(Boolean)
    } else if (section === 'favorites') {
      base = GAMES_50.filter((g) => profile.favorites.includes(g.id))
    }

    const q = query.trim().toLowerCase()
    if (!q) return base
    return base.filter(
      (g) => g.title.toLowerCase().includes(q) || g.cat.toLowerCase().includes(q) || g.desc.toLowerCase().includes(q)
    )
  }, [section, query, profile.recentlyPlayed, profile.favorites])

  const playRandom = () => {
    const pool = filteredGames.length ? filteredGames : GAMES_50
    const g = pool[Math.floor(Math.random() * pool.length)]
    playSfx('click')
    setActiveGame(g)
  }

  if (!open) return null
  const lvl = getLevelInfo(profile.xp)

  if (activeGame) {
    return (
      <div className="fixed inset-0 z-[130] flex flex-col bg-[#04050B] reveal-in">
        <GamePlayer
          game={activeGame}
          isFav={profile.favorites.includes(activeGame.id)}
          onToggleFav={toggleFav}
          onBack={() => setActiveGame(null)}
          onRecordOutcome={handleRecordOutcome}
        />
      </div>
    )
  }

  const isGameListSection = !['multiplayer', 'leaderboard', 'achievements', 'profile', 'settings'].includes(section)

  return (
    <div
      className="fixed inset-0 z-[130] bg-[#04050B] text-white flex flex-col overflow-hidden reveal-in"
      role="dialog"
      aria-modal="true"
      aria-label="RAJESH ARCADE Gaming Platform"
    >
      {/* Top Arcade Header */}
      <header className="shrink-0 border-b border-white/10 bg-[#080B18]/90 backdrop-blur-xl px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="focus-ring inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-white/15 bg-white/5 text-xs font-mono text-slate-200 hover:border-sky-400"
          >
            <ArrowLeft size={13} />
            <span>Portfolio</span>
          </button>

          <div className="flex items-center gap-2 font-display font-bold text-sm sm:text-base truncate">
            <Gamepad2 size={18} className="text-sky-400 shrink-0" />
            <span className="gradient-text tracking-wide">RAJESH ARCADE</span>
          </div>
        </div>

        {/* Search + Random + Profile Pill */}
        <div className="flex items-center gap-2 sm:gap-3">
          {isGameListSection && (
            <div className="relative hidden md:block w-56 lg:w-64">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${GAMES_50.length} games...`}
                className="w-full h-8 pl-8 pr-3 rounded-lg border border-white/15 bg-black/40 text-xs font-mono text-white placeholder:text-slate-400 outline-none focus:border-sky-400"
              />
            </div>
          )}

          <button
            type="button"
            onClick={playRandom}
            className="focus-ring inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-gradient-to-r from-sky-500 to-violet-500 text-white text-xs font-semibold"
          >
            <Shuffle size={13} />
            <span className="hidden sm:inline">Surprise Me</span>
          </button>

          <button
            type="button"
            onClick={() => setSection('profile')}
            className="focus-ring inline-flex items-center gap-2 px-2.5 h-8 rounded-lg border border-white/15 bg-white/5 text-xs font-mono"
          >
            <span>{profile.avatar}</span>
            <span className="hidden sm:inline text-sky-300">Lv.{lvl.level}</span>
          </button>
        </div>
      </header>

      {/* Body Layout: Left Sidebar + Main Launcher */}
      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-56 shrink-0 flex-col border-r border-white/10 bg-[#060915] p-3 overflow-y-auto space-y-1">
          <div className="mb-2 pb-2.5 border-b border-white/10 space-y-1.5">
            <div className="px-2 font-mono text-[9.5px] uppercase tracking-widest text-amber-300/80">
              Featured 2 Games
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'chess', label: 'Chess', icon: '♟️', cls: 'border-sky-400/35 bg-sky-500/15 text-sky-200 hover:border-sky-400' },
                { id: 'tekken-3', label: 'Tekken 3', icon: '🥊', cls: 'border-amber-400/40 bg-amber-500/15 text-amber-200 hover:border-amber-400' },
              ].map((fg) => (
                <button
                  key={fg.id}
                  type="button"
                  onClick={() => {
                    playSfx('click')
                    const found = GAMES_50.find((g) => g.id === fg.id)
                    if (found) setActiveGame(found)
                  }}
                  className={`flex items-center justify-center gap-1 h-8 px-1.5 rounded-lg border font-mono text-[10.5px] font-semibold transition-colors ${fg.cls}`}
                >
                  <span>{fg.icon}</span>
                  <span className="truncate">{fg.label}</span>
                </button>
              ))}
            </div>
          </div>

          {ARCADE_NAV.map((item) => {
            const active = section === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => { setSection(item.id); playSfx('click') }}
                className={`w-full text-left px-3 py-2 rounded-xl font-mono text-xs transition-colors ${
                  active
                    ? 'bg-gradient-to-r from-sky-500/20 to-violet-500/20 border border-sky-400/40 text-white font-semibold'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Mobile Section Pills + Search */}
          <div className="lg:hidden space-y-3">
            {isGameListSection && (
              <div className="relative">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search ${GAMES_50.length} games...`}
                  className="w-full h-9 pl-8 pr-3 rounded-lg border border-white/15 bg-white/5 text-xs font-mono text-white"
                />
              </div>
            )}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {ARCADE_NAV.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`px-3 py-1.5 rounded-lg font-mono text-[11px] whitespace-nowrap ${
                    section === item.id
                      ? 'bg-gradient-to-r from-sky-500 to-violet-500 text-white font-semibold'
                      : 'border border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Home Featured Banner */}
          {section === 'home' && !query && (
            <div className="rounded-2xl border border-sky-400/30 bg-gradient-to-r from-sky-500/15 via-violet-500/15 to-cyan-500/15 p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 font-mono text-[10.5px] uppercase">
                  <Sparkles size={11} /> 50 Complete Playable Games · 0 Cost
                </span>
                <h1 className="font-display font-bold text-2xl sm:text-3xl text-white">
                  Welcome to RAJESH ARCADE
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
                  Play Chess, Ludo, Sudoku, 2-Player Air Hockey, Tank Battle, Car Racing, Space Shooter,
                  Fruit Slice, 2048 &amp; more — right in your browser with XP, Levels &amp; Achievements.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const tekken = GAMES_50.find((g) => g.id === 'tekken-3')
                    if (tekken) {
                      playSfx('click')
                      setActiveGame(tekken)
                    }
                  }}
                  className="px-4 h-10 rounded-xl bg-gradient-to-r from-amber-500 via-rose-500 to-violet-600 text-white font-display font-bold text-xs shadow-[0_0_24px_rgba(245,158,11,0.4)] hover:scale-[1.03] transition-transform"
                >
                  🥊 Play Tekken 3
                </button>
                <button
                  type="button"
                  onClick={() => setSection('two-player')}
                  className="px-4 h-10 rounded-xl border border-violet-400/40 bg-violet-500/20 text-violet-200 font-mono text-xs font-semibold"
                >
                  ⚔️ 2 Player Mode
                </button>
                <button
                  type="button"
                  onClick={playRandom}
                  className="px-5 h-10 rounded-xl bg-gradient-to-r from-sky-500 to-violet-500 text-white font-semibold text-xs"
                >
                  ▶ Play Random Game
                </button>
              </div>
            </div>
          )}

          {/* Render Active Dashboard View */}
          {section === 'profile' && <ProfileView profile={profile} onUpdateProfile={updateProfile} />}
          {section === 'achievements' && <AchievementsView profile={profile} />}
          {section === 'leaderboard' && <LeaderboardView profile={profile} />}
          {section === 'multiplayer' && (
            <MultiplayerView
              profile={profile}
              onUpdateProfile={updateProfile}
              onOpenTwoPlayer={() => setSection('two-player')}
            />
          )}
          {section === 'settings' && <SettingsView onResetProfile={updateProfile} />}

          {isGameListSection && (
            <>
              <div className="flex items-center justify-between font-mono text-xs text-slate-400">
                <span>
                  {ARCADE_NAV.find((n) => n.id === section)?.label} · {filteredGames.length} Games
                </span>
                <span>Esc to exit arcade</span>
              </div>

              {filteredGames.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/5 p-10 text-center font-mono text-xs text-slate-400">
                  No games in this view yet. Try playing a match or clearing your search!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 pb-8">
                  {filteredGames.map((game) => (
                    <GameCard
                      key={game.id}
                      game={game}
                      best={profile.highScores[game.id] || 0}
                      isFav={profile.favorites.includes(game.id)}
                      onToggleFav={toggleFav}
                      onPlay={setActiveGame}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  )
}
