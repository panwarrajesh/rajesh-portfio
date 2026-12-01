import React, { useEffect, useState } from 'react'

export default function Preloader() {
  const [phase, setPhase] = useState('loading') // loading | fading | done

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      setPhase('done')
      return
    }
    const t1 = setTimeout(() => setPhase('fading'), 550)
    const t2 = setTimeout(() => setPhase('done'), 900)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [])

  if (phase === 'done') return null

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#050814] transition-opacity duration-300 ${
        phase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="relative flex flex-col items-center gap-4">
        <div className="w-16 h-16 rounded-2xl border border-sky-400/40 bg-gradient-to-br from-sky-500/20 via-violet-500/20 to-cyan-400/20 flex items-center justify-center shadow-[0_0_40px_rgba(56,189,248,0.28)]">
          <span className="font-display font-bold text-2xl gradient-text tracking-tight">RP</span>
        </div>

        <div className="w-44 h-1 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full w-full bg-gradient-to-r from-sky-400 via-violet-400 to-cyan-300 animate-pulse" />
        </div>

        <span className="font-mono text-[11px] tracking-[0.22em] text-sky-300/80 uppercase">
          Rajesh Panwar
        </span>
      </div>
    </div>
  )
}
