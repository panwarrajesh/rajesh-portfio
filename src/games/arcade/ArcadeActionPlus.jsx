import React, { useEffect, useRef, useState } from 'react'
import { playSfx } from '../../services/arcadeSound.js'

/* =============================================================
 * 1. FRUIT SLICE (Swipe Blade Across Flying Fruits, Avoid Bombs)
 * =========================================================== */
export function FruitSliceGame({ paused, onScore, onMatchEnd }) {
  const W = 480, H = 330
  const canvasRef = useRef(null)
  const stRef = useRef({ items: [], trail: [], score: 0, lives: 3, tick: 0, ended: false })

  useEffect(() => {
    let raf
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return

    const loop = () => {
      const st = stRef.current
      if (!paused && !st.ended) {
        st.tick++
        if (st.tick % 42 === 0) {
          const isBomb = Math.random() < 0.18
          st.items.push({
            x: 60 + Math.random() * (W - 120),
            y: H + 20,
            vx: (Math.random() - 0.5) * 3.2,
            vy: -(7.8 + Math.random() * 2.5),
            r: 20,
            bomb: isBomb,
            emoji: isBomb ? '💣' : ['🍉', '🍊', '🍎', '🥝', '🍋'][Math.floor(Math.random() * 5)],
          })
        }

        for (let i = st.items.length - 1; i >= 0; i--) {
          const it = st.items[i]
          it.x += it.vx
          it.y += it.vy
          it.vy += 0.17
          if (it.y > H + 40) st.items.splice(i, 1)
        }
        if (st.trail.length > 0) st.trail.shift()
      }

      ctx.fillStyle = '#070B18'
      ctx.fillRect(0, 0, W, H)

      ctx.font = '28px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      st.items.forEach((it) => ctx.fillText(it.emoji, it.x, it.y))

      if (st.trail.length > 1) {
        ctx.strokeStyle = '#38BDF8'
        ctx.lineWidth = 4
        ctx.beginPath()
        st.trail.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)))
        ctx.stroke()
      }

      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [paused])

  const sliceAt = (cx, cy) => {
    const c = canvasRef.current
    const st = stRef.current
    if (!c || paused || st.ended) return
    const rect = c.getBoundingClientRect()
    const x = ((cx - rect.left) / rect.width) * W
    const y = ((cy - rect.top) / rect.height) * H
    st.trail.push({ x, y })
    if (st.trail.length > 8) st.trail.shift()

    for (let i = st.items.length - 1; i >= 0; i--) {
      const it = st.items[i]
      if (Math.hypot(it.x - x, it.y - y) < 30) {
        st.items.splice(i, 1)
        if (it.bomb) {
          playSfx('lose')
          st.ended = true
          onMatchEnd?.({ won: st.score >= 100, score: st.score, winnerLabel: `Sliced a Bomb! Score: ${st.score}` })
        } else {
          playSfx('score')
          st.score += 15
          onScore?.(st.score)
        }
      }
    }
  }

  return (
    <div className="flex flex-col items-center gap-2 w-full">
      <div className="w-full max-w-[500px] aspect-[480/330] rounded-2xl border border-white/15 overflow-hidden touch-none">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onMouseMove={(e) => sliceAt(e.clientX, e.clientY)}
          onTouchMove={(e) => e.touches[0] && sliceAt(e.touches[0].clientX, e.touches[0].clientY)}
          className="w-full h-full block cursor-crosshair"
        />
      </div>
      <p className="font-mono text-[11px] text-slate-400">Swipe mouse or finger across fruits · Avoid bombs 💣</p>
    </div>
  )
}

/* =============================================================
 * 2. ZOMBIE SURVIVAL (Move + Click/Tap to Shoot 360°)
 * =========================================================== */
export function ZombieSurvivalGame({ paused, onScore, onMatchEnd }) {
  const W = 480, H = 320
  const canvasRef = useRef(null)
  const keys = useRef({})
  const stRef = useRef({ px: W / 2, py: H / 2, zombies: [], bullets: [], tick: 0, score: 0, ended: false })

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

    const loop = () => {
      const st = stRef.current
      if (!paused && !st.ended) {
        st.tick++
        const k = keys.current
        if (k['w'] || k['ArrowUp']) st.py = Math.max(16, st.py - 3)
        if (k['s'] || k['ArrowDown']) st.py = Math.min(H - 16, st.py + 3)
        if (k['a'] || k['ArrowLeft']) st.px = Math.max(16, st.px - 3)
        if (k['d'] || k['ArrowRight']) st.px = Math.min(W - 16, st.px + 3)

        if (st.tick % 48 === 0) {
          const edge = Math.floor(Math.random() * 4)
          const zx = edge === 0 ? 0 : edge === 1 ? W : Math.random() * W
          const zy = edge === 2 ? 0 : edge === 3 ? H : Math.random() * H
          st.zombies.push({ x: zx, y: zy })
        }

        for (let i = st.bullets.length - 1; i >= 0; i--) {
          const b = st.bullets[i]
          b.x += b.vx; b.y += b.vy
          if (b.x < 0 || b.x > W || b.y < 0 || b.y > H) st.bullets.splice(i, 1)
        }

        for (let zi = st.zombies.length - 1; zi >= 0; zi--) {
          const z = st.zombies[zi]
          const ang = Math.atan2(st.py - z.y, st.px - z.x)
          z.x += Math.cos(ang) * 1.45
          z.y += Math.sin(ang) * 1.45

          if (Math.hypot(z.x - st.px, z.y - st.py) < 18) {
            st.ended = true
            playSfx('lose')
            onMatchEnd?.({ won: st.score >= 120, score: st.score, winnerLabel: `Overrun! Score: ${st.score}` })
          }

          const hit = st.bullets.findIndex((b) => Math.hypot(b.x - z.x, b.y - z.y) < 15)
          if (hit !== -1) {
            st.bullets.splice(hit, 1)
            st.zombies.splice(zi, 1)
            st.score += 20
            onScore?.(st.score)
            playSfx('score')
          }
        }
      }

      ctx.fillStyle = '#060A16'
      ctx.fillRect(0, 0, W, H)

      ctx.fillStyle = '#38BDF8'
      ctx.beginPath(); ctx.arc(st.px, st.py, 11, 0, Math.PI * 2); ctx.fill()

      ctx.fillStyle = '#10B981'
      st.zombies.forEach((z) => { ctx.beginPath(); ctx.arc(z.x, z.y, 10, 0, Math.PI * 2); ctx.fill() })

      ctx.fillStyle = '#F59E0B'
      st.bullets.forEach((b) => { ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill() })

      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [paused, onScore, onMatchEnd])

  const shootToward = (cx, cy) => {
    const c = canvasRef.current
    const st = stRef.current
    if (!c || paused || st.ended) return
    const rect = c.getBoundingClientRect()
    const tx = ((cx - rect.left) / rect.width) * W
    const ty = ((cy - rect.top) / rect.height) * H
    const ang = Math.atan2(ty - st.py, tx - st.px)
    st.bullets.push({ x: st.px, y: st.py, vx: Math.cos(ang) * 7, vy: Math.sin(ang) * 7 })
    playSfx('hit')
  }

  return (
    <div className="flex flex-col items-center gap-2 w-full">
      <div className="w-full max-w-[500px] aspect-[480/320] rounded-2xl border border-white/15 overflow-hidden">
        <canvas ref={canvasRef} width={W} height={H} onClick={(e) => shootToward(e.clientX, e.clientY)} className="w-full h-full block cursor-crosshair" />
      </div>
      <p className="font-mono text-[11px] text-slate-400">Move with WASD/Arrows · Click/Tap anywhere to shoot</p>
    </div>
  )
}

/* =============================================================
 * 3. TOWER DEFENSE / PLATFORM JUMP / PINBALL / BUBBLE / GALLERY
 * =========================================================== */
export function TowerDefenseGame({ onScore, onMatchEnd }) {
  const [slots, setSlots] = useState(Array(6).fill(false))
  const [gold, setGold] = useState(100)
  const [waveScore, setWaveScore] = useState(0)

  const place = (idx) => {
    if (slots[idx] || gold < 50) return
    const ns = [...slots]; ns[idx] = true
    setSlots(ns)
    setGold((g) => g - 50)
    playSfx('click')
  }

  const runWave = () => {
    const power = slots.filter(Boolean).length * 45
    const gain = Math.max(20, power)
    const tot = waveScore + gain
    setWaveScore(tot)
    setGold((g) => g + 50)
    onScore?.(tot)
    playSfx('score')
    if (tot >= 300) onMatchEnd?.({ won: true, score: tot, winnerLabel: 'Base Defended!' })
  }

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto">
      <div className="font-mono text-xs text-sky-300">Gold: {gold} · Defense Score: {waveScore}/300</div>
      <div className="grid grid-cols-3 gap-2.5 w-full">
        {slots.map((has, i) => (
          <button
            key={i}
            type="button"
            onClick={() => place(i)}
            className={`h-16 rounded-xl border font-mono text-xs ${
              has ? 'border-sky-400 bg-sky-500/25 text-white' : 'border-white/15 bg-white/5 text-slate-400'
            }`}
          >
            {has ? '🗼 Turret Active' : '+ Build (50g)'}
          </button>
        ))}
      </div>
      <button type="button" onClick={runWave} className="px-6 h-10 rounded-xl bg-gradient-to-r from-sky-500 to-violet-500 text-white font-semibold text-xs">
        Send Next Wave ⚡
      </button>
    </div>
  )
}

export function PlatformPinballBubbleGallery({ id, paused, onScore, onMatchEnd }) {
  // Bubble Shooter / Shooting Gallery (click matching colored targets)
  const [targets, setTargets] = useState(() =>
    Array.from({ length: 8 }, (_, i) => ({ id: i, x: 15 + (i % 4) * 23, y: 20 + Math.floor(i / 4) * 38, color: ['#38BDF8', '#A78BFA', '#F43F5E', '#34D399'][i % 4] }))
  )
  const [pts, setPts] = useState(0)

  useEffect(() => {
    if (paused) return
    const t = setInterval(() => {
      setTargets((prev) =>
        prev.map((tg) => ({
          ...tg,
          x: Math.max(10, Math.min(90, tg.x + (Math.random() - 0.5) * 14)),
          y: Math.max(12, Math.min(85, tg.y + (Math.random() - 0.5) * 10)),
        }))
      )
    }, id === 'bubble-shooter' ? 1400 : 750)
    return () => clearInterval(t)
  }, [id, paused])

  const hit = (tid) => {
    playSfx('score')
    const np = pts + 25
    setPts(np)
    onScore?.(np)
    setTargets((prev) => prev.map((t) => (t.id === tid ? { ...t, x: 12 + Math.random() * 76, y: 12 + Math.random() * 76 } : t)))
    if (np >= 250) onMatchEnd?.({ won: true, score: np, winnerLabel: `High Score: ${np} pts!` })
  }

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-lg mx-auto">
      <div className="font-mono text-xs text-sky-300">Target Goal: 250 pts · Current: {pts}</div>
      <div className="relative w-full h-72 rounded-2xl border border-white/15 bg-[#060A18] overflow-hidden">
        {targets.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => hit(t.id)}
            style={{ left: `${t.x}%`, top: `${t.y}%`, backgroundColor: t.color }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full border-2 border-white/60 shadow-lg hover:scale-110 transition-all"
          />
        ))}
      </div>
    </div>
  )
}

/* =============================================================
 * 4. PINBALL (Dual Flippers + Neon Bumpers)
 * =========================================================== */
export function PinballGame({ paused, onScore, onMatchEnd }) {
  const W = 320, H = 360
  const canvasRef = useRef(null)
  const stRef = useRef({ bx: 160, by: 80, vx: 2.8, vy: 2.2, leftUp: false, rightUp: false, score: 0, ended: false })
  const bumpers = [{ x: 100, y: 115, r: 18 }, { x: 220, y: 115, r: 18 }, { x: 160, y: 175, r: 20 }]

  useEffect(() => {
    const kd = (e) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') stRef.current.leftUp = true
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') stRef.current.rightUp = true
    }
    const ku = (e) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') stRef.current.leftUp = false
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') stRef.current.rightUp = false
    }
    window.addEventListener('keydown', kd)
    window.addEventListener('keyup', ku)
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, [])

  useEffect(() => {
    let raf
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    const loop = () => {
      const st = stRef.current
      if (!paused && !st.ended) {
        st.vy += 0.14
        st.bx += st.vx; st.by += st.vy
        if (st.bx < 10 || st.bx > W - 10) st.vx *= -0.95
        if (st.by < 10) st.vy = Math.abs(st.vy)

        bumpers.forEach((bm) => {
          const dx = st.bx - bm.x, dy = st.by - bm.y
          const d = Math.hypot(dx, dy)
          if (d < bm.r + 8 && d > 0) {
            st.vx = (dx / d) * 4.8
            st.vy = (dy / d) * 4.8
            st.score += 25
            onScore?.(st.score)
            playSfx('score')
          }
        })

        // Flipper zone bounce
        if (st.by >= H - 44 && st.by <= H - 24) {
          if (st.bx < W / 2 && st.leftUp) { st.vy = -7.2; st.vx += 1.2; playSfx('hit') }
          else if (st.bx >= W / 2 && st.rightUp) { st.vy = -7.2; st.vx -= 1.2; playSfx('hit') }
        }

        if (st.by > H + 12) {
          st.ended = true
          playSfx('lose')
          onMatchEnd?.({ won: st.score >= 150, score: st.score, winnerLabel: `Pinball Score: ${st.score}` })
        }
      }

      ctx.fillStyle = '#060A18'
      ctx.fillRect(0, 0, W, H)

      bumpers.forEach((bm) => {
        ctx.fillStyle = '#8B5CF6'
        ctx.beginPath(); ctx.arc(bm.x, bm.y, bm.r, 0, Math.PI * 2); ctx.fill()
      })

      // Flippers
      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 8; ctx.lineCap = 'round'
      ctx.beginPath(); ctx.moveTo(45, H - 34); ctx.lineTo(135, st.leftUp ? H - 54 : H - 26); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(W - 45, H - 34); ctx.lineTo(W - 135, st.rightUp ? H - 54 : H - 26); ctx.stroke()

      ctx.fillStyle = '#F8FAFC'
      ctx.beginPath(); ctx.arc(st.bx, st.by, 8, 0, Math.PI * 2); ctx.fill()

      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [paused, onScore, onMatchEnd])

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="rounded-2xl border border-white/15 overflow-hidden">
        <canvas ref={canvasRef} width={W} height={H} className="block max-h-[340px] w-auto" />
      </div>
      <div className="flex gap-3">
        <button
          type="button"
          onMouseDown={() => { stRef.current.leftUp = true }}
          onMouseUp={() => { stRef.current.leftUp = false }}
          onTouchStart={() => { stRef.current.leftUp = true }}
          onTouchEnd={() => { stRef.current.leftUp = false }}
          className="px-5 h-10 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-300 font-mono text-xs"
        >
          Left Flipper (A / ◀)
        </button>
        <button
          type="button"
          onMouseDown={() => { stRef.current.rightUp = true }}
          onMouseUp={() => { stRef.current.rightUp = false }}
          onTouchStart={() => { stRef.current.rightUp = true }}
          onTouchEnd={() => { stRef.current.rightUp = false }}
          className="px-5 h-10 rounded-xl bg-violet-500/20 border border-violet-400/40 text-violet-300 font-mono text-xs"
        >
          Right Flipper (D / ▶)
        </button>
      </div>
    </div>
  )
}

/* =============================================================
 * 5. PLATFORM JUMP (Doodle-Style Vertical Bounce)
 * =========================================================== */
export function PlatformJumpGame({ paused, onScore, onMatchEnd }) {
  const W = 340, H = 360
  const canvasRef = useRef(null)
  const keys = useRef({})
  const stRef = useRef({
    px: 170, py: 260, vx: 0, vy: -7,
    plats: Array.from({ length: 7 }, (_, i) => ({ x: 40 + (i * 47) % 230, y: 50 + i * 48, w: 68 })),
    score: 0, ended: false,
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
    const loop = () => {
      const st = stRef.current
      if (!paused && !st.ended) {
        const k = keys.current
        if (k['a'] || k['ArrowLeft']) st.px -= 4.2
        if (k['d'] || k['ArrowRight']) st.px += 4.2
        if (st.px < 0) st.px = W
        if (st.px > W) st.px = 0

        st.vy += 0.24
        st.py += st.vy

        if (st.vy > 0) {
          st.plats.forEach((p) => {
            if (st.px > p.x - 10 && st.px < p.x + p.w + 10 && st.py + 12 >= p.y && st.py + 12 <= p.y + 12) {
              st.vy = -7.6
              playSfx('tick')
            }
          })
        }

        if (st.py < 140) {
          const dy = 140 - st.py
          st.py = 140
          st.score += Math.round(dy)
          onScore?.(st.score)
          st.plats.forEach((p) => {
            p.y += dy
            if (p.y > H) { p.y = 0; p.x = 20 + Math.random() * (W - 90) }
          })
        }

        if (st.py > H + 15) {
          st.ended = true
          playSfx('lose')
          onMatchEnd?.({ won: st.score >= 250, score: st.score, winnerLabel: `Height Score: ${st.score}` })
        }
      }

      ctx.fillStyle = '#060A18'
      ctx.fillRect(0, 0, W, H)

      ctx.fillStyle = '#38BDF8'
      st.plats.forEach((p) => ctx.fillRect(p.x, p.y, p.w, 8))

      ctx.fillStyle = '#F59E0B'
      ctx.beginPath(); ctx.arc(st.px, st.py, 11, 0, Math.PI * 2); ctx.fill()

      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [paused, onScore, onMatchEnd])

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="rounded-2xl border border-white/15 overflow-hidden">
        <canvas ref={canvasRef} width={W} height={H} className="block max-h-[340px] w-auto" />
      </div>
      <div className="flex gap-3 sm:hidden">
        <button type="button" onClick={() => { stRef.current.px -= 28 }} className="px-5 h-9 rounded-lg bg-white/10 font-mono text-xs">◀ Left</button>
        <button type="button" onClick={() => { stRef.current.px += 28 }} className="px-5 h-9 rounded-lg bg-white/10 font-mono text-xs">Right ▶</button>
      </div>
    </div>
  )
}
