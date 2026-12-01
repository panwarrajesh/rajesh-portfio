import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Play, RotateCcw } from 'lucide-react'

/* =============================================================
 * 7. REFLEX, AIM & COGNITIVE ENGINE
 * =========================================================== */

function AimGame({ secs = 30, r = 20, moving = false, onScore }) {
  const [status, setStatus] = useState('ready')
  const [time, setTime] = useState(secs)
  const [hits, setHits] = useState(0)
  const [pos, setPos] = useState({ x: 50, y: 50 })

  const jump = useCallback(() => {
    setPos({ x: 10 + Math.random() * 80, y: 12 + Math.random() * 76 })
  }, [])

  useEffect(() => {
    if (status !== 'playing') return
    const t = setInterval(() => {
      setTime((prev) => {
        if (prev <= 1) { setStatus('done'); return 0 }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [status])

  useEffect(() => {
    if (status !== 'playing' || !moving) return
    const m = setInterval(jump, 900)
    return () => clearInterval(m)
  }, [status, moving, jump])

  const hit = () => {
    if (status !== 'playing') return
    const nh = hits + 1
    setHits(nh)
    onScore?.(nh * 10)
    jump()
  }

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-lg mx-auto">
      <div className="flex items-center gap-6 font-mono text-xs">
        <span>Time: <strong>{time}s</strong></span>
        <span>Hits: <strong className="text-mint-500">{hits}</strong></span>
      </div>
      <div className="relative w-full h-72 rounded-xl border border-paper-200 dark:border-ink-700 bg-ink-950 overflow-hidden">
        {status === 'playing' ? (
          <button
            type="button"
            onClick={hit}
            aria-label="Target"
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-mint-500 border-2 border-white shadow-lg active:scale-90 transition-all"
            style={{ left: `${pos.x}%`, top: `${pos.y}%`, width: r * 2, height: r * 2 }}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink-950/85 text-center p-4">
            <p className="font-display font-bold text-lg text-paper-50">
              {status === 'done' ? `Final Score: ${hits * 10} (${hits} hits)` : 'Click Targets Fast'}
            </p>
            <button
              type="button"
              onClick={() => { setHits(0); setTime(secs); jump(); setStatus('playing') }}
              className="px-5 h-9 rounded-lg bg-mint-500 text-ink-950 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Play size={14} /> {status === 'done' ? 'Play Again' : 'Start'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function WhackBug({ grid = 3, secs = 25, ms = 750, onScore }) {
  const [status, setStatus] = useState('ready')
  const [time, setTime] = useState(secs)
  const [score, setScore] = useState(0)
  const [bug, setBug] = useState(-1)

  useEffect(() => {
    if (status !== 'playing') return
    const t = setInterval(() => {
      setTime((p) => { if (p <= 1) { setStatus('done'); return 0 } return p - 1 })
    }, 1000)
    const b = setInterval(() => setBug(Math.floor(Math.random() * grid * grid)), ms)
    return () => { clearInterval(t); clearInterval(b) }
  }, [status, grid, ms])

  const whack = (i) => {
    if (status !== 'playing' || i !== bug) return
    const ns = score + 10
    setScore(ns)
    onScore?.(ns)
    setBug(-1)
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-5 font-mono text-xs">
        <span>Time: <strong>{time}s</strong></span>
        <span>Score: <strong className="text-mint-500">{score}</strong></span>
      </div>
      <div className="grid gap-2 w-64" style={{ gridTemplateColumns: `repeat(${grid}, minmax(0, 1fr))` }}>
        {Array.from({ length: grid * grid }).map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => whack(i)}
            className={`aspect-square rounded-xl border text-xl flex items-center justify-center transition-colors ${
              bug === i
                ? 'bg-rose-500/20 border-rose-500'
                : 'bg-white dark:bg-ink-900 border-paper-200 dark:border-ink-700'
            }`}
          >
            {bug === i ? '🐛' : ''}
          </button>
        ))}
      </div>
      {status !== 'playing' && (
        <button
          type="button"
          onClick={() => { setScore(0); setTime(secs); setStatus('playing') }}
          className="px-5 h-9 rounded-lg bg-mint-500 text-ink-950 text-xs font-semibold"
        >
          {status === 'done' ? `Play Again (${score} pts)` : 'Start'}
        </button>
      )}
    </div>
  )
}

function CpsAndReaction({ cfg, onScore }) {
  const [status, setStatus] = useState('ready') // ready | wait | go | done
  const [clicks, setClicks] = useState(0)
  const [time, setTime] = useState(cfg.secs || 5)
  const [msResult, setMsResult] = useState(null)
  const goTime = useRef(0)

  useEffect(() => {
    if (cfg.type !== 'cps' || status !== 'playing') return
    const t = setInterval(() => {
      setTime((p) => {
        if (p <= 1) { setStatus('done'); return 0 }
        return p - 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [cfg.type, status])

  if (cfg.type === 'cps') {
    const tap = () => {
      if (status === 'ready') { setClicks(1); setTime(cfg.secs || 5); setStatus('playing'); return }
      if (status === 'playing') {
        const nc = clicks + 1
        setClicks(nc)
        onScore?.(nc)
      }
    }
    const cps = (clicks / (cfg.secs || 5)).toFixed(1)
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="font-mono text-xs">Time: <strong>{time}s</strong> · Clicks: <strong className="text-mint-500">{clicks}</strong></div>
        <button
          type="button"
          onClick={tap}
          className="w-64 h-36 rounded-2xl border-2 border-mint-500/50 bg-mint-500/10 font-display font-bold text-lg text-ink-900 dark:text-paper-50 active:scale-95 transition-transform"
        >
          {status === 'done' ? `${cps} CPS!` : status === 'playing' ? 'CLICK FAST!' : 'Click to Start'}
        </button>
        {status === 'done' && (
          <button type="button" onClick={() => { setClicks(0); setTime(cfg.secs || 5); setStatus('ready') }} className="px-4 h-8 rounded-lg border border-paper-200 dark:border-ink-700 font-mono text-xs">
            Retry
          </button>
        )}
      </div>
    )
  }

  // F1 Reaction time
  const startWait = () => {
    setMsResult(null)
    setStatus('wait')
    const delay = 1200 + Math.random() * 2400
    setTimeout(() => {
      goTime.current = performance.now()
      setStatus('go')
    }, delay)
  }

  const press = () => {
    if (status === 'ready' || status === 'done') { startWait(); return }
    if (status === 'wait') { setMsResult('Too early!'); setStatus('done'); return }
    if (status === 'go') {
      const diff = Math.round(performance.now() - goTime.current)
      setMsResult(`${diff} ms`)
      onScore?.(Math.max(10, 600 - diff))
      setStatus('done')
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        type="button"
        onClick={press}
        className={`w-72 h-40 rounded-2xl font-display font-bold text-lg text-white transition-colors ${
          status === 'go' ? 'bg-mint-500 text-ink-950' : status === 'wait' ? 'bg-rose-500' : 'bg-ink-800 border border-ink-700'
        }`}
      >
        {status === 'ready' && 'Click to Start'}
        {status === 'wait' && 'Wait for Green...'}
        {status === 'go' && 'CLICK NOW!'}
        {status === 'done' && `${msResult} (Tap to Retry)`}
      </button>
    </div>
  )
}

function SimonGame({ pads = 4, onScore }) {
  const palette = ['bg-rose-500', 'bg-sky-500', 'bg-amber-400', 'bg-mint-500', 'bg-purple-500', 'bg-orange-500'].slice(0, pads)
  const [seq, setSeq] = useState([])
  const [step, setStep] = useState(0)
  const [lit, setLit] = useState(-1)
  const [msg, setMsg] = useState('Press Start')

  const flashSeq = (s) => {
    setMsg('Watch...')
    s.forEach((p, idx) => {
      setTimeout(() => setLit(p), idx * 520)
      setTimeout(() => setLit(-1), idx * 520 + 320)
    })
    setTimeout(() => setMsg('Your Turn!'), s.length * 520)
  }

  const start = () => {
    const first = [Math.floor(Math.random() * pads)]
    setSeq(first)
    setStep(0)
    flashSeq(first)
  }

  const tap = (i) => {
    if (!seq.length || msg === 'Watch...') return
    setLit(i)
    setTimeout(() => setLit(-1), 180)
    if (i === seq[step]) {
      if (step + 1 === seq.length) {
        onScore?.(seq.length * 25)
        const next = [...seq, Math.floor(Math.random() * pads)]
        setSeq(next)
        setStep(0)
        setTimeout(() => flashSeq(next), 400)
      } else {
        setStep(step + 1)
      }
    } else {
      setMsg(`Wrong! Reached Level ${seq.length}`)
      setSeq([])
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="font-mono text-xs">{msg} · Level: <strong className="text-mint-500">{seq.length}</strong></div>
      <div className={`grid gap-3 w-64 ${pads === 6 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {palette.map((cls, i) => (
          <button
            key={i}
            type="button"
            onClick={() => tap(i)}
            className={`aspect-square rounded-xl ${cls} transition-opacity ${lit === i ? 'opacity-100 ring-4 ring-white' : 'opacity-65 hover:opacity-90'}`}
          />
        ))}
      </div>
      <button type="button" onClick={start} className="px-5 h-9 rounded-lg bg-mint-500 text-ink-950 text-xs font-semibold">
        Start / Reset
      </button>
    </div>
  )
}

function CognitiveMini({ cfg, onScore }) {
  // stroop | oddcolor | stopwatch | keydash | evenodd
  const [score, setScore] = useState(0)
  const [time, setTime] = useState(cfg.secs || 25)
  const [running, setRunning] = useState(false)
  const [stroop, setStroop] = useState({ word: 'RED', color: '#38BDF8', answer: 'BLUE' })
  const [odd, setOdd] = useState({ hue: 170, idx: 4 })
  const [swState, setSwState] = useState('idle') // idle | go | done
  const [swVal, setSwVal] = useState(null)
  const swStart = useRef(0)
  const [keyTarget, setKeyTarget] = useState('K')
  const [numVal, setNumVal] = useState(42)

  const newStroop = () => {
    const items = [
      { n: 'RED', c: '#F43F5E' },
      { n: 'BLUE', c: '#38BDF8' },
      { n: 'GREEN', c: '#2DD4BF' },
      { n: 'AMBER', c: '#F59E0B' },
    ]
    const w = items[Math.floor(Math.random() * 4)]
    const ink = items[Math.floor(Math.random() * 4)]
    setStroop({ word: w.n, color: ink.c, answer: ink.n })
  }

  useEffect(() => {
    if (!running || cfg.type === 'oddcolor' || cfg.type === 'stopwatch') return
    const t = setInterval(() => {
      setTime((p) => { if (p <= 1) { setRunning(false); return 0 } return p - 1 })
    }, 1000)
    return () => clearInterval(t)
  }, [running, cfg.type])

  useEffect(() => {
    if (cfg.type !== 'keydash' || !running) return
    const kd = (e) => {
      if (e.key.toUpperCase() === keyTarget) {
        const ns = score + 10
        setScore(ns)
        onScore?.(ns)
        const letters = 'ASDFGHJKLQWERTYUIOP'
        setKeyTarget(letters[Math.floor(Math.random() * letters.length)])
      }
    }
    window.addEventListener('keydown', kd)
    return () => window.removeEventListener('keydown', kd)
  }, [cfg.type, running, keyTarget, score, onScore])

  if (cfg.type === 'oddcolor') {
    const n = cfg.size || 4
    const pick = (i) => {
      if (i === odd.idx) {
        const ns = score + 10
        setScore(ns)
        onScore?.(ns)
        setOdd({ hue: Math.floor(Math.random() * 360), idx: Math.floor(Math.random() * n * n) })
      } else {
        setScore(0)
      }
    }
    return (
      <div className="flex flex-col items-center gap-3">
        <div className="font-mono text-xs">Streak Score: <strong className="text-mint-500">{score}</strong></div>
        <div className="grid gap-1.5 w-64" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
          {Array.from({ length: n * n }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => pick(i)}
              className="aspect-square rounded-lg"
              style={{ backgroundColor: `hsl(${odd.hue}, 72%, ${i === odd.idx ? 62 : 48}%)` }}
            />
          ))}
        </div>
      </div>
    )
  }

  if (cfg.type === 'stopwatch') {
    const target = cfg.target || 5.0
    const toggle = () => {
      if (swState === 'idle' || swState === 'done') {
        swStart.current = performance.now()
        setSwVal(null)
        setSwState('go')
      } else {
        const sec = (performance.now() - swStart.current) / 1000
        setSwVal(sec.toFixed(2))
        const diff = Math.abs(sec - target)
        onScore?.(Math.max(0, Math.round(500 - diff * 150)))
        setSwState('done')
      }
    }
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="font-mono text-xs">Stop the blind timer at exactly <strong>{target.toFixed(2)}s</strong></div>
        <button type="button" onClick={toggle} className="w-64 h-32 rounded-2xl bg-mint-500/15 border-2 border-mint-500 font-display font-bold text-xl">
          {swState === 'go' ? 'Counting... TAP TO STOP' : swState === 'done' ? `${swVal}s (Tap Retry)` : 'Tap to Start'}
        </button>
      </div>
    )
  }

  if (cfg.type === 'stroop') {
    const pick = (name) => {
      if (!running) return
      if (name === stroop.answer) { const ns = score + 10; setScore(ns); onScore?.(ns) }
      newStroop()
    }
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="font-mono text-xs">Time: {time}s · Score: <strong className="text-mint-500">{score}</strong></div>
        <div className="font-display font-bold text-4xl" style={{ color: stroop.color }}>{stroop.word}</div>
        <p className="font-mono text-[11px] text-ink-400">Pick the INK color, not the word</p>
        <div className="grid grid-cols-2 gap-2">
          {['RED', 'BLUE', 'GREEN', 'AMBER'].map((n) => (
            <button key={n} type="button" onClick={() => pick(n)} className="px-5 h-9 rounded-lg border border-paper-200 dark:border-ink-700 font-mono text-xs">{n}</button>
          ))}
        </div>
        {!running && <button type="button" onClick={() => { setScore(0); setTime(cfg.secs || 30); newStroop(); setRunning(true) }} className="px-5 h-9 rounded-lg bg-mint-500 text-ink-950 text-xs font-semibold">Start</button>}
      </div>
    )
  }

  if (cfg.type === 'keydash') {
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="font-mono text-xs">Time: {time}s · Score: <strong className="text-mint-500">{score}</strong></div>
        <div className="w-28 h-28 rounded-2xl border-2 border-mint-500 flex items-center justify-center font-display font-bold text-4xl text-mint-500">
          {keyTarget}
        </div>
        {!running && <button type="button" onClick={() => { setScore(0); setTime(cfg.secs || 25); setRunning(true) }} className="px-5 h-9 rounded-lg bg-mint-500 text-ink-950 text-xs font-semibold">Start Typing Keys</button>}
      </div>
    )
  }

  // evenodd
  const pickParity = (even) => {
    if (!running) return
    if ((numVal % 2 === 0) === even) { const ns = score + 10; setScore(ns); onScore?.(ns) }
    setNumVal(1 + Math.floor(Math.random() * 999))
  }
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="font-mono text-xs">Time: {time}s · Score: <strong className="text-mint-500">{score}</strong></div>
      <div className="font-display font-bold text-4xl text-ink-900 dark:text-paper-50">{numVal}</div>
      <div className="flex gap-3">
        <button type="button" onClick={() => pickParity(true)} className="px-6 h-10 rounded-xl border border-paper-200 dark:border-ink-700 font-mono text-xs">EVEN</button>
        <button type="button" onClick={() => pickParity(false)} className="px-6 h-10 rounded-xl border border-paper-200 dark:border-ink-700 font-mono text-xs">ODD</button>
      </div>
      {!running && <button type="button" onClick={() => { setScore(0); setTime(cfg.secs || 25); setRunning(true) }} className="px-5 h-9 rounded-lg bg-mint-500 text-ink-950 text-xs font-semibold">Start</button>}
    </div>
  )
}

export function ReflexAimEngine({ cfg, onScore }) {
  if (cfg.type === 'aim') return <AimGame secs={cfg.secs} r={cfg.r} moving={cfg.moving} onScore={onScore} />
  if (cfg.type === 'whack') return <WhackBug grid={cfg.grid} secs={cfg.secs} ms={cfg.ms} onScore={onScore} />
  if (cfg.type === 'cps' || cfg.type === 'reaction') return <CpsAndReaction cfg={cfg} onScore={onScore} />
  if (cfg.type === 'simon') return <SimonGame pads={cfg.pads} onScore={onScore} />
  return <CognitiveMini cfg={cfg} onScore={onScore} />
}

/* =============================================================
 * 8. TYPING, QUIZ, MATH, HANGMAN & WORD ENGINE
 * =========================================================== */
const TYPER_BANKS = {
  js: ['const res = items.filter((x) => x.active).map((x) => x.id);', 'async function fetchData(url) { return (await fetch(url)).json(); }'],
  react: ['const [open, setOpen] = useState(false);', 'useEffect(() => { window.addEventListener("keydown", onKey); }, []);'],
  node: ['app.post("/api/login", async (req, res) => res.status(200).json({ ok: true }));', 'const token = jwt.sign({ id: user.id }, process.env.SECRET);'],
  db: ['SELECT id, name, role FROM users WHERE status = "active" ORDER BY id DESC;', 'db.employees.find({ dept: "engineering" }).sort({ joinedAt: -1 });'],
  git: ['git checkout -b feat/dashboard && git add . && git commit -m "init";', 'git log --oneline --graph --decorate -n 10;'],
  ts: ['interface ApiResponse<T> { data: T; status: number; cached: boolean; }', 'type Role = "admin" | "editor" | "viewer";'],
}

const QUIZ_BANKS = {
  js: [
    { q: 'Which array method returns a new filtered array?', opts: ['forEach', 'filter', 'push', 'splice'], a: 1 },
    { q: 'What is typeof null in JavaScript?', opts: ['"null"', '"undefined"', '"object"', '"boolean"'], a: 2 },
    { q: 'Which keyword declares a block-scoped constant?', opts: ['var', 'const', 'static', 'define'], a: 1 },
  ],
  react: [
    { q: 'Which hook manages component local state?', opts: ['useEffect', 'useState', 'useMemo', 'useRef'], a: 1 },
    { q: 'Why do list items in React need a unique key prop?', opts: ['Styling', 'Reconciliation diffing', 'Routing', 'SEO'], a: 1 },
    { q: 'Which hook runs side effects after render?', opts: ['useEffect', 'useCallback', 'useId', 'useReducer'], a: 0 },
  ],
  http: [
    { q: 'Which HTTP status code means Created?', opts: ['200', '201', '204', '301'], a: 1 },
    { q: 'Which HTTP status code means Unauthorized?', opts: ['400', '401', '403', '404'], a: 1 },
    { q: 'Which method is idempotent for full resource replacement?', opts: ['POST', 'PUT', 'PATCH', 'CONNECT'], a: 1 },
  ],
  db: [
    { q: 'Which SQL clause filters grouped rows?', opts: ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'], a: 1 },
    { q: 'In MongoDB, records are stored as?', opts: ['Tables', 'BSON Documents', 'Tuples', 'CSV'], a: 1 },
    { q: 'Which key uniquely identifies a SQL table row?', opts: ['Foreign Key', 'Primary Key', 'Index Key', 'Join Key'], a: 1 },
  ],
}

const WORD_BANKS = {
  dev: ['TYPESCRIPT', 'COMPONENT', 'DATABASE', 'MIDDLEWARE', 'ENDPOINT', 'FRAMEWORK'],
  lang: ['JAVASCRIPT', 'ANGULAR', 'MONGODB', 'EXPRESS', 'TAILWIND', 'REACTJS'],
  web: ['RESPONSIVE', 'FRONTEND', 'BACKEND', 'LOCALHOST', 'WEBSOCKET', 'BROWSER'],
}

export function TyperQuizEngine({ cfg, onScore }) {
  const [idx, setIdx] = useState(0)
  const [typed, setTyped] = useState('')
  const [startT, setStartT] = useState(null)
  const [wpm, setWpm] = useState(0)

  // Quiz / Math / Binary / Hangman / Scramble / Hex / TF state
  const [score, setScore] = useState(0)
  const [qIdx, setQIdx] = useState(0)
  const [mathProb, setMathProb] = useState(() => ({ a: 12, b: 8, op: '+', ans: 20 }))
  const [ansIn, setAnsIn] = useState('')
  const [binVal, setBinVal] = useState(() => 5 + Math.floor(Math.random() * 26))
  const [wordIdx, setWordIdx] = useState(0)
  const [guessed, setGuessed] = useState([])
  const [hexChoice, setHexChoice] = useState(() => ({ hex: '#2DD4BF', opts: ['#2DD4BF', '#F43F5E', '#38BDF8', '#F59E0B'] }))

  if (cfg.type === 'typer') {
    const list = TYPER_BANKS[cfg.bank] || TYPER_BANKS.js
    const target = list[idx % list.length]
    const onType = (val) => {
      const st = startT || Date.now()
      if (!startT) setStartT(st)
      setTyped(val)
      let ok = 0
      for (let i = 0; i < val.length; i++) if (val[i] === target[i]) ok++
      const mins = Math.max((Date.now() - st) / 60000, 0.02)
      const w = Math.round(ok / 5 / mins)
      setWpm(w)
      if (val === target) onScore?.(w)
    }
    return (
      <div className="w-full max-w-2xl mx-auto space-y-4">
        <div className="font-mono text-xs flex justify-between">
          <span>WPM: <strong className="text-mint-500">{wpm}</strong></span>
          <button type="button" onClick={() => { setIdx((i) => i + 1); setTyped(''); setStartT(null) }} className="text-mint-500">Next →</button>
        </div>
        <div className="p-4 rounded-xl border border-paper-200 dark:border-ink-700 bg-paper-50 dark:bg-ink-950 font-mono text-xs sm:text-sm break-words">
          {target.split('').map((ch, i) => (
            <span key={i} className={i < typed.length ? (typed[i] === ch ? 'text-mint-500' : 'text-rose-500 underline') : 'text-ink-400'}>{ch}</span>
          ))}
        </div>
        <input type="text" value={typed} onChange={(e) => onType(e.target.value)} placeholder="Type the code above..." className="w-full h-10 px-3 rounded-xl border border-paper-200 dark:border-ink-700 bg-white dark:bg-ink-900 font-mono text-xs" />
      </div>
    )
  }

  if (cfg.type === 'quiz') {
    const bank = QUIZ_BANKS[cfg.bank] || QUIZ_BANKS.js
    const cur = bank[qIdx % bank.length]
    const pick = (i) => {
      if (i === cur.a) { const ns = score + 25; setScore(ns); onScore?.(ns) }
      setQIdx((q) => q + 1)
    }
    return (
      <div className="w-full max-w-lg mx-auto space-y-4 text-center">
        <div className="font-mono text-xs">Score: <strong className="text-mint-500">{score}</strong> · Q{(qIdx % bank.length) + 1}/{bank.length}</div>
        <h3 className="font-display font-bold text-base sm:text-lg">{cur.q}</h3>
        <div className="grid grid-cols-2 gap-2.5">
          {cur.opts.map((o, i) => (
            <button key={o} type="button" onClick={() => pick(i)} className="p-3 rounded-xl border border-paper-200 dark:border-ink-700 bg-white dark:bg-ink-900 font-mono text-xs hover:border-mint-500">
              {o}
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (cfg.type === 'math' || cfg.type === 'binary') {
    const submit = (e) => {
      e.preventDefault()
      const val = Number(ansIn)
      if (cfg.type === 'binary') {
        if (val === binVal) { const ns = score + 20; setScore(ns); onScore?.(ns); setBinVal(3 + Math.floor(Math.random() * 29)) }
      } else if (val === mathProb.ans) {
        const ns = score + 15; setScore(ns); onScore?.(ns)
        const a = 4 + Math.floor(Math.random() * 20), b = 2 + Math.floor(Math.random() * 14)
        const mult = cfg.level > 1 && Math.random() > 0.5
        setMathProb(mult ? { a, b, op: '×', ans: a * b } : { a, b, op: '+', ans: a + b })
      }
      setAnsIn('')
    }
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="font-mono text-xs">Score: <strong className="text-mint-500">{score}</strong></div>
        <div className="font-display font-bold text-3xl">
          {cfg.type === 'binary' ? `${binVal.toString(2)}₂ = ?₁₀` : `${mathProb.a} ${mathProb.op} ${mathProb.b} = ?`}
        </div>
        <form onSubmit={submit} className="flex gap-2">
          <input type="number" value={ansIn} onChange={(e) => setAnsIn(e.target.value)} className="w-28 h-10 px-3 rounded-xl border border-paper-200 dark:border-ink-700 bg-white dark:bg-ink-900 font-mono text-sm" placeholder="Answer" />
          <button type="submit" className="px-4 h-10 rounded-xl bg-mint-500 text-ink-950 font-mono text-xs font-semibold">Check</button>
        </form>
      </div>
    )
  }

  if (cfg.type === 'hangman' || cfg.type === 'scramble') {
    const bank = WORD_BANKS[cfg.bank] || WORD_BANKS.dev
    const word = bank[wordIdx % bank.length]
    if (cfg.type === 'scramble') {
      const scrambled = word.split('').sort().join('')
      const check = (e) => {
        e.preventDefault()
        if (ansIn.trim().toUpperCase() === word) {
          const ns = score + 30; setScore(ns); onScore?.(ns); setWordIdx((w) => w + 1); setAnsIn('')
        }
      }
      return (
        <div className="flex flex-col items-center gap-4">
          <div className="font-mono text-xs">Score: <strong className="text-mint-500">{score}</strong></div>
          <div className="font-mono text-2xl tracking-widest font-bold text-amber-500">{scrambled}</div>
          <form onSubmit={check} className="flex gap-2">
            <input type="text" value={ansIn} onChange={(e) => setAnsIn(e.target.value)} className="w-44 h-10 px-3 rounded-xl border border-paper-200 dark:border-ink-700 bg-white dark:bg-ink-900 font-mono text-xs uppercase" placeholder="Unscramble..." />
            <button type="submit" className="px-4 h-10 rounded-xl bg-mint-500 text-ink-950 font-mono text-xs font-semibold">Solve</button>
          </form>
        </div>
      )
    }
    const won = word.split('').every((ch) => guessed.includes(ch))
    const press = (ch) => {
      if (guessed.includes(ch) || won) return
      const ng = [...guessed, ch]
      setGuessed(ng)
      if (word.split('').every((c) => ng.includes(c))) { const ns = score + 40; setScore(ns); onScore?.(ns) }
    }
    return (
      <div className="flex flex-col items-center gap-4 max-w-md mx-auto">
        <div className="font-mono text-xs">Score: <strong className="text-mint-500">{score}</strong></div>
        <div className="font-mono text-2xl tracking-widest font-bold">
          {word.split('').map((c) => (guessed.includes(c) ? c : '_')).join(' ')}
        </div>
        <div className="flex flex-wrap justify-center gap-1">
          {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) => (
            <button key={ch} type="button" onClick={() => press(ch)} className={`w-8 h-8 rounded font-mono text-xs border ${guessed.includes(ch) ? 'opacity-30 border-paper-200' : 'border-paper-200 dark:border-ink-700 hover:border-mint-500'}`}>
              {ch}
            </button>
          ))}
        </div>
        {won && <button type="button" onClick={() => { setWordIdx((w) => w + 1); setGuessed([]) }} className="px-4 h-8 rounded-lg bg-mint-500 text-ink-950 font-mono text-xs font-semibold">Next Word →</button>}
      </div>
    )
  }

  if (cfg.type === 'hex') {
    const pick = (h) => {
      if (h === hexChoice.hex) { const ns = score + 25; setScore(ns); onScore?.(ns) }
      const pool = ['#2DD4BF', '#F43F5E', '#38BDF8', '#F59E0B', '#A78BFA', '#34D399', '#FB7185', '#818CF8']
      const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 4)
      setHexChoice({ hex: shuffled[0], opts: [...shuffled].sort(() => Math.random() - 0.5) })
    }
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="font-mono text-xs">Score: <strong className="text-mint-500">{score}</strong></div>
        <div className="w-28 h-28 rounded-2xl border border-white/20 shadow-lg" style={{ backgroundColor: hexChoice.hex }} />
        <div className="grid grid-cols-2 gap-2">
          {hexChoice.opts.map((o) => (
            <button key={o} type="button" onClick={() => pick(o)} className="px-4 h-9 rounded-lg border border-paper-200 dark:border-ink-700 font-mono text-xs">{o}</button>
          ))}
        </div>
      </div>
    )
  }

  // tf
  const statements = [
    { s: 'React uses a Virtual DOM to diff UI updates.', ans: true },
    { s: 'HTTP 404 means Internal Server Error.', ans: false },
    { s: 'MongoDB stores data as BSON documents.', ans: true },
    { s: 'CSS flex-direction defaults to column.', ans: false },
  ]
  const st = statements[qIdx % statements.length]
  const answerTf = (val) => {
    if (val === st.ans) { const ns = score + 15; setScore(ns); onScore?.(ns) }
    setQIdx((q) => q + 1)
  }
  return (
    <div className="flex flex-col items-center gap-4 max-w-md mx-auto text-center">
      <div className="font-mono text-xs">Score: <strong className="text-mint-500">{score}</strong></div>
      <p className="font-display font-semibold text-base">{st.s}</p>
      <div className="flex gap-3">
        <button type="button" onClick={() => answerTf(true)} className="px-6 h-10 rounded-xl bg-mint-500 text-ink-950 font-mono text-xs font-semibold">TRUE</button>
        <button type="button" onClick={() => answerTf(false)} className="px-6 h-10 rounded-xl bg-rose-500 text-white font-mono text-xs font-semibold">FALSE</button>
      </div>
    </div>
  )
}
