import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Trophy,
  Star,
  Clock,
} from 'lucide-react'
import { isSoundEnabled, setSoundEnabled, playSfx } from '../../services/arcadeSound.js'
import ConfettiFX from './ConfettiFX.jsx'

// Game Engines
import { ChessGame, CheckersGame, LudoGame, DominoesGame } from '../../games/chess/BoardClassics.jsx'
import { SudokuGame, WordSearchGame, JigsawGame, PatternMemoryGame } from '../../games/puzzle/SudokuAndWords.jsx'
import { AirHockeyPongFootball, TankBattle2P, SportsAndDuelGames } from '../../games/twoplayer/TwoPlayerArena.jsx'
import { RacingGame, DragRacingGame } from '../../games/racing/RacingEngines.jsx'
import {
  FruitSliceGame,
  ZombieSurvivalGame,
  TowerDefenseGame,
  PlatformPinballBubbleGallery,
  PinballGame,
  PlatformJumpGame,
} from '../../games/arcade/ArcadeActionPlus.jsx'
import Tekken3Game from '../../games/arcade/Tekken3Game.jsx'
import { SnakeEngine, BreakerEngine, ActionEngine } from '../games/CanvasEngines.jsx'
import { GridPuzzleEngine, BoardAIEngine } from '../games/PuzzleBoardEngines.jsx'
import { ReflexAimEngine, TyperQuizEngine } from '../games/ReflexTyperEngines.jsx'

export default function GamePlayer({ game, isFav, onToggleFav, onBack, onRecordOutcome }) {
  const [phase, setPhase] = useState('start') // start | countdown | playing | paused | over
  const [countdown, setCountdown] = useState(3)
  const [difficulty, setDifficulty] = useState('normal')
  const [rounds, setRounds] = useState(5)
  const [score, setScore] = useState(0)
  const [p2Score, setP2Score] = useState({ p1: 0, p2: 0 })
  const [elapsed, setElapsed] = useState(0)
  const [soundOn, setSoundOn] = useState(isSoundEnabled)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [runKey, setRunKey] = useState(1)
  const [result, setResult] = useState(null) // { won, score, winnerLabel, earnedXp, newlyUnlocked }

  const containerRef = useRef(null)
  const is2P = game.players.includes('2P')

  useEffect(() => {
    setPhase('start')
    setScore(0)
    setP2Score({ p1: 0, p2: 0 })
    setElapsed(0)
    setResult(null)
    setRunKey((k) => k + 1)
  }, [game.id])

  // Countdown timer
  useEffect(() => {
    if (phase !== 'countdown') return
    if (countdown <= 0) {
      setPhase('playing')
      return
    }
    playSfx('tick')
    const t = setTimeout(() => setCountdown((c) => c - 1), 650)
    return () => clearTimeout(t)
  }, [phase, countdown])

  // Match elapsed timer
  useEffect(() => {
    if (phase !== 'playing') return
    const t = setInterval(() => setElapsed((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [phase])

  const startMatch = () => {
    playSfx('click')
    setScore(0)
    setP2Score({ p1: 0, p2: 0 })
    setElapsed(0)
    setResult(null)
    setRunKey((k) => k + 1)
    setCountdown(3)
    setPhase('countdown')
  }

  const handleMatchEnd = useCallback(
    ({ won = false, score: finalScore = score, winnerLabel = 'Match Complete' }) => {
      if (phase === 'over') return
      playSfx(won ? 'win' : 'lose')
      const outcome = onRecordOutcome?.({ game, score: finalScore, won, lost: !won })
      setResult({
        won,
        score: finalScore,
        winnerLabel,
        earnedXp: outcome?.earnedXp || 25,
        newlyUnlocked: outcome?.newlyUnlocked || [],
      })
      setPhase('over')
    },
    [phase, score, game, onRecordOutcome]
  )

  const toggleSound = () => {
    const next = !soundOn
    setSoundOn(next)
    setSoundEnabled(next)
    if (next) playSfx('click')
  }

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen()
        setIsFullscreen(true)
      } else if (document.fullscreenElement) {
        await document.exitFullscreen()
        setIsFullscreen(false)
      } else {
        setIsFullscreen((f) => !f)
      }
    } catch {
      setIsFullscreen((f) => !f)
    }
  }

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) setIsFullscreen(false)
      else setIsFullscreen(true)
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

  const renderEngine = () => {
    const common = {
      difficulty,
      rounds,
      paused: phase !== 'playing',
      isFullscreen,
      onToggleFullscreen: toggleFullscreen,
      onScore: setScore,
      on2PScore: setP2Score,
      onMatchEnd: handleMatchEnd,
    }
    const msDiff = difficulty === 'easy' ? 130 : difficulty === 'hard' ? 70 : 95

    switch (game.id) {
      case 'chess': return <ChessGame {...common} />
      case 'checkers': return <CheckersGame {...common} />
      case 'ludo': return <LudoGame {...common} />
      case 'dominoes': return <DominoesGame {...common} />
      case 'sudoku': return <SudokuGame {...common} />
      case 'word-search': return <WordSearchGame {...common} />
      case 'jigsaw-puzzle': return <JigsawGame {...common} />
      case 'pattern-memory': return <PatternMemoryGame {...common} />

      case 'tic-tac-toe': return <BoardAIEngine cfg={{ type: 'tictactoe', smart: difficulty !== 'easy', pvp: false }} {...common} />
      case 'tic-tac-toe-2p': return <BoardAIEngine cfg={{ type: 'tictactoe', pvp: true }} {...common} />
      case 'connect-four': return <BoardAIEngine cfg={{ type: 'connect4', pvp: false }} {...common} />
      case 'snake': return <SnakeEngine cfg={{ grid: 20, ms: msDiff, wrap: difficulty === 'easy', obstacles: difficulty === 'hard' ? 8 : 0 }} {...common} />
      case 'minesweeper': return <GridPuzzleEngine cfg={{ type: 'minesweeper', size: difficulty === 'hard' ? 10 : 8, mines: difficulty === 'easy' ? 7 : difficulty === 'hard' ? 18 : 11 }} {...common} />
      case 'memory-match': return <GridPuzzleEngine cfg={{ type: 'memory', pairs: difficulty === 'hard' ? 10 : 8, mode: 'emoji' }} {...common} />
      case 'game-2048': return <GridPuzzleEngine cfg={{ type: '2048', size: 4 }} {...common} />
      case 'number-puzzle': return <GridPuzzleEngine cfg={{ type: 'sliding', size: difficulty === 'hard' ? 4 : 3 }} {...common} />

      case 'air-hockey-2p': return <AirHockeyPongFootball variant="hockey" {...common} />
      case 'pong-2p': return <AirHockeyPongFootball variant="pong" {...common} />
      case 'football-2p': return <AirHockeyPongFootball variant="football" {...common} />
      case 'tank-battle-2p':
      case 'battle-arena-2p': return <TankBattle2P {...common} />
      case 'boxing-2p':
      case 'basketball-2p':
      case 'archery-2p':
      case 'basketball-shooting':
      case 'football-penalty': return <SportsAndDuelGames id={game.id} {...common} />

      case 'car-racing':
      case 'bike-racing':
      case 'traffic-racer':
      case 'drift-challenge':
      case 'racing-2p': return <RacingGame id={game.id} {...common} />
      case 'drag-racing': return <DragRacingGame {...common} />

      case 'space-shooter': return <ActionEngine cfg={{ mode: 'shooter', speed: difficulty === 'hard' ? 3.8 : 2.6, spawn: difficulty === 'hard' ? 18 : 28 }} {...common} />
      case 'alien-attack': return <ActionEngine cfg={{ mode: 'shooter', speed: 3.4, spawn: 20 }} {...common} />
      case 'flappy-bird': return <ActionEngine cfg={{ mode: 'flappy', speed: difficulty === 'hard' ? 3.6 : 2.8, gap: difficulty === 'easy' ? 132 : 114, gravity: 0.35 }} {...common} />
      case 'endless-runner': return <ActionEngine cfg={{ mode: 'dino', speed: difficulty === 'hard' ? 5.6 : 4.3, gravity: 0.55 }} {...common} />
      case 'brick-breaker': return <BreakerEngine cfg={{ rows: 5, cols: 8, pw: difficulty === 'hard' ? 68 : 92, speed: difficulty === 'hard' ? 4.4 : 3.3, lives: 3 }} {...common} />
      case 'fruit-ninja': return <FruitSliceGame {...common} />
      case 'zombie-survival': return <ZombieSurvivalGame {...common} />
      case 'tower-defense': return <TowerDefenseGame {...common} />
      case 'bubble-shooter':
      case 'shooting-gallery': return <PlatformPinballBubbleGallery id={game.id} {...common} />
      case 'pinball': return <PinballGame {...common} />
      case 'platform-jump': return <PlatformJumpGame {...common} />
      case 'tekken-3': return <Tekken3Game {...common} />

      case 'color-match': return <ReflexAimEngine cfg={{ type: 'stroop', secs: 30 }} {...common} />
      case 'simon-says': return <ReflexAimEngine cfg={{ type: 'simon', pads: difficulty === 'hard' ? 6 : 4 }} {...common} />
      case 'reaction-test': return <ReflexAimEngine cfg={{ type: 'reaction' }} {...common} />
      case 'whack-a-mole': return <ReflexAimEngine cfg={{ type: 'whack', grid: 3, secs: 25, ms: difficulty === 'hard' ? 550 : 750 }} {...common} />
      case 'typing-speed': return <TyperQuizEngine cfg={{ type: 'typer', bank: 'js' }} {...common} />
      case 'math-challenge': return <TyperQuizEngine cfg={{ type: 'math', level: difficulty === 'hard' ? 3 : 1, secs: 35 }} {...common} />
      default: return <SnakeEngine cfg={{ grid: 20, ms: 95 }} {...common} />
    }
  }

  return (
    <div
      ref={containerRef}
      className={`flex-1 flex flex-col min-h-0 bg-[#04050B] text-white overflow-y-auto overscroll-contain touch-pan-y ${
        isFullscreen ? 'fixed inset-0 z-[200]' : ''
      }`}
    >
      <ConfettiFX active={phase === 'over' && result?.won} />

      {/* Game HUD Top Bar */}
      <div className="shrink-0 border-b border-white/10 bg-[#080B18]/90 backdrop-blur-md px-3 sm:px-6 py-2 sm:py-3 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="focus-ring inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-white/15 bg-white/5 text-xs font-mono hover:border-sky-400"
          >
            <ArrowLeft size={13} />
            <span>Lobby</span>
          </button>

          <span className="text-xl">{game.icon}</span>
          <div>
            <h2 className="font-display font-bold text-sm sm:text-base leading-tight">{game.title}</h2>
            <span className="font-mono text-[10px] text-sky-400">{game.cat} · {game.players}</span>
          </div>
        </div>

        {/* Live Scoreboard */}
        <div className="flex items-center gap-3 sm:gap-4 font-mono text-xs">
          {is2P ? (
            <div className="flex items-center gap-2 px-3 py-1 rounded-lg border border-white/10 bg-black/40">
              <span className="text-sky-400 font-bold">P1: {p2Score.p1}</span>
              <span className="text-slate-500">vs</span>
              <span className="text-rose-400 font-bold">P2: {p2Score.p2}</span>
            </div>
          ) : (
            <div className="px-3 py-1 rounded-lg border border-white/10 bg-black/40">
              Score: <strong className="text-cyan-300">{score}</strong>
            </div>
          )}

          <div className="hidden sm:inline-flex items-center gap-1 text-slate-400">
            <Clock size={12} />
            <span>{formatTime(elapsed)}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleFav?.(game.id)}
            aria-label="Favorite game"
            className={`focus-ring w-8 h-8 rounded-lg border border-white/15 flex items-center justify-center ${
              isFav ? 'text-amber-400 border-amber-400/50 bg-amber-400/10' : 'text-slate-400'
            }`}
          >
            <Star size={14} className={isFav ? 'fill-amber-400' : ''} />
          </button>

          <button
            type="button"
            onClick={toggleSound}
            aria-label="Toggle sound"
            className="focus-ring w-8 h-8 rounded-lg border border-white/15 flex items-center justify-center text-slate-300 hover:border-sky-400"
          >
            {soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>

          {(phase === 'playing' || phase === 'paused') && (
            <button
              type="button"
              onClick={() => setPhase((p) => (p === 'playing' ? 'paused' : 'playing'))}
              aria-label="Pause or resume"
              className="focus-ring inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-white/15 text-xs font-mono text-slate-200 hover:border-sky-400"
            >
              {phase === 'paused' ? <Play size={12} /> : <Pause size={12} />}
              <span className="hidden sm:inline">{phase === 'paused' ? 'Resume' : 'Pause'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={startMatch}
            aria-label="Restart game"
            className="focus-ring inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-white/15 text-xs font-mono text-slate-200 hover:border-sky-400"
          >
            <RotateCcw size={12} />
            <span className="hidden sm:inline">Restart</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Fullscreen"
            title="Full Screen"
            className="focus-ring flex items-center gap-1 px-2 h-8 rounded-lg border border-sky-400/40 bg-sky-500/15 text-xs font-mono text-sky-300 hover:bg-sky-500/25"
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            <span className="hidden md:inline">{isFullscreen ? 'Exit Full' : 'Full Screen'}</span>
          </button>
        </div>
      </div>

      {/* Main Stage */}
      <div className="flex-1 min-h-0 flex items-start sm:items-center justify-center p-2 sm:p-6 relative overflow-y-auto touch-pan-y">
        {phase === 'start' && (
          <div className="max-w-md w-full rounded-2xl border border-white/15 bg-[#0B1022]/90 backdrop-blur-xl p-6 text-center space-y-5 shadow-[0_0_50px_rgba(56,189,248,0.18)]">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-sky-500/25 to-violet-500/25 border border-sky-400/40 flex items-center justify-center text-3xl">
              {game.icon}
            </div>

            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 font-mono text-[10px] uppercase">
                {game.cat} · {game.players}
              </span>
              <h3 className="mt-2 font-display font-bold text-2xl">{game.title}</h3>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-300">{game.desc}</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/40 p-3 text-xs font-mono text-cyan-200">
              Controls: {game.controls}
            </div>

            {/* Difficulty & 2P Round Selector */}
            <div className="space-y-3 text-left">
              <div>
                <span className="block font-mono text-[10px] uppercase text-slate-400 mb-1.5">Difficulty</span>
                <div className="grid grid-cols-3 gap-2">
                  {['easy', 'normal', 'hard'].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      className={`h-8 rounded-lg font-mono text-xs capitalize border ${
                        difficulty === d
                          ? 'bg-sky-500 text-white border-sky-400 font-semibold'
                          : 'border-white/15 bg-white/5 text-slate-300'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              {is2P && (
                <div>
                  <span className="block font-mono text-[10px] uppercase text-slate-400 mb-1.5">
                    Match Rounds (Best of)
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {[3, 5, 10].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRounds(r)}
                        className={`h-8 rounded-lg font-mono text-xs border ${
                          rounds === r
                            ? 'bg-violet-500 text-white border-violet-400 font-semibold'
                            : 'border-white/15 bg-white/5 text-slate-300'
                        }`}
                      >
                        {r} Rounds
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={startMatch}
              className="w-full h-11 rounded-xl bg-gradient-to-r from-sky-500 via-blue-600 to-violet-600 text-white font-display font-bold text-sm shadow-[0_0_25px_rgba(56,189,248,0.4)] hover:opacity-95"
            >
              ▶ START GAME
            </button>
          </div>
        )}

        {phase === 'countdown' && (
          <div className="text-center space-y-2">
            <div className="font-mono text-xs uppercase tracking-widest text-sky-400">Get Ready</div>
            <div className="font-display font-bold text-7xl gradient-text animate-pulse">
              {countdown || 'GO!'}
            </div>
          </div>
        )}

        {(phase === 'playing' || phase === 'paused') && (
          <div key={runKey} className="w-full flex flex-col items-center">
            {renderEngine()}
            {phase === 'playing' && !is2P && (
              <button
                type="button"
                onClick={() => handleMatchEnd({ won: score > 0, score, winnerLabel: `Finished with ${score} pts` })}
                className="mt-4 px-3 h-7 rounded border border-white/10 font-mono text-[10px] text-slate-400 hover:text-sky-300"
              >
                Finish &amp; Save Score
              </button>
            )}
          </div>
        )}

        {phase === 'paused' && (
          <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="rounded-2xl border border-white/15 bg-[#0B1022] p-6 text-center space-y-4 w-full max-w-xs">
              <h3 className="font-display font-bold text-xl">Game Paused</h3>
              <div className="flex flex-col gap-2">
                <button type="button" onClick={() => setPhase('playing')} className="h-10 rounded-xl bg-sky-500 text-white font-semibold text-sm">
                  Resume Match
                </button>
                <button type="button" onClick={startMatch} className="h-10 rounded-xl border border-white/15 text-sm">
                  Restart
                </button>
                <button type="button" onClick={onBack} className="h-10 rounded-xl border border-white/15 text-sm text-slate-400">
                  Exit to Lobby
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === 'over' && result && (
          <div className="max-w-sm w-full rounded-2xl border border-white/15 bg-[#0B1022]/95 p-6 text-center space-y-4 shadow-2xl">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-amber-400/25 to-violet-500/25 border border-amber-400/40 flex items-center justify-center text-amber-400">
              <Trophy size={26} />
            </div>

            <div>
              <span className={`font-mono text-xs uppercase ${result.won ? 'text-emerald-400' : 'text-rose-400'}`}>
                {result.won ? 'Victory!' : 'Game Over'}
              </span>
              <h3 className="mt-1 font-display font-bold text-xl">{result.winnerLabel}</h3>
              <p className="mt-1 font-mono text-sm text-cyan-300">
                Score: {result.score} · +{result.earnedXp} XP
              </p>
            </div>

            {result.newlyUnlocked.length > 0 && (
              <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-2.5 font-mono text-xs text-amber-300">
                🎉 Achievement Unlocked!
              </div>
            )}

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={startMatch}
                className="flex-1 h-10 rounded-xl bg-gradient-to-r from-sky-500 to-violet-500 text-white font-semibold text-xs"
              >
                {is2P ? 'Rematch' : 'Play Again'}
              </button>
              <button
                type="button"
                onClick={onBack}
                className="flex-1 h-10 rounded-xl border border-white/15 text-xs font-mono text-slate-300"
              >
                All Games
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
