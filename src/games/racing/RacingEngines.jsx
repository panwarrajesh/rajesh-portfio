import React, { useEffect, useRef, useState } from 'react'
import { playSfx } from '../../services/arcadeSound.js'

/* =============================================================
 * 1. CAR / BIKE / TRAFFIC / 2P RACING ENGINE
 * =========================================================== */
export function RacingGame({ id, difficulty, paused, on2PScore, onScore, onMatchEnd }) {
  const is2P = id === 'racing-2p'
  const W = 440
  const H = 340
  const canvasRef = useRef(null)
  const keys = useRef({})
  const stRef = useRef({
    p1x: is2P ? 110 : W / 2,
    p2x: 330,
    p1Alive: true,
    p2Alive: true,
    obstacles: [],
    tick: 0,
    score: 0,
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

    const baseSpeed = difficulty === 'easy' ? 3.5 : difficulty === 'hard' ? 6.2 : 4.7

    const loop = () => {
      const st = stRef.current
      if (!paused && !st.ended) {
        st.tick++
        const k = keys.current
        if (is2P) {
          if (k['a']) st.p1x = Math.max(24, st.p1x - 4.5)
          if (k['d']) st.p1x = Math.min(W / 2 - 24, st.p1x + 4.5)
          if (k['ArrowLeft']) st.p2x = Math.max(W / 2 + 24, st.p2x - 4.5)
          if (k['ArrowRight']) st.p2x = Math.min(W - 24, st.p2x + 4.5)
        } else {
          if (k['a'] || k['ArrowLeft']) st.p1x = Math.max(28, st.p1x - 5.2)
          if (k['d'] || k['ArrowRight']) st.p1x = Math.min(W - 28, st.p1x + 5.2)
        }

        if (st.tick % 24 === 0) {
          if (is2P) {
            st.obstacles.push({ x: 30 + Math.random() * (W / 2 - 60), y: -30, w: 26, h: 38 })
            st.obstacles.push({ x: W / 2 + 30 + Math.random() * (W / 2 - 60), y: -30, w: 26, h: 38 })
          } else {
            st.obstacles.push({ x: 30 + Math.random() * (W - 60), y: -30, w: id === 'bike-racing' ? 20 : 30, h: 40 })
          }
        }

        if (st.tick % 10 === 0) {
          st.score += 5
          onScore?.(st.score)
        }

        for (let i = st.obstacles.length - 1; i >= 0; i--) {
          const o = st.obstacles[i]
          o.y += baseSpeed + Math.min(2.5, st.tick / 500)
          if (Math.abs(o.x - st.p1x) < 22 && Math.abs(o.y - (H - 46)) < 32) {
            st.p1Alive = false
          }
          if (is2P && Math.abs(o.x - st.p2x) < 22 && Math.abs(o.y - (H - 46)) < 32) {
            st.p2Alive = false
          }
          if (o.y > H + 40) st.obstacles.splice(i, 1)
        }

        if (!st.p1Alive || !st.p2Alive) {
          st.ended = true
          playSfx('lose')
          if (is2P) {
            const p1Won = st.p1Alive && !st.p2Alive
            on2PScore?.({ p1: p1Won ? 1 : 0, p2: p1Won ? 0 : 1 })
            onMatchEnd?.({ won: p1Won, score: st.score, winnerLabel: p1Won ? 'Player 1 (Blue) Wins Race!' : 'Player 2 (Red) Wins Race!' })
          } else {
            onMatchEnd?.({ won: st.score >= 150, score: st.score, winnerLabel: `Crashed! Score: ${st.score}` })
          }
        }
      }

      // Draw Road
      ctx.fillStyle = '#070B18'
      ctx.fillRect(0, 0, W, H)

      ctx.strokeStyle = 'rgba(255,255,255,0.18)'
      ctx.setLineDash([18, 16])
      ctx.lineDashOffset = -(st.tick * 6)
      ctx.beginPath()
      ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H)
      ctx.stroke()
      ctx.setLineDash([])

      // Obstacles
      ctx.fillStyle = '#F59E0B'
      st.obstacles.forEach((o) => ctx.fillRect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h))

      // Cars / Bikes
      const carW = id === 'bike-racing' ? 16 : 26
      ctx.fillStyle = '#38BDF8'
      ctx.fillRect(st.p1x - carW / 2, H - 64, carW, 38)
      if (is2P) {
        ctx.fillStyle = '#F43F5E'
        ctx.fillRect(st.p2x - carW / 2, H - 64, carW, 38)
      }

      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [id, is2P, difficulty, paused, on2PScore, onScore, onMatchEnd])

  const nudge = (player, dx) => {
    const st = stRef.current
    if (player === 'p1') st.p1x = Math.max(24, Math.min(is2P ? W / 2 - 24 : W - 24, st.p1x + dx))
    else st.p2x = Math.max(W / 2 + 24, Math.min(W - 24, st.p2x + dx))
  }

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div className="w-full max-w-[460px] aspect-[440/340] rounded-2xl border border-white/15 overflow-hidden">
        <canvas ref={canvasRef} width={W} height={H} className="w-full h-full block" />
      </div>
      <div className="flex items-center justify-center gap-3">
        <button type="button" onClick={() => nudge('p1', -32)} className="px-4 h-9 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 font-mono text-xs">◀ {is2P ? 'P1' : 'Left'}</button>
        <button type="button" onClick={() => nudge('p1', 32)} className="px-4 h-9 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 font-mono text-xs">{is2P ? 'P1' : 'Right'} ▶</button>
        {is2P && (
          <>
            <button type="button" onClick={() => nudge('p2', -32)} className="px-4 h-9 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-300 font-mono text-xs">◀ P2</button>
            <button type="button" onClick={() => nudge('p2', 32)} className="px-4 h-9 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-300 font-mono text-xs">P2 ▶</button>
          </>
        )}
      </div>
    </div>
  )
}

/* =============================================================
 * 2. DRAG RACING (RPM Gear Shift Timing!)
 * =========================================================== */
export function DragRacingGame({ onScore, onMatchEnd }) {
  const [rpm, setRpm] = useState(10)
  const [gear, setGear] = useState(1)
  const [dist, setDist] = useState(0)
  const [msg, setMsg] = useState('Shift gears in the green RPM zone (70–90)!')

  useEffect(() => {
    const t = setInterval(() => {
      setRpm((r) => (r >= 100 ? 15 : r + 4 + gear))
    }, 65)
    return () => clearInterval(t)
  }, [gear])

  const shift = () => {
    const perfect = rpm >= 70 && rpm <= 92
    const gain = perfect ? 250 : 120
    const nd = dist + gain
    setDist(nd)
    onScore?.(nd)
    playSfx(perfect ? 'score' : 'click')
    setMsg(perfect ? `PERFECT SHIFT! Gear ${gear + 1}` : `Early/Late Shift -> Gear ${gear + 1}`)
    setRpm(25)
    if (gear >= 4) {
      onMatchEnd?.({ won: nd >= 800, score: nd, winnerLabel: `Quarter Mile Complete (${nd} pts)!` })
    } else {
      setGear((g) => g + 1)
    }
  }

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto">
      <div className="font-mono text-xs text-sky-300">Gear {gear}/4 · Distance: {dist}m</div>
      <div className="w-full h-8 rounded-full bg-white/10 border border-white/15 relative overflow-hidden">
        <div className="absolute inset-y-0 left-[70%] w-[22%] bg-emerald-500/35 border-x border-emerald-400" />
        <div className="h-full bg-gradient-to-r from-sky-400 to-rose-500 transition-all duration-75" style={{ width: `${rpm}%` }} />
      </div>
      <p className="font-mono text-xs text-amber-300">{msg}</p>
      <button type="button" onClick={shift} className="px-8 h-11 rounded-xl bg-gradient-to-r from-sky-500 to-violet-500 text-white font-display font-bold text-sm">
        SHIFT GEAR ⚡
      </button>
    </div>
  )
}
