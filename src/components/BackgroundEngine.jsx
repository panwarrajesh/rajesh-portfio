import React, { useEffect, useRef } from 'react'

/**
 * Full-viewport Pro Animated Background Engine.
 * Supports 6 real-time animated themes (aurora, particles, starfield, matrix, orbs, mesh),
 * optional uploaded custom wallpaper photo + opacity/vignette, speed, intensity, and cyber grid.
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
  const bgImageOpacity = Math.min(Math.max(Number(ui.bgImageOpacity ?? 35) / 100, 0.05), 0.9)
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
    const c1 = (a) => `rgba(${ac1[0]}, ${ac1[1]}, ${ac1[2]}, ${(a * intensity * (isDark ? 1 : 0.72)).toFixed(3)})`
    const c2 = (a) => `rgba(${ac2[0]}, ${ac2[1]}, ${ac2[2]}, ${(a * intensity * (isDark ? 1 : 0.72)).toFixed(3)})`

    let w = 0
    let h = 0
    const resize = () => {
      w = canvas.width = window.innerWidth || 1280
      h = canvas.height = window.innerHeight || 800
    }
    resize()
    window.addEventListener('resize', resize)

    // Scene state initializers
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
        // Twinkling aurora dust particles floating upward gently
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

          // Gentle cursor magnetism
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
            const dx = p.x - q.x
            const dy = p.y - q.y
            const dist = Math.hypot(dx, dy)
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
            ctx.fillStyle = i % 5 === 0 ? c2(0.7) : c1(0.55)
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
      {/* Optional Custom Background Photo / Wallpaper */}
      {bgImageUrl && (
        <img
          src={bgImageUrl}
          alt=""
          className="absolute inset-0 w-full h-full object-cover transition-opacity duration-500"
          style={{ opacity: bgImageOpacity }}
        />
      )}

      {/* Animated CSS Aurora / Mesh Blobs */}
      {(bgAnimation === 'aurora' || bgAnimation === 'mesh' || bgAnimation === 'orbs') && (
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
          <div
            className="hidden md:block absolute top-1/3 left-1/2 -translate-x-1/2 w-[45vw] h-[30vh] rounded-full blur-[130px] opacity-60"
            style={{
              background: `radial-gradient(circle, rgba(${accentRgb}, ${(Number(auroraAlpha) * 0.55).toFixed(2)}), transparent 70%)`,
            }}
          />
        </>
      )}

      {/* Optional Architectural Cyber Grid */}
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
