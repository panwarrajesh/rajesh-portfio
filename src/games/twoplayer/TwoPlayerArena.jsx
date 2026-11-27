import React, { useEffect, useRef, useState } from 'react'
import { playSfx } from '../../services/arcadeSound.js'

/* =============================================================
 * 1. AIR HOCKEY 2P / PONG 2P / FOOTBALL 2P (Shared 60fps Arena)
 * =========================================================== */
export function AirHockeyPongFootball({ variant = 'hockey', rounds = 5, paused, on2PScore, onScore, onMatchEnd }) {
  const W = 520
  const H = 320
  const canvasRef = useRef(null)
  const keys = useRef({})
  const stRef = useRef({
    p1: { x: 46, y: H / 2, score: 0 },
    p2: { x: W - 46, y: H / 2, score: 0 },
    ball: { x: W / 2, y: H / 2, vx: 3.6, vy: 2.4 },
    ended: false,
  })

  useEffect(() => {
    const kd = (e) => { keys.current[e.key.toLowerCase()] = true; keys.current[e.key] = true }
    const ku = (e) => { keys.current[e.key.toLowerCase()] = false; keys.current[e.key] = false }
    window.addEventListener('keydown', kd)
    window.addEventListener('keyup', ku)
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, [])

  useEffect(() => {
    let raf
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return

    const resetBall = (dir) => {
      stRef.current.ball = {
        x: W / 2,
        y: H / 2,
        vx: dir * (variant === 'hockey' ? 4.2 : 3.8),
        vy: (Math.random() - 0.5) * 4,
      }
    }

    const loop = () => {
      const st = stRef.current
      if (!paused && !st.ended) {
        const k = keys.current
        const spd = 5
        // P1 WASD
        if (k['w']) st.p1.y = Math.max(28, st.p1.y - spd)
        if (k['s']) st.p1.y = Math.min(H - 28, st.p1.y + spd)
        if (variant !== 'pong') {
          if (k['a']) st.p1.x = Math.max(24, st.p1.x - spd)
          if (k['d']) st.p1.x = Math.min(W / 2 - 24, st.p1.x + spd)
        }
        // P2 Arrows
        if (k['ArrowUp']) st.p2.y = Math.max(28, st.p2.y - spd)
        if (k['ArrowDown']) st.p2.y = Math.min(H - 28, st.p2.y + spd)
        if (variant !== 'pong') {
          if (k['ArrowLeft']) st.p2.x = Math.max(W / 2 + 24, st.p2.x - spd)
          if (k['ArrowRight']) st.p2.x = Math.min(W - 24, st.p2.x + spd)
        }

        const b = st.ball
        b.x += b.vx
        b.y += b.vy

        if (b.y <= 10 || b.y >= H - 10) { b.vy *= -1; playSfx('tick') }

        if (variant === 'pong') {
          if (b.x <= 32 && b.x >= 16 && Math.abs(b.y - st.p1.y) < 38) {
            b.vx = Math.abs(b.vx) * 1.04
            b.vy += (b.y - st.p1.y) * 0.08
            playSfx('hit')
          }
          if (b.x >= W - 32 && b.x <= W - 16 && Math.abs(b.y - st.p2.y) < 38) {
            b.vx = -Math.abs(b.vx) * 1.04
            b.vy += (b.y - st.p2.y) * 0.08
            playSfx('hit')
          }
          if (b.x < 0) {
            st.p2.score++; playSfx('score'); resetBall(1)
            on2PScore?.({ p1: st.p1.score, p2: st.p2.score })
          }
          if (b.x > W) {
            st.p1.score++; playSfx('score'); resetBall(-1)
            on2PScore?.({ p1: st.p1.score, p2: st.p2.score })
          }
        } else {
          // Circular mallet/player collision for Air Hockey & Football
          ;[st.p1, st.p2].forEach((p) => {
            const dx = b.x - p.x, dy = b.y - p.y
            const dist = Math.hypot(dx, dy)
            if (dist < 28 && dist > 0) {
              const nx = dx / dist, ny = dy / dist
              b.vx = nx * 5.2
              b.vy = ny * 5.2
              b.x = p.x + nx * 29
              b.y = p.y + ny * 29
              playSfx('hit')
            }
          })
          // Goal zone in middle vertical 130px
          const inGoalY = Math.abs(b.y - H / 2) < 68
          if (b.x <= 10) {
            if (inGoalY) {
              st.p2.score++; playSfx('score'); resetBall(1)
              on2PScore?.({ p1: st.p1.score, p2: st.p2.score })
            } else { b.vx = Math.abs(b.vx) }
          }
          if (b.x >= W - 10) {
            if (inGoalY) {
              st.p1.score++; playSfx('score'); resetBall(-1)
              on2PScore?.({ p1: st.p1.score, p2: st.p2.score })
            } else { b.vx = -Math.abs(b.vx) }
          }
        }

        const winTarget = Math.ceil(rounds / 2)
        if (st.p1.score >= winTarget || st.p2.score >= winTarget) {
          st.ended = true
          const p1Won = st.p1.score >= winTarget
          onScore?.((st.p1.score + st.p2.score) * 25)
          onMatchEnd?.({
            won: p1Won,
            score: (st.p1.score + st.p2.score) * 25,
            winnerLabel: p1Won ? 'Player 1 (Blue) Wins Match!' : 'Player 2 (Red) Wins Match!',
          })
        }
      }

      // Draw
      ctx.fillStyle = variant === 'football' ? '#071F14' : '#060A18'
      ctx.fillRect(0, 0, W, H)

      // Center line & circle
      ctx.strokeStyle = 'rgba(255,255,255,0.14)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H)
      ctx.stroke()
      ctx.beginPath(); ctx.arc(W / 2, H / 2, 46, 0, Math.PI * 2); ctx.stroke()

      if (variant !== 'pong') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.35)'
        ctx.fillRect(0, H / 2 - 68, 6, 136)
        ctx.fillStyle = 'rgba(244, 63, 94, 0.35)'
        ctx.fillRect(W - 6, H / 2 - 68, 6, 136)
      }

      const { p1, p2, ball } = stRef.current
      if (variant === 'pong') {
        ctx.fillStyle = '#38BDF8'; ctx.fillRect(16, p1.y - 34, 12, 68)
        ctx.fillStyle = '#F43F5E'; ctx.fillRect(W - 28, p2.y - 34, 12, 68)
      } else {
        ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(p1.x, p1.y, 18, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#F43F5E'; ctx.beginPath(); ctx.arc(p2.x, p2.y, 18, 0, Math.PI * 2); ctx.fill()
      }

      ctx.fillStyle = '#F8FAFC'
      ctx.beginPath(); ctx.arc(ball.x, ball.y, 9, 0, Math.PI * 2); ctx.fill()

      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [variant, rounds, paused, on2PScore, onScore, onMatchEnd])

  const nudge = (player, dx, dy) => {
    const p = stRef.current[player]
    p.y = Math.max(28, Math.min(H - 28, p.y + dy))
    if (variant !== 'pong') {
      if (player === 'p1') p.x = Math.max(24, Math.min(W / 2 - 24, p.x + dx))
      else p.x = Math.max(W / 2 + 24, Math.min(W - 24, p.x + dx))
    }
  }

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div className="w-full max-w-[560px] aspect-[520/320] rounded-2xl border border-white/15 overflow-hidden shadow-2xl">
        <canvas ref={canvasRef} width={W} height={H} className="w-full h-full block" />
      </div>

      {/* Dual Mobile Controls */}
      <div className="w-full max-w-[560px] flex items-center justify-between gap-4 sm:hidden">
        <div className="flex gap-1.5">
          <button type="button" onClick={() => nudge('p1', 0, -28)} className="px-3 h-10 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 font-mono text-xs">P1 ▲</button>
          <button type="button" onClick={() => nudge('p1', 0, 28)} className="px-3 h-10 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 font-mono text-xs">P1 ▼</button>
        </div>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => nudge('p2', 0, -28)} className="px-3 h-10 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-300 font-mono text-xs">P2 ▲</button>
          <button type="button" onClick={() => nudge('p2', 0, 28)} className="px-3 h-10 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-300 font-mono text-xs">P2 ▼</button>
        </div>
      </div>
    </div>
  )
}

/* =============================================================
 * 2. TANK BATTLE 2P / BATTLE ARENA 2P (WASD+F vs Arrows+Enter)
 * =========================================================== */
export function TankBattle2P({ rounds = 3, paused, on2PScore, onScore, onMatchEnd }) {
  const W = 520, H = 320
  const canvasRef = useRef(null)
  const keys = useRef({})
  const stRef = useRef({
    p1: { x: 60, y: H / 2, ang: 0, hp: 3, score: 0, cd: 0 },
    p2: { x: W - 60, y: H / 2, ang: Math.PI, hp: 3, score: 0, cd: 0 },
    bullets: [],
    walls: [
      { x: W / 2 - 14, y: 60, w: 28, h: 70 },
      { x: W / 2 - 14, y: H - 130, w: 28, h: 70 },
    ],
    ended: false,
  })

  const fire = (owner) => {
    const st = stRef.current
    const p = st[owner]
    if (p.cd > 0 || st.ended || paused) return
    p.cd = 18
    st.bullets.push({
      owner,
      x: p.x + Math.cos(p.ang) * 20,
      y: p.y + Math.sin(p.ang) * 20,
      vx: Math.cos(p.ang) * 6,
      vy: Math.sin(p.ang) * 6,
    })
    playSfx('hit')
  }

  useEffect(() => {
    const kd = (e) => {
      keys.current[e.key.toLowerCase()] = true
      keys.current[e.key] = true
      if (e.key.toLowerCase() === 'f' || e.key === ' ') { e.preventDefault(); fire('p1') }
      if (e.key === 'Enter') { e.preventDefault(); fire('p2') }
    }
    const ku = (e) => { keys.current[e.key.toLowerCase()] = false; keys.current[e.key] = false }
    window.addEventListener('keydown', kd)
    window.addEventListener('keyup', ku)
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  })

  useEffect(() => {
    let raf
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return

    const loop = () => {
      const st = stRef.current
      if (!paused && !st.ended) {
        const k = keys.current
        if (st.p1.cd > 0) st.p1.cd--
        if (st.p2.cd > 0) st.p2.cd--

        const moveP = (p, up, dn, lf, rt) => {
          let dx = 0, dy = 0
          if (up) dy -= 3.2; if (dn) dy += 3.2; if (lf) dx -= 3.2; if (rt) dx += 3.2
          if (dx || dy) p.ang = Math.atan2(dy, dx)
          p.x = Math.max(20, Math.min(W - 20, p.x + dx))
          p.y = Math.max(20, Math.min(H - 20, p.y + dy))
        }
        moveP(st.p1, k['w'], k['s'], k['a'], k['d'])
        moveP(st.p2, k['ArrowUp'], k['ArrowDown'], k['ArrowLeft'], k['ArrowRight'])

        for (let i = st.bullets.length - 1; i >= 0; i--) {
          const b = st.bullets[i]
          b.x += b.vx; b.y += b.vy
          if (b.x < 0 || b.x > W || b.y < 0 || b.y > H) { st.bullets.splice(i, 1); continue }
          if (st.walls.some((w) => b.x > w.x && b.x < w.x + w.w && b.y > w.y && b.y < w.y + w.h)) {
            st.bullets.splice(i, 1); continue
          }
          const targetKey = b.owner === 'p1' ? 'p2' : 'p1'
          const target = st[targetKey]
          if (Math.hypot(b.x - target.x, b.y - target.y) < 18) {
            st.bullets.splice(i, 1)
            target.hp -= 1
            playSfx('score')
            if (target.hp <= 0) {
              st[b.owner].score += 1
              on2PScore?.({ p1: st.p1.score, p2: st.p2.score })
              st.p1.hp = 3; st.p2.hp = 3
              st.p1.x = 60; st.p1.y = H / 2
              st.p2.x = W - 60; st.p2.y = H / 2
              const winTarget = Math.ceil(rounds / 2)
              if (st.p1.score >= winTarget || st.p2.score >= winTarget) {
                st.ended = true
                const p1Won = st.p1.score >= winTarget
                onScore?.(150)
                onMatchEnd?.({
                  won: p1Won,
                  score: 150,
                  winnerLabel: p1Won ? 'Player 1 (Blue) Wins Battle!' : 'Player 2 (Red) Wins Battle!',
                })
              }
            }
          }
        }
      }

      ctx.fillStyle = '#060A18'
      ctx.fillRect(0, 0, W, H)

      ctx.fillStyle = '#1E293B'
      st.walls.forEach((w) => ctx.fillRect(w.x, w.y, w.w, w.h))

      ;[
        { p: st.p1, col: '#38BDF8' },
        { p: st.p2, col: '#F43F5E' },
      ].forEach(({ p, col }) => {
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.ang)
        ctx.fillStyle = col
        ctx.fillRect(-13, -11, 26, 22)
        ctx.fillStyle = '#F8FAFC'
        ctx.fillRect(6, -3, 15, 6)
        ctx.restore()
      })

      ctx.fillStyle = '#F59E0B'
      st.bullets.forEach((b) => { ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill() })

      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [rounds, paused, on2PScore, onScore, onMatchEnd])

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div className="w-full max-w-[560px] aspect-[520/320] rounded-2xl border border-white/15 overflow-hidden">
        <canvas ref={canvasRef} width={W} height={H} className="w-full h-full block" />
      </div>
      <div className="flex items-center justify-between w-full max-w-[560px] gap-3">
        <button type="button" onClick={() => fire('p1')} className="px-4 h-9 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 font-mono text-xs">
          P1 Fire (F / Space)
        </button>
        <button type="button" onClick={() => fire('p2')} className="px-4 h-9 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-300 font-mono text-xs">
          P2 Fire (Enter)
        </button>
      </div>
    </div>
  )
}

/* =============================================================
 * 3. BOXING 2P / BASKETBALL 2P & 1P / ARCHERY 2P / PENALTY 1P
 * =========================================================== */
export function SportsAndDuelGames({ id, rounds = 5, on2PScore, onScore, onMatchEnd }) {
  const [hp, setHp] = useState({ p1: 100, p2: 100 })
  const [scores, setScores] = useState({ p1: 0, p2: 0 })
  const [meter, setMeter] = useState(50)
  const [log, setLog] = useState('Ready!')
  const [shots, setShots] = useState(0)

  useEffect(() => {
    if (id !== 'basketball-2p' && id !== 'basketball-shooting' && id !== 'archery-2p') return
    const t = setInterval(() => setMeter((m) => (m + 7) % 100), 55)
    return () => clearInterval(t)
  }, [id])

  if (id === 'boxing-2p') {
    const punch = (attacker) => {
      const dmg = 12 + Math.floor(Math.random() * 12)
      const def = attacker === 'p1' ? 'p2' : 'p1'
      playSfx('hit')
      setHp((prev) => {
        const nextVal = Math.max(0, prev[def] - dmg)
        const next = { ...prev, [def]: nextVal }
        setLog(`${attacker.toUpperCase()} landed a ${dmg} DMG punch!`)
        if (nextVal <= 0) {
          const ns = { ...scores, [attacker]: scores[attacker] + 1 }
          setScores(ns)
          on2PScore?.(ns)
          const winTarget = Math.ceil(rounds / 2)
          if (ns[attacker] >= winTarget) {
            onMatchEnd?.({ won: attacker === 'p1', score: 150, winnerLabel: `${attacker === 'p1' ? 'Blue P1' : 'Red P2'} KO Victory!` })
          } else {
            setTimeout(() => setHp({ p1: 100, p2: 100 }), 400)
          }
        }
        return next
      })
    }
    return (
      <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto">
        <div className="grid grid-cols-2 gap-4 w-full">
          <div className="p-4 rounded-xl border border-sky-400/40 bg-sky-500/10 space-y-2">
            <div className="font-mono text-xs text-sky-300">P1 Blue · {hp.p1} HP</div>
            <div className="h-2.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-sky-400" style={{ width: `${hp.p1}%` }} /></div>
            <button type="button" onClick={() => punch('p1')} className="w-full h-10 rounded-lg bg-sky-500 text-white font-bold text-xs">🥊 P1 Punch</button>
          </div>
          <div className="p-4 rounded-xl border border-rose-400/40 bg-rose-500/10 space-y-2">
            <div className="font-mono text-xs text-rose-300">P2 Red · {hp.p2} HP</div>
            <div className="h-2.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-rose-400" style={{ width: `${hp.p2}%` }} /></div>
            <button type="button" onClick={() => punch('p2')} className="w-full h-10 rounded-lg bg-rose-500 text-white font-bold text-xs">🥊 P2 Punch</button>
          </div>
        </div>
        <p className="font-mono text-xs text-amber-300">{log}</p>
      </div>
    )
  }

  if (id === 'football-penalty') {
    const kick = (dir) => {
      const zones = ['Left', 'Center', 'Right']
      const keeper = zones[Math.floor(Math.random() * 3)]
      const ns = shots + 1
      setShots(ns)
      if (dir !== keeper) {
        playSfx('score')
        const np = scores.p1 + 1
        setScores({ ...scores, p1: np })
        onScore?.(np * 30)
        setLog(`GOAL! Shot ${dir}, Keeper dove ${keeper}`)
      } else {
        playSfx('hit')
        setLog(`SAVED! Keeper guessed ${keeper}`)
      }
      if (ns >= 5) {
        const finalGoals = dir !== keeper ? scores.p1 + 1 : scores.p1
        onMatchEnd?.({ won: finalGoals >= 3, score: finalGoals * 30, winnerLabel: `Scored ${finalGoals} / 5 Penalties!` })
      }
    }
    return (
      <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto">
        <div className="font-mono text-xs text-sky-300">Goals: {scores.p1} · Shot {shots + 1}/5</div>
        <div className="w-full h-36 rounded-2xl border-2 border-emerald-400/40 bg-emerald-950/40 flex items-center justify-around p-4">
          {['Left', 'Center', 'Right'].map((z) => (
            <button key={z} type="button" onClick={() => kick(z)} className="px-4 h-12 rounded-xl bg-white/10 border border-white/20 font-mono text-xs text-white hover:border-emerald-400">
              ⚽ {z}
            </button>
          ))}
        </div>
        <p className="font-mono text-xs text-amber-300">{log}</p>
      </div>
    )
  }

  // Basketball 1P/2P or Archery 2P (timing meter)
  const shoot = (player = 'p1') => {
    const sweet = meter >= 35 && meter <= 68
    if (sweet) {
      playSfx('score')
      const next = { ...scores, [player]: scores[player] + (id === 'archery-2p' ? 10 : 2) }
      setScores(next)
      if (id.endsWith('2p')) on2PScore?.(next)
      onScore?.(next.p1 * 20)
      setLog(`${player.toUpperCase()} Bullseye / Swish!`)
    } else {
      playSfx('hit')
      setLog(`${player.toUpperCase()} Missed! Aim for the center zone (35–68)`)
    }
  }

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto">
      <div className="font-mono text-xs text-sky-300">
        {id.endsWith('2p') ? `P1: ${scores.p1} — P2: ${scores.p2}` : `Score: ${scores.p1}`}
      </div>
      <div className="w-full h-6 rounded-full bg-white/10 border border-white/15 relative overflow-hidden">
        <div className="absolute inset-y-0 left-[35%] w-[33%] bg-emerald-500/35 border-x border-emerald-400" />
        <div className="absolute inset-y-0 w-2 bg-white shadow" style={{ left: `${meter}%` }} />
      </div>
      <p className="font-mono text-xs text-amber-300">{log}</p>
      <div className="flex gap-3">
        <button type="button" onClick={() => shoot('p1')} className="px-5 h-10 rounded-xl bg-sky-500 text-white font-semibold text-xs">
          {id.endsWith('2p') ? 'P1 Shoot' : 'Shoot Now!'}
        </button>
        {id.endsWith('2p') && (
          <button type="button" onClick={() => shoot('p2')} className="px-5 h-10 rounded-xl bg-rose-500 text-white font-semibold text-xs">
            P2 Shoot
          </button>
        )}
      </div>
    </div>
  )
}
