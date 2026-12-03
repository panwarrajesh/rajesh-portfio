import React, { useEffect, useState, useRef } from 'react'
import { Palette, X, Check, SlidersHorizontal, Sparkles, Pencil, Eye, RotateCcw } from 'lucide-react'
import { DEFAULT_PORTFOLIO_DATA, FONT_PRESETS, UI_PRESETS } from '../data/portfolioData.js'

const BG_PRESETS_DARK = [
  { name: 'Abyss Navy', rgb: '5 8 20' },
  { name: 'Midnight Blue', rgb: '8 12 28' },
  { name: 'Obsidian', rgb: '12 12 16' },
  { name: 'Emerald Void', rgb: '4 16 14' },
  { name: 'Deep Plum', rgb: '16 9 26' },
]

const BG_PRESETS_LIGHT = [
  { name: 'Clean Slate', rgb: '248 250 252' },
  { name: 'Cool Ice', rgb: '244 247 252' },
  { name: 'Warm Ivory', rgb: '250 246 240' },
  { name: 'Soft Cream', rgb: '252 248 236' },
  { name: 'Pale Mint', rgb: '243 250 247' },
]

function hexToRgbString(hex) {
  const clean = hex.replace('#', '')
  const r = parseInt(clean.substring(0, 2), 16)
  const g = parseInt(clean.substring(2, 4), 16)
  const b = parseInt(clean.substring(4, 6), 16)
  return `${r} ${g} ${b}`
}

export default function ThemeEngine({
  theme,
  ui = DEFAULT_PORTFOLIO_DATA.ui,
  onUpdateUi,
  editMode = false,
  onToggleEditMode,
  onOpenStudio,
}) {
  const [open, setOpen] = useState(false)
  const panelRef = useRef(null)

  const currentUi = { ...DEFAULT_PORTFOLIO_DATA.ui, ...(ui || {}) }
  const currentBg = theme === 'dark' ? currentUi.bgDark : currentUi.bgLight
  const bgPresets = theme === 'dark' ? BG_PRESETS_DARK : BG_PRESETS_LIGHT

  const patchUi = (partial) => {
    const next = { ...currentUi, ...partial }
    onUpdateUi?.(next)
  }

  // Apply all CSS variables & document flags reactively
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--accent-rgb', currentUi.accentRgb || '56 189 248')
    root.style.setProperty('--accent2-rgb', currentUi.accent2Rgb || '139 92 246')
    root.style.setProperty('--card-radius', `${Number(currentUi.cardRadius || 18)}px`)
    root.style.setProperty('--bg-rgb', theme === 'dark' ? currentUi.bgDark : currentUi.bgLight)
    const preset = FONT_PRESETS.find((f) => f.name === currentUi.font) || FONT_PRESETS[0]
    root.style.setProperty('--font-display', preset.display)
    root.style.setProperty('--font-body', preset.body)
    root.dataset.cardStyle = currentUi.cardStyle || 'glass'
    root.dataset.spotlight = currentUi.spotlight === false ? 'off' : 'on'
  }, [
    currentUi.accentRgb,
    currentUi.accent2Rgb,
    currentUi.cardRadius,
    currentUi.bgDark,
    currentUi.bgLight,
    currentUi.font,
    currentUi.cardStyle,
    currentUi.spotlight,
    theme,
  ])

  useEffect(() => {
    function onClickOutside(e) {
      if (open && panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [open])

  return (
    <div className="fixed bottom-16 right-3 sm:bottom-20 sm:right-5 z-[55] flex flex-col items-end" ref={panelRef}>
      {open && (
        <div className="mb-3 w-80 max-h-[78vh] overflow-y-auto rounded-2xl border border-paper-200 dark:border-white/15 bg-white/95 dark:bg-[#0B1024]/95 backdrop-blur-2xl shadow-2xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-paper-200/70 dark:border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg pro-gradient-bg text-white flex items-center justify-center shadow">
                <Sparkles size={14} />
              </span>
              <div>
                <div className="font-display font-bold text-sm text-ink-900 dark:text-paper-50">
                  Pro UI Engine
                </div>
                <div className="font-mono text-[9.5px] text-ink-400">Live Design &amp; Edit Controls</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close UI Engine"
              className="focus-ring w-7 h-7 rounded-lg flex items-center justify-center text-ink-400 hover:text-ink-900 dark:hover:text-paper-50"
            >
              <X size={15} />
            </button>
          </div>

          {/* Quick Full Edit Shortcuts */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onToggleEditMode?.()}
              className={`focus-ring inline-flex items-center justify-center gap-1.5 h-8 rounded-xl font-mono text-[11px] font-semibold border transition-all ${
                editMode
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-500 dark:text-emerald-300'
                  : 'border-sky-400/40 bg-sky-500/10 text-sky-600 dark:text-sky-300'
              }`}
            >
              {editMode ? <Eye size={12} /> : <Pencil size={12} />}
              <span>{editMode ? 'Edit Mode ON' : 'Inline Edit'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setOpen(false)
                onOpenStudio?.()
              }}
              className="focus-ring inline-flex items-center justify-center gap-1.5 h-8 rounded-xl pro-gradient-bg text-white font-mono text-[11px] font-semibold shadow-sm"
            >
              <SlidersHorizontal size={12} />
              <span>Full Studio</span>
            </button>
          </div>

          {/* Pro Theme Presets */}
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-400 mb-2">
              Pro Theme Presets
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {UI_PRESETS.map((p) => {
                const active = currentUi.preset === p.name
                return (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() =>
                      patchUi({
                        preset: p.name,
                        accentRgb: p.accentRgb,
                        accent2Rgb: p.accent2Rgb,
                        bgDark: p.bgDark,
                        bgLight: p.bgLight,
                      })
                    }
                    className={`focus-ring flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-left font-mono text-[10.5px] transition-all ${
                      active
                        ? 'border-sky-400 bg-sky-500/15 text-ink-900 dark:text-white font-semibold'
                        : 'border-paper-200 dark:border-white/10 text-ink-600 dark:text-ink-300 hover:border-sky-400/40'
                    }`}
                  >
                    <span className={`w-4 h-4 rounded-full bg-gradient-to-br ${p.swatch} shrink-0`} />
                    <span className="truncate">{p.name}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Dual Gradient Accent Pickers */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-400 mb-1.5">Primary Glow</p>
              <label className="flex items-center gap-2 px-2.5 h-8 rounded-lg border border-paper-200 dark:border-white/15 cursor-pointer font-mono text-[10.5px]">
                <span className="w-4 h-4 rounded-full border border-white/30" style={{ backgroundColor: `rgb(${currentUi.accentRgb})` }} />
                <span className="text-ink-600 dark:text-ink-200">Pick Color</span>
                <input
                  type="color"
                  className="sr-only"
                  onChange={(e) => patchUi({ preset: 'Custom', accentRgb: hexToRgbString(e.target.value) })}
                />
              </label>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-400 mb-1.5">Secondary Glow</p>
              <label className="flex items-center gap-2 px-2.5 h-8 rounded-lg border border-paper-200 dark:border-white/15 cursor-pointer font-mono text-[10.5px]">
                <span className="w-4 h-4 rounded-full border border-white/30" style={{ backgroundColor: `rgb(${currentUi.accent2Rgb})` }} />
                <span className="text-ink-600 dark:text-ink-200">Pick Color</span>
                <input
                  type="color"
                  className="sr-only"
                  onChange={(e) => patchUi({ preset: 'Custom', accent2Rgb: hexToRgbString(e.target.value) })}
                />
              </label>
            </div>
          </div>

          {/* Card Surface & Corner Roundness */}
          <div className="space-y-2.5">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-400 mb-1.5">Card Surface</p>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'glass', label: 'Glass' },
                  { id: 'frosted', label: 'Frosted' },
                  { id: 'solid', label: 'Crisp' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => patchUi({ cardStyle: s.id })}
                    className={`h-7 rounded-lg font-mono text-[10.5px] border transition-colors ${
                      currentUi.cardStyle === s.id
                        ? 'border-sky-400 bg-sky-500/15 text-sky-500 dark:text-sky-300 font-semibold'
                        : 'border-paper-200 dark:border-white/10 text-ink-500 dark:text-ink-300'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between font-mono text-[10px] text-ink-400 mb-1">
                <span>CORNER RADIUS</span>
                <span className="text-sky-400">{currentUi.cardRadius || 18}px</span>
              </div>
              <input
                type="range"
                min={6}
                max={28}
                value={Number(currentUi.cardRadius || 18)}
                onChange={(e) => patchUi({ cardRadius: Number(e.target.value) })}
                className="w-full accent-sky-400 cursor-pointer"
              />
            </div>
          </div>

          {/* Background Palette */}
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-400 mb-1.5">
              Background ({theme} mode)
            </p>
            <div className="flex flex-wrap gap-2">
              {bgPresets.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  title={c.name}
                  onClick={() => patchUi(theme === 'dark' ? { bgDark: c.rgb } : { bgLight: c.rgb })}
                  className="focus-ring w-7 h-7 rounded-full border border-ink-200 dark:border-white/20 flex items-center justify-center transition-transform hover:scale-110"
                  style={{ backgroundColor: `rgb(${c.rgb})` }}
                >
                  {currentBg === c.rgb && (
                    <Check size={12} className={theme === 'dark' ? 'text-white' : 'text-ink-900'} />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Typography */}
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-400 mb-1.5">Font Pairing</p>
            <div className="grid grid-cols-2 gap-1.5">
              {FONT_PRESETS.map((f) => (
                <button
                  key={f.name}
                  type="button"
                  onClick={() => patchUi({ font: f.name })}
                  className={`focus-ring text-left px-2.5 py-1.5 rounded-lg text-[11px] flex items-center justify-between border transition-colors ${
                    currentUi.font === f.name
                      ? 'border-sky-400 bg-sky-500/15 text-sky-600 dark:text-sky-300 font-semibold'
                      : 'border-paper-200 dark:border-white/10 text-ink-600 dark:text-ink-300'
                  }`}
                  style={{ fontFamily: f.display }}
                >
                  <span className="truncate">{f.name}</span>
                  {currentUi.font === f.name && <Check size={12} className="shrink-0" />}
                </button>
              ))}
            </div>
          </div>

          {/* Effects & Reset */}
          <div className="pt-2 border-t border-paper-200/70 dark:border-white/10 flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-ink-600 dark:text-ink-300 cursor-pointer">
              <input
                type="checkbox"
                checked={currentUi.spotlight !== false}
                onChange={(e) => patchUi({ spotlight: e.target.checked })}
                className="accent-sky-400"
              />
              <span>Pointer Glow</span>
            </label>
            <button
              type="button"
              onClick={() => onUpdateUi?.(DEFAULT_PORTFOLIO_DATA.ui)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-paper-200 dark:border-white/15 font-mono text-[10px] text-ink-500 hover:text-sky-400"
            >
              <RotateCcw size={10} /> Reset UI
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open Pro UI Engine"
        title="Pro UI Engine & Theme Studio"
        className="focus-ring w-11 h-11 rounded-full pro-gradient-bg text-white shadow-[0_8px_24px_rgba(var(--accent-rgb),0.4)] flex items-center justify-center hover:scale-105 transition-transform"
      >
        <Palette size={18} />
      </button>
    </div>
  )
}
