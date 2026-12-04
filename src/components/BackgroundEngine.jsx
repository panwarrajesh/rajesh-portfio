import React, { useEffect, useRef } from 'react'

/**
 * Full-viewport Pro Animated Background Engine.
 * Supports 12 real-time 60FPS animated scenes (aurora, particles, starfield, matrix, orbs, mesh,
 * cybergrid, fireflies, rain, dna, snow, constellation) + Wallpaper Library / Custom Upload + Blur.
 */
export default function BackgroundEngine({ theme = 'dark', ui = {} }) {
  const canvasRef = useRef(null)
  const pointerRef = useRef({ x: -9999, y: -9999 })

  const bgAnimation = ui.bgAnimation || 'aurora'
  const speed = Number(ui.bgSpeed ?? 1)
  const intensity = Math.min(Math.max(Number(ui.bgIntensity ?? 78) / 100, 0.15), 1)
  const showGrid = ui.bgGrid !== false
  const accentRgb = ui.accentRgb || '56 189 248'
  const accent2Rgb = ui.accent2Rgb || '139 92 246'
  const bgImageUrl = ui.bgImageUrl || ''
  const bgImageOpacity = Math.min(Math.max(Number(ui.bgImageOpacity ?? 45) / 100, 0.05), 0.95)
  const bgImageBlur = Math.min(Math.max(Number(ui.bgImageBlur ?? 0), 0), 20)
  const isDark = theme === 'dark'

  useEffect(() => {
    const onMove = (e) => {
      pointerRef.current.x = e.clientX
      pointerRef.current.y = e.clientY
    }
    const onLeave = () => {
      pointerRef.current.x = -9999
      pointerRef.current.y = -9999
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || speed === 0
    const mul = reduced ? 0 : speed

    const ac1 = accentRgb.split(/\s+/).map((n) => Number(n) || 0)
    const ac2 = accent2Rgb.split(/\s+/).map((n) => Number(n) || 0)
    const c1 = (a) => `rgba(${ac1[0]}, ${ac1[1]}, ${ac1[2]}, ${(a * intensity * (isDark ? 1 : 0.76)).toFixed(3)})`
    const c2 = (a) => `rgba(${ac2[0]}, ${ac2[1]}, ${ac2[2]}, ${(a * intensity * (isDark ? 1 : 0.76)).toFixed(3)})`

    let w = 0
    let h = 0
    const resize = () => {
      w = canvas.width = window.innerWidth || 1280
      h = canvas.height = window.innerHeight || 800
    }
    resize()
    window.addEventListener('resize', resize)

    const nodeCount = Math.min(72, Math.max(36, Math.round((window.innerWidth || 1200) / 22)))
    const nodes = Array.from({ length: nodeCount }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.75,
      vy: (Math.random() - 0.5) * 0.75,
      r: 1.5 + (i % 3) * 0.75,
      alt: i % 2 === 0,
    }))

    const stars = Array.from({ length: 150 }, () => ({
      x: (Math.random() - 0.5) * 2,
      y: (Math.random() - 0.5) * 2,
      z: Math.random(),
      alt: Math.random() > 0.5,
    }))

    const orbs = Array.from({ length: 10 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      r: 90 + (i % 4) * 55,
      alt: i % 2 === 0,
    }))

    const fireflies = Array.from({ length: 48 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      phase: Math.random() * Math.PI * 2,
      vx: (Math.random() - 0.5) * 0.55,
      vy: (Math.random() - 0.5) * 0.55,
      r: 2 + (i % 4),
      alt: i % 2 === 0,
    }))

    const rainDrops = Array.from({ length: 90 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      len: 14 + (i % 5) * 7,
      vy: 6.5 + (i % 4) * 2.2,
      alt: i % 3 === 0,
    }))

    const flakes = Array.from({ length: 85 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.4 + (i % 4) * 1.1,
      vy: 0.7 + (i % 3) * 0.5,
      drift: Math.random() * Math.PI * 2,
      alt: i % 2 === 0,
    }))

    const meteors = Array.from({ length: 4 }, () => ({
      x: Math.random() * w,
      y: Math.random() * (h * 0.4),
      vx: 7 + Math.random() * 4,
      vy: 3.5 + Math.random() * 2,
      life: Math.random() * 140,
    }))

    const colW = 22
    const colCount = Math.max(24, Math.ceil(w / colW))
    const drops = Array.from({ length: colCount }, () => Math.random() * -50)
    const matrixChars = '01<>/{}[]RP★AI+-=*'

    let t = 0
    let raf = 0

    const draw = () => {
      t += 0.015 * mul
      ctx.clearRect(0, 0, w, h)

      if (bgAnimation === 'aurora') {
        for (let i = 0; i < nodes.length; i++) {
          const p = nodes[i]
          p.x += p.vx * 0.4 * mul
          p.y -= (0.28 + (i % 3) * 0.14) * mul
          if (p.y < -10) {
            p.y = h + 10
            p.x = Math.random() * w
          }
          if (p.x < 0) p.x = w
          if (p.x > w) p.x = 0
          const pulse = 0.35 + Math.abs(Math.sin(t * 2 + i)) * 0.55
          ctx.fillStyle = p.alt ? c1(pulse) : c2(pulse)
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
          ctx.fill()
        }
      } else if (bgAnimation === 'particles') {
        const ptr = pointerRef.current
        for (let i = 0; i < nodes.length; i++) {
          const p = nodes[i]
          p.x += p.vx * mul
          p.y += p.vy * mul
          if (p.x < 0 || p.x > w) p.vx *= -1
          if (p.y < 0 || p.y > h) p.vy *= -1

          const dxm = ptr.x - p.x
          const dym = ptr.y - p.y
          const dm = Math.hypot(dxm, dym)
          if (dm > 10 && dm < 170) {
            p.x += (dxm / dm) * 0.45 * mul
            p.y += (dym / dm) * 0.45 * mul
          }

          ctx.fillStyle = p.alt ? c1(0.75) : c2(0.75)
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
          ctx.fill()

          for (let j = i + 1; j < nodes.length; j++) {
            const q = nodes[j]
            const dist = Math.hypot(p.x - q.x, p.y - q.y)
            if (dist < 135) {
              ctx.strokeStyle = p.alt ? c1((1 - dist / 135) * 0.32) : c2((1 - dist / 135) * 0.28)
              ctx.lineWidth = 1
              ctx.beginPath()
              ctx.moveTo(p.x, p.y)
              ctx.lineTo(q.x, q.y)
              ctx.stroke()
            }
          }
        }
      } else if (bgAnimation === 'starfield') {
        const cx = w / 2
        const cy = h / 2
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i]
          const prevZ = s.z
          s.z -= 0.0045 * (mul || 0)
          if (s.z <= 0.02) {
            s.x = (Math.random() - 0.5) * 2
            s.y = (Math.random() - 0.5) * 2
            s.z = 1
          }
          const sx = cx + (s.x / s.z) * (w * 0.42)
          const sy = cy + (s.y / s.z) * (h * 0.42)
          const px = cx + (s.x / Math.min(1, prevZ + 0.03)) * (w * 0.42)
          const py = cy + (s.y / Math.min(1, prevZ + 0.03)) * (h * 0.42)
          const alpha = Math.min(0.95, (1 - s.z) * 0.95)
          ctx.strokeStyle = s.alt ? c1(alpha) : c2(alpha)
          ctx.lineWidth = Math.max(1, (1 - s.z) * 2.5)
          ctx.beginPath()
          ctx.moveTo(px, py)
          ctx.lineTo(sx, sy)
          ctx.stroke()
        }
      } else if (bgAnimation === 'matrix') {
        ctx.font = '13px ui-monospace, SFMono-Regular, Menlo, monospace'
        for (let i = 0; i < drops.length; i++) {
          const x = i * colW
          const y = drops[i] * 18
          if (y > 0 && y < h + 20) {
            const ch = matrixChars[(Math.floor(Math.abs(drops[i]) + i) % matrixChars.length)]
            ctx.fillStyle = i % 5 === 0 ? c2(0.72) : c1(0.58)
            ctx.fillText(ch, x, y)
            ctx.fillStyle = c1(0.18)
            ctx.fillText(matrixChars[(i * 3) % matrixChars.length], x, y - 18)
          }
          drops[i] += 0.34 * mul
          if (drops[i] * 18 > h + 40 && Math.random() > 0.95) {
            drops[i] = -Math.random() * 16
          }
        }
      } else if (bgAnimation === 'orbs') {
        for (let i = 0; i < orbs.length; i++) {
          const o = orbs[i]
          o.x += o.vx * mul
          o.y += o.vy * mul
          if (o.x < -o.r) o.x = w + o.r
          if (o.x > w + o.r) o.x = -o.r
          if (o.y < -o.r) o.y = h + o.r
          if (o.y > h + o.r) o.y = -o.r
          const grad = ctx.createRadialGradient(o.x, o.y, 4, o.x, o.y, o.r)
          grad.addColorStop(0, o.alt ? c1(0.32) : c2(0.32))
          grad.addColorStop(1, 'rgba(0,0,0,0)')
          ctx.fillStyle = grad
          ctx.beginPath()
          ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2)
          ctx.fill()
        }
      } else if (bgAnimation === 'cybergrid') {
        const horizon = h * 0.44
        const sunGrad = ctx.createRadialGradient(w / 2, horizon, 10, w / 2, horizon, 140)
        sunGrad.addColorStop(0, c2(0.42))
        sunGrad.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = sunGrad
        ctx.beginPath()
        ctx.arc(w / 2, horizon, 140, Math.PI, 0)
        ctx.fill()

        ctx.strokeStyle = c1(0.28)
        ctx.lineWidth = 1.2
        const vpX = w / 2
        for (let i = -14; i <= 14; i++) {
          ctx.beginPath()
          ctx.moveTo(vpX + i * 24, horizon)
          ctx.lineTo(vpX + i * 190, h)
          ctx.stroke()
        }
        const scrollOffset = (t * 2.4) % 1
        for (let row = 0; row < 16; row++) {
          const p = (row + scrollOffset) / 16
          const y = horizon + Math.pow(p, 2.2) * (h - horizon)
          ctx.strokeStyle = row % 2 === 0 ? c1(0.15 + p * 0.3) : c2(0.12 + p * 0.25)
          ctx.beginPath()
          ctx.moveTo(0, y)
          ctx.lineTo(w, y)
          ctx.stroke()
        }
      } else if (bgAnimation === 'fireflies') {
        for (let i = 0; i < fireflies.length; i++) {
          const f = fireflies[i]
          f.phase += 0.04 * mul
          f.x += (f.vx + Math.sin(f.phase) * 0.35) * mul
          f.y += (f.vy + Math.cos(f.phase * 0.8) * 0.35) * mul
          if (f.x < 0) f.x = w
          if (f.x > w) f.x = 0
          if (f.y < 0) f.y = h
          if (f.y > h) f.y = 0
          const glow = 0.28 + Math.abs(Math.sin(f.phase)) * 0.65
          const g = ctx.createRadialGradient(f.x, f.y, 0.5, f.x, f.y, f.r * 5)
          g.addColorStop(0, f.alt ? c1(glow) : c2(glow))
          g.addColorStop(1, 'rgba(0,0,0,0)')
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.arc(f.x, f.y, f.r * 5, 0, Math.PI * 2)
          ctx.fill()
        }
      } else if (bgAnimation === 'rain') {
        for (let i = 0; i < rainDrops.length; i++) {
          const d = rainDrops[i]
          d.y += d.vy * mul
          d.x -= 0.7 * mul
          if (d.y > h + 20) {
            d.y = -20
            d.x = Math.random() * w
          }
          if (d.x < 0) d.x = w
          ctx.strokeStyle = d.alt ? c2(0.45) : c1(0.48)
          ctx.lineWidth = 1.3
          ctx.beginPath()
          ctx.moveTo(d.x, d.y)
          ctx.lineTo(d.x + 2, d.y - d.len)
          ctx.stroke()
        }
      } else if (bgAnimation === 'dna') {
        const ptrY = pointerRef.current.y > 0 ? (pointerRef.current.y - h / 2) * 0.15 : 0
        for (let strand = 0; strand < 2; strand++) {
          ctx.strokeStyle = strand === 0 ? c1(0.45) : c2(0.42)
          ctx.lineWidth = 2
          ctx.beginPath()
          for (let x = 0; x <= w; x += 24) {
            const y = h * 0.5 + ptrY + Math.sin(x * 0.008 + t * 1.8 + strand * Math.PI) * 95
            if (x === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
          ctx.stroke()
          for (let x = 24; x < w; x += 48) {
            const y = h * 0.5 + ptrY + Math.sin(x * 0.008 + t * 1.8 + strand * Math.PI) * 95
            ctx.fillStyle = strand === 0 ? c1(0.78) : c2(0.78)
            ctx.beginPath()
            ctx.arc(x, y, 3.2, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      } else if (bgAnimation === 'snow') {
        for (let i = 0; i < flakes.length; i++) {
          const s = flakes[i]
          s.drift += 0.025 * mul
          s.y += s.vy * mul
          s.x += Math.sin(s.drift) * 0.5 * mul
          if (s.y > h + 10) {
            s.y = -10
            s.x = Math.random() * w
          }
          ctx.fillStyle = s.alt ? c1(0.55) : c2(0.45)
          ctx.beginPath()
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
          ctx.fill()
        }
      } else if (bgAnimation === 'constellation') {
        for (let i = 0; i < nodes.length; i++) {
          const p = nodes[i]
          const tw = 0.25 + Math.abs(Math.sin(t * 2.2 + i)) * 0.6
          ctx.fillStyle = p.alt ? c1(tw) : c2(tw)
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
          ctx.fill()
        }
        for (let m = 0; m < meteors.length; m++) {
          const mt = meteors[m]
          mt.x += mt.vx * mul
          mt.y += mt.vy * mul
          mt.life -= 1 * mul
          if (mt.life <= 0 || mt.x > w + 80 || mt.y > h + 80) {
            mt.x = Math.random() * (w * 0.65)
            mt.y = Math.random() * (h * 0.3)
            mt.life = 80 + Math.random() * 90
          }
          ctx.strokeStyle = c1(0.75)
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(mt.x, mt.y)
          ctx.lineTo(mt.x - mt.vx * 5, mt.y - mt.vy * 5)
          ctx.stroke()
        }
      }

      if (!reduced && bgAnimation !== 'mesh') {
        raf = requestAnimationFrame(draw)
      }
    }

    draw()
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [bgAnimation, speed, intensity, accentRgb, accent2Rgb, isDark])

  const auroraAlpha = (intensity * (isDark ? 0.36 : 0.28)).toFixed(2)
  const animDuration = speed > 0 ? `${Math.round(18 / Math.max(speed, 0.3))}s` : '0s'

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
    >
      {/* Wallpaper Library / Custom Uploaded Wallpaper */}
      {bgImageUrl && (
        <img
          src={bgImageUrl}
          alt=""
          className="absolute inset-0 w-full h-full object-cover transition-all duration-500"
          style={{
            opacity: bgImageOpacity,
            filter: bgImageBlur > 0 ? `blur(${bgImageBlur}px)` : undefined,
          }}
        />
      )}

      {/* Animated CSS Aurora / Mesh Blobs */}
      {(bgAnimation === 'aurora' || bgAnimation === 'mesh' || bgAnimation === 'orbs' || bgAnimation === 'fireflies') && (
        <>
          <div
            className="absolute -top-32 -left-24 w-[62vw] max-w-[780px] h-[52vh] rounded-full blur-[120px] pro-aurora-a"
            style={{
              background: `radial-gradient(circle, rgba(${accentRgb}, ${auroraAlpha}), transparent 68%)`,
              animationDuration: animDuration,
            }}
          />
          <div
            className="absolute -bottom-36 -right-24 w-[58vw] max-w-[760px] h-[55vh] rounded-full blur-[130px] pro-aurora-b"
            style={{
              background: `radial-gradient(circle, rgba(${accent2Rgb}, ${auroraAlpha}), transparent 68%)`,
              animationDuration: animDuration,
            }}
          />
        </>
      )}

      {/* Architectural Cyber Grid */}
      {showGrid && (
        <div
          className="absolute inset-0"
          style={{
            opacity: isDark ? 0.09 * intensity : 0.08 * intensity,
            backgroundImage: `linear-gradient(to right, rgba(${accentRgb}, 0.55) 1px, transparent 1px), linear-gradient(to bottom, rgba(${accentRgb}, 0.55) 1px, transparent 1px)`,
            backgroundSize: '46px 46px',
            maskImage: 'radial-gradient(ellipse at 50% 35%, black 35%, transparent 90%)',
            WebkitMaskImage: 'radial-gradient(ellipse at 50% 35%, black 35%, transparent 90%)',
          }}
        />
      )}

      {/* Real-time 60fps Canvas Animation Engine */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  )
}
