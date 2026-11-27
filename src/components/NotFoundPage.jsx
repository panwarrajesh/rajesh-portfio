import React from 'react'
import { ArrowLeft, AlertTriangle } from 'lucide-react'

export default function NotFoundPage({ onGoHome }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[#050814] text-paper-50 bg-grid-pattern bg-grid">
      <div className="max-w-md w-full glass-card p-8 text-center space-y-5 border-sky-400/30">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-sky-500/20 to-violet-500/20 border border-sky-400/40 flex items-center justify-center text-sky-400">
          <AlertTriangle size={26} />
        </div>

        <div>
          <span className="font-mono text-xs uppercase tracking-widest text-sky-400">Error 404</span>
          <h1 className="mt-1 font-display font-bold text-4xl gradient-text">Route Not Found</h1>
          <p className="mt-2 text-sm text-ink-300">
            The page you requested doesn&apos;t exist on Rajesh Panwar&apos;s portfolio.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoHome}
          className="focus-ring inline-flex items-center justify-center gap-2 px-5 h-10 rounded-xl bg-gradient-to-r from-sky-500 to-violet-500 text-white text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          <ArrowLeft size={16} />
          Back to Portfolio
        </button>
      </div>
    </div>
  )
}
