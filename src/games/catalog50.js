/**
 * RAJESH ARCADE — 50 Complete Playable Games Catalog
 */

export const ARCADE_NAV = [
  { id: 'home', label: 'Home' },
  { id: 'all', label: 'All Games' },
  { id: 'popular', label: 'Popular Games' },
  { id: 'two-player', label: '2 Player Games' },
  { id: 'multiplayer', label: 'Multiplayer' },
  { id: 'puzzle', label: 'Puzzle Games' },
  { id: 'racing', label: 'Racing Games' },
  { id: 'arcade', label: 'Arcade Games' },
  { id: 'brain', label: 'Brain Games' },
  { id: 'recent', label: 'Recently Played' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'leaderboard', label: 'Leaderboard' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'profile', label: 'Player Profile' },
  { id: 'settings', label: 'Settings' },
]

export const GAMES_50 = [
  // ================= CLASSIC GAMES (1-10) =================
  { id: 'chess', num: 1, title: 'Grandmaster Chess', cat: 'Classic', players: '1P / 2P', popular: true, icon: '♟️', grad: 'from-amber-600/30 via-emerald-600/20 to-sky-500/20', desc: 'Realistic tournament Staunton Chess with Castling, Promotion, Checkmate AI, live clocks, Move Log & 3 wooden/marble boards.', controls: 'Tap any piece to view legal dots/capture rings' },
  { id: 'ludo', num: 2, title: 'Ludo', cat: 'Classic', players: '1P / 2P', popular: true, icon: '🎲', grad: 'from-amber-500/30 to-rose-500/20', desc: 'Roll 6 to enter, race tokens around the board, capture rivals.', controls: 'Roll Dice & click highlighted token' },
  { id: 'tic-tac-toe', num: 3, title: 'Tic Tac Toe', cat: 'Classic', players: '1P', popular: false, icon: '⭕', grad: 'from-sky-500/30 to-cyan-500/20', desc: 'Classic 3x3 strategy against Minimax AI.', controls: 'Click / tap any empty cell' },
  { id: 'snake', num: 4, title: 'Snake', cat: 'Classic', players: '1P', popular: true, icon: '🐍', grad: 'from-emerald-500/30 to-cyan-500/20', desc: 'Eat glowing orbs, grow longer, avoid walls and yourself.', controls: 'Arrow keys / WASD or D-Pad' },
  { id: 'sudoku', num: 5, title: 'Sudoku', cat: 'Puzzle', players: '1P', popular: true, icon: '🔢', grad: 'from-indigo-500/30 to-purple-500/20', desc: '9x9 classic number logic with conflict checks & hints.', controls: 'Select cell & pick 1–9' },
  { id: 'minesweeper', num: 6, title: 'Minesweeper', cat: 'Puzzle', players: '1P', popular: false, icon: '💣', grad: 'from-rose-500/30 to-orange-500/20', desc: 'Uncover safe tiles using adjacent mine clues & flags.', controls: 'Click to dig · Toggle Flag mode' },
  { id: 'checkers', num: 7, title: 'Checkers', cat: 'Classic', players: '1P / 2P', popular: false, icon: '🔴', grad: 'from-red-500/30 to-violet-500/20', desc: 'Diagonal jumps, captures, and King promotions.', controls: 'Click piece then target diagonal square' },
  { id: 'memory-match', num: 8, title: 'Memory Match', cat: 'Brain', players: '1P', popular: false, icon: '🃏', grad: 'from-cyan-500/30 to-blue-600/20', desc: 'Flip cards and match all pairs in minimal moves.', controls: 'Click / tap cards to flip' },
  { id: 'dominoes', num: 9, title: 'Dominoes', cat: 'Classic', players: '1P', popular: false, icon: '🁣', grad: 'from-slate-500/30 to-sky-500/20', desc: 'Match chain pips against the AI bot.', controls: 'Click matching domino tile' },
  { id: 'connect-four', num: 10, title: 'Connect Four', cat: 'Classic', players: '1P / 2P', popular: true, icon: '🟡', grad: 'from-amber-400/30 to-blue-500/20', desc: 'Drop discs into columns to connect 4 in a row.', controls: 'Click / tap column to drop disc' },

  // ================= TWO PLAYER GAMES (11-20) =================
  { id: 'air-hockey-2p', num: 11, title: 'Air Hockey', cat: '2 Player', players: '2P', popular: true, icon: '🏒', grad: 'from-blue-600/35 to-rose-500/30', desc: 'High-speed puck physics duel on one screen.', controls: 'P1: WASD/Touch Left · P2: Arrows/Touch Right' },
  { id: 'pong-2p', num: 12, title: '2 Player Pong', cat: '2 Player', players: '2P', popular: true, icon: '🏓', grad: 'from-sky-500/30 to-red-500/30', desc: 'Neon paddle rally with spin physics and match rounds.', controls: 'P1: W/S · P2: ↑/↓ (or touch pads)' },
  { id: 'racing-2p', num: 13, title: '2 Player Racing', cat: 'Racing', players: '2P', popular: true, icon: '🏎️', grad: 'from-blue-500/30 to-red-500/30', desc: 'Dual-lane speed showdown avoiding traffic obstacles.', controls: 'P1: A/D · P2: ←/→' },
  { id: 'tank-battle-2p', num: 14, title: '2 Player Tank Battle', cat: '2 Player', players: '2P', popular: true, icon: '🛡️', grad: 'from-indigo-600/30 to-rose-600/30', desc: 'Arena tank combat with cover walls and cannon fire.', controls: 'P1: WASD + F · P2: Arrows + Enter' },
  { id: 'basketball-2p', num: 15, title: '2 Player Basketball', cat: '2 Player', players: '2P', popular: false, icon: '🏀', grad: 'from-orange-500/30 to-blue-600/25', desc: 'Head-to-head arc shooting duel for most baskets.', controls: 'P1: W/Space · P2: ↑/Enter' },
  { id: 'football-2p', num: 16, title: '2 Player Football', cat: '2 Player', players: '2P', popular: true, icon: '⚽', grad: 'from-emerald-500/30 to-blue-500/30', desc: 'Top-down 2-player pitch striker match.', controls: 'P1: WASD · P2: Arrow Keys' },
  { id: 'boxing-2p', num: 17, title: '2 Player Boxing', cat: '2 Player', players: '2P', popular: false, icon: '🥊', grad: 'from-rose-600/30 to-amber-500/25', desc: 'Fast jab, block, and KO stamina ring battle.', controls: 'P1: A/S/D · P2: ←/↓/→' },
  { id: 'archery-2p', num: 18, title: '2 Player Archery', cat: '2 Player', players: '2P', popular: false, icon: '🏹', grad: 'from-cyan-500/30 to-rose-500/25', desc: 'Turn-based wind & power bow accuracy duel.', controls: 'Hold & release Fire button' },
  { id: 'tic-tac-toe-2p', num: 19, title: '2 Player Tic Tac Toe', cat: '2 Player', players: '2P', popular: false, icon: '❌', grad: 'from-blue-500/30 to-red-500/30', desc: 'Pass-and-play multi-round X vs O match.', controls: 'Click / tap cells alternately' },
  { id: 'battle-arena-2p', num: 20, title: '2 Player Battle Arena', cat: '2 Player', players: '2P', popular: false, icon: '⚔️', grad: 'from-violet-600/30 to-rose-500/30', desc: 'Laser blaster arena duel with dash & shields.', controls: 'P1: WASD + F · P2: Arrows + Enter' },

  // ================= ARCADE GAMES (21-30) =================
  { id: 'space-shooter', num: 21, title: 'Space Shooter', cat: 'Arcade', players: '1P', popular: true, icon: '🚀', grad: 'from-sky-500/30 to-purple-600/30', desc: 'Blast enemy starfighter waves with auto-lasers.', controls: 'Mouse, touch drag, or ←/→' },
  { id: 'brick-breaker', num: 22, title: 'Brick Breaker', cat: 'Arcade', players: '1P', popular: true, icon: '🧱', grad: 'from-violet-500/30 to-cyan-500/25', desc: 'Shatter neon brick walls without dropping the ball.', controls: 'Mouse, touch drag, or ←/→' },
  { id: 'flappy-bird', num: 23, title: 'Flappy Cyber', cat: 'Arcade', players: '1P', popular: true, icon: '🐦', grad: 'from-cyan-500/30 to-emerald-500/25', desc: 'Tap to stay airborne and weave through laser gates.', controls: 'Space / ↑ / Click / Tap' },
  { id: 'fruit-ninja', num: 24, title: 'Fruit Slice', cat: 'Arcade', players: '1P', popular: true, icon: '🍉', grad: 'from-rose-500/30 to-amber-500/25', desc: 'Swipe blade across flying fruits and dodge bombs.', controls: 'Swipe mouse or finger across screen' },
  { id: 'endless-runner', num: 25, title: 'Endless Runner', cat: 'Arcade', players: '1P', popular: false, icon: '🏃', grad: 'from-blue-500/30 to-indigo-500/25', desc: 'Sprint and leap over incoming cyber barriers.', controls: 'Space / ↑ / Tap to jump' },
  { id: 'bubble-shooter', num: 26, title: 'Bubble Shooter', cat: 'Arcade', players: '1P', popular: false, icon: '🫧', grad: 'from-cyan-400/30 to-violet-500/25', desc: 'Aim & launch colored orbs to pop matching clusters.', controls: 'Aim & click / tap to shoot' },
  { id: 'zombie-survival', num: 27, title: 'Zombie Survival', cat: 'Arcade', players: '1P', popular: true, icon: '🧟', grad: 'from-emerald-600/30 to-rose-600/25', desc: '360° arena defense against incoming zombie waves.', controls: 'WASD/Arrows move · Mouse/Tap shoots' },
  { id: 'platform-jump', num: 28, title: 'Platform Jump', cat: 'Arcade', players: '1P', popular: false, icon: '🦘', grad: 'from-sky-400/30 to-violet-500/25', desc: 'Bounce upward across moving cyber platforms.', controls: '←/→ or A/D or touch sides' },
  { id: 'alien-attack', num: 29, title: 'Alien Attack', cat: 'Arcade', players: '1P', popular: false, icon: '👾', grad: 'from-purple-600/30 to-rose-500/25', desc: 'Fast-paced invader defense with escalating waves.', controls: 'Mouse, touch drag, or ←/→' },
  { id: 'tower-defense', num: 30, title: 'Tower Defense', cat: 'Arcade', players: '1P', popular: false, icon: '🏰', grad: 'from-indigo-500/30 to-cyan-500/25', desc: 'Place auto-turrets along the path to stop invaders.', controls: 'Click grid slot to deploy turret' },

  // ================= RACING GAMES (31-35) =================
  { id: 'car-racing', num: 31, title: 'Car Racing', cat: 'Racing', players: '1P', popular: true, icon: '🚗', grad: 'from-sky-500/30 to-blue-700/30', desc: 'High-speed highway overtaking with nitro boosts.', controls: '←/→ or A/D or touch buttons' },
  { id: 'bike-racing', num: 32, title: 'Bike Racing', cat: 'Racing', players: '1P', popular: false, icon: '🏍️', grad: 'from-amber-500/30 to-rose-600/25', desc: 'Lean & weave superbike through narrow lane gaps.', controls: '←/→ or A/D or touch buttons' },
  { id: 'traffic-racer', num: 33, title: 'Traffic Racer', cat: 'Racing', players: '1P', popular: false, icon: '🚦', grad: 'from-cyan-500/30 to-indigo-600/25', desc: 'Score near-miss bonuses in heavy multi-lane traffic.', controls: '←/→ or A/D or touch buttons' },
  { id: 'drift-challenge', num: 34, title: 'Drift Challenge', cat: 'Racing', players: '1P', popular: false, icon: '💨', grad: 'from-violet-500/30 to-sky-500/25', desc: 'Hold smooth drift angles around glowing track curves.', controls: '←/→ steer · Space drift' },
  { id: 'drag-racing', num: 35, title: 'Drag Racing', cat: 'Racing', players: '1P', popular: false, icon: '🏁', grad: 'from-rose-500/30 to-amber-500/25', desc: 'Hit perfect RPM shifts across a quarter-mile strip.', controls: 'Press Space / Shift button in green zone' },

  // ================= BRAIN & PUZZLE GAMES (36-45) =================
  { id: 'game-2048', num: 36, title: '2048', cat: 'Puzzle', players: '1P', popular: true, icon: '🔟', grad: 'from-amber-500/30 to-violet-500/25', desc: 'Slide & merge numbered tiles to reach 2048.', controls: 'Arrow keys or on-screen buttons' },
  { id: 'word-search', num: 37, title: 'Word Search', cat: 'Puzzle', players: '1P', popular: false, icon: '🔤', grad: 'from-sky-500/30 to-emerald-500/25', desc: 'Find hidden tech words in a 10x10 letter matrix.', controls: 'Click letters to highlight words' },
  { id: 'jigsaw-puzzle', num: 38, title: 'Jigsaw Puzzle', cat: 'Puzzle', players: '1P', popular: false, icon: '🧩', grad: 'from-purple-500/30 to-pink-500/25', desc: 'Swap and assemble mosaic tiles into the complete pattern.', controls: 'Click two tiles to swap positions' },
  { id: 'number-puzzle', num: 39, title: 'Number Puzzle', cat: 'Puzzle', players: '1P', popular: false, icon: '🔢', grad: 'from-blue-500/30 to-cyan-500/25', desc: 'Classic 15-tile sliding puzzle in fewest moves.', controls: 'Click tile adjacent to empty slot' },
  { id: 'color-match', num: 40, title: 'Color Match', cat: 'Brain', players: '1P', popular: false, icon: '🎨', grad: 'from-rose-500/30 to-cyan-500/25', desc: 'Stroop test: match the ink color, ignore the word.', controls: 'Click matching color button' },
  { id: 'simon-says', num: 41, title: 'Simon Says', cat: 'Brain', players: '1P', popular: false, icon: '💡', grad: 'from-amber-400/30 to-sky-500/25', desc: 'Memorize and repeat ever-longer light sequences.', controls: 'Click glowing pads in order' },
  { id: 'reaction-test', num: 42, title: 'Reaction Test', cat: 'Brain', players: '1P', popular: true, icon: '⚡', grad: 'from-emerald-500/30 to-sky-500/25', desc: 'Measure millisecond reflex speed on green flash.', controls: 'Click / tap as soon as screen turns green' },
  { id: 'typing-speed', num: 43, title: 'Typing Speed Challenge', cat: 'Brain', players: '1P', popular: true, icon: '⌨️', grad: 'from-indigo-500/30 to-cyan-400/25', desc: 'Type real code snippets fast for live WPM score.', controls: 'Keyboard typing' },
  { id: 'pattern-memory', num: 44, title: 'Pattern Memory', cat: 'Brain', players: '1P', popular: false, icon: '🧠', grad: 'from-violet-500/30 to-sky-500/25', desc: 'Recall highlighted matrix tiles after brief flash.', controls: 'Tap memorized grid squares' },
  { id: 'math-challenge', num: 45, title: 'Math Challenge', cat: 'Brain', players: '1P', popular: false, icon: '➕', grad: 'from-sky-500/30 to-indigo-500/25', desc: 'Rapid-fire arithmetic sprint before time runs out.', controls: 'Type answer & press Enter' },

  // ================= EXTRA GAMES (46-50) =================
  { id: 'whack-a-mole', num: 46, title: 'Whack a Mole', cat: 'Arcade', players: '1P', popular: false, icon: '🔨', grad: 'from-amber-500/30 to-rose-500/25', desc: 'Smack popping targets fast before they vanish.', controls: 'Click / tap moles fast' },
  { id: 'shooting-gallery', num: 47, title: 'Shooting Gallery', cat: 'Arcade', players: '1P', popular: false, icon: '🎯', grad: 'from-rose-500/30 to-indigo-500/25', desc: 'Hit moving carnival targets with accuracy streaks.', controls: 'Click / tap moving targets' },
  { id: 'pinball', num: 48, title: 'Pinball', cat: 'Arcade', players: '1P', popular: false, icon: '🕹️', grad: 'from-violet-500/30 to-cyan-500/25', desc: 'Bounce off neon bumpers & trigger dual flippers.', controls: '←/→ or A/D or Left/Right buttons' },
  { id: 'basketball-shooting', num: 49, title: 'Basketball Shooting', cat: 'Arcade', players: '1P', popular: false, icon: '🏀', grad: 'from-orange-500/30 to-amber-500/25', desc: 'Time your shot power meter to swish hoops.', controls: 'Hold & release Shoot button / Space' },
  { id: 'football-penalty', num: 50, title: 'Football Penalty Shootout', cat: 'Arcade', players: '1P', popular: true, icon: '🥅', grad: 'from-emerald-500/30 to-sky-500/25', desc: 'Pick aim corner & beat the diving goalkeeper.', controls: 'Click Left / Center / Right target zone' },
  { id: 'tekken-3', num: 51, title: 'Tekken 3: Iron Fist 3D', cat: 'Arcade', players: '1P / 2P', popular: true, icon: '🥊', grad: 'from-amber-500/35 via-rose-500/30 to-violet-600/30', desc: 'Complete Three.js 3D Fighting Game! 10 original 3D fighters, 4 arenas, combos, specials, Best of 3 rounds, BGM/SFX & Mobile Landscape Touch.', controls: 'P1: WASD + F/G/R/T | P2: Arrows + 1/2/3/0 | Mobile Dual Joystick' },
]
