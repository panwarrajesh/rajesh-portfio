import React, { useRef, useState } from 'react'
import { Flame, Shield } from 'lucide-react'

function VirtualJoystick({ label, accentClass, onChange }) {
  const baseRef = useRef(null)
  const pointerIdRef = useRef(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })

  const updateStick = (clientX, clientY) => {
    const rect = baseRef.current?.getBoundingClientRect()
    if (!rect) return
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const maxR = rect.width * 0.36
    let dx = clientX - cx
    let dy = clientY - cy
    const dist = Math.hypot(dx, dy)
    if (dist > maxR) {
      dx = (dx / dist) * maxR
      dy = (dy / dist) * maxR
    }
    setKnob({ x: dx, y: dy })
    onChange({
      left: dx < -10,
      right: dx > 10,
      up: dy < -14,
      down: dy > 14,
    })
  }

  const release = () => {
    pointerIdRef.current = null
    setKnob({ x: 0, y: 0 })
    onChange({ left: false, right: false, up: false, down: false })
  }

  return (
    <div className="flex flex-col items-center gap-1 select-none pointer-events-auto">
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          e.preventDefault()
          pointerIdRef.current = e.pointerId
          e.currentTarget.setPointerCapture?.(e.pointerId)
          updateStick(e.clientX, e.clientY)
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current === e.pointerId) {
            updateStick(e.clientX, e.clientY)
          }
        }}
        onPointerUp={release}
        onPointerCancel={release}
        className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-full border-2 ${accentClass} bg-black/35 backdrop-blur-sm touch-none flex items-center justify-center shadow-lg`}
      >
        <span className="absolute top-1.5 text-[9px] font-mono text-white/45">▲</span>
        <span className="absolute bottom-1.5 text-[9px] font-mono text-white/45">▼</span>
        <span className="absolute left-2 text-[9px] font-mono text-white/45">◀</span>
        <span className="absolute right-2 text-[9px] font-mono text-white/45">▶</span>
        <div
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/80 border-2 border-white shadow-[0_0_16px_rgba(255,255,255,0.65)] transition-transform duration-75"
        />
      </div>
      <span className="font-mono text-[9px] text-white/75 tracking-wider">{label}</span>
    </div>
  )
}

function ActionCluster({ who, isDual2P, onAction, onBlockChange }) {
  const sizeCls = isDual2P
    ? 'w-11 h-11 text-[9px]'
    : 'w-12 h-12 sm:w-14 sm:h-14 text-[10px]'

  return (
    <div className="pointer-events-auto touch-none grid grid-cols-2 gap-1.5 sm:gap-2 select-none">
      <button
        type="button"
        onPointerDown={(e) => { e.preventDefault(); onAction(who, 'punch') }}
        className={`${sizeCls} min-w-[44px] min-h-[44px] rounded-full border-2 border-pink-400/80 bg-pink-500/35 active:scale-90 text-white font-mono font-bold flex flex-col items-center justify-center shadow-lg backdrop-blur-sm`}
      >
        <span className="text-sm leading-none">👊</span>
        <span>PUNCH</span>
      </button>
      <button
        type="button"
        onPointerDown={(e) => { e.preventDefault(); onAction(who, 'kick') }}
        className={`${sizeCls} min-w-[44px] min-h-[44px] rounded-full border-2 border-sky-400/80 bg-sky-500/35 active:scale-90 text-white font-mono font-bold flex flex-col items-center justify-center shadow-lg backdrop-blur-sm`}
      >
        <span className="text-sm leading-none">🦶</span>
        <span>KICK</span>
      </button>
      <button
        type="button"
        onPointerDown={(e) => { e.preventDefault(); onBlockChange(who, true) }}
        onPointerUp={() => onBlockChange(who, false)}
        onPointerLeave={() => onBlockChange(who, false)}
        onPointerCancel={() => onBlockChange(who, false)}
        className={`${sizeCls} min-w-[44px] min-h-[44px] rounded-full border-2 border-cyan-400/80 bg-cyan-500/30 active:scale-90 text-cyan-100 font-mono font-bold flex flex-col items-center justify-center shadow-lg backdrop-blur-sm`}
      >
        <Shield size={13} />
        <span>BLOCK</span>
      </button>
      <button
        type="button"
        onPointerDown={(e) => { e.preventDefault(); onAction(who, 'special') }}
        className={`${sizeCls} min-w-[44px] min-h-[44px] rounded-full border-2 border-amber-300/90 bg-gradient-to-br from-rose-500/85 to-amber-500/85 active:scale-90 text-white font-mono font-bold flex flex-col items-center justify-center shadow-[0_0_16px_rgba(244,63,94,0.65)] backdrop-blur-sm`}
      >
        <Flame size={14} />
        <span>SPCL</span>
      </button>
    </div>
  )
}

export default function TouchControls3D({
  mode = 'arcade',
  onJoystick,
  onAction,
  onBlockChange,
}) {
  const isDual2P = mode === '2p'

  if (isDual2P) {
    return (
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-2 sm:p-3 flex items-end justify-between gap-2 z-20">
        {/* Player 1 Separate Left Touch Zone */}
        <div className="flex items-end gap-2 bg-black/25 rounded-2xl p-1.5 border border-sky-400/25">
          <VirtualJoystick
            label="P1 MOVE"
            accentClass="border-sky-400/65"
            onChange={(dir) => onJoystick('p1', dir)}
          />
          <ActionCluster who="p1" isDual2P onAction={onAction} onBlockChange={onBlockChange} />
        </div>

        {/* Player 2 Separate Right Touch Zone */}
        <div className="flex items-end gap-2 bg-black/25 rounded-2xl p-1.5 border border-rose-400/25">
          <ActionCluster who="p2" isDual2P onAction={onAction} onBlockChange={onBlockChange} />
          <VirtualJoystick
            label="P2 MOVE"
            accentClass="border-rose-400/65"
            onChange={(dir) => onJoystick('p2', dir)}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 p-2.5 sm:p-4 flex items-end justify-between gap-3 z-20">
      <VirtualJoystick
        label="MOVE / JUMP"
        accentClass="border-sky-400/70"
        onChange={(dir) => onJoystick('p1', dir)}
      />
      <ActionCluster who="p1" isDual2P={false} onAction={onAction} onBlockChange={onBlockChange} />
    </div>
  )
}
