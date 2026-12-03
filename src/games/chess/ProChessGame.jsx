import React, { useEffect, useMemo, useState } from 'react'
import {
  RotateCcw,
  Undo2,
  FlipVertical,
  Lightbulb,
  Users,
  Cpu,
  Crown,
  Clock,
} from 'lucide-react'
import { playSfx, unlockArcadeAudio } from '../../services/arcadeSound.js'
import { ChessPieceSvg } from './chessPiecesSvg.jsx'
import {
  PIECE_VALUES,
  createInitialChessState,
  isInCheck,
  getLegalMovesForSquare,
  getAllLegalMoves,
  applyChessMove,
  formatMoveNotation,
  pickBestAiMove,
} from './chessEngine.js'

const BOARD_THEMES = [
  {
    id: 'walnut',
    name: 'Classic Wood',
    light: 'bg-[#F0D9B5]',
    dark: 'bg-[#B58863]',
    coordLight: 'text-[#B58863]',
    coordDark: 'text-[#F0D9B5]',
    frame: 'border-[#5C3A21] bg-[#3E2716]',
  },
  {
    id: 'tournament',
    name: 'Tournament Green',
    light: 'bg-[#EEEED2]',
    dark: 'bg-[#769656]',
    coordLight: 'text-[#769656]',
    coordDark: 'text-[#EEEED2]',
    frame: 'border-[#2D3B22] bg-[#1F2917]',
  },
  {
    id: 'slate',
    name: 'Royal Marble',
    light: 'bg-[#CBD5E1]',
    dark: 'bg-[#475569]',
    coordLight: 'text-[#475569]',
    coordDark: 'text-[#CBD5E1]',
    frame: 'border-slate-700 bg-slate-900',
  },
]

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']

function formatClock(sec) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function ProChessGame({ difficulty = 'normal', onScore, on2PScore, onMatchEnd }) {
  const [gameState, setGameState] = useState(createInitialChessState)
  const [history, setHistory] = useState([]) // [{ state, notation, lastMove, capByW, capByB }]
  const [moveList, setMoveList] = useState([])
  const [capByW, setCapByW] = useState([])
  const [capByB, setCapByB] = useState([])
  const [lastMove, setLastMove] = useState(null) // { r1, c1, r2, c2 }
  const [sel, setSel] = useState(null)
  const [pendingPromo, setPendingPromo] = useState(null) // { move }
  const [hintMove, setHintMove] = useState(null)

  const [vsAI, setVsAI] = useState(true)
  const [flipped, setFlipped] = useState(false)
  const [themeIdx, setThemeIdx] = useState(0)
  const [clocks, setClocks] = useState({ w: 600, b: 600 })
  const [pts, setPts] = useState(0)
  const [statusBanner, setStatusBanner] = useState(null) // null | { won, label, sub }

  const activeTheme = BOARD_THEMES[themeIdx]
  const inCheckColor = useMemo(() => (
    isInCheck(gameState.board, gameState.turn) ? gameState.turn : null
  ), [gameState])

  const legalForSelected = useMemo(() => (
    sel ? getLegalMovesForSquare(gameState, sel[0], sel[1]) : []
  ), [gameState, sel])

  const materialBalance = useMemo(() => {
    let w = 0
    let b = 0
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = gameState.board[r][c]
        if (!p || p[1] === 'K') continue
        const v = (PIECE_VALUES[p[1]] || 0) / 100
        if (p[0] === 'w') w += v
        else b += v
      }
    }
    return { wAdv: Math.max(0, w - b), bAdv: Math.max(0, b - w) }
  }, [gameState.board])

  const resetMatch = (nextVsAI = vsAI) => {
    unlockArcadeAudio()
    playSfx('click')
    setVsAI(nextVsAI)
    setGameState(createInitialChessState())
    setHistory([])
    setMoveList([])
    setCapByW([])
    setCapByB([])
    setLastMove(null)
    setSel(null)
    setPendingPromo(null)
    setHintMove(null)
    setClocks({ w: 600, b: 600 })
    setStatusBanner(null)
  }

  // Chess Clocks Countdown
  useEffect(() => {
    if (statusBanner || pendingPromo) return
    const t = setInterval(() => {
      setClocks((prev) => {
        const key = gameState.turn
        if (prev[key] <= 1) {
          const winnerIsWhite = key === 'b'
          const banner = {
            won: winnerIsWhite,
            label: winnerIsWhite ? 'White Wins on Time!' : 'Black Wins on Time!',
            sub: 'Clock expired',
          }
          setStatusBanner(banner)
          playSfx(winnerIsWhite ? 'win' : 'lose')
          onMatchEnd?.({ won: winnerIsWhite, score: pts, winnerLabel: banner.label })
          return { ...prev, [key]: 0 }
        }
        return { ...prev, [key]: prev[key] - 1 }
      })
    }, 1000)
    return () => clearInterval(t)
  }, [gameState.turn, statusBanner, pendingPromo, pts, onMatchEnd])

  const commitMove = (move, promoteTo = 'Q') => {
    const { nextState, captured, movedPiece } = applyChessMove(gameState, move, promoteTo)
    const notation = formatMoveNotation(move, movedPiece, captured, nextState)

    setHistory((h) => [...h, { state: gameState, moveList, lastMove, capByW, capByB }])
    setGameState(nextState)
    setMoveList((m) => [...m, notation])
    setLastMove({ r1: move.r1, c1: move.c1, r2: move.r2, c2: move.c2 })
    setSel(null)
    setHintMove(null)
    setPendingPromo(null)

    if (captured) {
      if (movedPiece[0] === 'w') setCapByW((c) => [...c, captured])
      else setCapByB((c) => [...c, captured])
      playSfx('hit')
    } else {
      playSfx('click')
    }

    if (movedPiece[0] === 'w') {
      const gained = captured ? Math.round((PIECE_VALUES[captured[1]] || 100) / 5) : 5
      const nextPts = pts + gained
      setPts(nextPts)
      onScore?.(nextPts)
    }

    const oppMoves = getAllLegalMoves(nextState)
    const oppChecked = isInCheck(nextState.board, nextState.turn)
    if (!oppMoves.length) {
      if (oppChecked) {
        const whiteWon = movedPiece[0] === 'w'
        const finalScore = pts + (whiteWon ? 350 : 25)
        const banner = {
          won: whiteWon,
          label: whiteWon ? 'CHECKMATE · White Wins!' : 'CHECKMATE · Black Wins!',
          sub: vsAI && !whiteWon ? 'AI outsmarted your King' : 'Brilliant finish!',
        }
        setStatusBanner(banner)
        playSfx(whiteWon ? 'win' : 'lose')
        on2PScore?.({ p1: whiteWon ? 1 : 0, p2: whiteWon ? 0 : 1 })
        onMatchEnd?.({ won: whiteWon, score: finalScore, winnerLabel: banner.label })
      } else {
        const banner = { won: false, label: 'STALEMATE · Draw!', sub: 'No legal moves left' }
        setStatusBanner(banner)
        playSfx('tick')
        onMatchEnd?.({ won: false, score: pts + 100, winnerLabel: 'Draw (Stalemate)' })
      }
    } else if (oppChecked) {
      playSfx('score')
    }
  }

  // Smart AI Turn
  useEffect(() => {
    if (!vsAI || gameState.turn !== 'b' || statusBanner || pendingPromo) return
    const timer = setTimeout(() => {
      const mv = pickBestAiMove(gameState, difficulty)
      if (mv) commitMove(mv, 'Q')
    }, 360)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vsAI, gameState, difficulty, statusBanner, pendingPromo])

  const handleSquareTap = (r, c) => {
    unlockArcadeAudio()
    if (statusBanner || pendingPromo) return
    if (vsAI && gameState.turn === 'b') return

    const matchingMove = legalForSelected.find((m) => m.r2 === r && m.c2 === c)
    if (matchingMove) {
      if (matchingMove.promo) {
        setPendingPromo({ move: matchingMove })
        return
      }
      commitMove(matchingMove)
      return
    }

    const p = gameState.board[r][c]
    if (p && p[0] === gameState.turn) {
      setSel([r, c])
      playSfx('click')
    } else {
      setSel(null)
    }
  }

  const handleUndo = () => {
    if (!history.length || statusBanner) return
    const stepsBack = vsAI && gameState.turn === 'w' && history.length >= 2 ? 2 : 1
    const target = history[history.length - stepsBack]
    if (!target) return
    setGameState(target.state)
    setMoveList(target.moveList)
    setLastMove(target.lastMove)
    setCapByW(target.capByW)
    setCapByB(target.capByB)
    setHistory((h) => h.slice(0, history.length - stepsBack))
    setSel(null)
    setHintMove(null)
    playSfx('click')
  }

  const handleHint = () => {
    if (statusBanner || (vsAI && gameState.turn === 'b')) return
    const best = pickBestAiMove(gameState, 'normal')
    if (best) {
      setSel([best.r1, best.c1])
      setHintMove(best)
      playSfx('score')
    }
  }

  const rowOrder = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7]
  const colOrder = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7]

  const topColor = flipped ? 'w' : 'b'
  const botColor = flipped ? 'b' : 'w'

  const renderPlayerStrip = (color) => {
    const isTurn = !statusBanner && gameState.turn === color
    const captured = color === 'w' ? capByW : capByB
    const adv = color === 'w' ? materialBalance.wAdv : materialBalance.bAdv
    const isTopBot = color === 'b' && vsAI

    return (
      <div
        className={`w-full rounded-xl border px-3 py-2 flex items-center justify-between gap-2 transition-colors ${
          isTurn
            ? 'border-emerald-400/60 bg-emerald-500/10'
            : 'border-white/10 bg-[#0B1022]/85'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 ${color === 'w' ? 'bg-[#FFFDF5] text-slate-900 border-slate-300' : 'bg-[#181B24] text-slate-200 border-slate-600'}`}>
            {isTopBot ? <Cpu size={15} /> : <Crown size={15} />}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-xs sm:text-sm text-white truncate">
                {color === 'w' ? 'White (Player 1)' : vsAI ? `Grandmaster AI (${difficulty})` : 'Black (Player 2)'}
              </span>
              {isTurn && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />}
            </div>
            <div className="flex items-center gap-1 min-h-[16px] flex-wrap">
              {captured.map((cp, idx) => (
                <ChessPieceSvg key={`${cp}-${idx}`} piece={cp} className="w-4 h-4" />
              ))}
              {adv > 0 && (
                <span className="font-mono text-[10px] font-bold text-emerald-300 ml-1">+{adv}</span>
              )}
            </div>
          </div>
        </div>

        <div className={`px-2.5 h-8 rounded-lg border font-mono text-xs sm:text-sm font-bold flex items-center gap-1.5 shrink-0 ${
          isTurn
            ? 'border-emerald-400/60 bg-black/50 text-emerald-300'
            : 'border-white/15 bg-black/35 text-slate-400'
        }`}>
          <Clock size={12} />
          <span>{formatClock(clocks[color])}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col lg:flex-row items-center lg:items-start justify-center gap-4 touch-pan-y">
      {/* Left / Main Tournament Board Column */}
      <div className="w-full max-w-[490px] flex flex-col items-center gap-2.5">
        {/* Controls Toolbar */}
        <div className="w-full flex flex-wrap items-center justify-between gap-1.5 font-mono text-[11px]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => resetMatch(!vsAI)}
              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-sky-400/40 bg-sky-500/15 text-sky-200 font-semibold"
            >
              {vsAI ? <Cpu size={12} /> : <Users size={12} />}
              <span>{vsAI ? '1P vs AI' : '2P Local'}</span>
            </button>
            <button
              type="button"
              onClick={() => setThemeIdx((t) => (t + 1) % BOARD_THEMES.length)}
              className="px-2.5 h-8 rounded-lg border border-white/15 bg-white/5 text-amber-200"
            >
              {activeTheme.name}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              title="Flip Board"
              className="w-8 h-8 rounded-lg border border-white/15 bg-white/5 flex items-center justify-center text-slate-200 hover:border-sky-400"
            >
              <FlipVertical size={13} />
            </button>
            <button
              type="button"
              onClick={handleUndo}
              title="Undo Move"
              className="w-8 h-8 rounded-lg border border-white/15 bg-white/5 flex items-center justify-center text-slate-200 hover:border-sky-400"
            >
              <Undo2 size={13} />
            </button>
            <button
              type="button"
              onClick={handleHint}
              title="Show Hint"
              className="w-8 h-8 rounded-lg border border-amber-400/35 bg-amber-500/10 flex items-center justify-center text-amber-300"
            >
              <Lightbulb size={13} />
            </button>
            <button
              type="button"
              onClick={() => resetMatch(vsAI)}
              title="New Match"
              className="w-8 h-8 rounded-lg border border-white/15 bg-white/5 flex items-center justify-center text-slate-200 hover:border-rose-400"
            >
              <RotateCcw size={13} />
            </button>
          </div>
        </div>

        {renderPlayerStrip(topColor)}

        {/* Realistic Wooden/Tournament 8x8 Board */}
        <div className={`relative w-[min(92vw,460px)] aspect-square rounded-2xl border-[6px] sm:border-[8px] p-1 sm:p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.65)] ${activeTheme.frame}`}>
          <div className="w-full h-full grid grid-cols-8 grid-rows-8 rounded-lg overflow-hidden">
            {rowOrder.map((r) =>
              colOrder.map((c, colVisualIdx) => {
                const dark = (r + c) % 2 === 1
                const piece = gameState.board[r][c]
                const isSel = sel?.[0] === r && sel?.[1] === c
                const targetMove = legalForSelected.find((m) => m.r2 === r && m.c2 === c)
                const isLast = lastMove && ((lastMove.r1 === r && lastMove.c1 === c) || (lastMove.r2 === r && lastMove.c2 === c))
                const isHint = hintMove && ((hintMove.r1 === r && hintMove.c1 === c) || (hintMove.r2 === r && hintMove.c2 === c))
                const isCheckedKing = inCheckColor && piece === `${inCheckColor}K`

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => handleSquareTap(r, c)}
                    className={`relative flex items-center justify-center select-none touch-manipulation transition-colors ${
                      dark ? activeTheme.dark : activeTheme.light
                    }`}
                  >
                    {/* Last Move / Selected / Hint Overlay */}
                    {isLast && <span className="absolute inset-0 bg-amber-300/40 pointer-events-none" />}
                    {isHint && <span className="absolute inset-0 ring-2 ring-inset ring-cyan-400 bg-cyan-400/20 pointer-events-none" />}
                    {isSel && <span className="absolute inset-0 bg-yellow-300/55 pointer-events-none" />}
                    {isCheckedKing && (
                      <span
                        className="absolute inset-0 pointer-events-none"
                        style={{ background: 'radial-gradient(circle, rgba(239,68,68,0.85) 15%, rgba(239,68,68,0) 75%)' }}
                      />
                    )}

                    {/* Rank Label (1-8) on Left Column */}
                    {colVisualIdx === 0 && (
                      <span className={`absolute top-0.5 left-1 font-mono text-[8px] sm:text-[9px] font-bold leading-none pointer-events-none ${dark ? activeTheme.coordDark : activeTheme.coordLight}`}>
                        {8 - r}
                      </span>
                    )}

                    {/* File Label (a-h) on Bottom Row */}
                    {r === rowOrder[7] && (
                      <span className={`absolute bottom-0.5 right-1 font-mono text-[8px] sm:text-[9px] font-bold leading-none pointer-events-none ${dark ? activeTheme.coordDark : activeTheme.coordLight}`}>
                        {FILES[c]}
                      </span>
                    )}

                    {/* Legal Move Indicator Dot / Capture Ring */}
                    {targetMove && !piece && (
                      <span className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-black/25 pointer-events-none z-10" />
                    )}
                    {targetMove && piece && (
                      <span className="absolute inset-1 rounded-full border-[3px] sm:border-4 border-black/30 pointer-events-none z-10" />
                    )}

                    {/* High-Contrast Staunton SVG Chess Piece */}
                    {piece && (
                      <div className={`w-full h-full flex items-center justify-center z-10 transition-transform duration-150 ${isSel ? 'scale-110 -translate-y-0.5' : ''}`}>
                        <ChessPieceSvg piece={piece} />
                      </div>
                    )}
                  </button>
                )
              })
            )}
          </div>

          {/* Pawn Promotion Picker Modal */}
          {pendingPromo && (
            <div className="absolute inset-0 z-20 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center p-4 gap-3 rounded-xl">
              <div className="font-display font-bold text-white text-sm sm:text-base">
                Promote Pawn To:
              </div>
              <div className="flex gap-2">
                {['Q', 'R', 'B', 'N'].map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => commitMove(pendingPromo.move, pt)}
                    className="w-14 h-14 rounded-xl border border-amber-400/60 bg-white/15 hover:bg-amber-500/30 flex items-center justify-center"
                  >
                    <ChessPieceSvg piece={`${gameState.turn}${pt}`} className="w-11 h-11" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Checkmate / Result Overlay */}
          {statusBanner && (
            <div className="absolute inset-0 z-20 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center p-5 text-center gap-3 rounded-xl">
              <Crown size={36} className="text-amber-400" />
              <div className="font-display font-bold text-xl sm:text-2xl text-white">
                {statusBanner.label}
              </div>
              <div className="font-mono text-xs text-slate-300">{statusBanner.sub}</div>
              <button
                type="button"
                onClick={() => resetMatch(vsAI)}
                className="px-5 h-10 rounded-xl bg-gradient-to-r from-emerald-500 to-sky-500 text-white font-display font-bold text-sm shadow-lg"
              >
                Play Again
              </button>
            </div>
          )}
        </div>

        {renderPlayerStrip(botColor)}
      </div>

      {/* Right Column: Live Move History Sheet & Check Status */}
      <div className="w-full max-w-[490px] lg:w-64 rounded-2xl border border-white/10 bg-[#0B1022]/90 p-3.5 space-y-3">
        <div className="flex items-center justify-between border-b border-white/10 pb-2">
          <span className="font-mono text-xs font-bold text-sky-300 uppercase tracking-wider">
            Match Log
          </span>
          {inCheckColor ? (
            <span className="px-2 py-0.5 rounded bg-rose-500/25 border border-rose-400/50 font-mono text-[10px] font-bold text-rose-300 animate-pulse">
              {inCheckColor === 'w' ? 'WHITE IN CHECK!' : 'BLACK IN CHECK!'}
            </span>
          ) : (
            <span className="font-mono text-[10px] text-slate-400">
              {moveList.length} moves
            </span>
          )}
        </div>

        <div className="max-h-36 lg:max-h-[370px] overflow-y-auto space-y-1 font-mono text-xs pr-1">
          {moveList.length === 0 ? (
            <div className="text-slate-500 text-[11px] py-4 text-center">
              Tap any White piece to see legal moves &amp; start playing.
            </div>
          ) : (
            Array.from({ length: Math.ceil(moveList.length / 2) }, (_, pairIdx) => (
              <div
                key={pairIdx}
                className="grid grid-cols-[28px_1fr_1fr] items-center gap-2 px-2 py-1 rounded bg-white/[0.03]"
              >
                <span className="text-slate-500">{pairIdx + 1}.</span>
                <span className="text-slate-100 font-semibold">{moveList[pairIdx * 2]}</span>
                <span className="text-amber-300">{moveList[pairIdx * 2 + 1] || ''}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
