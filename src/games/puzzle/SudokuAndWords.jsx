import React, { useEffect, useState } from 'react'
import { playSfx } from '../../services/arcadeSound.js'

/* =============================================================
 * 5. SUDOKU (9x9 Generator, Difficulty, Conflict Check & Hints)
 * =========================================================== */
const SOLVED_BASE = [
  [5, 3, 4, 6, 7, 8, 9, 1, 2],
  [6, 7, 2, 1, 9, 5, 3, 4, 8],
  [1, 9, 8, 3, 4, 2, 5, 6, 7],
  [8, 5, 9, 7, 6, 1, 4, 2, 3],
  [4, 2, 6, 8, 5, 3, 7, 9, 1],
  [7, 1, 3, 9, 2, 4, 8, 5, 6],
  [9, 6, 1, 5, 3, 7, 2, 8, 4],
  [2, 8, 7, 4, 1, 9, 6, 3, 5],
  [3, 4, 5, 2, 8, 6, 1, 7, 9],
]

function buildSudoku(difficulty) {
  const holes = difficulty === 'easy' ? 28 : difficulty === 'hard' ? 50 : 38
  // Permute digits 1..9 for fresh puzzles every run
  const map = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5)
  const sol = SOLVED_BASE.map((row) => row.map((v) => map[v - 1]))
  const puzzle = sol.map((row) => [...row])
  let removed = 0
  while (removed < holes) {
    const r = Math.floor(Math.random() * 9), c = Math.floor(Math.random() * 9)
    if (puzzle[r][c] !== 0) { puzzle[r][c] = 0; removed++ }
  }
  const fixed = puzzle.map((row) => row.map((v) => v !== 0))
  return { sol, grid: puzzle, fixed }
}

export function SudokuGame({ difficulty, onScore, onMatchEnd }) {
  const [data, setData] = useState(() => buildSudoku(difficulty))
  const [sel, setSel] = useState([0, 0])

  const setNum = (num) => {
    const [r, c] = sel
    if (data.fixed[r][c]) return
    const next = data.grid.map((row) => [...row])
    next[r][c] = num
    playSfx('click')
    setData({ ...data, grid: next })

    let filled = 0, correct = 0
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 9; j++) {
        if (next[i][j] !== 0) filled++
        if (next[i][j] === data.sol[i][j]) correct++
      }
    }
    onScore?.(correct * 5)
    if (filled === 81 && correct === 81) {
      playSfx('win')
      onMatchEnd?.({ won: true, score: 500, winnerLabel: 'Sudoku Solved!' })
    }
  }

  const useHint = () => {
    const [r, c] = sel
    if (data.fixed[r][c]) return
    setNum(data.sol[r][c])
  }

  const hasConflict = (r, c, val) => {
    if (!val) return false
    for (let i = 0; i < 9; i++) {
      if (i !== c && data.grid[r][i] === val) return true
      if (i !== r && data.grid[i][c] === val) return true
    }
    const br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3
    for (let rr = br; rr < br + 3; rr++) {
      for (let cc = bc; cc < bc + 3; cc++) {
        if ((rr !== r || cc !== c) && data.grid[rr][cc] === val) return true
      }
    }
    return false
  }

  return (
    <div className="flex flex-col items-center gap-3.5">
      <div className="grid grid-cols-9 border-2 border-sky-400/50 rounded-xl overflow-hidden w-full max-w-[360px] aspect-square bg-[#080D1F]">
        {data.grid.map((row, r) =>
          row.map((val, c) => {
            const isSel = sel[0] === r && sel[1] === c
            const fixed = data.fixed[r][c]
            const conflict = hasConflict(r, c, val)
            const borderB = r === 2 || r === 5 ? 'border-b-2 border-b-sky-400/50' : 'border-b border-b-white/10'
            const borderR = c === 2 || c === 5 ? 'border-r-2 border-r-sky-400/50' : 'border-r border-r-white/10'
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => setSel([r, c])}
                className={`flex items-center justify-center font-mono text-sm sm:text-base ${borderB} ${borderR} ${
                  isSel
                    ? 'bg-sky-500/35'
                    : conflict
                    ? 'bg-rose-500/25 text-rose-300'
                    : fixed
                    ? 'bg-white/5 text-slate-200 font-bold'
                    : 'text-cyan-300'
                }`}
              >
                {val || ''}
              </button>
            )
          })
        )}
      </div>

      <div className="flex flex-wrap justify-center gap-1.5 max-w-[360px]">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setNum(n)}
            className="w-9 h-9 rounded-lg border border-white/15 bg-white/5 font-mono text-sm font-bold text-white hover:border-sky-400"
          >
            {n}
          </button>
        ))}
        <button type="button" onClick={() => setNum(0)} className="px-3 h-9 rounded-lg border border-white/15 font-mono text-xs text-slate-300">
          Clear
        </button>
        <button type="button" onClick={useHint} className="px-3 h-9 rounded-lg bg-violet-500/25 border border-violet-400/40 font-mono text-xs text-violet-200">
          Hint
        </button>
      </div>
    </div>
  )
}

/* =============================================================
 * 6. WORD SEARCH (10x10 Grid — Find Hidden Tech Words)
 * =========================================================== */
const WS_WORDS = ['REACT', 'NODE', 'MYSQL', 'PRISMA', 'VITE', 'CODE']
function buildWordGrid() {
  const g = Array.from({ length: 10 }, () => Array(10).fill(''))
  const placements = [
    { w: 'REACT', r: 1, c: 1, dr: 0, dc: 1 },
    { w: 'NODE', r: 3, c: 5, dr: 0, dc: 1 },
    { w: 'MYSQL', r: 5, c: 2, dr: 0, dc: 1 },
    { w: 'PRISMA', r: 2, c: 0, dr: 1, dc: 0 },
    { w: 'VITE', r: 6, c: 8, dr: 1, dc: 0 },
    { w: 'CODE', r: 8, c: 1, dr: 0, dc: 1 },
  ]
  placements.forEach(({ w, r, c, dr, dc }) => {
    for (let i = 0; i < w.length; i++) g[r + i * dr][c + i * dc] = w[i]
  })
  const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 10; c++) {
      if (!g[r][c]) g[r][c] = alpha[Math.floor(Math.random() * alpha.length)]
    }
  }
  return g
}

export function WordSearchGame({ onScore, onMatchEnd }) {
  const [grid] = useState(buildWordGrid)
  const [picked, setPicked] = useState([])
  const [found, setFound] = useState([])

  const toggleCell = (r, c) => {
    const key = `${r}-${c}`
    const next = picked.includes(key) ? picked.filter((x) => x !== key) : [...picked, key]
    setPicked(next)
    const formed = next.map((k) => {
      const [rr, cc] = k.split('-').map(Number)
      return grid[rr][cc]
    }).join('')

    const matched = WS_WORDS.find((w) => w === formed && !found.includes(w))
    if (matched) {
      playSfx('score')
      const nf = [...found, matched]
      setFound(nf)
      setPicked([])
      onScore?.(nf.length * 50)
      if (nf.length === WS_WORDS.length) {
        onMatchEnd?.({ won: true, score: 350, winnerLabel: 'All Words Found!' })
      }
    }
  }

  return (
    <div className="flex flex-col items-center gap-3.5">
      <div className="flex flex-wrap justify-center gap-1.5">
        {WS_WORDS.map((w) => (
          <span
            key={w}
            className={`px-2.5 py-1 rounded-md font-mono text-xs border ${
              found.includes(w)
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 line-through'
                : 'bg-white/5 border-white/10 text-slate-300'
            }`}
          >
            {w}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-10 gap-1 p-2.5 rounded-xl border border-white/15 bg-[#080D1F]">
        {grid.map((row, r) =>
          row.map((ch, c) => {
            const active = picked.includes(`${r}-${c}`)
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => toggleCell(r, c)}
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded font-mono text-xs font-bold transition-colors ${
                  active ? 'bg-sky-500 text-white' : 'bg-white/5 text-slate-200 hover:bg-white/15'
                }`}
              >
                {ch}
              </button>
            )
          })
        )}
      </div>

      <button type="button" onClick={() => setPicked([])} className="px-3 h-8 rounded-lg border border-white/15 font-mono text-xs text-slate-300">
        Clear Selection
      </button>
    </div>
  )
}

/* =============================================================
 * 7. JIGSAW TILE MOSAIC PUZZLE
 * =========================================================== */
export function JigsawGame({ difficulty, onScore, onMatchEnd }) {
  const n = difficulty === 'hard' ? 4 : 3
  const total = n * n
  const [tiles, setTiles] = useState(() => {
    const arr = Array.from({ length: total }, (_, i) => i)
    return arr.sort(() => Math.random() - 0.5)
  })
  const [sel, setSel] = useState(null)
  const [moves, setMoves] = useState(0)

  const swap = (i) => {
    if (sel === null) { setSel(i); return }
    const next = [...tiles]
    ;[next[sel], next[i]] = [next[i], next[sel]]
    setTiles(next)
    setSel(null)
    const nm = moves + 1
    setMoves(nm)
    playSfx('click')
    const matched = next.filter((v, idx) => v === idx).length
    onScore?.(matched * 20)
    if (matched === total) {
      onMatchEnd?.({ won: true, score: Math.max(120, 400 - nm * 10), winnerLabel: 'Mosaic Assembled!' })
    }
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="font-mono text-xs text-sky-300">Swap tiles so numbers 1–{total} align in order · Moves: {moves}</div>
      <div className="grid gap-1.5 p-3 rounded-xl border border-white/15 bg-[#080D1F] w-64 sm:w-72" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {tiles.map((v, i) => (
          <button
            key={i}
            type="button"
            onClick={() => swap(i)}
            className={`aspect-square rounded-lg font-display font-bold text-lg border-2 transition-all ${
              sel === i
                ? 'border-white scale-95'
                : v === i
                ? 'border-emerald-400/70'
                : 'border-white/15'
            }`}
            style={{ background: `linear-gradient(135deg, hsl(${200 + v * 14}, 80%, 45%), hsl(${260 + v * 10}, 75%, 35%))` }}
          >
            {v + 1}
          </button>
        ))}
      </div>
    </div>
  )
}

/* =============================================================
 * 8. PATTERN MEMORY MATRIX
 * =========================================================== */
export function PatternMemoryGame({ onScore, onMatchEnd }) {
  const SIZE = 4
  const [level, setLevel] = useState(1)
  const [pattern, setPattern] = useState([])
  const [phase, setPhase] = useState('idle') // idle | show | guess
  const [picked, setPicked] = useState([])

  const startRound = (lvl = level) => {
    const count = Math.min(8, 2 + lvl)
    const chosen = []
    while (chosen.length < count) {
      const idx = Math.floor(Math.random() * SIZE * SIZE)
      if (!chosen.includes(idx)) chosen.push(idx)
    }
    setPattern(chosen)
    setPicked([])
    setPhase('show')
  }

  useEffect(() => {
    if (phase !== 'show') return
    const t = setTimeout(() => setPhase('guess'), 1300)
    return () => clearTimeout(t)
  }, [phase])

  const clickTile = (idx) => {
    if (phase !== 'guess' || picked.includes(idx)) return
    if (!pattern.includes(idx)) {
      playSfx('lose')
      onMatchEnd?.({ won: false, score: (level - 1) * 40, winnerLabel: `Reached Level ${level}` })
      return
    }
    playSfx('click')
    const np = [...picked, idx]
    setPicked(np)
    if (np.length === pattern.length) {
      playSfx('score')
      const nl = level + 1
      setLevel(nl)
      onScore?.((nl - 1) * 40)
      setTimeout(() => startRound(nl), 450)
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="font-mono text-xs text-sky-300">
        Level {level} · {phase === 'show' ? 'Memorize glowing tiles!' : phase === 'guess' ? 'Tap remembered tiles!' : 'Press Start'}
      </div>
      <div className="grid grid-cols-4 gap-2 w-64">
        {Array.from({ length: 16 }).map((_, i) => {
          const lit = (phase === 'show' && pattern.includes(i)) || picked.includes(i)
          return (
            <button
              key={i}
              type="button"
              onClick={() => clickTile(i)}
              className={`aspect-square rounded-xl border transition-all ${
                lit ? 'bg-sky-400 border-white shadow-[0_0_15px_rgba(56,189,248,0.6)]' : 'bg-white/5 border-white/15'
              }`}
            />
          )
        })}
      </div>
      {phase === 'idle' && (
        <button type="button" onClick={() => startRound(1)} className="px-5 h-9 rounded-lg bg-gradient-to-r from-sky-500 to-violet-500 text-white text-xs font-semibold">
          Start Pattern
        </button>
      )}
    </div>
  )
}
