/**
 * Player profile, XP/Leveling, high scores, favorites, history, and gameplay achievements.
 */

const PROFILE_KEY = 'rajesh-arcade-profile-v1'

export const AVATARS = ['🎮', '🚀', '⚡', '🐉', '👾', '🦊', '🏆', '🤖']

export const ACHIEVEMENTS_DEF = [
  { id: 'first-victory', title: 'First Victory', desc: 'Win or complete your first match', icon: '🏆', xp: 50 },
  { id: 'ten-games', title: '10 Games Completed', desc: 'Finish 10 total game sessions', icon: '🎯', xp: 100 },
  { id: 'fifty-games', title: '50 Games Completed', desc: 'Finish 50 total game sessions', icon: '🔥', xp: 300 },
  { id: 'puzzle-expert', title: 'Puzzle Expert', desc: 'Win 3 Puzzle or Brain games', icon: '🧩', xp: 120 },
  { id: 'speed-champion', title: 'Speed Champion', desc: 'Score 100+ in Racing or Reflex', icon: '⚡', xp: 120 },
  { id: 'two-player-champ', title: 'Two Player Champion', desc: 'Complete 3 Two-Player matches', icon: '⚔️', xp: 150 },
  { id: 'gaming-master', title: 'Gaming Master', desc: 'Reach Level 5 in Rajesh Arcade', icon: '👑', xp: 250 },
]

export const DEFAULT_PROFILE = {
  name: 'Player One',
  avatar: '🎮',
  xp: 0,
  totalPlayed: 0,
  wins: 0,
  losses: 0,
  puzzleWins: 0,
  twoPlayerPlayed: 0,
  speedBest: false,
  highScores: {},
  favorites: [],
  recentlyPlayed: [],
  history: [],
  achievements: [],
  socketUrl: '',
}

export function loadArcadeProfile() {
  if (typeof window === 'undefined') return DEFAULT_PROFILE
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY)
    if (!raw) return DEFAULT_PROFILE
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_PROFILE
  }
}

export function saveArcadeProfile(profile) {
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
  } catch {}
}

export function getLevelInfo(xp) {
  const level = Math.floor(xp / 150) + 1
  const currentXp = xp % 150
  const pct = Math.min(100, Math.round((currentXp / 150) * 100))
  return { level, currentXp, neededXp: 150, pct }
}

export function recordGameOutcome(prevProfile, { game, score = 0, won = false, lost = false }) {
  const next = {
    ...prevProfile,
    highScores: { ...prevProfile.highScores },
    achievements: [...prevProfile.achievements],
    recentlyPlayed: [game.id, ...prevProfile.recentlyPlayed.filter((id) => id !== game.id)].slice(0, 12),
    history: [
      {
        id: `${game.id}-${Date.now()}`,
        gameId: game.id,
        title: game.title,
        cat: game.cat,
        score,
        won,
        at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
      ...prevProfile.history,
    ].slice(0, 30),
  }

  next.totalPlayed += 1
  if (won) next.wins += 1
  if (lost) next.losses += 1
  if (won && (game.cat === 'Puzzle' || game.cat === 'Brain')) next.puzzleWins += 1
  if (game.players === '2P') next.twoPlayerPlayed += 1
  if ((game.cat === 'Racing' || game.cat === 'Brain') && score >= 100) next.speedBest = true

  const prevBest = next.highScores[game.id] || 0
  if (score > prevBest) next.highScores[game.id] = score

  let earnedXp = won ? 45 : 20
  if (score >= 100) earnedXp += 15
  next.xp += earnedXp

  const unlock = (id) => {
    if (!next.achievements.includes(id)) {
      next.achievements.push(id)
      const def = ACHIEVEMENTS_DEF.find((a) => a.id === id)
      if (def) next.xp += def.xp
    }
  }

  if (next.wins >= 1) unlock('first-victory')
  if (next.totalPlayed >= 10) unlock('ten-games')
  if (next.totalPlayed >= 50) unlock('fifty-games')
  if (next.puzzleWins >= 3) unlock('puzzle-expert')
  if (next.speedBest) unlock('speed-champion')
  if (next.twoPlayerPlayed >= 3) unlock('two-player-champ')
  if (getLevelInfo(next.xp).level >= 5) unlock('gaming-master')

  saveArcadeProfile(next)
  const newlyUnlocked = next.achievements.filter((id) => !prevProfile.achievements.includes(id))
  return { profile: next, earnedXp, newlyUnlocked }
}
