import React, { useEffect, useState, useRef } from 'react'
import {
  Palette,
  X,
  Check,
  SlidersHorizontal,
  Sparkles,
  Pencil,
  Eye,
  RotateCcw,
  Upload,
  Trash2,
  Wand2,
  Sun,
  Moon,
  Maximize2,
  Minimize2,
  Layout,
  Bot,
  PanelLeft,
  PanelTop,
  SidebarClose,
  Dices,
  Image as ImageIcon,
  BookmarkPlus,
  Search,
  ChevronUp,
  ChevronDown,
} from 'lucide-react'
import {
  BG_ANIMATIONS,
  DEFAULT_PORTFOLIO_DATA,
  FONT_PRESETS,
  UI_CATEGORIES,
  UI_PRESETS,
  WALLPAPER_LIBRARY,
  resizeImageFileToDataUrl,
} from '../data/portfolioData.js'
import { PORTFOLIO_COMMAND_EVENT } from '../utils/aiPortfolioController.js'

const CUSTOM_SAVED_KEY = 'rajesh-ui-engine-custom-looks-v1'

const BG_PRESETS_DARK = [
  { name: 'Abyss Navy', rgb: '5 8 20' },
  { name: 'Midnight Blue', rgb: '8 12 28' },
  { name: 'Obsidian', rgb: '12 12 16' },
  { name: 'Emerald Void', rgb: '4 16 14' },
  { name: 'Deep Plum', rgb: '16 9 26' },
  { name: 'Cyber Wine', rgb: '22 7 18' },
]

const BG_PRESETS_LIGHT = [
  { name: 'Azure Pearl', rgb: '241 245 253' },
  { name: 'Fresh Mint', rgb: '240 250 246' },
  { name: 'Champagne Ivory', rgb: '253 248 242' },
  { name: 'Studio White', rgb: '245 247 251' },
  { name: 'Rose Silk', rgb: '255 243 249' },
]

const SIDEBAR_LAYOUTS = [
  { id: 'left-glass', label: 'Left Glass Sidebar', desc: 'Classic side navigation', icon: PanelLeft },
  { id: 'top-bar', label: 'Top Floating Header', desc: 'Full-width top bar', icon: PanelTop },
  { id: 'compact-rail', label: 'Compact Icon Rail', desc: 'Minimal 76px icon dock', icon: SidebarClose },
]

const AI_MODAL_THEMES = [
  { id: 'aurora-glass', label: 'Aurora Glass', desc: 'Frosted glass + active gradient' },
  { id: 'neon-cyber', label: 'Neon Cyber', desc: 'Glowing border + dark tech UI' },
  { id: 'minimal-clean', label: 'Minimal Clean', desc: 'Crisp high-contrast studio' },
  { id: 'royal-obsidian', label: 'Royal Executive', desc: 'Amber & dark slate accents' },
]

function hexToRgbString(hex) {
  const clean = hex.replace('#', '')
  const r = parseInt(clean.substring(0, 2), 16)
  const g = parseInt(clean.substring(2, 4), 16)
  const b = parseInt(clean.substring(4, 6), 16)
  return `${r} ${g} ${b}`
}

function loadSavedLooks() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(CUSTOM_SAVED_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function ThemeEngine({
  theme,
  onSetTheme,
  ui = DEFAULT_PORTFOLIO_DATA.ui,
  onUpdateUi,
  editMode = false,
  onToggleEditMode,
  onOpenStudio,
}) {
  const [open, setOpen] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [wideMode, setWideMode] = useState(false)
  const [mobileTall, setMobileTall] = useState(false)
  const [themeCat, setThemeCat] = useState('All')
  const [themeQuery, setThemeQuery] = useState('')
  const [engineTab, setEngineTab] = useState('themes') // 'themes' | 'bg' | 'wallpapers' | 'layout'
  const [savedLooks, setSavedLooks] = useState(loadSavedLooks)
  const [lookNameInput, setLookNameInput] = useState('')
  const panelRef = useRef(null)
  const bgFileRef = useRef(null)

  const currentUi = { ...DEFAULT_PORTFOLIO_DATA.ui, ...(ui || {}) }
  const currentBg = theme === 'dark' ? currentUi.bgDark : currentUi.bgLight
  const bgPresets = theme === 'dark' ? BG_PRESETS_DARK : BG_PRESETS_LIGHT

  const patchUi = (partial) => {
    onUpdateUi?.({ ...currentUi, ...partial })
  }

  useEffect(() => {
    const onCmd = (e) => {
      if (e.detail?.type === 'open-ui-modal') {
        setOpen(false)
        setModalOpen(true)
      }
    }
    window.addEventListener(PORTFOLIO_COMMAND_EVENT, onCmd)
    return () => window.removeEventListener(PORTFOLIO_COMMAND_EVENT, onCmd)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--accent-rgb', currentUi.accentRgb || '56 189 248')
    root.style.setProperty('--accent2-rgb', currentUi.accent2Rgb || '139 92 246')
    root.style.setProperty('--card-radius', `${Number(currentUi.cardRadius || 18)}px`)
    root.style.setProperty('--card-blur', `${Number(currentUi.cardBlur ?? 18)}px`)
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
    currentUi.cardBlur,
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

  useEffect(() => {
    if (!modalOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape') setModalOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modalOpen])

  const handleUploadBg = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 1400, 0.82)
      patchUi({ bgImageUrl: dataUrl, bgImageOpacity: currentUi.bgImageOpacity ?? 45 })
    } catch {}
  }

  const randomizeMagicMix = () => {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
    const p = pick(UI_PRESETS)
    const anim = pick(BG_ANIMATIONS)
    const font = pick(FONT_PRESETS)
    const styles = ['glass', 'frosted', 'neon', 'solid']
    if (p.mode && onSetTheme) onSetTheme(p.mode)
    patchUi({
      preset: `${p.name} Mix`,
      accentRgb: p.accentRgb,
      accent2Rgb: p.accent2Rgb,
      bgDark: p.bgDark,
      bgLight: p.bgLight,
      bgAnimation: anim.id,
      font: font.name,
      cardStyle: pick(styles),
    })
  }

  const saveCurrentCustomLook = () => {
    const label = lookNameInput.trim() || `My UI #${savedLooks.length + 1}`
    const item = {
      id: Date.now().toString(36),
      name: label,
      theme,
      ui: { ...currentUi, preset: label },
    }
    const next = [item, ...savedLooks].slice(0, 12)
    setSavedLooks(next)
    setLookNameInput('')
    try {
      window.localStorage.setItem(CUSTOM_SAVED_KEY, JSON.stringify(next))
    } catch {}
  }

  const deleteSavedLook = (id) => {
    const next = savedLooks.filter((x) => x.id !== id)
    setSavedLooks(next)
    try {
      window.localStorage.setItem(CUSTOM_SAVED_KEY, JSON.stringify(next))
    } catch {}
  }

  const renderPresetsSection = (colsClass = 'grid-cols-2') => {
    const qLower = themeQuery.trim().toLowerCase()
    const filteredPresets = UI_PRESETS.filter((p) => {
      if (themeCat !== 'All' && (p.cat || 'Dark Pro') !== themeCat) return false
      if (!qLower) return true
      return (
        p.name.toLowerCase().includes(qLower) ||
        p.tag.toLowerCase().includes(qLower) ||
        (p.cat || '').toLowerCase().includes(qLower) ||
        (p.bgAnimation || '').toLowerCase().includes(qLower)
      )
    })

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-400">
            {filteredPresets.length} / {UI_PRESETS.length} Curated UIs
          </p>
          <button
            type="button"
            onClick={randomizeMagicMix}
            className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg pro-gradient-bg text-white font-mono text-[10px] font-bold shadow-sm hover:opacity-90"
          >
            <Dices size={12} /> Magic Mix
          </button>
        </div>

        {/* Search & Category Filter Bar */}
        <div className="space-y-2">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              type="text"
              value={themeQuery}
              onChange={(e) => setThemeQuery(e.target.value)}
              placeholder={`Search ${UI_PRESETS.length}+ themes (Neon, Gold, Matrix, Light...)`}
              className="w-full h-8 pl-8 pr-7 rounded-lg border border-paper-200 dark:border-white/15 bg-paper-50 dark:bg-[#050814] font-mono text-[11px] text-ink-900 dark:text-white outline-none focus:border-sky-400"
            />
            {themeQuery && (
              <button
                type="button"
                onClick={() => setThemeQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900 dark:hover:text-white"
              >
                <X size={12} />
              </button>
            )}
          </div>
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {UI_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setThemeCat(cat)}
                className={`px-2 py-1 rounded-lg font-mono text-[10px] whitespace-nowrap border transition-colors shrink-0 ${
                  themeCat === cat
                    ? 'pro-gradient-bg text-white border-transparent font-bold'
                    : 'border-paper-200 dark:border-white/10 text-ink-600 dark:text-ink-300 hover:border-sky-400/50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className={`grid ${colsClass} gap-1.5 max-h-[290px] sm:max-h-[340px] overflow-y-auto pr-0.5`}>
          {filteredPresets.map((p) => {
            const active = currentUi.preset === p.name
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => {
                  if (p.mode && onSetTheme) onSetTheme(p.mode)
                  patchUi({
                    preset: p.name,
                    accentRgb: p.accentRgb,
                    accent2Rgb: p.accent2Rgb,
                    bgDark: p.bgDark,
                    bgLight: p.bgLight,
                    bgAnimation: p.bgAnimation || currentUi.bgAnimation,
                    cardStyle: p.cardStyle || currentUi.cardStyle,
                  })
                }}
                className={`focus-ring rounded-xl border p-2 text-left transition-all ${
                  active
                    ? 'border-sky-500 bg-sky-500/12 shadow-sm'
                    : 'border-paper-200 dark:border-white/10 hover:border-sky-400/50 bg-paper-50/70 dark:bg-white/[0.02]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className={`h-2 flex-1 rounded-full bg-gradient-to-r ${p.swatch}`} />
                  <span className="font-mono text-[8.5px] uppercase px-1 rounded bg-paper-200/70 dark:bg-white/10 text-ink-600 dark:text-slate-300">
                    {p.mode}
                  </span>
                </div>
                <div className="font-mono text-[10.5px] font-semibold text-ink-900 dark:text-white truncate">
                  {p.name}
                </div>
                <div className="text-[9px] text-ink-400 truncate">
                  {p.tag} · {p.bgAnimation}
                </div>
              </button>
            )
          })}
        </div>

      {/* Unlimited Custom Color Picker */}
      <div className="grid grid-cols-2 gap-2">
        <label className="flex items-center gap-2 px-2.5 h-8 rounded-lg border border-paper-200 dark:border-white/15 cursor-pointer font-mono text-[10.5px]">
          <span className="w-4 h-4 rounded-full border border-black/15 dark:border-white/30" style={{ backgroundColor: `rgb(${currentUi.accentRgb})` }} />
          <span>Primary Color</span>
          <input type="color" className="sr-only" onChange={(e) => patchUi({ preset: 'Custom', accentRgb: hexToRgbString(e.target.value) })} />
        </label>
        <label className="flex items-center gap-2 px-2.5 h-8 rounded-lg border border-paper-200 dark:border-white/15 cursor-pointer font-mono text-[10.5px]">
          <span className="w-4 h-4 rounded-full border border-black/15 dark:border-white/30" style={{ backgroundColor: `rgb(${currentUi.accent2Rgb})` }} />
          <span>Glow Color</span>
          <input type="color" className="sr-only" onChange={(e) => patchUi({ preset: 'Custom', accent2Rgb: hexToRgbString(e.target.value) })} />
        </label>
      </div>

      {/* Save Unlimited Custom Looks */}
      <div className="rounded-xl border border-paper-200 dark:border-white/10 p-2.5 space-y-2">
        <p className="font-mono text-[10px] uppercase tracking-wider text-ink-400">
          Save Unlimited Custom UI ({savedLooks.length}/12)
        </p>
        <div className="flex gap-1.5">
          <input
            value={lookNameInput}
            onChange={(e) => setLookNameInput(e.target.value)}
            placeholder="Custom UI name (e.g. Mera Neon)"
            className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-paper-200 dark:border-white/15 bg-paper-50 dark:bg-[#050814] font-mono text-[11px]"
          />
          <button
            type="button"
            onClick={saveCurrentCustomLook}
            className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg pro-gradient-bg text-white font-mono text-[10.5px] font-semibold shrink-0"
          >
            <BookmarkPlus size={12} /> Save
          </button>
        </div>
        {savedLooks.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {savedLooks.map((lk) => (
              <div key={lk.id} className="inline-flex items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/10 px-2 py-1 font-mono text-[10px]">
                <button
                  type="button"
                  onClick={() => {
                    if (lk.theme && onSetTheme) onSetTheme(lk.theme)
                    onUpdateUi?.({ ...DEFAULT_PORTFOLIO_DATA.ui, ...(lk.ui || {}) })
                  }}
                  className="text-sky-600 dark:text-sky-300 font-semibold hover:underline"
                >
                  {lk.name}
                </button>
                <button
                  type="button"
                  onClick={() => deleteSavedLook(lk.id)}
                  className="text-rose-400 hover:text-rose-500"
                  title="Delete saved UI"
                >
                  <X size={10} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
    )
  }

  const renderBackgroundSection = () => (
    <div className="space-y-3.5">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-wider text-ink-400 mb-1.5">
          {BG_ANIMATIONS.length} Real-Time 60FPS Background Scenes
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {BG_ANIMATIONS.map((scene) => {
            const active = (currentUi.bgAnimation || 'aurora') === scene.id
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => patchUi({ bgAnimation: scene.id })}
                className={`focus-ring px-2.5 py-1.5 rounded-xl border text-left transition-all ${
                  active
                    ? 'border-sky-500 bg-sky-500/15 text-ink-900 dark:text-white'
                    : 'border-paper-200 dark:border-white/10 text-ink-600 dark:text-ink-300 hover:border-sky-400/40'
                }`}
              >
                <div className="font-mono text-[10.5px] font-semibold truncate">{scene.label}</div>
                <div className="text-[9px] text-ink-400 truncate">{scene.hint}</div>
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-400 mb-1">Motion Speed</p>
          <select
            value={String(currentUi.bgSpeed ?? 1)}
            onChange={(e) => patchUi({ bgSpeed: Number(e.target.value) })}
            className="w-full h-8 px-2 rounded-lg border border-paper-200 dark:border-white/15 bg-paper-50 dark:bg-[#050814] font-mono text-[11px]"
          >
            <option value="0">Paused (Static)</option>
            <option value="0.5">Slow Calm</option>
            <option value="1">Normal Smooth</option>
            <option value="1.8">Fast Dynamic</option>
            <option value="2.5">Turbo Hyper</option>
          </select>
        </div>
        <div>
          <div className="flex justify-between font-mono text-[10px] text-ink-400 mb-1">
            <span>GLOW</span>
            <span className="theme-accent-text font-semibold">{currentUi.bgIntensity ?? 78}%</span>
          </div>
          <input
            type="range"
            min={20}
            max={100}
            value={Number(currentUi.bgIntensity ?? 78)}
            onChange={(e) => patchUi({ bgIntensity: Number(e.target.value) })}
            className="w-full mt-1.5 accent-sky-500 cursor-pointer"
          />
        </div>
      </div>

      <div>
        <p className="font-mono text-[10px] uppercase tracking-wider text-ink-400 mb-1.5">
          Background Base ({theme} mode)
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {bgPresets.map((c) => (
            <button
              key={c.name}
              type="button"
              title={c.name}
              onClick={() => patchUi(theme === 'dark' ? { bgDark: c.rgb } : { bgLight: c.rgb })}
              className="focus-ring w-7 h-7 rounded-full border border-slate-300 dark:border-white/25 flex items-center justify-center transition-transform hover:scale-110"
              style={{ backgroundColor: `rgb(${c.rgb})` }}
            >
              {currentBg === c.rgb && (
                <Check size={12} className={theme === 'dark' ? 'text-white' : 'text-ink-900'} />
              )}
            </button>
          ))}
          <label
            className="focus-ring w-7 h-7 rounded-full border border-dashed border-ink-400 flex items-center justify-center cursor-pointer relative"
            title="Custom Background Color"
          >
            <span className="text-[10px] text-ink-400">+</span>
            <input
              type="color"
              className="sr-only"
              onChange={(e) => {
                const rgb = hexToRgbString(e.target.value)
                patchUi(theme === 'dark' ? { bgDark: rgb } : { bgLight: rgb })
              }}
            />
          </label>
        </div>
      </div>

      <label className="inline-flex items-center gap-2 font-mono text-[10.5px] text-ink-600 dark:text-ink-300 cursor-pointer">
        <input
          type="checkbox"
          checked={currentUi.bgGrid !== false}
          onChange={(e) => patchUi({ bgGrid: e.target.checked })}
          className="accent-sky-500"
        />
        <span>Show Architectural Cyber Grid Lines</span>
      </label>
    </div>
  )

  const renderWallpapersSection = () => (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-wider text-ink-400">
          Built-in Wallpaper Library + Custom Upload
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => bgFileRef.current?.click()}
            className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg border border-sky-400/45 bg-sky-500/15 text-sky-600 dark:text-sky-300 font-mono text-[10px] font-semibold"
          >
            <Upload size={11} /> Upload Photo
          </button>
          {currentUi.bgImageUrl && (
            <button
              type="button"
              onClick={() => patchUi({ bgImageUrl: '' })}
              className="inline-flex items-center gap-1 px-2 h-7 rounded-lg text-rose-500 hover:bg-rose-500/15 font-mono text-[10px]"
              title="Remove wallpaper"
            >
              <Trash2 size={11} /> Clear
            </button>
          )}
        </div>
        <input ref={bgFileRef} type="file" accept="image/*" onChange={handleUploadBg} className="hidden" />
      </div>

      <div className="grid grid-cols-2 gap-2">
        {WALLPAPER_LIBRARY.map((wp) => {
          const active = (currentUi.bgImageUrl || '') === wp.url
          return (
            <button
              key={wp.id}
              type="button"
              onClick={() => patchUi({ bgImageUrl: wp.url, bgImageOpacity: currentUi.bgImageOpacity ?? 45 })}
              className={`focus-ring rounded-xl border overflow-hidden text-left transition-all ${
                active
                  ? 'border-sky-500 ring-1 ring-sky-400 shadow-sm'
                  : 'border-paper-200 dark:border-white/10 hover:border-sky-400/50'
              }`}
            >
              <div className={`h-14 w-full bg-gradient-to-br ${wp.thumb} relative overflow-hidden`}>
                {wp.url && <img src={wp.url} alt={wp.name} className="w-full h-full object-cover opacity-90" />}
                {active && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-sky-500 text-white flex items-center justify-center">
                    <Check size={10} />
                  </span>
                )}
              </div>
              <div className="px-2 py-1.5 font-mono text-[10px] font-semibold text-ink-800 dark:text-slate-200 truncate">
                {wp.name}
              </div>
            </button>
          )
        })}
      </div>

      {currentUi.bgImageUrl && (
        <div className="rounded-xl border border-paper-200 dark:border-white/10 p-2.5 space-y-2.5">
          <div>
            <div className="flex justify-between font-mono text-[10px] text-ink-400 mb-0.5">
              <span>Wallpaper Visibility</span>
              <span className="theme-accent-text font-semibold">{currentUi.bgImageOpacity ?? 45}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={95}
              value={Number(currentUi.bgImageOpacity ?? 45)}
              onChange={(e) => patchUi({ bgImageOpacity: Number(e.target.value) })}
              className="w-full accent-sky-500"
            />
          </div>
          <div>
            <div className="flex justify-between font-mono text-[10px] text-ink-400 mb-0.5">
              <span>Wallpaper Soft Blur</span>
              <span className="theme-accent-text font-semibold">{currentUi.bgImageBlur ?? 0}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={16}
              value={Number(currentUi.bgImageBlur ?? 0)}
              onChange={(e) => patchUi({ bgImageBlur: Number(e.target.value) })}
              className="w-full accent-sky-500"
            />
          </div>
        </div>
      )}
    </div>
  )

  const renderCardsAndLayoutSection = () => (
    <div className="space-y-3.5">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-wider text-ink-400 mb-1.5">
          Card Glass &amp; Glow Style
        </p>
        <div className="grid grid-cols-4 gap-1.5">
          {[
            { id: 'glass', label: 'Glass' },
            { id: 'frosted', label: 'Frosted' },
            { id: 'neon', label: 'Neon' },
            { id: 'solid', label: 'Crisp' },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => patchUi({ cardStyle: s.id })}
              className={`h-8 rounded-lg font-mono text-[10.5px] border transition-colors ${
                currentUi.cardStyle === s.id
                  ? 'pro-gradient-bg text-white border-transparent font-semibold'
                  : 'border-paper-200 dark:border-white/10 text-ink-600 dark:text-ink-300'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <div className="flex justify-between font-mono text-[10px] text-ink-400 mb-1">
            <span>RADIUS</span>
            <span className="theme-accent-text font-semibold">{currentUi.cardRadius || 18}px</span>
          </div>
          <input
            type="range"
            min={6}
            max={28}
            value={Number(currentUi.cardRadius || 18)}
            onChange={(e) => patchUi({ cardRadius: Number(e.target.value) })}
            className="w-full accent-sky-500 cursor-pointer"
          />
        </div>
        <div>
          <div className="flex justify-between font-mono text-[10px] text-ink-400 mb-1">
            <span>CARD BLUR</span>
            <span className="theme-accent-text font-semibold">{currentUi.cardBlur ?? 18}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={30}
            value={Number(currentUi.cardBlur ?? 18)}
            onChange={(e) => patchUi({ cardBlur: Number(e.target.value) })}
            className="w-full accent-sky-500 cursor-pointer"
          />
        </div>
      </div>

      <div>
        <p className="font-mono text-[10px] uppercase tracking-wider text-ink-400 mb-1.5">Typography</p>
        <div className="grid grid-cols-2 gap-1.5">
          {FONT_PRESETS.map((f) => (
            <button
              key={f.name}
              type="button"
              onClick={() => patchUi({ font: f.name })}
              className={`focus-ring text-left px-2.5 py-1.5 rounded-lg text-[11px] flex items-center justify-between border transition-colors ${
                currentUi.font === f.name
                  ? 'border-sky-500 bg-sky-500/12 text-ink-900 dark:text-white font-semibold'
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

      <div>
        <p className="font-mono text-[10px] uppercase tracking-wider text-ink-400 mb-1.5">
          Sidebar / Navigation Layout
        </p>
        <div className="space-y-1.5">
          {SIDEBAR_LAYOUTS.map((sb) => {
            const Icon = sb.icon
            const active = (currentUi.sidebarLayout || 'left-glass') === sb.id
            return (
              <button
                key={sb.id}
                type="button"
                onClick={() => patchUi({ sidebarLayout: sb.id })}
                className={`focus-ring w-full flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all ${
                  active
                    ? 'border-sky-500 bg-sky-500/12 text-ink-900 dark:text-white'
                    : 'border-paper-200 dark:border-white/10 text-ink-600 dark:text-ink-300 hover:border-sky-400/40'
                }`}
              >
                <span className="w-7 h-7 rounded-lg pro-gradient-bg text-white flex items-center justify-center shrink-0">
                  <Icon size={13} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[11px] font-semibold truncate">{sb.label}</div>
                  <div className="text-[9.5px] text-ink-400 truncate">{sb.desc}</div>
                </div>
                {active && <Check size={13} className="text-sky-500 shrink-0" />}
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <p className="font-mono text-[10px] uppercase tracking-wider text-ink-400 mb-1.5">
          Rajesh AI Modal &amp; Widget UI
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {AI_MODAL_THEMES.map((at) => {
            const active = (currentUi.aiTheme || 'aurora-glass') === at.id
            return (
              <button
                key={at.id}
                type="button"
                onClick={() => patchUi({ aiTheme: at.id })}
                className={`focus-ring p-2 rounded-xl border text-left transition-all ${
                  active
                    ? 'border-sky-500 bg-sky-500/12 text-ink-900 dark:text-white'
                    : 'border-paper-200 dark:border-white/10 text-ink-600 dark:text-ink-300 hover:border-sky-400/40'
                }`}
              >
                <div className="font-mono text-[10.5px] font-semibold truncate">{at.label}</div>
                <div className="text-[9px] text-ink-400 truncate">{at.desc}</div>
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block font-mono text-[9.5px] uppercase text-ink-400 mb-1">AI Button Label</label>
          <input
            value={currentUi.aiFloatingLabel ?? 'Ask Rajesh AI'}
            onChange={(e) => patchUi({ aiFloatingLabel: e.target.value })}
            className="w-full h-8 px-2.5 rounded-lg border border-paper-200 dark:border-white/15 bg-paper-50 dark:bg-[#050814] font-mono text-[11px]"
          />
        </div>
        <div>
          <label className="block font-mono text-[9.5px] uppercase text-ink-400 mb-1">AI Corner</label>
          <select
            value={currentUi.aiPosition || 'bottom-right'}
            onChange={(e) => patchUi({ aiPosition: e.target.value })}
            className="w-full h-8 px-2 rounded-lg border border-paper-200 dark:border-white/15 bg-paper-50 dark:bg-[#050814] font-mono text-[11px]"
          >
            <option value="bottom-right">Bottom Right</option>
            <option value="bottom-left">Bottom Left</option>
          </select>
        </div>
      </div>

      <label className="inline-flex items-center gap-2 font-mono text-[10.5px] text-ink-600 dark:text-ink-300 cursor-pointer">
        <input
          type="checkbox"
          checked={currentUi.spotlight !== false}
          onChange={(e) => patchUi({ spotlight: e.target.checked })}
          className="accent-sky-500"
        />
        <span>Interactive Pointer Spotlight Glow</span>
      </label>
    </div>
  )

  return (
    <>
      {/* Quick Bottom-Right Floating Button (also synced with Top Bar UI Engine buttons) */}
      <div className="fixed bottom-16 right-3 sm:bottom-20 sm:right-5 z-[55] flex flex-col items-end" ref={panelRef}>
        {open && (
          <div className="mb-3 w-[358px] max-w-[93vw] max-h-[82vh] overflow-y-auto rounded-2xl border border-paper-200 dark:border-white/15 bg-white/95 dark:bg-[#0B1024]/95 backdrop-blur-2xl shadow-2xl p-4 space-y-3.5">
            <div className="flex items-center justify-between border-b border-paper-200/70 dark:border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg pro-gradient-bg text-white flex items-center justify-center shadow">
                  <Sparkles size={14} />
                </span>
                <div>
                  <div className="font-display font-bold text-sm text-ink-900 dark:text-paper-50">UI Engine</div>
                  <div className="font-mono text-[9.5px] text-ink-400">16 Themes · 12 BG · Wallpapers</div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    setModalOpen(true)
                  }}
                  title="Open Side-Bar Live UI Engine Studio"
                  className="focus-ring px-2 h-7 rounded-lg pro-gradient-bg text-white font-mono text-[10px] font-semibold inline-flex items-center gap-1"
                >
                  <Maximize2 size={11} /> Studio
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close UI Engine"
                  className="focus-ring w-7 h-7 rounded-lg flex items-center justify-center text-ink-400 hover:text-ink-900 dark:hover:text-paper-50"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {renderPresetsSection('grid-cols-2')}
          </div>
        )}

        <button
          type="button"
          onClick={() => setModalOpen((m) => !m)}
          aria-label="Open UI Engine Side Studio"
          title="UI Engine: Themes, Wallpapers & 12 Live 60FPS Animations"
          className="focus-ring w-11 h-11 rounded-full pro-gradient-bg text-white shadow-[0_8px_24px_rgba(var(--accent-rgb),0.45)] flex items-center justify-center hover:scale-105 transition-transform"
        >
          <Palette size={18} />
        </button>
      </div>

      {/* SIDE-BAR / MOBILE LIVE-PEEK "UI ENGINE" MODAL */}
      {modalOpen && (
        <div
          className={`fixed inset-0 z-[135] flex ${
            wideMode
              ? 'items-center justify-center p-3 sm:p-5 bg-black/50 backdrop-blur-sm'
              : 'items-end sm:items-stretch sm:justify-end pointer-events-none'
          }`}
          onClick={() => wideMode && setModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="UI Engine Live Studio Modal"
        >
          <div
            className={`pointer-events-auto flex flex-col border-paper-200 dark:border-white/15 bg-white/95 dark:bg-[#0B1024]/95 backdrop-blur-2xl shadow-2xl overflow-hidden transition-all duration-300 ${
              wideMode
                ? 'w-full max-w-4xl max-h-[90vh] rounded-2xl border'
                : `w-full sm:w-[460px] sm:max-w-[96vw] sm:h-full sm:rounded-none sm:border-l sm:border-t-0 rounded-t-3xl border-t ${
                    mobileTall ? 'h-[88dvh]' : 'h-[58dvh]'
                  }`
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Studio Header */}
            <div className="px-4 py-3 border-b border-paper-200 dark:border-white/10 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl pro-gradient-bg text-white flex items-center justify-center shadow shrink-0">
                  <Sparkles size={16} />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-sm sm:text-base text-ink-900 dark:text-paper-50 truncate">
                    UI Engine Studio ({UI_PRESETS.length}+)
                  </h3>
                  <p className="font-mono text-[9.5px] text-ink-400 truncate">
                    Live Preview ON — dekhein page sath-sath badal raha hai!
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {!wideMode && (
                  <button
                    type="button"
                    onClick={() => setMobileTall((t) => !t)}
                    title={mobileTall ? 'Peek Mode (Watch Page Above)' : 'Tall View'}
                    className="sm:hidden inline-flex items-center gap-0.5 px-2 h-7 rounded-lg border border-sky-400/40 bg-sky-500/10 font-mono text-[10px] text-sky-600 dark:text-sky-300"
                  >
                    {mobileTall ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
                    <span>{mobileTall ? 'Peek' : 'Tall'}</span>
                  </button>
                )}
                {onSetTheme && (
                  <button
                    type="button"
                    onClick={() => onSetTheme(theme === 'dark' ? 'light' : 'dark')}
                    title="Switch Light / Dark"
                    className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg border border-paper-200 dark:border-white/15 font-mono text-[10px]"
                  >
                    {theme === 'dark' ? <Sun size={12} className="text-amber-400" /> : <Moon size={12} className="text-blue-600" />}
                    <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setWideMode((w) => !w)}
                  title={wideMode ? 'Dock as Side Panel (Live View)' : 'Expand Wide Modal'}
                  className="hidden sm:inline-flex items-center justify-center w-7 h-7 rounded-lg border border-paper-200 dark:border-white/15 text-ink-500 hover:text-sky-400"
                >
                  {wideMode ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close UI Engine Studio"
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-ink-400 hover:text-ink-900 dark:hover:text-paper-50"
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            {/* Quick Action Strip */}
            <div className="px-4 pt-3 flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={randomizeMagicMix}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-8 rounded-xl pro-gradient-bg text-white font-mono text-[11px] font-bold shadow-sm hover:opacity-90"
              >
                <Dices size={13} /> Magic Mix
              </button>
              <button
                type="button"
                onClick={() => onToggleEditMode?.()}
                className={`inline-flex items-center justify-center gap-1 px-3 h-8 rounded-xl font-mono text-[11px] font-semibold border ${
                  editMode
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                    : 'border-sky-400/40 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                }`}
              >
                {editMode ? <Eye size={12} /> : <Pencil size={12} />}
                <span>{editMode ? 'Editing' : 'Edit Text'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false)
                  onOpenStudio?.()
                }}
                className="inline-flex items-center justify-center gap-1 px-3 h-8 rounded-xl border border-paper-200 dark:border-white/15 font-mono text-[11px] text-ink-700 dark:text-slate-200"
              >
                <SlidersHorizontal size={12} /> Content
              </button>
            </div>

            {/* 4 Studio Tabs */}
            <div className="px-4 pt-2.5 shrink-0">
              <div className="grid grid-cols-4 gap-1 p-1 rounded-xl border border-paper-200 dark:border-white/10 bg-paper-100/80 dark:bg-white/5">
                {[
                  { id: 'themes', label: 'Themes', icon: Palette },
                  { id: 'bg', label: '12 BG FX', icon: Wand2 },
                  { id: 'wallpapers', label: 'Library', icon: ImageIcon },
                  { id: 'layout', label: 'UI Pro', icon: Layout },
                ].map((t) => {
                  const Icon = t.icon
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setEngineTab(t.id)}
                      className={`h-7 rounded-lg font-mono text-[10px] transition-all inline-flex items-center justify-center gap-1 ${
                        engineTab === t.id
                          ? 'pro-gradient-bg text-white font-semibold shadow-sm'
                          : 'text-ink-600 dark:text-ink-300'
                      }`}
                    >
                      <Icon size={11} />
                      <span>{t.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Scrollable Tab Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {engineTab === 'themes' && renderPresetsSection('grid-cols-2')}
              {engineTab === 'bg' && renderBackgroundSection()}
              {engineTab === 'wallpapers' && renderWallpapersSection()}
              {engineTab === 'layout' && renderCardsAndLayoutSection()}

              <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 p-3 font-mono text-[10.5px] text-ink-700 dark:text-slate-200 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-sky-500 dark:text-sky-300">
                  <Bot size={12} /> AI Voice se bhi sab badlein
                </div>
                <p>
                  Rajesh AI se bolein: &ldquo;UI change kar do&rdquo;, &ldquo;CyberGrid background lagao&rdquo;, &ldquo;Fireflies chalao&rdquo;, &ldquo;Neon card lagao&rdquo;, ya &ldquo;UI reset kar do&rdquo;!
                </p>
              </div>
            </div>

            {/* Studio Footer */}
            <div className="px-4 py-2.5 border-t border-paper-200 dark:border-white/10 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (onSetTheme) onSetTheme('dark')
                  onUpdateUi?.(DEFAULT_PORTFOLIO_DATA.ui)
                }}
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-paper-200 dark:border-white/15 font-mono text-[11px] text-ink-500 hover:text-sky-500"
              >
                <RotateCcw size={12} /> Reset UI
              </button>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex items-center gap-1.5 px-4 h-8 rounded-lg pro-gradient-bg text-white text-xs font-semibold shadow"
              >
                <Check size={13} /> Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
