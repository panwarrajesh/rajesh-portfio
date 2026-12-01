import React, { useCallback, useEffect, useState } from 'react'
import { RotateCcw, Flag } from 'lucide-react'

/* =============================================================
 * 5. GRID PUZZLE ENGINE (2048, Minesweeper, LightsOut, Sliding, Memory)
 * =========================================================== */

function emptyGrid(n, fill = 0) {
  return Array.from({ length: n }, () => Array(n).fill(fill))
}

function addTile2048(board) {
  const empty = []
  board.forEach((r, ri) => r.forEach((v, ci) => !v && empty.push([ri, ci])))
  if (!empty.length) return board
  const [r, c] = empty[Math.floor(Math.random() * empty.length)]
  const copy = board.map((row) => [...row])
  copy[r][c] = Math.random() < 0.9 ? 2 : 4
  return copy
}

function Game2048({ size = 4, onScore }) {
  const [board, setBoard] = useState(() => addTile2048(addTile2048(emptyGrid(size))))
  const [score, setScore] = useState(0)

  const slideRow = (row) => {
    const arr = row.filter(Boolean)
    let pts = 0
    for (let i = 0; i < arr.length - 1; i++) {
      if (arr[i] === arr[i + 1]) {
        arr[i] *= 2
        pts += arr[i]
        arr.splice(i + 1, 1)
      }
    }
    while (arr.length < size) arr.push(0)
    return { arr, pts }
  }

  const move = useCallback((dir) => {
    setBoard((prev) => {
      let cur = prev.map((r) => [...r])
      const rot = (m) => m[0].map((_, i) => m.map((r) => r[i]).reverse())
      const times = dir === 'left' ? 0 : dir === 'down' ? 1 : dir === 'right' ? 2 : 3
      for (let t = 0; t < times; t++) cur = rot(cur)
      let gained = 0
      const next = cur.map((r) => {
        const res = slideRow(r)
        gained += res.pts
        return res.arr
      })
      let out = next
      for (let t = 0; t < (4 - times) % 4; t++) out = rot(out)
      if (JSON.stringify(out) === JSON.stringify(prev)) return prev
      if (gained) {
        setScore((s) => {
          const ns = s + gained
          onScore?.(ns)
          return ns
        })
      }
      return addTile2048(out)
    })
  }, [size, onScore])

  useEffect(() => {
    const kd = (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); move('left') }
      if (e.key === 'ArrowRight') { e.preventDefault(); move('right') }
      if (e.key === 'ArrowUp') { e.preventDefault(); move('up') }
      if (e.key === 'ArrowDown') { e.preventDefault(); move('down') }
    }
    window.addEventListener('keydown', kd)
    return () => window.removeEventListener('keydown', kd)
  }, [move])

  const reset = () => {
    setBoard(addTile2048(addTile2048(emptyGrid(size))))
    setScore(0)
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center gap-4 font-mono text-xs">
        <span>Score: <strong className="text-mint-500">{score}</strong></span>
        <button type="button" onClick={reset} className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-paper-200 dark:border-ink-700">
          <RotateCcw size={12} /> Reset
        </button>
      </div>
      <div
        className="grid gap-2 p-3 rounded-xl border border-paper-200 dark:border-ink-700 bg-paper-100 dark:bg-ink-900 w-full max-w-[340px]"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {board.flat().map((v, i) => (
          <div
            key={i}
            className={`aspect-square rounded-lg flex items-center justify-center font-display font-bold text-sm sm:text-base ${
              v === 0
                ? 'bg-paper-200/70 dark:bg-ink-800 text-transparent'
                : v >= 128
                ? 'bg-amber-500 text-ink-950'
                : v >= 16
                ? 'bg-mint-500 text-ink-950'
                : 'bg-white dark:bg-ink-700 text-ink-900 dark:text-paper-50'
            }`}
          >
            {v || '.'}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {['left', 'up', 'down', 'right'].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => move(d)}
            className="px-3 h-8 rounded-lg border border-paper-200 dark:border-ink-700 font-mono text-xs capitalize"
          >
            {d}
          </button>
        ))}
      </div>
    </div>
  )
}

function MinesweeperGame({ size = 8, mines = 10, onScore }) {
  const buildBoard = useCallback(() => {
    const cells = Array.from({ length: size * size }, () => ({ mine: false, rev: false, flag: false, n: 0 }))
    let placed = 0
    while (placed < mines) {
      const idx = Math.floor(Math.random() * cells.length)
      if (!cells[idx].mine) { cells[idx].mine = true; placed++ }
    }
    for (let i = 0; i < cells.length; i++) {
      if (cells[i].mine) continue
      const r = Math.floor(i / size), c = i % size
      let count = 0
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr, nc = c + dc
          if (nr >= 0 && nr < size && nc >= 0 && nc < size && cells[nr * size + nc].mine) count++
        }
      }
      cells[i].n = count
    }
    return cells
  }, [size, mines])

  const [cells, setCells] = useState(buildBoard)
  const [flagMode, setFlagMode] = useState(false)
  const [state, setState] = useState('play') // play | won | lost

  const reveal = (idx) => {
    if (state !== 'play') return
    const next = cells.map((c) => ({ ...c }))
    if (flagMode) {
      if (!next[idx].rev) next[idx].flag = !next[idx].flag
      setCells(next)
      return
    }
    if (next[idx].flag || next[idx].rev) return
    if (next[idx].mine) {
      next.forEach((c) => { if (c.mine) c.rev = true })
      setCells(next)
      setState('lost')
      return
    }
    const stack = [idx]
    while (stack.length) {
      const cur = stack.pop()
      if (next[cur].rev) continue
      next[cur].rev = true
      if (next[cur].n === 0) {
        const r = Math.floor(cur / size), c = cur % size
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr, nc = c + dc
            if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
              const ni = nr * size + nc
              if (!next[ni].rev && !next[ni].mine) stack.push(ni)
            }
          }
        }
      }
    }
    const safeLeft = next.filter((c) => !c.mine && !c.rev).length
    const pts = (size * size - mines - safeLeft) * 10
    onScore?.(pts)
    if (safeLeft === 0) setState('won')
    setCells(next)
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-3 font-mono text-xs">
        <button
          type="button"
          onClick={() => setFlagMode((f) => !f)}
          className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border ${
            flagMode ? 'bg-amber-500 text-ink-950 border-amber-500 font-semibold' : 'border-paper-200 dark:border-ink-700'
          }`}
        >
          <Flag size={12} /> {flagMode ? 'Flag Mode ON' : 'Dig Mode'}
        </button>
        <button
          type="button"
          onClick={() => { setCells(buildBoard()); setState('play') }}
          className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-paper-200 dark:border-ink-700"
        >
          <RotateCcw size={12} /> Reset
        </button>
      </div>
      {state !== 'play' && (
        <div className="font-mono text-xs text-mint-500">
          {state === 'won' ? 'Cleared all safe tiles!' : 'Boom! Hit a mine.'}
        </div>
      )}
      <div
        className="grid gap-1 p-2.5 rounded-xl border border-paper-200 dark:border-ink-700 bg-paper-100 dark:bg-ink-900 w-full max-w-[340px]"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {cells.map((c, i) => (
          <button
            key={i}
            type="button"
            onClick={() => reveal(i)}
            className={`aspect-square rounded font-mono text-xs font-bold flex items-center justify-center ${
              !c.rev
                ? 'bg-white dark:bg-ink-800 border border-paper-200 dark:border-ink-700 hover:border-mint-500/60'
                : c.mine
                ? 'bg-rose-500 text-white'
                : 'bg-paper-50 dark:bg-ink-950 text-ink-700 dark:text-mint-400'
            }`}
          >
            {!c.rev ? (c.flag ? '🚩' : '') : c.mine ? '💣' : c.n || ''}
          </button>
        ))}
      </div>
    </div>
  )
}

function LightsOutGame({ size = 4, onScore }) {
  const make = () => Array.from({ length: size * size }, () => Math.random() > 0.45)
  const [lights, setLights] = useState(make)
  const [moves, setMoves] = useState(0)

  const toggle = (idx) => {
    const r = Math.floor(idx / size), c = idx % size
    const next = [...lights]
    ;[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => {
      const nr = r + dr, nc = c + dc
      if (nr >= 0 && nr < size && nc >= 0 && nc < size) next[nr * size + nc] = !next[nr * size + nc]
    })
    setLights(next)
    setMoves((m) => m + 1)
    if (next.every((v) => !v)) onScore?.(Math.max(50, 500 - moves * 10))
  }

  const solved = lights.every((v) => !v)

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-4 font-mono text-xs">
        <span>Moves: <strong>{moves}</strong></span>
        {solved && <span className="text-mint-500 font-bold">All Lights Off!</span>}
        <button type="button" onClick={() => { setLights(make()); setMoves(0) }} className="px-2.5 py-1 rounded border border-paper-200 dark:border-ink-700">
          Reset
        </button>
      </div>
      <div
        className="grid gap-2 p-3 rounded-xl border border-paper-200 dark:border-ink-700 bg-white dark:bg-ink-900 w-full max-w-[300px]"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {lights.map((on, i) => (
          <button
            key={i}
            type="button"
            onClick={() => toggle(i)}
            className={`aspect-square rounded-lg border transition-colors ${
              on
                ? 'bg-mint-500 border-mint-400 shadow-inner'
                : 'bg-paper-100 dark:bg-ink-800 border-paper-200 dark:border-ink-700'
            }`}
          />
        ))}
      </div>
      <p className="text-[11px] font-mono text-ink-400">Turn all tiles dark to win</p>
    </div>
  )
}

function SlidingPuzzle({ size = 4, onScore }) {
  const build = useCallback(() => {
    const arr = Array.from({ length: size * size }, (_, i) => (i + 1) % (size * size))
    for (let k = 0; k < 120; k++) {
      const z = arr.indexOf(0)
      const r = Math.floor(z / size), c = z % size
      const nbrs = []
      if (r > 0) nbrs.push(z - size)
      if (r < size - 1) nbrs.push(z + size)
      if (c > 0) nbrs.push(z - 1)
      if (c < size - 1) nbrs.push(z + 1)
      const pick = nbrs[Math.floor(Math.random() * nbrs.length)]
      ;[arr[z], arr[pick]] = [arr[pick], arr[z]]
    }
    return arr
  }, [size])

  const [tiles, setTiles] = useState(build)
  const [moves, setMoves] = useState(0)

  const clickTile = (idx) => {
    const z = tiles.indexOf(0)
    const r1 = Math.floor(idx / size), c1 = idx % size
    const r2 = Math.floor(z / size), c2 = z % size
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return
    const next = [...tiles]
    ;[next[idx], next[z]] = [next[z], next[idx]]
    setTiles(next)
    setMoves((m) => m + 1)
    if (next.every((v, i) => (i === next.length - 1 ? v === 0 : v === i + 1))) {
      onScore?.(Math.max(100, 1000 - moves * 5))
    }
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-4 font-mono text-xs">
        <span>Moves: <strong>{moves}</strong></span>
        <button type="button" onClick={() => { setTiles(build()); setMoves(0) }} className="px-2.5 py-1 rounded border border-paper-200 dark:border-ink-700">
          Shuffle
        </button>
      </div>
      <div
        className="grid gap-1.5 p-3 rounded-xl border border-paper-200 dark:border-ink-700 bg-paper-100 dark:bg-ink-900 w-full max-w-[320px]"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {tiles.map((v, i) => (
          <button
            key={i}
            type="button"
            onClick={() => clickTile(i)}
            className={`aspect-square rounded-lg font-display font-bold text-sm sm:text-base ${
              v === 0
                ? 'bg-transparent'
                : 'bg-white dark:bg-ink-800 border border-paper-200 dark:border-ink-700 text-ink-900 dark:text-paper-50 hover:border-mint-500'
            }`}
          >
            {v || ''}
          </button>
        ))}
      </div>
    </div>
  )
}

const MEM_SETS = {
  emoji: ['🚀', '⚡', '🔥', '💎', '🎯', '🛸', '🧩', '🎮', '🌈', '👾'],
  dev: ['TS', 'JS', 'DB', 'UI', 'API', 'GIT', 'SQL', 'CSS', 'JWT', 'JSX'],
  hex: ['#2DD', '#F59', '#38B', '#F43', '#A78', '#34D', '#FB9', '#EAB', '#818', '#0EA'],
}

function MemoryMatch({ pairs = 8, mode = 'emoji', onScore }) {
  const build = useCallback(() => {
    const bank = (MEM_SETS[mode] || MEM_SETS.emoji).slice(0, pairs)
    const deck = [...bank, ...bank].map((v, i) => ({ id: i, v, matched: false }))
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[deck[i], deck[j]] = [deck[j], deck[i]]
    }
    return deck
  }, [pairs, mode])

  const [cards, setCards] = useState(build)
  const [open, setOpen] = useState([])
  const [moves, setMoves] = useState(0)

  const flip = (idx) => {
    if (open.length === 2 || open.includes(idx) || cards[idx].matched) return
    const nextOpen = [...open, idx]
    setOpen(nextOpen)
    if (nextOpen.length === 2) {
      setMoves((m) => m + 1)
      const [a, b] = nextOpen
      if (cards[a].v === cards[b].v) {
        const updated = cards.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c))
        setCards(updated)
        setOpen([])
        if (updated.every((c) => c.matched)) onScore?.(Math.max(100, pairs * 100 - moves * 10))
      } else {
        setTimeout(() => setOpen([]), 650)
      }
    }
  }

  const cols = pairs === 6 ? 4 : pairs === 10 ? 5 : 4
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-4 font-mono text-xs">
        <span>Moves: <strong>{moves}</strong></span>
        <button type="button" onClick={() => { setCards(build()); setOpen([]); setMoves(0) }} className="px-2.5 py-1 rounded border border-paper-200 dark:border-ink-700">
          Reset
        </button>
      </div>
      <div
        className="grid gap-2 w-full max-w-[360px]"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {cards.map((c, i) => {
          const shown = c.matched || open.includes(i)
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => flip(i)}
              className={`aspect-square rounded-xl border font-mono text-xs sm:text-sm font-bold flex items-center justify-center transition-all ${
                c.matched
                  ? 'bg-mint-500/20 border-mint-500 text-mint-500'
                  : shown
                  ? 'bg-white dark:bg-ink-800 border-mint-500/60 text-ink-900 dark:text-paper-50'
                  : 'bg-paper-100 dark:bg-ink-900 border-paper-200 dark:border-ink-700 text-ink-400'
              }`}
            >
              {shown ? c.v : '?'}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function GridPuzzleEngine({ cfg, onScore }) {
  if (cfg.type === '2048') return <Game2048 size={cfg.size} onScore={onScore} />
  if (cfg.type === 'minesweeper') return <MinesweeperGame size={cfg.size} mines={cfg.mines} onScore={onScore} />
  if (cfg.type === 'lightsout') return <LightsOutGame size={cfg.size} onScore={onScore} />
  if (cfg.type === 'sliding') return <SlidingPuzzle size={cfg.size} onScore={onScore} />
  return <MemoryMatch pairs={cfg.pairs} mode={cfg.mode} onScore={onScore} />
}

/* =============================================================
 * 6. STRATEGY & BOARD AI ENGINE
 * =========================================================== */
const TTT_WINS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

function tttWinner(b) {
  for (const [a, x, c] of TTT_WINS) {
    if (b[a] && b[a] === b[x] && b[a] === b[c]) return b[a]
  }
  return b.every(Boolean) ? 'Draw' : null
}

function TicTacToe({ smart, pvp, onScore }) {
  const [board, setBoard] = useState(Array(9).fill(null))
  const [turn, setTurn] = useState('X')
  const win = tttWinner(board)

  const play = (i) => {
    if (board[i] || win) return
    const next = [...board]
    next[i] = turn
    const w = tttWinner(next)
    if (w === 'X') onScore?.(100)
    if (pvp || w) {
      setBoard(next)
      setTurn(turn === 'X' ? 'O' : 'X')
      return
    }
    // AI move ('O')
    const empties = next.map((v, idx) => (!v ? idx : -1)).filter((v) => v !== -1)
    let pick = empties[Math.floor(Math.random() * empties.length)]
    if (smart) {
      for (const idx of empties) {
        const t = [...next]; t[idx] = 'O'
        if (tttWinner(t) === 'O') { pick = idx; break }
      }
      if (next[pick] || tttWinner([...next.slice(0, pick), 'O', ...next.slice(pick + 1)]) !== 'O') {
        for (const idx of empties) {
          const t = [...next]; t[idx] = 'X'
          if (tttWinner(t) === 'X') { pick = idx; break }
        }
        if (next[4] === null && !empties.some((idx) => { const t = [...next]; t[idx] = 'X'; return tttWinner(t) === 'X' })) {
          pick = 4
        }
      }
    }
    if (pick !== undefined) next[pick] = 'O'
    setBoard(next)
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="font-mono text-xs">
        {win ? (win === 'Draw' ? "It's a Draw!" : `${win} Wins!`) : pvp ? `Turn: ${turn}` : 'You are X · AI is O'}
      </div>
      <div className="grid grid-cols-3 gap-2 w-60">
        {board.map((v, i) => (
          <button
            key={i}
            type="button"
            onClick={() => play(i)}
            className="aspect-square rounded-xl border border-paper-200 dark:border-ink-700 bg-white dark:bg-ink-900 font-display font-bold text-2xl text-ink-900 dark:text-mint-400"
          >
            {v || ''}
          </button>
        ))}
      </div>
      <button type="button" onClick={() => { setBoard(Array(9).fill(null)); setTurn('X') }} className="px-4 h-8 rounded-lg border border-paper-200 dark:border-ink-700 font-mono text-xs">
        Reset
      </button>
    </div>
  )
}

function Connect4({ pvp, onScore }) {
  const ROWS = 6, COLS = 7
  const [grid, setGrid] = useState(() => emptyGrid(ROWS).map(() => Array(COLS).fill(null)))
  const [turn, setTurn] = useState('R')
  const [winner, setWinner] = useState(null)

  const checkWin = (g) => {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const p = g[r][c]
        if (!p) continue
        if (c + 3 < COLS && p === g[r][c + 1] && p === g[r][c + 2] && p === g[r][c + 3]) return p
        if (r + 3 < ROWS && p === g[r + 1][c] && p === g[r + 2][c] && p === g[r + 3][c]) return p
        if (r + 3 < ROWS && c + 3 < COLS && p === g[r + 1][c + 1] && p === g[r + 2][c + 2] && p === g[r + 3][c + 3]) return p
        if (r + 3 < ROWS && c - 3 >= 0 && p === g[r + 1][c - 1] && p === g[r + 2][c - 2] && p === g[r + 3][c - 3]) return p
      }
    }
    return null
  }

  const drop = (col) => {
    if (winner) return
    const next = grid.map((r) => [...r])
    let row = -1
    for (let r = ROWS - 1; r >= 0; r--) if (!next[r][col]) { row = r; break }
    if (row === -1) return
    next[row][col] = turn
    const w = checkWin(next)
    if (w) {
      setGrid(next)
      setWinner(w)
      if (w === 'R') onScore?.(150)
      return
    }
    if (pvp) {
      setGrid(next)
      setTurn(turn === 'R' ? 'Y' : 'R')
      return
    }
    // AI 'Y'
    const validCols = Array.from({ length: COLS }, (_, c) => c).filter((c) => !next[0][c])
    if (validCols.length) {
      const ac = validCols[Math.floor(Math.random() * validCols.length)]
      for (let r = ROWS - 1; r >= 0; r--) if (!next[r][ac]) { next[r][ac] = 'Y'; break }
    }
    const w2 = checkWin(next)
    if (w2) setWinner(w2)
    setGrid(next)
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="font-mono text-xs">
        {winner ? `${winner === 'R' ? 'Mint' : 'Amber'} Wins!` : pvp ? `Turn: ${turn === 'R' ? 'Mint' : 'Amber'}` : 'Drop chips into columns'}
      </div>
      <div className="grid grid-cols-7 gap-1.5 p-3 rounded-xl border border-paper-200 dark:border-ink-700 bg-ink-900">
        {grid.map((row, ri) =>
          row.map((cell, ci) => (
            <button
              key={`${ri}-${ci}`}
              type="button"
              onClick={() => drop(ci)}
              className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full border border-ink-700 ${
                cell === 'R' ? 'bg-mint-500' : cell === 'Y' ? 'bg-amber-400' : 'bg-ink-950'
              }`}
            />
          ))
        )}
      </div>
      <button type="button" onClick={() => { setGrid(emptyGrid(ROWS).map(() => Array(COLS).fill(null))); setWinner(null); setTurn('R') }} className="px-4 h-8 rounded-lg border border-paper-200 dark:border-ink-700 font-mono text-xs">
        Reset
      </button>
    </div>
  )
}

function SimpleStrategy({ cfg, onScore }) {
  // RPS, Nim, Blackjack, Guess, Dice, Coin
  const [log, setLog] = useState('Make your move!')
  const [you, setYou] = useState(0)
  const [bot, setBot] = useState(0)
  const [sticks, setSticks] = useState(cfg.total || 15)
  const [cards, setCards] = useState({ p: [7, 4], d: [8] })
  const [secret, setSecret] = useState(() => 1 + Math.floor(Math.random() * (cfg.max || 100)))
  const [guessVal, setGuessVal] = useState('')
  const [tries, setTries] = useState(0)

  if (cfg.type === 'rps') {
    const opts = ['Rock', 'Paper', 'Scissors']
    const play = (p) => {
      const b = opts[Math.floor(Math.random() * 3)]
      if (p === b) setLog(`Draw! Both chose ${p}`)
      else if ((p === 'Rock' && b === 'Scissors') || (p === 'Paper' && b === 'Rock') || (p === 'Scissors' && b === 'Paper')) {
        const ny = you + 1; setYou(ny); onScore?.(ny * 20); setLog(`You win! ${p} beats ${b}`)
      } else {
        setBot((x) => x + 1); setLog(`Bot wins! ${b} beats ${p}`)
      }
    }
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="font-mono text-sm">You <strong>{you}</strong> — <strong>{bot}</strong> Bot</div>
        <p className="font-mono text-xs text-mint-500">{log}</p>
        <div className="flex gap-2">
          {opts.map((o) => (
            <button key={o} type="button" onClick={() => play(o)} className="px-4 h-10 rounded-xl border border-paper-200 dark:border-ink-700 bg-white dark:bg-ink-900 font-mono text-xs hover:border-mint-500">
              {o}
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (cfg.type === 'nim') {
    const take = (n) => {
      if (sticks <= 0) return
      const rem = sticks - n
      if (rem <= 0) { setSticks(0); setLog('You took the last stick — You Win!'); onScore?.(100); return }
      const botTake = rem % 4 || 1
      const after = rem - botTake
      setSticks(Math.max(0, after))
      setLog(after <= 0 ? `Bot took ${botTake} and won!` : `You took ${n}, Bot took ${botTake}. ${after} left.`)
    }
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="font-display font-bold text-3xl text-mint-500">{sticks} Sticks Left</div>
        <p className="font-mono text-xs text-ink-400">{log}</p>
        <div className="flex gap-2">
          {[1, 2, 3].map((n) => (
            <button key={n} type="button" disabled={sticks < n} onClick={() => take(n)} className="px-4 h-10 rounded-xl border border-paper-200 dark:border-ink-700 font-mono text-xs disabled:opacity-40">
              Take {n}
            </button>
          ))}
          <button type="button" onClick={() => { setSticks(cfg.total || 15); setLog('Take 1, 2, or 3 sticks!') }} className="px-3 h-10 rounded-xl border border-paper-200 dark:border-ink-700 font-mono text-xs">
            Reset
          </button>
        </div>
      </div>
    )
  }

  if (cfg.type === 'blackjack') {
    const sum = (arr) => arr.reduce((a, b) => a + b, 0)
    const drawCard = () => Math.min(10, 1 + Math.floor(Math.random() * 13))
    const pSum = sum(cards.p), dSum = sum(cards.d)
    const hit = () => {
      if (pSum >= 21) return
      const np = [...cards.p, drawCard()]
      setCards({ ...cards, p: np })
      if (sum(np) > 21) setLog('Bust! Over 21.')
    }
    const stand = () => {
      let nd = [...cards.d]
      while (sum(nd) < 17) nd.push(drawCard())
      setCards({ ...cards, d: nd })
      const ds = sum(nd)
      if (ds > 21 || pSum > ds) { setLog(`You Win! (${pSum} vs ${ds})`); onScore?.(pSum * 10) }
      else if (ds === pSum) setLog(`Push (${pSum})`)
      else setLog(`Dealer Wins (${ds} vs ${pSum})`)
    }
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="font-mono text-xs">Dealer: [{cards.d.join(', ')}] = {dSum}</div>
        <div className="font-mono text-sm font-bold text-mint-500">Your Hand: [{cards.p.join(', ')}] = {pSum}</div>
        <p className="font-mono text-xs text-ink-400">{log}</p>
        <div className="flex gap-2">
          <button type="button" onClick={hit} className="px-4 h-9 rounded-lg bg-mint-500 text-ink-950 font-mono text-xs font-semibold">Hit</button>
          <button type="button" onClick={stand} className="px-4 h-9 rounded-lg border border-paper-200 dark:border-ink-700 font-mono text-xs">Stand</button>
          <button type="button" onClick={() => { setCards({ p: [drawCard(), drawCard()], d: [drawCard()] }); setLog('Hit or Stand?') }} className="px-3 h-9 rounded-lg border border-paper-200 dark:border-ink-700 font-mono text-xs">Deal</button>
        </div>
      </div>
    )
  }

  if (cfg.type === 'guess') {
    const check = (e) => {
      e.preventDefault()
      const n = Number(guessVal)
      if (!n) return
      const nt = tries + 1
      setTries(nt)
      if (n === secret) { setLog(`Bullseye! Found ${secret} in ${nt} tries!`); onScore?.(Math.max(50, 300 - nt * 25)) }
      else setLog(n < secret ? `${n} is too LOW ↑` : `${n} is too HIGH ↓`)
      setGuessVal('')
    }
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="font-mono text-xs">Guess 1 to {cfg.max} · Tries: {tries}</div>
        <p className="font-mono text-sm text-mint-500">{log}</p>
        <form onSubmit={check} className="flex gap-2">
          <input type="number" value={guessVal} onChange={(e) => setGuessVal(e.target.value)} className="w-28 h-9 px-3 rounded-lg border border-paper-200 dark:border-ink-700 bg-white dark:bg-ink-900 font-mono text-xs" placeholder="Number..." />
          <button type="submit" className="px-4 h-9 rounded-lg bg-mint-500 text-ink-950 font-mono text-xs font-semibold">Guess</button>
          <button type="button" onClick={() => { setSecret(1 + Math.floor(Math.random() * cfg.max)); setTries(0); setLog('New number ready!') }} className="px-3 h-9 rounded-lg border border-paper-200 dark:border-ink-700 font-mono text-xs">Reset</button>
        </form>
      </div>
    )
  }

  // dice or coin
  const roll = (choice) => {
    if (cfg.type === 'coin') {
      const res = Math.random() > 0.5 ? 'Heads' : 'Tails'
      if (choice === res) { const ny = you + 1; setYou(ny); onScore?.(ny * 25); setLog(`Landed ${res}! Streak: ${ny}`) }
      else { setYou(0); setLog(`Landed ${res}! Streak reset.`) }
    } else {
      const r1 = 1 + Math.floor(Math.random() * 6), r2 = 1 + Math.floor(Math.random() * 6)
      if (r1 > r2) { const ny = you + 1; setYou(ny); onScore?.(ny * 20); setLog(`You rolled ${r1} vs Bot ${r2} — Win!`) }
      else if (r1 < r2) { setBot((b) => b + 1); setLog(`You rolled ${r1} vs Bot ${r2} — Bot Wins!`) }
      else setLog(`Tie! Both rolled ${r1}`)
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="font-mono text-sm">{cfg.type === 'coin' ? `Streak: ${you}` : `You ${you} — ${bot} Bot`}</div>
      <p className="font-mono text-xs text-mint-500">{log}</p>
      {cfg.type === 'coin' ? (
        <div className="flex gap-2">
          <button type="button" onClick={() => roll('Heads')} className="px-5 h-10 rounded-xl border border-paper-200 dark:border-ink-700 font-mono text-xs">Heads</button>
          <button type="button" onClick={() => roll('Tails')} className="px-5 h-10 rounded-xl border border-paper-200 dark:border-ink-700 font-mono text-xs">Tails</button>
        </div>
      ) : (
        <button type="button" onClick={() => roll()} className="px-6 h-10 rounded-xl bg-mint-500 text-ink-950 font-mono text-xs font-semibold">Roll Dice</button>
      )}
    </div>
  )
}

export function BoardAIEngine({ cfg, onScore }) {
  if (cfg.type === 'tictactoe') return <TicTacToe smart={cfg.smart} pvp={cfg.pvp} onScore={onScore} />
  if (cfg.type === 'connect4') return <Connect4 pvp={cfg.pvp} onScore={onScore} />
  return <SimpleStrategy cfg={cfg} onScore={onScore} />
}
