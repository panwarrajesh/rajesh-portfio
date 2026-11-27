import React, { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'

export default function ScrollProgress() {
  const [progress, setProgress] = useState(0)
  const [showTop, setShowTop] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement
      const total = doc.scrollHeight - doc.clientHeight
      const pct = total > 0 ? Math.min(100, Math.round((window.scrollY / total) * 100)) : 0
      setProgress(pct)
      setShowTop(window.scrollY > 360)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      {/* Top Scroll Progress Bar */}
      <div className="fixed top-0 left-0 right-0 z-[70] h-[2.5px] bg-transparent pointer-events-none">
        <div
          className="h-full bg-gradient-to-r from-sky-400 via-violet-500 to-cyan-300 transition-[width] duration-75"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Back to Top Button */}
      {showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="focus-ring fixed bottom-20 right-5 z-[55] w-11 h-11 rounded-full border border-sky-400/40 bg-white/90 dark:bg-[#0B1024]/90 backdrop-blur-md text-sky-500 dark:text-sky-400 shadow-lg hover:scale-105 hover:border-sky-400 transition-all flex items-center justify-center"
        >
          <ArrowUp size={17} />
        </button>
      )}
    </>
  )
}
