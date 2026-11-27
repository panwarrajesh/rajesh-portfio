import React, { useEffect, useRef, useState } from 'react'

export default function CustomCursor() {
  const [enabled, setEnabled] = useState(false)
  const [hovering, setHovering] = useState(false)
  const [visible, setVisible] = useState(false)
  const dotRef = useRef(null)
  const ringRef = useRef(null)
  const pos = useRef({ x: -100, y: -100, rx: -100, ry: -100 })

  useEffect(() => {
    const fine = window.matchMedia?.('(pointer: fine)').matches
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!fine || reduced) return
    setEnabled(true)

    const onMove = (e) => {
      pos.current.x = e.clientX
      pos.current.y = e.clientY
      setVisible(true)
      const target = e.target
      const interactive = target?.closest?.('a, button, input, textarea, [role="button"]')
      setHovering(Boolean(interactive))
    }
    const onLeave = () => setVisible(false)

    window.addEventListener('mousemove', onMove, { passive: true })
    document.addEventListener('mouseleave', onLeave)

    let raf
    const tick = () => {
      const p = pos.current
      p.rx += (p.x - p.rx) * 0.18
      p.ry += (p.y - p.ry) * 0.18
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${p.rx}px, ${p.ry}px, 0) scale(${hovering ? 1.55 : 1})`
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseleave', onLeave)
    }
  }, [hovering])

  if (!enabled || !visible) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-[150] hidden lg:block" aria-hidden="true">
      <div
        ref={ringRef}
        className="fixed -left-4 -top-4 w-8 h-8 rounded-full border border-sky-400/60 bg-sky-400/5 transition-transform duration-150 will-change-transform"
      />
      <div
        ref={dotRef}
        className="fixed -left-1 -top-1 w-2 h-2 rounded-full bg-gradient-to-r from-sky-400 to-violet-400 shadow-[0_0_10px_rgba(56,189,248,0.8)] will-change-transform"
      />
    </div>
  )
}
