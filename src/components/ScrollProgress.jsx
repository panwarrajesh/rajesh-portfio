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
      <div className="fixed top-0 left-0 right-0 z-[70] h-[2.5px] bg-transparent pointer-events-none">
        <div
          className="h-full pro-gradient-bg transition-[width] duration-75"
          style={{ width: `${progress}%` }}
        />
      </div>

      {showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="focus-ring fixed bottom-3.5 right-16 sm:bottom-5 sm:right-20 z-[54] w-10 h-10 rounded-full border border-paper-200 dark:border-white/15 bg-white/95 dark:bg-[#0B1024]/90 backdrop-blur-md theme-accent-text shadow-lg hover:scale-105 transition-all flex items-center justify-center"
        >
          <ArrowUp size={16} />
        </button>
      )}
    </>
  )
}
