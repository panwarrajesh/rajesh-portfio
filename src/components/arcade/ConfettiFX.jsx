import React, { useEffect, useRef } from 'react'

export default function ConfettiFX({ active }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!active) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let w = (canvas.width = window.innerWidth)
    let h = (canvas.height = window.innerHeight)

    const colors = ['#38BDF8', '#A78BFA', '#2DD4BF', '#F59E0B', '#F43F5E', '#34D399']
    const pieces = Array.from({ length: 110 }, () => ({
      x: Math.random() * w,
      y: -20 - Math.random() * h * 0.4,
      vx: (Math.random() - 0.5) * 4.5,
      vy: 2.8 + Math.random() * 4.2,
      size: 5 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.18,
      color: colors[Math.floor(Math.random() * colors.length)],
    }))

    let raf
    const tick = () => {
      ctx.clearRect(0, 0, w, h)
      pieces.forEach((p) => {
        p.x += p.vx
        p.y += p.vy
        p.rot += p.vr
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rot)
        ctx.fillStyle = p.color
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6)
        ctx.restore()
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    const stopTimer = setTimeout(() => cancelAnimationFrame(raf), 3500)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(stopTimer)
    }
  }, [active])

  if (!active) return null
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[190] w-full h-full"
    />
  )
}
