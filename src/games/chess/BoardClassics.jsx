import React, { useEffect, useState } from 'react'
import { playSfx, unlockArcadeAudio } from '../../services/arcadeSound.js'

/* =============================================================
 * 1. CHESS (8x8 Legal Moves + Smart AI + 2P Local Mode)
 * =========================================================== */
const CHESS_SYMBOLS = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟',
}
const PIECE_VAL = { P: 10, N: 30, B: 30, R: 50, Q: 90, K: 900 }

function initChessBoard() {
  const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
  const b = Array.from({ length: 8 }, () => Array(8).fill(null))
  for (let c = 0; c < 8; c++) {
    b[0][c] = `b${back[c]}`
    b[1][c] = 'bP'
    b[6][c] = 'wP'
    b[7][c] = `w${back[c]}`
  }
  return b
}

function getChessMoves(board, r, c) {
  const piece = board[r][c]
  if (!piece) return []
  const color = piece[0]
  const type = piece[1]
  const opp = color === 'w' ? 'b' : 'w'
  const moves = []
  const inBounds = (rr, cc) => rr >= 0 && rr < 8 && cc >= 0 && cc < 8

  const slide = (dirs) => {
    for (const [dr, dc] of dirs) {
      let nr = r + dr, nc = c + dc
      while (inBounds(nr, nc)) {
        if (!board[nr][nc]) {
          moves.push([nr, nc])
        } else {
          if (board[nr][nc][0] === opp) moves.push([nr, nc])
          break
        }
        nr += dr
        nc += dc
      }
    }
  }

  if (type === 'P') {
    const dir = color === 'w' ? -1 : 1
    const startRow = color === 'w' ? 6 : 1
    if (inBounds(r + dir, c) && !board[r + dir][c]) {
      moves.push([r + dir, c])
      if (r === startRow && !board[r + dir * 2][c]) moves.push([r + dir * 2, c])
    }
    for (const dc of [-1, 1]) {
      if (inBounds(r + dir, c + dc) && board[r + dir][c + dc]?.[0] === opp) {
        moves.push([r + dir, c + dc])
      }
    }
  } else if (type === 'N') {
    ;[[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]].forEach(([dr, dc]) => {
      const nr = r + dr, nc = c + dc
      if (inBounds(nr, nc) && board[nr][nc]?.[0] !== color) moves.push([nr, nc])
    })
  } else if (type === 'B') {
    slide([[-1, -1], [-1, 1], [1, -1], [1, 1]])
  } else if (type === 'R') {
    slide([[-1, 0], [1, 0], [0, -1], [0, 1]])
  } else if (type === 'Q') {
    slide([[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]])
  } else if (type === 'K') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue
        const nr = r + dr, nc = c + dc
        if (inBounds(nr, nc) && board[nr][nc]?.[0] !== color) moves.push([nr, nc])
      }
    }
  }
  return moves
}

export function ChessGame({ difficulty, onScore, onMatchEnd }) {
  const [board, setBoard] = useState(initChessBoard)
  const [turn, setTurn] = useState('w')
  const [sel, setSel] = useState(null)
  const [vsAI, setVsAI] = useState(true)
  const [pts, setPts] = useState(0)
  const [over, setOver] = useState(false)

  const legal = sel ? getChessMoves(board, sel[0], sel[1]) : []

  const execMove = (b, r1, c1, r2, c2) => {
    const next = b.map((row) => [...row])
    const captured = next[r2][c2]
    let moved = next[r1][c1]
    if (moved === 'wP' && r2 === 0) moved = 'wQ'
    if (moved === 'bP' && r2 === 7) moved = 'bQ'
    next[r2][c2] = moved
    next[r1][c1] = null
    return { next, captured }
  }

  const clickCell = (r, c) => {
    unlockArcadeAudio()
    if (over) return
    if (vsAI && turn === 'b') return

    const isTarget = legal.some(([mr, mc]) => mr === r && mc === c)
    if (sel && isTarget) {
      const { next, captured } = execMove(board, sel[0], sel[1], r, c)
      playSfx(captured ? 'hit' : 'click')
      const gain = captured ? PIECE_VAL[captured[1]] || 10 : 2
      const np = pts + gain
      setPts(np)
      onScore?.(np)
      setBoard(next)
      setSel(null)

      if (captured === 'bK' || captured === 'wK') {
        setOver(true)
        playSfx('win')
        onMatchEnd?.({
          won: captured === 'bK',
          score: np + 200,
          winnerLabel: captured === 'bK' ? 'Player 1 (White) Wins!' : 'Player 2 (Black) Wins!',
        })
        return
      }
      setTurn(turn === 'w' ? 'b' : 'w')
      return
    }

    if (board[r][c]?.[0] === turn) {
      setSel([r, c])
      playSfx('click')
    } else {
      setSel(null)
    }
  }

  useEffect(() => {
    if (!vsAI || turn !== 'b' || over) return
    const t = setTimeout(() => {
      const candidates = []
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (board[r][c]?.[0] === 'b') {
            getChessMoves(board, r, c).forEach(([mr, mc]) => {
              const target = board[mr][mc]
              let val = target ? (PIECE_VAL[target[1]] || 10) * 10 : Math.random() * 4
              if (mr >= 2 && mr <= 5 && mc >= 2 && mc <= 5) val += 3
              candidates.push({ r, c, mr, mc, val })
            })
          }
        }
      }
      if (!candidates.length) {
        setOver(true)
        onMatchEnd?.({ won: true, score: pts + 150, winnerLabel: 'You Win!' })
        return
      }
      candidates.sort((a, b) => b.val - a.val)
      const topPool = difficulty === 'easy' ? candidates : candidates.slice(0, difficulty === 'hard' ? 1 : 3)
      const pick = topPool[Math.floor(Math.random() * topPool.length)]
      const { next, captured } = execMove(board, pick.r, pick.c, pick.mr, pick.mc)
      setBoard(next)
      if (captured === 'wK') {
        setOver(true)
        playSfx('lose')
        onMatchEnd?.({ won: false, score: pts, winnerLabel: 'AI Wins (Checkmate)' })
        return
      }
      setTurn('w')
    }, 380)
    return () => clearTimeout(t)
  }, [vsAI, turn, over, board, difficulty, pts, onMatchEnd])

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-3 font-mono text-xs">
        <button
          type="button"
          onClick={() => { setVsAI((v) => !v); setBoard(initChessBoard()); setTurn('w'); setSel(null); setOver(false) }}
          className="px-3 py-1 rounded-lg border border-white/15 bg-white/5 text-sky-300"
        >
          Mode: {vsAI ? '1P vs AI' : '2P Local'}
        </button>
        <span className={turn === 'w' ? 'text-sky-400 font-bold' : 'text-rose-400 font-bold'}>
          Turn: {turn === 'w' ? 'White (P1)' : vsAI ? 'Black (AI)' : 'Black (P2)'}
        </span>
      </div>

      <div className="grid grid-cols-8 border-2 border-white/15 rounded-xl overflow-hidden w-[min(90vw,360px)] aspect-square shadow-2xl touch-manipulation">
        {board.map((row, r) =>
          row.map((cell, c) => {
            const dark = (r + c) % 2 === 1
            const isSel = sel?.[0] === r && sel?.[1] === c
            const isLegal = legal.some(([lr, lc]) => lr === r && lc === c)
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => clickCell(r, c)}
                className={`relative flex items-center justify-center text-xl sm:text-2xl select-none transition-colors ${
                  isSel
                    ? 'bg-sky-500/60'
                    : dark
                    ? 'bg-[#171E36]'
                    : 'bg-[#2B365C]'
                }`}
              >
                {isLegal && (
                  <span className="absolute w-3 h-3 rounded-full bg-cyan-400/75 pointer-events-none" />
                )}
                {cell && (
                  <span className={cell[0] === 'w' ? 'text-white drop-shadow' : 'text-amber-300 drop-shadow'}>
                    {CHESS_SYMBOLS[cell]}
                  </span>
                )}
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}

/* =============================================================
 * 2. CHECKERS (8x8 Diagonal Jumps + King Promotion)
 * =========================================================== */
function initCheckers() {
  const b = Array.from({ length: 8 }, () => Array(8).fill(null))
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) b[r][c] = { p: 'b', k: false }
        if (r > 4) b[r][c] = { p: 'r', k: false }
      }
    }
  }
  return b
}

function getCheckerMoves(b, r, c) {
  const piece = b[r][c]
  if (!piece) return []
  const dirs = piece.k ? [-1, 1] : piece.p === 'r' ? [-1] : [1]
  const moves = []
  for (const dr of dirs) {
    for (const dc of [-1, 1]) {
      const nr = r + dr, nc = c + dc
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        if (!b[nr][nc]) moves.push({ r: nr, c: nc, cap: null })
        else if (b[nr][nc].p !== piece.p) {
          const jr = nr + dr, jc = nc + dc
          if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && !b[jr][jc]) {
            moves.push({ r: jr, c: jc, cap: [nr, nc] })
          }
        }
      }
    }
  }
  return moves
}

export function CheckersGame({ onScore, onMatchEnd }) {
  const [board, setBoard] = useState(initCheckers)
  const [turn, setTurn] = useState('r')
  const [sel, setSel] = useState(null)
  const [vsAI, setVsAI] = useState(true)
  const [pts, setPts] = useState(0)

  const legal = sel ? getCheckerMoves(board, sel[0], sel[1]) : []

  const applyMove = (b, r1, c1, mv) => {
    const next = b.map((row) => row.map((cell) => (cell ? { ...cell } : null)))
    const piece = { ...next[r1][c1] }
    if ((piece.p === 'r' && mv.r === 0) || (piece.p === 'b' && mv.r === 7)) piece.k = true
    next[mv.r][mv.c] = piece
    next[r1][c1] = null
    if (mv.cap) next[mv.cap[0]][mv.cap[1]] = null
    return next
  }

  const checkWinner = (b, scoreVal) => {
    let rCount = 0, bCount = 0
    b.flat().forEach((cell) => {
      if (cell?.p === 'r') rCount++
      if (cell?.p === 'b') bCount++
    })
    if (bCount === 0) onMatchEnd?.({ won: true, score: scoreVal + 150, winnerLabel: 'Player 1 (Blue) Wins!' })
    if (rCount === 0) onMatchEnd?.({ won: false, score: scoreVal, winnerLabel: 'Player 2 / AI Wins!' })
  }

  const click = (r, c) => {
    if (vsAI && turn === 'b') return
    const mv = legal.find((m) => m.r === r && m.c === c)
    if (sel && mv) {
      const next = applyMove(board, sel[0], sel[1], mv)
      const np = pts + (mv.cap ? 30 : 5)
      setPts(np)
      onScore?.(np)
      playSfx(mv.cap ? 'hit' : 'click')
      setBoard(next)
      setSel(null)
      checkWinner(next, np)
      setTurn(turn === 'r' ? 'b' : 'r')
      return
    }
    if (board[r][c]?.p === turn) setSel([r, c])
  }

  useEffect(() => {
    if (!vsAI || turn !== 'b') return
    const t = setTimeout(() => {
      const all = []
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (board[r][c]?.p === 'b') {
            getCheckerMoves(board, r, c).forEach((mv) => all.push({ r, c, mv }))
          }
        }
      }
      if (!all.length) {
        onMatchEnd?.({ won: true, score: pts + 120, winnerLabel: 'You Win!' })
        return
      }
      const caps = all.filter((x) => x.mv.cap)
      const pick = (caps.length ? caps : all)[Math.floor(Math.random() * (caps.length ? caps.length : all.length))]
      const next = applyMove(board, pick.r, pick.c, pick.mv)
      setBoard(next)
      checkWinner(next, pts)
      setTurn('r')
    }, 360)
    return () => clearTimeout(t)
  }, [vsAI, turn, board, pts, onMatchEnd])

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-3 font-mono text-xs">
        <button type="button" onClick={() => { setVsAI((v) => !v); setBoard(initCheckers()); setTurn('r') }} className="px-3 py-1 rounded-lg border border-white/15 bg-white/5 text-sky-300">
          Mode: {vsAI ? '1P vs AI' : '2P Local'}
        </button>
        <span className={turn === 'r' ? 'text-sky-400 font-bold' : 'text-rose-400 font-bold'}>
          Turn: {turn === 'r' ? 'Blue (P1)' : vsAI ? 'Red (AI)' : 'Red (P2)'}
        </span>
      </div>

      <div className="grid grid-cols-8 border-2 border-white/15 rounded-xl overflow-hidden w-full max-w-[340px] aspect-square">
        {board.map((row, r) =>
          row.map((cell, c) => {
            const dark = (r + c) % 2 === 1
            const isLegal = legal.some((m) => m.r === r && m.c === c)
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => click(r, c)}
                className={`flex items-center justify-center ${
                  isLegal ? 'bg-cyan-500/40' : dark ? 'bg-[#141A30]' : 'bg-[#263053]'
                }`}
              >
                {cell && (
                  <span
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
                      cell.p === 'r'
                        ? 'bg-sky-500 border-sky-200 text-white'
                        : 'bg-rose-500 border-rose-200 text-white'
                    }`}
                  >
                    {cell.k ? '👑' : ''}
                  </span>
                )}
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}

/* =============================================================
 * 3. LUDO (2P / vs Bot — Dice, 6-to-Enter, Captures, Goal Track)
 * =========================================================== */
export function LudoGame({ onScore, onMatchEnd }) {
  // Each player has 4 tokens: -1 = base, 0..27 = main track, 28 = Home Goal
  const TRACK_LEN = 28
  const [tokens, setTokens] = useState({ p1: [-1, -1, -1, -1], p2: [-1, -1, -1, -1] })
  const [turn, setTurn] = useState('p1')
  const [dice, setDice] = useState(null)
  const [vsBot, setVsBot] = useState(true)
  const [msg, setMsg] = useState('Roll Dice to start!')

  const rollDice = () => {
    if (dice !== null) return
    const val = 1 + Math.floor(Math.random() * 6)
    playSfx('tick')
    setDice(val)
    const arr = tokens[turn]
    const canMove = arr.some((pos) => (pos === -1 ? val === 6 : pos + val <= TRACK_LEN))
    if (!canMove) {
      setMsg(`${turn === 'p1' ? 'P1' : 'P2'} rolled ${val} — no valid move.`)
      setTimeout(() => {
        setDice(null)
        setTurn((t) => (t === 'p1' ? 'p2' : 'p1'))
      }, 700)
    } else {
      setMsg(`${turn === 'p1' ? 'Blue P1' : 'Red P2'} rolled ${val} — select a token!`)
    }
  }

  const moveToken = (player, idx, rolled = dice) => {
    if (player !== turn || rolled === null) return
    const pos = tokens[player][idx]
    if (pos === -1 && rolled !== 6) return
    if (pos >= 0 && pos + rolled > TRACK_LEN) return

    const nextPos = pos === -1 ? 0 : pos + rolled
    const next = { p1: [...tokens.p1], p2: [...tokens.p2] }
    next[player][idx] = nextPos

    // Capture opponent if on shared outer ring (offset by 14) and not safe square
    const opp = player === 'p1' ? 'p2' : 'p1'
    if (nextPos < 24) {
      const absA = (nextPos + (player === 'p1' ? 0 : 14)) % 24
      const safe = [0, 6, 12, 18].includes(absA)
      if (!safe) {
        next[opp] = next[opp].map((op) => {
          if (op >= 0 && op < 24 && (op + (opp === 'p1' ? 0 : 14)) % 24 === absA) {
            playSfx('hit')
            return -1
          }
          return op
        })
      }
    }

    playSfx('score')
    setTokens(next)
    setDice(null)

    const p1Home = next.p1.filter((x) => x === TRACK_LEN).length
    const p2Home = next.p2.filter((x) => x === TRACK_LEN).length
    onScore?.(p1Home * 100 + next.p1.filter((x) => x >= 0).length * 10)

    if (p1Home >= 2) {
      onMatchEnd?.({ won: true, score: 300, winnerLabel: 'Blue (P1) Wins Ludo!' })
      return
    }
    if (p2Home >= 2) {
      onMatchEnd?.({ won: false, score: p1Home * 80, winnerLabel: 'Red (P2) Wins Ludo!' })
      return
    }

    if (rolled === 6) {
      setMsg('Rolled 6! Bonus turn!')
    } else {
      setTurn(opp)
      setMsg(`${opp === 'p1' ? 'Blue P1' : 'Red P2'}'s turn to roll!`)
    }
  }

  useEffect(() => {
    if (!vsBot || turn !== 'p2') return
    const t = setTimeout(() => {
      if (dice === null) {
        rollDice()
      } else {
        const idx = tokens.p2.findIndex((pos) => (pos === -1 ? dice === 6 : pos + dice <= TRACK_LEN))
        if (idx !== -1) moveToken('p2', idx, dice)
      }
    }, 550)
    return () => clearTimeout(t)
  })

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto">
      <div className="flex items-center justify-between w-full font-mono text-xs">
        <button type="button" onClick={() => { setVsBot((v) => !v); setTokens({ p1: [-1, -1, -1, -1], p2: [-1, -1, -1, -1] }); setDice(null); setTurn('p1') }} className="px-3 py-1 rounded-lg border border-white/15 bg-white/5 text-sky-300">
          {vsBot ? '1P vs Bot' : '2P Local'}
        </button>
        <span className="text-amber-400">First 2 tokens Home wins!</span>
      </div>

      <p className="font-mono text-xs text-cyan-300 text-center">{msg}</p>

      {/* Visual Track & Token Cards */}
      <div className="w-full grid grid-cols-2 gap-4">
        {(['p1', 'p2']).map((pl) => {
          const isBlue = pl === 'p1'
          return (
            <div
              key={pl}
              className={`rounded-2xl border p-4 space-y-3 ${
                turn === pl
                  ? isBlue
                    ? 'border-sky-400 bg-sky-500/10'
                    : 'border-rose-400 bg-rose-500/10'
                  : 'border-white/10 bg-white/5'
              }`}
            >
              <div className="font-display font-bold text-sm text-white">
                {isBlue ? 'Blue (Player 1)' : vsBot ? 'Red (Bot)' : 'Red (Player 2)'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {tokens[pl].map((pos, idx) => {
                  const movable = turn === pl && dice !== null && (pos === -1 ? dice === 6 : pos + dice <= TRACK_LEN)
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!movable || (vsBot && pl === 'p2')}
                      onClick={() => moveToken(pl, idx)}
                      className={`p-2 rounded-xl border font-mono text-[11px] transition-all ${
                        movable
                          ? 'border-amber-400 bg-amber-400/20 text-white animate-pulse'
                          : 'border-white/10 bg-black/30 text-slate-300'
                      }`}
                    >
                      T{idx + 1}: {pos === -1 ? 'Base' : pos === TRACK_LEN ? 'HOME' : `${pos}/${TRACK_LEN}`}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      <button
        type="button"
        disabled={dice !== null || (vsBot && turn === 'p2')}
        onClick={rollDice}
        className="px-6 h-11 rounded-xl bg-gradient-to-r from-sky-500 to-violet-500 text-white font-display font-bold text-sm disabled:opacity-40"
      >
        {dice !== null ? `🎲 Rolled: ${dice}` : '🎲 Roll Dice'}
      </button>
    </div>
  )
}

/* =============================================================
 * 4. DOMINOES (Match Tile Chain vs Bot)
 * =========================================================== */
export function DominoesGame({ onScore, onMatchEnd }) {
  const initDominoes = () => {
    const deck = []
    for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) deck.push([a, b])
    deck.sort(() => Math.random() - 0.5)
    return {
      hand: deck.slice(0, 7),
      bot: deck.slice(7, 14),
      pool: deck.slice(14),
      chain: [deck[27]],
    }
  }

  const [st, setSt] = useState(initDominoes)
  const [msg, setMsg] = useState('Play a tile matching either end!')
  const [pts, setPts] = useState(0)

  const leftEnd = st.chain[0][0]
  const rightEnd = st.chain[st.chain.length - 1][1]

  const playTile = (idx) => {
    const [a, b] = st.hand[idx]
    let nextChain = [...st.chain]
    if (b === leftEnd) nextChain.unshift([a, b])
    else if (a === leftEnd) nextChain.unshift([b, a])
    else if (a === rightEnd) nextChain.push([a, b])
    else if (b === rightEnd) nextChain.push([b, a])
    else { setMsg(`Must match ${leftEnd} or ${rightEnd}!`); return }

    playSfx('click')
    const nextHand = st.hand.filter((_, i) => i !== idx)
    const np = pts + 25
    setPts(np)
    onScore?.(np)

    if (nextHand.length === 0) {
      onMatchEnd?.({ won: true, score: np + 150, winnerLabel: 'You Emptied Your Hand!' })
      return
    }

    // Bot turn
    const l2 = nextChain[0][0], r2 = nextChain[nextChain.length - 1][1]
    const bIdx = st.bot.findIndex(([x, y]) => x === l2 || y === l2 || x === r2 || y === r2)
    let nextBot = [...st.bot]
    if (bIdx !== -1) {
      const [bx, by] = nextBot[bIdx]
      nextBot.splice(bIdx, 1)
      if (by === l2) nextChain.unshift([bx, by])
      else if (bx === l2) nextChain.unshift([by, bx])
      else if (bx === r2) nextChain.push([bx, by])
      else nextChain.push([by, bx])
      setMsg(`Bot played [${bx}|${by}]`)
    } else {
      setMsg('Bot passed!')
    }

    if (nextBot.length === 0) {
      onMatchEnd?.({ won: false, score: np, winnerLabel: 'Bot Emptied Hand First!' })
      return
    }
    setSt({ ...st, hand: nextHand, bot: nextBot, chain: nextChain })
  }

  const drawTile = () => {
    if (!st.pool.length) { setMsg('Boneyard empty!'); return }
    const [picked, ...rest] = st.pool
    setSt({ ...st, hand: [...st.hand, picked], pool: rest })
    setMsg(`Drew [${picked[0]}|${picked[1]}]`)
  }

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-xl mx-auto">
      <div className="font-mono text-xs text-sky-300">
        Chain Ends: <strong>{leftEnd}</strong> ··· <strong>{rightEnd}</strong> | Bot Tiles: {st.bot.length}
      </div>

      <div className="w-full p-3 rounded-xl border border-white/10 bg-black/40 flex flex-wrap justify-center gap-1.5 max-h-32 overflow-y-auto">
        {st.chain.map((t, i) => (
          <span key={i} className="px-2 py-1 rounded bg-white/10 border border-white/15 font-mono text-xs text-white">
            {t[0]}|{t[1]}
          </span>
        ))}
      </div>

      <p className="font-mono text-xs text-amber-300">{msg}</p>

      <div className="flex flex-wrap justify-center gap-2">
        {st.hand.map((t, i) => {
          const valid = t[0] === leftEnd || t[1] === leftEnd || t[0] === rightEnd || t[1] === rightEnd
          return (
            <button
              key={i}
              type="button"
              onClick={() => playTile(i)}
              className={`px-3 py-2 rounded-xl border font-mono text-sm font-bold transition-all ${
                valid
                  ? 'border-sky-400 bg-sky-500/20 text-white hover:-translate-y-0.5'
                  : 'border-white/10 bg-white/5 text-slate-400'
              }`}
            >
              [{t[0]}|{t[1]}]
            </button>
          )
        })}
      </div>

      <button type="button" onClick={drawTile} className="px-4 h-9 rounded-lg border border-white/15 font-mono text-xs text-slate-200">
        Draw from Pool ({st.pool.length})
      </button>
    </div>
  )
}
