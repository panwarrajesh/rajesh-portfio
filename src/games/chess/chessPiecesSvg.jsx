import React from 'react'

/**
 * Crisp Staunton-style Tournament Vector SVG Chess Pieces.
 * White pieces use warm ivory cream (#fffdf5) with crisp #1e293b strokes.
 * Black pieces use deep ebony (#171923) with crisp #cbd5e1 inner highlights.
 */
export function ChessPieceSvg({ piece, className = 'w-[82%] h-[82%]' }) {
  if (!piece) return null
  const isWhite = piece[0] === 'w'
  const type = piece[1]
  const fill = isWhite ? '#FFFDF5' : '#181B24'
  const stroke = isWhite ? '#1E293B' : '#090B10'
  const detail = isWhite ? '#1E293B' : '#CBD5E1'

  return (
    <svg
      viewBox="0 0 45 45"
      className={`${className} select-none pointer-events-none drop-shadow-[0_3px_3px_rgba(0,0,0,0.48)]`}
      aria-label={`${isWhite ? 'White' : 'Black'} ${type}`}
    >
      {type === 'P' && (
        <g stroke={stroke} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
            fill={fill}
          />
          {!isWhite && <path d="M13 36.5h19" stroke={detail} strokeWidth="1.2" />}
        </g>
      )}

      {type === 'R' && (
        <g stroke={stroke} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" fill={fill} />
          <path d="M34 14l-3 3H14l-3-3" fill={fill} />
          <path d="M31 17v12.5H14V17" fill={fill} />
          <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" fill={fill} />
          <path d="M11 14h23" fill="none" stroke={detail} strokeWidth="1.2" />
          {!isWhite && (
            <>
              <path d="M14 29.5h17M14 17h17M12 35.5h21" stroke={detail} strokeWidth="1.1" fill="none" />
            </>
          )}
        </g>
      )}

      {type === 'N' && (
        <g stroke={stroke} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" fill={fill} />
          <path
            d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"
            fill={fill}
          />
          <circle cx="15" cy="15.5" r="1.2" fill={detail} stroke="none" />
          <path d="M10.5 24.5l1.5 1" stroke={detail} strokeWidth="1.4" fill="none" />
          {!isWhite && <path d="M24 12c5.5 2 10 8 10.5 23.5" stroke={detail} strokeWidth="1.2" fill="none" />}
        </g>
      )}

      {type === 'B' && (
        <g stroke={stroke} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z" fill={fill} />
          <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" fill={fill} />
          <circle cx="22.5" cy="8" r="2.6" fill={fill} />
          <path d="M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5" stroke={detail} strokeWidth="1.35" fill="none" />
        </g>
      )}

      {type === 'Q' && (
        <g stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          {[6, 14, 22.5, 31, 39].map((cx, i) => (
            <circle key={cx} cx={cx} cy={i === 2 ? 8 : i === 1 || i === 3 ? 9.5 : 12.5} r="2.3" fill={fill} />
          ))}
          <path
            d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"
            fill={fill}
          />
          <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" fill={fill} />
          <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" stroke={detail} strokeWidth="1.25" fill="none" />
        </g>
      )}

      {type === 'K' && (
        <g stroke={stroke} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22.5 11.63V6M20 8h5" fill="none" stroke={isWhite ? stroke : '#E2E8F0'} strokeWidth="2.1" />
          <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill={fill} />
          <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill={fill} />
          <path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0" stroke={detail} strokeWidth="1.2" fill="none" />
        </g>
      )}
    </svg>
  )
}
