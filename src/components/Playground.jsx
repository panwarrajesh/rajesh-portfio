import React, { useEffect, useRef, useState } from 'react'
import { Terminal, Copy, Check, Gamepad2, Globe2, RotateCcw } from 'lucide-react'
import { SectionHeader } from './About.jsx'
import { trackSpotlight } from '../data/portfolioData.js'

const CODE_SNIPPETS = {
  'portfolio.tsx': [
    'const engineer = {',
    "  name: 'Rajesh Panwar',",
    "  degree: 'BCA, Glocal University, 2024',",
    "  stack: ['React.js', 'Node.js', 'Angular', 'Prisma ORM'],",
    "  domains: ['HRMS', 'CRM', 'SFA', 'Marketplaces'],",
    '  cleanArchitecture: true,',
    '}',
  ],
  'server.ts': [
    "import express from 'express'",
    "import { prisma } from './db'",
    '',
    'const app = express()',
    "app.get('/api/projects', async (_req, res) => {",
    '  const items = await prisma.project.findMany()',
    '  res.json({ status: "ok", items })',
    '})',
  ],
  'schema.prisma': [
    'model Project {',
    '  id          Int      @id @default(autoincrement())',
    '  title       String',
    '  category    String',
    '  createdAt   DateTime @default(now())',
    '}',
  ],
}

function buildDynamicSnippets(profile = {}, skills = []) {
  const topStack = (skills || []).slice(0, 5).map((s) => `'${s.name}'`).join(', ') || "'React.js', 'Node.js', 'Angular'"
  return {
    'portfolio.tsx': [
      'const engineer = {',
      `  name: '${profile.name || 'Rajesh Panwar'}',`,
      `  degree: '${profile.education || 'BCA, Glocal University, 2024'}',`,
      `  stack: [${topStack}],`,
      "  domains: ['HRMS', 'CRM', 'SFA', 'Marketplaces'],",
      '  cleanArchitecture: true,',
      '}',
    ],
    'server.ts': CODE_SNIPPETS['server.ts'],
    'schema.prisma': CODE_SNIPPETS['schema.prisma'],
  }
}

const CONSTELLATION_NODES = [
  'React.js', 'Node.js', 'JavaScript', 'Angular', 'Tailwind',
  'Express.js', 'REST APIs', 'MySQL', 'Prisma ORM', 'HTML5',
  'CSS3', 'Git', 'GitHub', 'VS Code', 'Postman',
]

function TechConstellation3D() {
  const canvasRef = useRef(null)
  const rot = useRef({ vx: 0.004, vy: 0.008 })
  const [selectedTech, setSelectedTech] = useState('React.js')

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const W = 420
    const H = 340
    canvas.width = W
    canvas.height = H

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    // Distribute points on Fibonacci sphere
    const N = CONSTELLATION_NODES.length
    const points = CONSTELLATION_NODES.map((label, i) => {
      const y = 1 - (i / (N - 1)) * 2
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y))
      const theta = Math.PI * (3 - Math.sqrt(5)) * i
      return {
        label,
        x: Math.cos(theta) * radiusAtY,
        y,
        z: Math.sin(theta) * radiusAtY,
      }
    })

    let ax = 0.2
    let ay = 0.5
    let raf

    const loop = () => {
      if (!reduced) {
        ax += rot.current.vx
        ay += rot.current.vy
      }
      ctx.clearRect(0, 0, W, H)

      const cx = Math.cos(ax), sx = Math.sin(ax)
      const cy = Math.cos(ay), sy = Math.sin(ay)

      const projected = points.map((p) => {
        const x1 = p.x * cy - p.z * sy
        const z1 = p.x * sy + p.z * cy
        const y2 = p.y * cx - z1 * sx
        const z2 = p.y * sx + z1 * cx
        const scale = 122
        return {
          label: p.label,
          sx: W / 2 + x1 * scale,
          sy: H / 2 + y2 * scale,
          z: z2,
        }
      })

      // Connect nearby nodes
      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const d = Math.hypot(projected[i].sx - projected[j].sx, projected[i].sy - projected[j].sy)
          if (d < 105) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)'
            ctx.lineWidth = 0.8
            ctx.beginPath()
            ctx.moveTo(projected[i].sx, projected[i].sy)
            ctx.lineTo(projected[j].sx, projected[j].sy)
            ctx.stroke()
          }
        }
      }

      projected.sort((a, b) => a.z - b.z)
      projected.forEach((n) => {
        const alpha = 0.35 + ((n.z + 1) / 2) * 0.65
        const active = n.label === selectedTech
        ctx.font = `${active ? '700 12px' : '500 10.5px'} "JetBrains Mono", monospace`
        ctx.textAlign = 'center'
        ctx.fillStyle = active
          ? `rgba(56, 189, 248, ${alpha})`
          : `rgba(226, 232, 240, ${alpha})`
        ctx.fillText(n.label, n.sx, n.sy)
      })

      if (!reduced) raf = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [selectedTech])

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    rot.current.vy = ((e.clientX - r.left) / r.width - 0.5) * 0.035
    rot.current.vx = ((e.clientY - r.top) / r.height - 0.5) * 0.035
  }

  return (
    <div
      onMouseMove={(e) => { onMove(e); trackSpotlight(e) }}
      onMouseLeave={() => { rot.current = { vx: 0.004, vy: 0.008 } }}
      className="glass-card glass-card-hover spotlight-card p-5 flex flex-col justify-between"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-mono text-xs text-sky-400">
          <Globe2 size={14} />
          <span>3D Tech Constellation</span>
        </div>
        <span className="font-mono text-[10px] text-ink-400">Move pointer to spin</span>
      </div>

      <canvas ref={canvasRef} className="w-full max-w-[420px] mx-auto block" aria-label="Interactive 3D technology constellation" />

      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-paper-200/70 dark:border-white/10">
        {CONSTELLATION_NODES.slice(0, 6).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setSelectedTech(t)}
            className={`px-2 py-0.5 rounded font-mono text-[10px] transition-colors ${
              selectedTech === t
                ? 'bg-sky-500 text-white font-semibold'
                : 'bg-paper-100 dark:bg-white/5 text-ink-500 dark:text-ink-300'
            }`}
          >
            {t}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function Playground({ profile = {}, skills = [], onOpenGames, onOpenGoogleHub }) {
  const [file, setFile] = useState('portfolio.tsx')
  const [visibleCount, setVisibleCount] = useState(0)
  const [copied, setCopied] = useState(false)

  const snippets = buildDynamicSnippets(profile, skills)
  const lines = snippets[file] || CODE_SNIPPETS[file]

  useEffect(() => {
    setVisibleCount(0)
  }, [file])

  useEffect(() => {
    if (visibleCount >= lines.length) return
    const t = setTimeout(() => setVisibleCount((v) => v + 1), 140)
    return () => clearTimeout(t)
  }, [visibleCount, lines.length])

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {}
  }

  return (
    <section
      id="playground"
      className="py-12 sm:py-16 border-t border-paper-200/60 dark:border-white/10 bg-paper-100/40 dark:bg-white/[0.015]"
    >
      <div className="dev-container space-y-8">
        <SectionHeader
          index="06"
          title="Interactive Playground"
          subtitle="Live 3D technology constellation, typing code workspace, and RAJESH ARCADE with 50 playable games."
          action={
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={onOpenGoogleHub}
                className="focus-ring inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-xs font-mono font-semibold hover:bg-emerald-500/25 transition-colors"
              >
                <Globe2 size={14} />
                <span>Google API Hub</span>
              </button>
              <button
                type="button"
                onClick={onOpenGames}
                className="focus-ring inline-flex items-center gap-2 px-4 h-9 rounded-xl bg-gradient-to-r from-sky-500 to-violet-500 text-white text-xs font-semibold shadow-[0_0_20px_rgba(56,189,248,0.28)]"
              >
                <Gamepad2 size={14} />
                <span>🎮 PLAY GAMES (50 Games)</span>
              </button>
            </div>
          }
        />

        <div className="grid lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 min-w-0">
            <TechConstellation3D />
          </div>

          <div
            onMouseMove={trackSpotlight}
            className="lg:col-span-7 min-w-0 glass-card glass-card-hover spotlight-card overflow-hidden flex flex-col justify-between"
          >
            {/* Editor Header */}
            <div className="px-4 py-2.5 border-b border-paper-200/70 dark:border-white/10 bg-paper-100/80 dark:bg-white/[0.03] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {Object.keys(CODE_SNIPPETS).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFile(f)}
                    className={`px-2.5 py-1 rounded-md font-mono text-[11px] transition-colors ${
                      file === f
                        ? 'bg-sky-500/20 text-sky-500 dark:text-sky-300 border border-sky-400/40'
                        : 'text-ink-500 dark:text-ink-400 hover:text-ink-900 dark:hover:text-paper-50'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setVisibleCount(0)}
                  aria-label="Replay typing"
                  className="focus-ring p-1.5 rounded text-ink-400 hover:text-sky-400"
                >
                  <RotateCcw size={13} />
                </button>
                <button
                  type="button"
                  onClick={copyCode}
                  className="focus-ring inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono text-ink-500 dark:text-ink-300 hover:text-sky-400"
                >
                  {copied ? <Check size={12} className="text-sky-400" /> : <Copy size={12} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {/* Live Typing Code Area */}
            <div className="p-5 font-mono text-xs sm:text-[13px] leading-relaxed flex-1 bg-[#060916]/90 text-slate-200 overflow-x-auto min-h-[240px]">
              {lines.slice(0, visibleCount).map((line, i) => (
                <div key={i} className="flex whitespace-pre">
                  <span className="w-7 pr-4 text-right text-slate-600 select-none">{i + 1}</span>
                  <span className={line.includes("'") ? 'text-cyan-300' : 'text-violet-300'}>
                    {line}
                  </span>
                </div>
              ))}
              <div className="flex mt-1">
                <span className="w-7 pr-4 text-right text-slate-600 select-none">&nbsp;</span>
                <span className="inline-block w-2 h-4 bg-sky-400 animate-blink" />
              </div>
            </div>

            {/* Footer */}
            <div className="px-4 py-2 border-t border-paper-200/70 dark:border-white/10 bg-paper-100/70 dark:bg-white/[0.02] flex items-center justify-between font-mono text-[10.5px] text-ink-400">
              <span className="inline-flex items-center gap-1.5">
                <Terminal size={12} className="text-sky-400" />
                Live Developer Workspace
              </span>
              <span>TypeScript · Vite · React 18</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
