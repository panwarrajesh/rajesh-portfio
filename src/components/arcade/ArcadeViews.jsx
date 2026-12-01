import React, { useState } from 'react'
import { Trophy, Award, Globe, Settings, RotateCcw, Check } from 'lucide-react'
import { AVATARS, ACHIEVEMENTS_DEF, getLevelInfo, DEFAULT_PROFILE } from '../../services/arcadeProfile.js'
import { GAMES_50 } from '../../games/catalog50.js'
import { isSoundEnabled, setSoundEnabled } from '../../services/arcadeSound.js'

export function ProfileView({ profile, onUpdateProfile }) {
  const [name, setName] = useState(profile.name)
  const lvl = getLevelInfo(profile.xp)

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-500/30 to-violet-500/30 border border-sky-400/40 flex items-center justify-center text-3xl">
              {profile.avatar}
            </div>
            <div>
              <h2 className="font-display font-bold text-xl text-white">{profile.name}</h2>
              <p className="font-mono text-xs text-sky-400">Level {lvl.level} · {profile.xp} Total XP</p>
            </div>
          </div>
          <div className="w-full sm:w-56 space-y-1">
            <div className="flex justify-between font-mono text-[10px] text-slate-400">
              <span>Next Level</span>
              <span>{lvl.currentXp} / {lvl.neededXp} XP</span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-sky-400 to-violet-500" style={{ width: `${lvl.pct}%` }} />
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-white/10">
          <div>
            <label className="block font-mono text-[11px] text-slate-400 mb-1.5">Player Name</label>
            <div className="flex gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="flex-1 h-9 px-3 rounded-lg border border-white/15 bg-black/40 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => onUpdateProfile({ ...profile, name: name.trim() || 'Player One' })}
                className="px-3 h-9 rounded-lg bg-sky-500 text-white text-xs font-semibold"
              >
                Save
              </button>
            </div>
          </div>

          <div>
            <label className="block font-mono text-[11px] text-slate-400 mb-1.5">Select Avatar</label>
            <div className="flex flex-wrap gap-1.5">
              {AVATARS.map((av) => (
                <button
                  key={av}
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, avatar: av })}
                  className={`w-9 h-9 rounded-lg border text-lg ${
                    profile.avatar === av ? 'border-sky-400 bg-sky-500/20' : 'border-white/10 bg-white/5'
                  }`}
                >
                  {av}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 pt-2">
          {[
            { l: 'Games Played', v: profile.totalPlayed },
            { l: 'Victories', v: profile.wins },
            { l: 'Losses', v: profile.losses },
          ].map((s) => (
            <div key={s.l} className="rounded-xl border border-white/10 bg-black/30 p-3 text-center">
              <div className="font-display font-bold text-xl text-white">{s.v}</div>
              <div className="font-mono text-[10px] text-slate-400">{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* History */}
      <div className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-3">
        <h3 className="font-display font-bold text-sm text-white">Recent Match History</h3>
        {profile.history.length === 0 ? (
          <p className="font-mono text-xs text-slate-400">Play any game to start recording match history.</p>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {profile.history.map((h) => (
              <div key={h.id} className="flex items-center justify-between px-3 py-2 rounded-lg bg-black/30 border border-white/10 font-mono text-xs">
                <span>{h.title}</span>
                <span className={h.won ? 'text-emerald-400' : 'text-slate-400'}>
                  {h.won ? 'WIN' : 'DONE'} · {h.score} pts · {h.at}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export function AchievementsView({ profile }) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {ACHIEVEMENTS_DEF.map((a) => {
        const unlocked = profile.achievements.includes(a.id)
        return (
          <div
            key={a.id}
            className={`rounded-2xl border p-5 space-y-2 transition-all ${
              unlocked
                ? 'border-amber-400/50 bg-amber-400/10'
                : 'border-white/10 bg-white/5 opacity-60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-2xl">{a.icon}</span>
              <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-black/40 text-amber-300">
                +{a.xp} XP
              </span>
            </div>
            <h3 className="font-display font-bold text-base text-white">{a.title}</h3>
            <p className="text-xs text-slate-300">{a.desc}</p>
            <div className="font-mono text-[10px] text-sky-400 flex items-center gap-1">
              {unlocked ? <><Check size={12} /> Unlocked</> : <><Award size={12} /> Locked — play to unlock</>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function LeaderboardView({ profile }) {
  const entries = Object.entries(profile.highScores)
    .map(([id, score]) => {
      const game = GAMES_50.find((g) => g.id === id)
      return { id, title: game?.title || id, icon: game?.icon || '🎮', cat: game?.cat || 'Arcade', score }
    })
    .sort((a, b) => b.score - a.score)

  return (
    <div className="max-w-3xl mx-auto rounded-2xl border border-white/10 bg-white/5 p-6 space-y-4">
      <div className="flex items-center gap-2 font-display font-bold text-lg text-white">
        <Trophy size={18} className="text-amber-400" />
        <span>Personal High Scores Leaderboard</span>
      </div>
      {entries.length === 0 ? (
        <p className="font-mono text-xs text-slate-400">No scores recorded yet. Play any game to set your first record!</p>
      ) : (
        <div className="space-y-2">
          {entries.map((e, idx) => (
            <div key={e.id} className="flex items-center justify-between px-4 py-3 rounded-xl bg-black/35 border border-white/10 font-mono text-xs">
              <div className="flex items-center gap-3">
                <span className="text-amber-400 font-bold">#{idx + 1}</span>
                <span className="text-lg">{e.icon}</span>
                <span>{e.title}</span>
              </div>
              <span className="text-cyan-300 font-bold">{e.score} pts</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function MultiplayerView({ profile, onUpdateProfile, onOpenTwoPlayer }) {
  const [socketUrl, setSocketUrl] = useState(profile.socketUrl || '')
  const [roomCode, setRoomCode] = useState('')
  const [createdCode, setCreatedCode] = useState('')
  const [note, setNote] = useState('')

  const createRoom = () => {
    if (!socketUrl.trim()) {
      setNote('Online rooms require a running Socket.IO server URL. Configure one below, or use 2-Player Local Mode on one device!')
      return
    }
    const code = `RAJ-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
    setCreatedCode(code)
    setNote(`Room ${code} prepared for Socket.IO server: ${socketUrl}`)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="rounded-2xl border border-sky-400/30 bg-sky-500/10 p-5 space-y-2">
        <div className="flex items-center gap-2 font-display font-bold text-base text-white">
          <Globe size={17} className="text-sky-400" />
          <span>Online Multiplayer (Socket.IO Configuration)</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          Real-time online room synchronization requires a live Node.js + Socket.IO server. Local 2-Player games on this platform are labeled honestly as <strong>2P Local</strong> (same device).
        </p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-4">
        <div>
          <label className="block font-mono text-[11px] text-slate-400 mb-1">Socket.IO Backend URL</label>
          <div className="flex gap-2">
            <input
              value={socketUrl}
              onChange={(e) => setSocketUrl(e.target.value)}
              placeholder="wss://your-socket-server.example.com"
              className="flex-1 h-9 px-3 rounded-lg border border-white/15 bg-black/40 text-xs font-mono text-white"
            />
            <button
              type="button"
              onClick={() => { onUpdateProfile({ ...profile, socketUrl }); setNote('Socket.IO URL saved.') }}
              className="px-4 h-9 rounded-lg bg-sky-500 text-white text-xs font-semibold"
            >
              Save URL
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-white/10">
          <div className="space-y-2">
            <button type="button" onClick={createRoom} className="w-full h-9 rounded-lg bg-violet-500 text-white text-xs font-semibold">
              Create Online Room
            </button>
            {createdCode && <div className="font-mono text-xs text-cyan-300">Room Code: {createdCode}</div>}
          </div>

          <div className="flex gap-2">
            <input
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value)}
              placeholder="Enter Room Code..."
              className="flex-1 h-9 px-3 rounded-lg border border-white/15 bg-black/40 text-xs font-mono text-white uppercase"
            />
            <button type="button" onClick={createRoom} className="px-4 h-9 rounded-lg border border-white/15 text-xs font-mono">
              Join
            </button>
          </div>
        </div>

        {note && <p className="font-mono text-xs text-amber-300">{note}</p>}

        <div className="pt-3 border-t border-white/10 flex items-center justify-between">
          <span className="font-mono text-xs text-slate-400">Want instant 2-Player battle right now?</span>
          <button type="button" onClick={onOpenTwoPlayer} className="px-4 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-mono text-xs">
            Play 2P Local Now →
          </button>
        </div>
      </div>
    </div>
  )
}

export function SettingsView({ onResetProfile }) {
  const [sound, setSound] = useState(isSoundEnabled)

  return (
    <div className="max-w-lg mx-auto rounded-2xl border border-white/10 bg-white/5 p-6 space-y-5">
      <div className="flex items-center gap-2 font-display font-bold text-lg text-white">
        <Settings size={18} className="text-sky-400" />
        <span>Arcade Settings</span>
      </div>

      <div className="flex items-center justify-between py-3 border-y border-white/10">
        <div>
          <div className="font-display font-semibold text-sm text-white">Arcade Sound Effects</div>
          <div className="font-mono text-[11px] text-slate-400">Synthesized Web Audio SFX</div>
        </div>
        <button
          type="button"
          onClick={() => { const next = !sound; setSound(next); setSoundEnabled(next) }}
          className={`px-4 h-8 rounded-lg font-mono text-xs ${sound ? 'bg-sky-500 text-white' : 'bg-white/10 text-slate-300'}`}
        >
          {sound ? 'ON' : 'OFF'}
        </button>
      </div>

      <button
        type="button"
        onClick={() => onResetProfile(DEFAULT_PROFILE)}
        className="inline-flex items-center gap-2 px-4 h-9 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-300 font-mono text-xs"
      >
        <RotateCcw size={13} />
        <span>Reset Local Profile &amp; Scores</span>
      </button>
    </div>
  )
}
