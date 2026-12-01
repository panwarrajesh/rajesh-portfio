import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Play,
  RotateCcw,
  Pause,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
} from 'lucide-react'

const ACCENT_FALLBACK = '45 212 191'
function getAccent() {
  if (typeof document === 'undefined') return ACCENT_FALLBACK
  return getComputedStyle(document.documentElement).getPropertyValue('--accent-rgb').trim() || ACCENT_FALLBACK
}

/* =============================================================
 * 1. SNAKE ENGINE (Walls/Wrap, Obstacles, Multi-Food, Grid Size)
 * =========================================================== */
const DIR_MAP = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  w: { x: 0, y: -1 },
  s: { x: 0, y: 1 },
  a: { x: -1, y: 0 },
  d: { x: 1, y: 0 },
}

function buildSnakeState(cfg) {
  const g = cfg.grid || 20
  const mid = Math.floor(g / 2)
  const snake = [
    { x: mid, y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
  ]
  const obstacles = []
  const obsCount = cfg.obstacles || 0
  while (obstacles.length < obsCount) {
    const ox = Math.floor(Math.random() * g)
    const oy = Math.floor(Math.random() * g)
    if (
      Math.abs(ox - mid) <= 2 && Math.abs(oy - mid) <= 2
    ) continue
    if (!obstacles.some((o) => o.x === ox && o.y === oy)) {
      obstacles.push({ x: ox, y: oy })
    }
  }
  const foods = []
  const foodCount = cfg.foods || 1
  const spawnOne = () => {
    let spot
    let guard = 0
    do {
      spot = { x: Math.floor(Math.random() * g), y: Math.floor(Math.random() * g) }
      guard++
    } while (
      guard < 200 &&
      (snake.some((s) => s.x === spot.x && s.y === spot.y) ||
        obstacles.some((o) => o.x === spot.x && o.y === spot.y) ||
        foods.some((f) => f.x === spot.x && f.y === spot.y))
    )
    return spot
  }
  for (let i = 0; i < foodCount; i++) foods.push(spawnOne())

  return { snake, dir: { x: 1, y: 0 }, next: { x: 1, y: 0 }, obstacles, foods, score: 0 }
}

export function SnakeEngine({ cfg, onScore }) {
  const grid = cfg.grid || 20
  const cell = Math.floor(420 / grid)
  const size = grid * cell
  const canvasRef = useRef(null)
  const ref = useRef(buildSnakeState(cfg))
  const [status, setStatus] = useState('ready')
  const [score, setScore] = useState(0)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const accent = getAccent()
    const st = ref.current
    ctx.clearRect(0, 0, size, size)

    ctx.fillStyle = 'rgba(148,163,184,0.14)'
    for (let y = 0; y < grid; y++) {
      for (let x = 0; x < grid; x++) {
        ctx.fillRect(x * cell + cell / 2 - 0.7, y * cell + cell / 2 - 0.7, 1.4, 1.4)
      }
    }

    // Obstacles
    ctx.fillStyle = '#64748B'
    st.obstacles.forEach((o) => {
      ctx.fillRect(o.x * cell + 2, o.y * cell + 2, cell - 4, cell - 4)
    })

    // Foods
    ctx.fillStyle = '#F59E0B'
    st.foods.forEach((f) => {
      ctx.beginPath()
      ctx.arc(f.x * cell + cell / 2, f.y * cell + cell / 2, cell * 0.36, 0, Math.PI * 2)
      ctx.fill()
    })

    // Snake
    st.snake.forEach((s, i) => {
      ctx.fillStyle = i === 0 ? `rgb(${accent})` : `rgba(${accent.split(' ').join(',')},0.72)`
      ctx.fillRect(s.x * cell + 1.5, s.y * cell + 1.5, cell - 3, cell - 3)
    })
  }, [grid, cell, size])

  const start = useCallback(() => {
    ref.current = buildSnakeState(cfg)
    setScore(0)
    setStatus('playing')
    draw()
  }, [cfg, draw])

  const turn = useCallback((d) => {
    const st = ref.current
    if (d.x === -st.dir.x && d.y === -st.dir.y) return
    st.next = d
  }, [])

  useEffect(() => {
    if (status !== 'playing') return
    const id = setInterval(() => {
      const st = ref.current
      st.dir = st.next
      let hx = st.snake[0].x + st.dir.x
      let hy = st.snake[0].y + st.dir.y

      if (cfg.wrap) {
        hx = (hx + grid) % grid
        hy = (hy + grid) % grid
      } else if (hx < 0 || hy < 0 || hx >= grid || hy >= grid) {
        onScore?.(st.score)
        setStatus('over')
        return
      }

      if (
        st.snake.some((s) => s.x === hx && s.y === hy) ||
        st.obstacles.some((o) => o.x === hx && o.y === hy)
      ) {
        onScore?.(st.score)
        setStatus('over')
        return
      }

      const head = { x: hx, y: hy }
      st.snake.unshift(head)
      const fIdx = st.foods.findIndex((f) => f.x === hx && f.y === hy)
      if (fIdx !== -1) {
        st.score += 10
        setScore(st.score)
        onScore?.(st.score)
        let spot
        let guard = 0
        do {
          spot = { x: Math.floor(Math.random() * grid), y: Math.floor(Math.random() * grid) }
          guard++
        } while (
          guard < 200 &&
          (st.snake.some((s) => s.x === spot.x && s.y === spot.y) ||
            st.obstacles.some((o) => o.x === spot.x && o.y === spot.y))
        )
        st.foods[fIdx] = spot
      } else {
        st.snake.pop()
      }
      draw()
    }, cfg.ms || 100)
    return () => clearInterval(id)
  }, [status, cfg, grid, draw, onScore])

  useEffect(() => {
    const onKey = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (DIR_MAP[k]) {
        e.preventDefault()
        if (status === 'playing') turn(DIR_MAP[k])
      } else if (k === ' ' && status !== 'playing') {
        e.preventDefault()
        start()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [status, turn, start])

  useEffect(() => { draw() }, [draw])

  const pad = 'w-11 h-10 rounded-lg border border-paper-200 dark:border-ink-700 bg-white dark:bg-ink-800 flex items-center justify-center active:scale-95'

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center gap-4 font-mono text-xs">
        <span>Score: <strong className="text-mint-500">{score}</strong></span>
        <span className="text-ink-400">{cfg.wrap ? 'Portal Wrap' : 'Solid Walls'}</span>
        {cfg.obstacles > 0 && <span className="text-ink-400">{cfg.obstacles} Blocks</span>}
      </div>

      <div className="relative w-full max-w-[400px] aspect-square rounded-xl border border-paper-200 dark:border-ink-700 bg-white dark:bg-ink-900 overflow-hidden shadow-xl">
        <canvas ref={canvasRef} width={size} height={size} className="w-full h-full block" />
        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/85 dark:bg-ink-950/88 backdrop-blur-sm text-center p-4">
            <p className="font-display font-bold text-lg text-ink-900 dark:text-paper-50">
              {status === 'over' ? `Game Over — ${score} pts` : 'Ready?'}
            </p>
            <button
              type="button"
              onClick={start}
              className="px-5 h-9 rounded-lg bg-ink-900 dark:bg-mint-500 text-paper-50 dark:text-ink-950 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Play size={14} /> {status === 'over' ? 'Play Again' : 'Start'}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-1.5 sm:hidden">
        <span />
        <button type="button" aria-label="Up" className={pad} onClick={() => turn(DIR_MAP.ArrowUp)}><ChevronUp size={18} /></button>
        <span />
        <button type="button" aria-label="Left" className={pad} onClick={() => turn(DIR_MAP.ArrowLeft)}><ChevronLeft size={18} /></button>
        <button type="button" aria-label="Down" className={pad} onClick={() => turn(DIR_MAP.ArrowDown)}><ChevronDown size={18} /></button>
        <button type="button" aria-label="Right" className={pad} onClick={() => turn(DIR_MAP.ArrowRight)}><ChevronRight size={18} /></button>
      </div>
    </div>
  )
}

/* =============================================================
 * 2. BRICK BREAKER ENGINE (Multi-Ball, Custom Rows/Cols/Paddle)
 * =========================================================== */
export function BreakerEngine({ cfg, onScore }) {
  const W = 480
  const H = 340
  const canvasRef = useRef(null)
  const [status, setStatus] = useState('ready')
  const [score, setScore] = useState(0)
  const [lives, setLives] = useState(cfg.lives || 3)
  const stRef = useRef(null)

  const reset = useCallback(() => {
    const rows = cfg.rows || 5
    const cols = cfg.cols || 8
    const gap = 6
    const bw = Math.floor((W - 32 - (cols - 1) * gap) / cols)
    const bricks = []
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        bricks.push({ x: 16 + c * (bw + gap), y: 26 + r * 20, w: bw, h: 13, alive: true, r })
      }
    }
    const ballCount = cfg.balls || 1
    const spd = cfg.speed || 3.3
    const balls = Array.from({ length: ballCount }, (_, i) => ({
      x: W / 2 + (i - (ballCount - 1) / 2) * 26,
      y: H - 46,
      vx: spd * (i % 2 === 0 ? 0.85 : -0.85),
      vy: -spd,
    }))
    stRef.current = {
      px: W / 2 - (cfg.pw || 88) / 2,
      pw: cfg.pw || 88,
      balls,
      bricks,
      score: 0,
      lives: cfg.lives || 3,
      keys: { l: false, r: false },
    }
    setScore(0)
    setLives(cfg.lives || 3)
  }, [cfg])

  useEffect(() => { reset() }, [reset])

  useEffect(() => {
    const kd = (e) => {
      if (!stRef.current) return
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') stRef.current.keys.l = true
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') stRef.current.keys.r = true
    }
    const ku = (e) => {
      if (!stRef.current) return
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') stRef.current.keys.l = false
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') stRef.current.keys.r = false
    }
    window.addEventListener('keydown', kd)
    window.addEventListener('keyup', ku)
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, [])

  useEffect(() => {
    let raf
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    const colors = ['#F43F5E', '#F59E0B', '#2DD4BF', '#38BDF8', '#A78BFA', '#34D399', '#FB7185']

    const loop = () => {
      const st = stRef.current
      if (!st) return
      const accent = getAccent()

      if (status === 'playing') {
        if (st.keys.l) st.px = Math.max(8, st.px - 6.5)
        if (st.keys.r) st.px = Math.min(W - st.pw - 8, st.px + 6.5)

        for (let bi = st.balls.length - 1; bi >= 0; bi--) {
          const b = st.balls[bi]
          b.x += b.vx
          b.y += b.vy
          if (b.x <= 6 || b.x >= W - 6) b.vx *= -1
          if (b.y <= 6) b.vy = Math.abs(b.vy)

          if (b.vy > 0 && b.y >= H - 24 && b.y <= H - 12 && b.x >= st.px - 4 && b.x <= st.px + st.pw + 4) {
            const norm = (b.x - (st.px + st.pw / 2)) / (st.pw / 2)
            b.vx = norm * (cfg.speed || 3.3) * 1.25
            b.vy = -Math.abs(b.vy)
          }

          for (const br of st.bricks) {
            if (!br.alive) continue
            if (b.x > br.x - 4 && b.x < br.x + br.w + 4 && b.y > br.y - 4 && b.y < br.y + br.h + 4) {
              br.alive = false
              b.vy *= -1
              st.score += 20
              setScore(st.score)
              onScore?.(st.score)
              break
            }
          }

          if (b.y > H + 12) {
            if (st.balls.length > 1) {
              st.balls.splice(bi, 1)
            } else {
              st.lives -= 1
              setLives(st.lives)
              if (st.lives <= 0) {
                setStatus('over')
              } else {
                b.x = W / 2
                b.y = H - 46
                b.vx = (cfg.speed || 3.3) * 0.85
                b.vy = -(cfg.speed || 3.3)
              }
            }
          }
        }

        if (st.bricks.every((br) => !br.alive)) setStatus('won')
      }

      ctx.clearRect(0, 0, W, H)
      st.bricks.forEach((br) => {
        if (!br.alive) return
        ctx.fillStyle = colors[br.r % colors.length]
        ctx.fillRect(br.x, br.y, br.w, br.h)
      })
      ctx.fillStyle = `rgb(${accent})`
      ctx.fillRect(st.px, H - 20, st.pw, 9)
      ctx.fillStyle = '#F8FAFC'
      st.balls.forEach((b) => {
        ctx.beginPath()
        ctx.arc(b.x, b.y, 6, 0, Math.PI * 2)
        ctx.fill()
      })
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [status, cfg, onScore])

  const movePtr = (cx) => {
    const c = canvasRef.current
    const st = stRef.current
    if (!c || !st) return
    const rect = c.getBoundingClientRect()
    const x = ((cx - rect.left) / rect.width) * W
    st.px = Math.max(8, Math.min(W - st.pw - 8, x - st.pw / 2))
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-5 font-mono text-xs">
        <span>Score: <strong className="text-mint-500">{score}</strong></span>
        <span className="inline-flex items-center gap-1">
          {Array.from({ length: cfg.lives || 3 }).map((_, i) => (
            <Heart key={i} size={13} className={i < lives ? 'fill-rose-500 text-rose-500' : 'text-ink-400'} />
          ))}
        </span>
      </div>

      <div className="relative w-full max-w-[500px] aspect-[480/340] rounded-xl border border-paper-200 dark:border-ink-700 bg-ink-950 overflow-hidden shadow-xl touch-none">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onMouseMove={(e) => movePtr(e.clientX)}
          onTouchMove={(e) => e.touches[0] && movePtr(e.touches[0].clientX)}
          className="w-full h-full block cursor-crosshair"
        />
        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink-950/85 backdrop-blur-sm text-center p-4">
            <p className="font-display font-bold text-lg text-paper-50">
              {status === 'won' ? `Cleared! ${score} pts` : status === 'over' ? `Game Over — ${score} pts` : 'Break All Bricks'}
            </p>
            <button
              type="button"
              onClick={() => { reset(); setStatus('playing') }}
              className="px-5 h-9 rounded-lg bg-mint-500 text-ink-950 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Play size={14} /> {status === 'ready' ? 'Start' : 'Play Again'}
            </button>
          </div>
        )}
      </div>
      <p className="text-[11px] font-mono text-ink-400">Mouse, touch drag, or ←/→ keys</p>
    </div>
  )
}

/* =============================================================
 * 3. TETRIS / STACKER ENGINE
 * =========================================================== */
const SHAPES = [
  [[1, 1, 1, 1]],
  [[1, 1], [1, 1]],
  [[0, 1, 0], [1, 1, 1]],
  [[1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 1, 1]],
  [[1, 1, 0], [0, 1, 1]],
  [[0, 1, 1], [1, 1, 0]],
]
const T_COLORS = ['#2DD4BF', '#F59E0B', '#A78BFA', '#38BDF8', '#F43F5E', '#34D399', '#FB923C']

export function TetrisEngine({ cfg, onScore }) {
  const cols = cfg.cols || 10
  const rows = cfg.rows || 18
  const cell = 20
  const W = cols * cell
  const H = rows * cell
  const canvasRef = useRef(null)
  const [status, setStatus] = useState('ready')
  const [score, setScore] = useState(0)

  const stRef = useRef(null)

  const spawn = useCallback((board) => {
    const idx = Math.floor(Math.random() * SHAPES.length)
    return {
      board,
      shape: SHAPES[idx],
      color: T_COLORS[idx],
      x: Math.floor(cols / 2) - 1,
      y: 0,
      score: stRef.current?.score || 0,
    }
  }, [cols])

  const collides = (board, shape, nx, ny) => {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue
        const x = nx + c
        const y = ny + r
        if (x < 0 || x >= cols || y >= rows) return true
        if (y >= 0 && board[y][x]) return true
      }
    }
    return false
  }

  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d')
    const st = stRef.current
    if (!ctx || !st) return
    ctx.clearRect(0, 0, W, H)

    ctx.strokeStyle = 'rgba(148,163,184,0.1)'
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.strokeRect(c * cell, r * cell, cell, cell)
        if (st.board[r][c]) {
          ctx.fillStyle = st.board[r][c]
          ctx.fillRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2)
        }
      }
    }

    ctx.fillStyle = st.color
    st.shape.forEach((row, r) =>
      row.forEach((v, c) => {
        if (v) ctx.fillRect((st.x + c) * cell + 1, (st.y + r) * cell + 1, cell - 2, cell - 2)
      })
    )
  }, [W, H, cols, rows])

  const start = useCallback(() => {
    const empty = Array.from({ length: rows }, () => Array(cols).fill(null))
    stRef.current = { score: 0, ...spawn(empty) }
    stRef.current.score = 0
    setScore(0)
    setStatus('playing')
    draw()
  }, [rows, cols, spawn, draw])

  const stepDown = useCallback(() => {
    const st = stRef.current
    if (!st) return
    if (!collides(st.board, st.shape, st.x, st.y + 1)) {
      st.y += 1
    } else {
      st.shape.forEach((row, r) =>
        row.forEach((v, c) => {
          if (v && st.y + r >= 0) st.board[st.y + r][st.x + c] = st.color
        })
      )
      // Clear lines
      let cleared = 0
      for (let r = rows - 1; r >= 0; r--) {
        if (st.board[r].every(Boolean)) {
          st.board.splice(r, 1)
          st.board.unshift(Array(cols).fill(null))
          cleared++
          r++
        }
      }
      if (cleared) {
        st.score += cleared * 100
        setScore(st.score)
        onScore?.(st.score)
      }
      const next = spawn(st.board)
      next.score = st.score
      if (collides(next.board, next.shape, next.x, next.y)) {
        setStatus('over')
        return
      }
      stRef.current = next
    }
    draw()
  }, [rows, cols, spawn, draw, onScore])

  const move = useCallback((dx) => {
    const st = stRef.current
    if (!st || status !== 'playing') return
    if (!collides(st.board, st.shape, st.x + dx, st.y)) {
      st.x += dx
      draw()
    }
  }, [status, draw])

  const rotate = useCallback(() => {
    const st = stRef.current
    if (!st || status !== 'playing') return
    const rot = st.shape[0].map((_, i) => st.shape.map((r) => r[i]).reverse())
    if (!collides(st.board, rot, st.x, st.y)) {
      st.shape = rot
      draw()
    }
  }, [status, draw])

  useEffect(() => {
    if (status !== 'playing') return
    const id = setInterval(stepDown, cfg.ms || 450)
    return () => clearInterval(id)
  }, [status, stepDown, cfg.ms])

  useEffect(() => {
    const kd = (e) => {
      if (status !== 'playing') return
      if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1) }
      if (e.key === 'ArrowRight') { e.preventDefault(); move(1) }
      if (e.key === 'ArrowDown') { e.preventDefault(); stepDown() }
      if (e.key === 'ArrowUp' || e.key === ' ') { e.preventDefault(); rotate() }
    }
    window.addEventListener('keydown', kd)
    return () => window.removeEventListener('keydown', kd)
  }, [status, move, stepDown, rotate])

  useEffect(() => {
    const empty = Array.from({ length: rows }, () => Array(cols).fill(null))
    stRef.current = spawn(empty)
    draw()
  }, [rows, cols, spawn, draw])

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="font-mono text-xs">Score: <strong className="text-mint-500">{score}</strong></div>
      <div className="relative rounded-xl border border-paper-200 dark:border-ink-700 bg-ink-950 overflow-hidden shadow-xl">
        <canvas ref={canvasRef} width={W} height={H} className="block max-h-[380px] w-auto" />
        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink-950/85 backdrop-blur-sm text-center p-4">
            <p className="font-display font-bold text-lg text-paper-50">
              {status === 'over' ? `Game Over — ${score} pts` : 'Block Stacker'}
            </p>
            <button
              type="button"
              onClick={start}
              className="px-5 h-9 rounded-lg bg-mint-500 text-ink-950 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Play size={14} /> {status === 'over' ? 'Play Again' : 'Start'}
            </button>
          </div>
        )}
      </div>
      <div className="flex items-center gap-2 sm:hidden">
        <button type="button" onClick={() => move(-1)} className="px-3 h-9 rounded-lg border border-paper-200 dark:border-ink-700 text-xs font-mono">◀</button>
        <button type="button" onClick={rotate} className="px-3 h-9 rounded-lg border border-paper-200 dark:border-ink-700 text-xs font-mono">Rotate</button>
        <button type="button" onClick={stepDown} className="px-3 h-9 rounded-lg border border-paper-200 dark:border-ink-700 text-xs font-mono">▼</button>
        <button type="button" onClick={() => move(1)} className="px-3 h-9 rounded-lg border border-paper-200 dark:border-ink-700 text-xs font-mono">▶</button>
      </div>
      <p className="hidden sm:block text-[11px] font-mono text-ink-400">←/→ move · ↑ rotate · ↓ drop</p>
    </div>
  )
}

/* =============================================================
 * 4. ACTION ENGINE (Flappy, Dino, Meteor Dodge, Space Shooter)
 * =========================================================== */
export function ActionEngine({ cfg, onScore }) {
  const W = 480
  const H = 320
  const canvasRef = useRef(null)
  const [status, setStatus] = useState('ready')
  const [score, setScore] = useState(0)
  const stRef = useRef(null)

  const reset = useCallback(() => {
    stRef.current = {
      px: cfg.mode === 'flappy' || cfg.mode === 'dino' ? 80 : W / 2,
      py: cfg.mode === 'flappy' ? H / 2 : cfg.mode === 'dino' ? H - 54 : H - 36,
      vy: 0,
      tick: 0,
      score: 0,
      items: [], // pipes / cacti / meteors / enemies
      bullets: [],
      keys: { l: false, r: false },
    }
    setScore(0)
  }, [cfg.mode])

  useEffect(() => { reset() }, [reset])

  const jumpOrTap = useCallback(() => {
    if (status !== 'playing') {
      reset()
      setStatus('playing')
      return
    }
    const st = stRef.current
    if (!st) return
    if (cfg.mode === 'flappy') st.vy = -6.2
    if (cfg.mode === 'dino' && st.py >= H - 55) st.vy = -10.8
  }, [status, cfg.mode, reset])

  useEffect(() => {
    const kd = (e) => {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        if (cfg.mode === 'flappy' || cfg.mode === 'dino') {
          e.preventDefault()
          jumpOrTap()
        }
      }
      if (!stRef.current) return
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') stRef.current.keys.l = true
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') stRef.current.keys.r = true
    }
    const ku = (e) => {
      if (!stRef.current) return
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') stRef.current.keys.l = false
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') stRef.current.keys.r = false
    }
    window.addEventListener('keydown', kd)
    window.addEventListener('keyup', ku)
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, [cfg.mode, jumpOrTap])

  useEffect(() => {
    let raf
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return

    const loop = () => {
      const st = stRef.current
      if (!st) return
      const accent = getAccent()
      ctx.clearRect(0, 0, W, H)

      if (status === 'playing') {
        st.tick++

        if (cfg.mode === 'flappy') {
          st.vy += cfg.gravity || 0.35
          st.py += st.vy
          if (st.tick % 92 === 0) {
            const gap = cfg.gap || 115
            const top = 36 + Math.random() * (H - gap - 72)
            st.items.push({ x: W, top, gap, passed: false })
          }
          for (const p of st.items) {
            p.x -= cfg.speed || 2.8
            if (!p.passed && p.x + 36 < st.px) {
              p.passed = true
              st.score += 10
              setScore(st.score)
              onScore?.(st.score)
            }
            if (st.px + 12 > p.x && st.px - 12 < p.x + 38 && (st.py - 12 < p.top || st.py + 12 > p.top + p.gap)) {
              setStatus('over')
            }
          }
          st.items = st.items.filter((p) => p.x > -50)
          if (st.py < 8 || st.py > H - 8) setStatus('over')
        } else if (cfg.mode === 'dino') {
          st.vy += cfg.gravity || 0.55
          st.py = Math.min(H - 54, st.py + st.vy)
          if (st.py >= H - 54) st.vy = 0
          if (st.tick % 78 === 0) {
            st.items.push({ x: W, w: 18 + Math.random() * 14, h: 28 + Math.random() * 18 })
          }
          if (st.tick % 10 === 0) {
            st.score += 1
            setScore(st.score)
            onScore?.(st.score)
          }
          for (const c of st.items) {
            c.x -= cfg.speed || 4.2
            if (st.px + 22 > c.x && st.px < c.x + c.w && st.py + 28 > H - 26 - c.h) {
              setStatus('over')
            }
          }
          st.items = st.items.filter((c) => c.x > -40)
        } else {
          // dodge or shooter
          if (st.keys.l) st.px = Math.max(18, st.px - 5.5)
          if (st.keys.r) st.px = Math.min(W - 18, st.px + 5.5)
          const rate = cfg.spawn || 24
          if (st.tick % rate === 0) {
            st.items.push({ x: 20 + Math.random() * (W - 40), y: -15, r: 12 })
          }
          if (cfg.mode === 'shooter' && st.tick % 14 === 0) {
            st.bullets.push({ x: st.px, y: st.py - 14 })
          }
          if (cfg.mode === 'dodge' && st.tick % 12 === 0) {
            st.score += 1
            setScore(st.score)
            onScore?.(st.score)
          }
          st.bullets.forEach((b) => { b.y -= 7 })
          st.bullets = st.bullets.filter((b) => b.y > -10)

          for (let i = st.items.length - 1; i >= 0; i--) {
            const m = st.items[i]
            m.y += cfg.speed || 3.2
            if (Math.hypot(m.x - st.px, m.y - st.py) < m.r + 13) {
              setStatus('over')
            }
            if (cfg.mode === 'shooter') {
              const hitIdx = st.bullets.findIndex((b) => Math.hypot(b.x - m.x, b.y - m.y) < m.r + 5)
              if (hitIdx !== -1) {
                st.bullets.splice(hitIdx, 1)
                st.items.splice(i, 1)
                st.score += 15
                setScore(st.score)
                onScore?.(st.score)
                continue
              }
            }
            if (m.y > H + 20) st.items.splice(i, 1)
          }
        }
      }

      // Draw entities
      if (cfg.mode === 'flappy') {
        ctx.fillStyle = '#334155'
        st.items.forEach((p) => {
          ctx.fillRect(p.x, 0, 38, p.top)
          ctx.fillRect(p.x, p.top + p.gap, 38, H - p.top - p.gap)
        })
        ctx.fillStyle = `rgb(${accent})`
        ctx.beginPath()
        ctx.arc(st.px, st.py, 12, 0, Math.PI * 2)
        ctx.fill()
      } else if (cfg.mode === 'dino') {
        ctx.fillStyle = '#334155'
        ctx.fillRect(0, H - 26, W, 2)
        ctx.fillStyle = '#F43F5E'
        st.items.forEach((c) => ctx.fillRect(c.x, H - 26 - c.h, c.w, c.h))
        ctx.fillStyle = `rgb(${accent})`
        ctx.fillRect(st.px, st.py, 24, 28)
      } else {
        ctx.fillStyle = '#F59E0B'
        st.bullets.forEach((b) => ctx.fillRect(b.x - 2, b.y - 6, 4, 10))
        ctx.fillStyle = '#F43F5E'
        st.items.forEach((m) => {
          ctx.beginPath()
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2)
          ctx.fill()
        })
        ctx.fillStyle = `rgb(${accent})`
        ctx.beginPath()
        ctx.moveTo(st.px, st.py - 14)
        ctx.lineTo(st.px - 14, st.py + 12)
        ctx.lineTo(st.px + 14, st.py + 12)
        ctx.closePath()
        ctx.fill()
      }

      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [status, cfg, onScore])

  const dragX = (cx) => {
    if (cfg.mode === 'flappy' || cfg.mode === 'dino') return
    const c = canvasRef.current
    const st = stRef.current
    if (!c || !st) return
    const rect = c.getBoundingClientRect()
    st.px = Math.max(18, Math.min(W - 18, ((cx - rect.left) / rect.width) * W))
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="font-mono text-xs">Score: <strong className="text-mint-500">{score}</strong></div>
      <div
        onClick={() => (cfg.mode === 'flappy' || cfg.mode === 'dino') && status === 'playing' && jumpOrTap()}
        className="relative w-full max-w-[500px] aspect-[480/320] rounded-xl border border-paper-200 dark:border-ink-700 bg-ink-950 overflow-hidden shadow-xl touch-none"
      >
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onMouseMove={(e) => dragX(e.clientX)}
          onTouchMove={(e) => e.touches[0] && dragX(e.touches[0].clientX)}
          className="w-full h-full block"
        />
        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink-950/85 backdrop-blur-sm text-center p-4">
            <p className="font-display font-bold text-lg text-paper-50">
              {status === 'over' ? `Game Over — ${score} pts` : 'Ready to Launch'}
            </p>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); reset(); setStatus('playing') }}
              className="px-5 h-9 rounded-lg bg-mint-500 text-ink-950 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Play size={14} /> {status === 'over' ? 'Retry' : 'Start'}
            </button>
          </div>
        )}
      </div>
      <p className="text-[11px] font-mono text-ink-400">
        {cfg.mode === 'flappy' || cfg.mode === 'dino'
          ? 'Tap screen or press Space / ↑ to jump'
          : 'Move mouse, drag finger, or use ←/→ keys'}
      </p>
    </div>
  )
}
