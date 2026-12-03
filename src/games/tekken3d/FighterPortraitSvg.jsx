import React from 'react'

/**
 * Illustrated Arcade Fighter Portrait SVG per fighter DNA (non-copyrighted original designs).
 */
export function FighterPortraitSvg({ fighter, customPhoto = null, className = 'w-full h-full' }) {
  if (!fighter) return null
  const b = fighter.body
  const head = b.headgear
  const photoSrc = customPhoto || fighter.facePhoto

  if (photoSrc) {
    return (
      <div className={`${className} relative overflow-hidden bg-slate-900 select-none pointer-events-none`}>
        <img
          src={photoSrc}
          alt={fighter.name}
          className="w-full h-full object-cover object-top"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            boxShadow: `inset 0 0 12px ${b.glow}88`,
            background: `linear-gradient(180deg, transparent 58%, ${b.top}99 100%)`,
          }}
        />
      </div>
    )
  }

  return (
    <svg
      viewBox="0 0 80 80"
      className={`${className} select-none pointer-events-none`}
      aria-label={fighter.name}
    >
      <defs>
        <linearGradient id={`bg-${fighter.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={b.top} stopOpacity="0.85" />
          <stop offset="100%" stopColor="#090D1C" stopOpacity="0.95" />
        </linearGradient>
      </defs>

      <rect width="80" height="80" rx="12" fill={`url(#bg-${fighter.id})`} />
      {/* Rim aura */}
      <circle cx="40" cy="40" r="32" fill={b.glow} fillOpacity="0.16" />

      {/* Shoulders / Fighting Vest */}
      <path d="M12 80 C14 58, 66 58, 68 80 Z" fill={b.top} stroke={b.trim} strokeWidth="2.5" />
      <path d="M29 61 L40 74 L51 61" fill="none" stroke={b.trim} strokeWidth="3" />

      {/* Neck & Jaw */}
      <rect x="33" y="48" width="14" height="14" rx="4" fill={b.skin} />
      <ellipse cx="40" cy="37" rx="16" ry="18" fill={b.skin} stroke="#0f172a" strokeWidth="1.5" />

      {/* Eyes & Brows */}
      {head === 'visor' ? (
        <rect x="25" y="31" width="30" height="7" rx="3" fill="#ef4444" stroke="#fca5a5" strokeWidth="1.2" />
      ) : (
        <g>
          <path d="M28 31 L36 33 M44 33 L52 31" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="32.5" cy="35" rx="2.4" ry="1.8" fill={head === 'leaf' ? '#facc15' : '#0f172a'} />
          <ellipse cx="47.5" cy="35" rx="2.4" ry="1.8" fill={head === 'leaf' ? '#facc15' : '#0f172a'} />
          <path d="M35 45 Q40 47 45 45" stroke="#7c2d12" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>
      )}

      {/* Signature Headgear / Hairstyle */}
      {head === 'spikes' && (
        <path d="M22 33 L20 17 L30 22 L38 10 L44 21 L55 12 L58 26 L61 33 L54 27 L40 24 L27 27 Z" fill={b.hair} />
      )}
      {head === 'mask' && (
        <g>
          <path d="M23 26 L19 11 L32 20 Z M57 26 L61 11 L48 20 Z" fill={b.hair} />
          <ellipse cx="40" cy="41" rx="8" ry="6" fill="#fde68a" opacity="0.9" />
          <polygon points="37,39 43,39 40,43" fill="#0f172a" />
          <path d="M27 24 L31 29 M53 24 L49 29" stroke="#0f172a" strokeWidth="2.4" />
        </g>
      )}
      {head === 'bandana' && (
        <g>
          <path d="M22 29 C24 14, 56 14, 58 29 Z" fill={b.hair} />
          <rect x="23" y="25" width="34" height="5" rx="2" fill={b.trim} />
        </g>
      )}
      {head === 'horns' && (
        <g>
          <path d="M23 30 C24 15, 56 15, 57 30 Z" fill={b.top} />
          <path d="M24 22 L15 7 L31 18 Z M56 22 L65 7 L49 18 Z" fill={b.trim} />
          <line x1="27" y1="26" x2="53" y2="26" stroke={b.glow} strokeWidth="2.5" />
        </g>
      )}
      {head === 'flattop' && (
        <rect x="26" y="10" width="28" height="17" rx="3" fill={b.hair} stroke="#0f172a" strokeWidth="1.2" />
      )}
      {head === 'buns' && (
        <g>
          <circle cx="21" cy="24" r="7" fill={b.hair} stroke={b.trim} strokeWidth="2" />
          <circle cx="59" cy="24" r="7" fill={b.hair} stroke={b.trim} strokeWidth="2" />
          <path d="M24 28 C26 16, 54 16, 56 28 Z" fill={b.hair} />
        </g>
      )}
      {head === 'ponytail' && (
        <path d="M23 32 C23 14, 57 14, 57 32 C50 22, 30 22, 23 32 Z" fill={b.hair} />
      )}
      {head === 'dreads' && (
        <g fill={b.hair}>
          <path d="M23 30 C25 14, 55 14, 57 30 Z" />
          <rect x="20" y="28" width="5" height="19" rx="2" />
          <rect x="55" y="28" width="5" height="19" rx="2" />
        </g>
      )}
      {head === 'visor' && (
        <rect x="36" y="11" width="8" height="15" rx="2" fill={b.hair} />
      )}
      {head === 'leaf' && (
        <g>
          <path d="M39 19 C33 9, 43 5, 45 14 C48 7, 56 12, 43 20 Z" fill={b.trim} />
          <path d="M25 26 L55 26" stroke="#451a03" strokeWidth="2" />
        </g>
      )}
    </svg>
  )
}
