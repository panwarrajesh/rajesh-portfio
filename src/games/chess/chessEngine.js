export const PIECE_VALUES = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 }

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']

export function createInitialChessState() {
  const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
  const board = Array.from({ length: 8 }, () => Array(8).fill(null))
  for (let c = 0; c < 8; c++) {
    board[0][c] = `b${back[c]}`
    board[1][c] = 'bP'
    board[6][c] = 'wP'
    board[7][c] = `w${back[c]}`
  }
  return {
    board,
    turn: 'w',
    castle: { wK: true, wQ: true, bK: true, bQ: true },
    ep: null, // [r, c] en-passant capture target
    halfMove: 0,
  }
}

export function cloneBoard(board) {
  return board.map((row) => [...row])
}

const inBounds = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8

export function findKing(board, color) {
  const target = `${color}K`
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === target) return [r, c]
    }
  }
  return null
}

export function isSquareAttacked(board, r, c, byColor) {
  const pawnDir = byColor === 'w' ? 1 : -1
  for (const dc of [-1, 1]) {
    const pr = r + pawnDir
    const pc = c + dc
    if (inBounds(pr, pc) && board[pr][pc] === `${byColor}P`) return true
  }

  const knightOffsets = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ]
  for (const [dr, dc] of knightOffsets) {
    const nr = r + dr
    const nc = c + dc
    if (inBounds(nr, nc) && board[nr][nc] === `${byColor}N`) return true
  }

  // Diagonal rays (Bishop / Queen)
  for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    let nr = r + dr
    let nc = c + dc
    while (inBounds(nr, nc)) {
      const p = board[nr][nc]
      if (p) {
        if (p[0] === byColor && (p[1] === 'B' || p[1] === 'Q')) return true
        break
      }
      nr += dr
      nc += dc
    }
  }

  // Orthogonal rays (Rook / Queen)
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    let nr = r + dr
    let nc = c + dc
    while (inBounds(nr, nc)) {
      const p = board[nr][nc]
      if (p) {
        if (p[0] === byColor && (p[1] === 'R' || p[1] === 'Q')) return true
        break
      }
      nr += dr
      nc += dc
    }
  }

  // King adjacency
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue
      const nr = r + dr
      const nc = c + dc
      if (inBounds(nr, nc) && board[nr][nc] === `${byColor}K`) return true
    }
  }

  return false
}

export function isInCheck(board, color) {
  const k = findKing(board, color)
  if (!k) return false
  return isSquareAttacked(board, k[0], k[1], color === 'w' ? 'b' : 'w')
}

function getPseudoMoves(state, r, c) {
  const { board, castle, ep } = state
  const piece = board[r][c]
  if (!piece) return []
  const color = piece[0]
  const type = piece[1]
  const opp = color === 'w' ? 'b' : 'w'
  const moves = []

  const slide = (dirs) => {
    for (const [dr, dc] of dirs) {
      let nr = r + dr
      let nc = c + dc
      while (inBounds(nr, nc)) {
        if (!board[nr][nc]) {
          moves.push({ r1: r, c1: c, r2: nr, c2: nc })
        } else {
          if (board[nr][nc][0] === opp) {
            moves.push({ r1: r, c1: c, r2: nr, c2: nc, capture: true })
          }
          break
        }
        nr += dr
        nc += dc
      }
    }
  }

  if (type === 'P') {
    const dir = color === 'w' ? -1 : 1
    const startRow = color === 'w' ? 6 : 1
    const promRow = color === 'w' ? 0 : 7
    if (inBounds(r + dir, c) && !board[r + dir][c]) {
      moves.push({ r1: r, c1: c, r2: r + dir, c2: c, promo: r + dir === promRow })
      if (r === startRow && !board[r + dir * 2][c]) {
        moves.push({ r1: r, c1: c, r2: r + dir * 2, c2: c, doublePush: true })
      }
    }
    for (const dc of [-1, 1]) {
      const nr = r + dir
      const nc = c + dc
      if (!inBounds(nr, nc)) continue
      if (board[nr][nc]?.[0] === opp) {
        moves.push({ r1: r, c1: c, r2: nr, c2: nc, capture: true, promo: nr === promRow })
      } else if (ep && ep[0] === nr && ep[1] === nc) {
        moves.push({ r1: r, c1: c, r2: nr, c2: nc, capture: true, enPassant: true })
      }
    }
  } else if (type === 'N') {
    ;[[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]].forEach(([dr, dc]) => {
      const nr = r + dr
      const nc = c + dc
      if (inBounds(nr, nc) && board[nr][nc]?.[0] !== color) {
        moves.push({ r1: r, c1: c, r2: nr, c2: nc, capture: Boolean(board[nr][nc]) })
      }
    })
  } else if (type === 'B') {
    slide([[-1, -1], [-1, 1], [1, -1], [1, 1]])
  } else if (type === 'R') {
    slide([[-1, 0], [1, 0], [0, -1], [0, 1]])
  } else if (type === 'Q') {
    slide([[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]])
  } else if (type === 'K') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue
        const nr = r + dr
        const nc = c + dc
        if (inBounds(nr, nc) && board[nr][nc]?.[0] !== color) {
          moves.push({ r1: r, c1: c, r2: nr, c2: nc, capture: Boolean(board[nr][nc]) })
        }
      }
    }
    // Castling
    const homeRow = color === 'w' ? 7 : 0
    if (r === homeRow && c === 4 && !isSquareAttacked(board, homeRow, 4, opp)) {
      if (castle[`${color}K`] && !board[homeRow][5] && !board[homeRow][6] && board[homeRow][7] === `${color}R`) {
        if (!isSquareAttacked(board, homeRow, 5, opp) && !isSquareAttacked(board, homeRow, 6, opp)) {
          moves.push({ r1: r, c1: c, r2: homeRow, c2: 6, castle: 'K' })
        }
      }
      if (castle[`${color}Q`] && !board[homeRow][3] && !board[homeRow][2] && !board[homeRow][1] && board[homeRow][0] === `${color}R`) {
        if (!isSquareAttacked(board, homeRow, 3, opp) && !isSquareAttacked(board, homeRow, 2, opp)) {
          moves.push({ r1: r, c1: c, r2: homeRow, c2: 2, castle: 'Q' })
        }
      }
    }
  }
  return moves
}

export function applyChessMove(state, move, promoteTo = 'Q') {
  const nextBoard = cloneBoard(state.board)
  const piece = nextBoard[move.r1][move.c1]
  const color = piece[0]
  const type = piece[1]
  let captured = nextBoard[move.r2][move.c2]

  if (move.enPassant) {
    captured = nextBoard[move.r1][move.c2]
    nextBoard[move.r1][move.c2] = null
  }

  let placed = piece
  if (move.promo) placed = `${color}${promoteTo}`

  nextBoard[move.r2][move.c2] = placed
  nextBoard[move.r1][move.c1] = null

  if (move.castle === 'K') {
    nextBoard[move.r1][5] = nextBoard[move.r1][7]
    nextBoard[move.r1][7] = null
  } else if (move.castle === 'Q') {
    nextBoard[move.r1][3] = nextBoard[move.r1][0]
    nextBoard[move.r1][0] = null
  }

  const nextCastle = { ...state.castle }
  if (type === 'K') {
    nextCastle[`${color}K`] = false
    nextCastle[`${color}Q`] = false
  }
  if (piece === 'wR' && move.r1 === 7 && move.c1 === 7) nextCastle.wK = false
  if (piece === 'wR' && move.r1 === 7 && move.c1 === 0) nextCastle.wQ = false
  if (piece === 'bR' && move.r1 === 0 && move.c1 === 7) nextCastle.bK = false
  if (piece === 'bR' && move.r1 === 0 && move.c1 === 0) nextCastle.bQ = false
  if (captured === 'wR' && move.r2 === 7 && move.c2 === 7) nextCastle.wK = false
  if (captured === 'wR' && move.r2 === 7 && move.c2 === 0) nextCastle.wQ = false
  if (captured === 'bR' && move.r2 === 0 && move.c2 === 7) nextCastle.bK = false
  if (captured === 'bR' && move.r2 === 0 && move.c2 === 0) nextCastle.bQ = false

  const nextEp = move.doublePush ? [(move.r1 + move.r2) / 2, move.c1] : null

  return {
    nextState: {
      board: nextBoard,
      turn: color === 'w' ? 'b' : 'w',
      castle: nextCastle,
      ep: nextEp,
      halfMove: captured || type === 'P' ? 0 : state.halfMove + 1,
    },
    captured,
    movedPiece: piece,
  }
}

export function getLegalMovesForSquare(state, r, c) {
  const piece = state.board[r][c]
  if (!piece || piece[0] !== state.turn) return []
  return getPseudoMoves(state, r, c).filter((mv) => {
    const { nextState } = applyChessMove(state, mv)
    return !isInCheck(nextState.board, state.turn)
  })
}

export function getAllLegalMoves(state) {
  const all = []
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (state.board[r][c]?.[0] === state.turn) {
        all.push(...getLegalMovesForSquare(state, r, c))
      }
    }
  }
  return all
}

export function formatMoveNotation(move, movedPiece, captured, nextState) {
  if (move.castle === 'K') return 'O-O'
  if (move.castle === 'Q') return 'O-O-O'
  const type = movedPiece[1]
  const dest = `${FILES[move.c2]}${8 - move.r2}`
  const isCap = Boolean(captured) || move.enPassant
  const check = isInCheck(nextState.board, nextState.turn)
  const oppLegal = getAllLegalMoves(nextState).length
  const suffix = oppLegal === 0 && check ? '#' : check ? '+' : ''
  const promo = move.promo ? '=Q' : ''
  if (type === 'P') {
    return `${isCap ? `${FILES[move.c1]}x` : ''}${dest}${promo}${suffix}`
  }
  return `${type}${isCap ? 'x' : ''}${dest}${suffix}`
}

function evaluateBoard(board) {
  let score = 0
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c]
      if (!p) continue
      const sign = p[0] === 'b' ? 1 : -1 // Positive favors Black AI
      let val = PIECE_VALUES[p[1]] || 0
      // Center bonus
      const centerDist = Math.abs(3.5 - r) + Math.abs(3.5 - c)
      if (p[1] !== 'K') val += Math.round((7 - centerDist) * 5)
      if (p[1] === 'P') val += (p[0] === 'b' ? r : 7 - r) * 6
      score += sign * val
    }
  }
  return score
}

export function pickBestAiMove(state, difficulty = 'normal') {
  const moves = getAllLegalMoves(state)
  if (!moves.length) return null
  if (difficulty === 'easy') {
    const caps = moves.filter((m) => m.capture)
    if (caps.length && Math.random() < 0.7) return caps[Math.floor(Math.random() * caps.length)]
    return moves[Math.floor(Math.random() * moves.length)]
  }

  // 2-Ply Alpha-Beta search for tactical captures & checkmate avoidance
  let bestScore = -Infinity
  let bestMoves = []
  for (const mv of moves) {
    const { nextState } = applyChessMove(state, mv)
    const oppMoves = getAllLegalMoves(nextState)
    let score
    if (!oppMoves.length) {
      score = isInCheck(nextState.board, nextState.turn) ? 99999 : 0
    } else if (difficulty === 'hard') {
      let minReply = Infinity
      for (const reply of oppMoves) {
        const afterReply = applyChessMove(nextState, reply).nextState
        const evalVal = evaluateBoard(afterReply.board)
        if (evalVal < minReply) minReply = evalVal
      }
      score = minReply
    } else {
      score = evaluateBoard(nextState.board) + (mv.capture ? 18 : 0)
    }

    if (score > bestScore) {
      bestScore = score
      bestMoves = [mv]
    } else if (Math.abs(score - bestScore) <= (difficulty === 'hard' ? 4 : 18)) {
      bestMoves.push(mv)
    }
  }
  return bestMoves[Math.floor(Math.random() * bestMoves.length)] || moves[0]
}

export function explainChessPiece(piece) {
  if (!piece) return null
  const isW = piece[0] === 'w'
  const label = isW ? 'White' : 'Black'
  const rules = {
    P: { title: `${label} Pawn (Pyada)`, tip: 'Sidha 1 ya shuru me 2 kadam aage chalta hai; tirchha (diagonal) maarta hai.' },
    R: { title: `${label} Rook (Haathi)`, tip: 'Sidhi line me (+ plus direction) aage, peeche, daayein-baayein kitna bhi chalta hai.' },
    N: { title: `${label} Knight (Ghoda)`, tip: 'L-shape (2.5 ghar) chalta hai aur dusre pieces ke upar se jump kar sakta hai!' },
    B: { title: `${label} Bishop (Oont)`, tip: 'Tirchhi line (X diagonal) me same color ke ghar par kitna bhi chalta hai.' },
    Q: { title: `${label} Queen (Wazir)`, tip: 'Sabse taqatwar! Sidha + Tirchha har disha me kitne bhi ghar chal sakti hai.' },
    K: { title: `${label} King (Raja)`, tip: 'Har disha me sirf 1 ghar chalta hai. Ise Check/Checkmate se bachana hota hai!' },
  }
  return rules[piece[1]] || null
}

export function getTopMoveSuggestions(state, count = 3) {
  const moves = getAllLegalMoves(state)
  if (!moves.length) return []
  const turnSign = state.turn === 'b' ? 1 : -1

  const scored = moves.map((mv) => {
    const { nextState, captured, movedPiece } = applyChessMove(state, mv)
    const notation = formatMoveNotation(mv, movedPiece, captured, nextState)
    const oppMoves = getAllLegalMoves(nextState)
    const givesCheck = isInCheck(nextState.board, nextState.turn)
    const isMate = givesCheck && oppMoves.length === 0

    let score = evaluateBoard(nextState.board) * turnSign
    if (isMate) score += 50000
    else if (givesCheck) score += 95
    if (captured) score += (PIECE_VALUES[captured[1]] || 100) * 0.45
    if (mv.castle) score += 85

    let reason = 'Safe positional move'
    if (isMate) reason = 'Checkmate in 1!'
    else if (captured) reason = `Captures ${captured[1] === 'Q' ? 'Queen' : captured[1] === 'R' ? 'Rook' : captured[1] === 'N' ? 'Knight' : captured[1] === 'B' ? 'Bishop' : 'Pawn'}!`
    else if (givesCheck) reason = 'Gives Check to King!'
    else if (mv.castle) reason = 'King safety + Rook active'
    else if (mv.r2 >= 2 && mv.r2 <= 5 && mv.c2 >= 2 && mv.c2 <= 5) reason = 'Controls board center'
    else if (movedPiece[1] === 'N' || movedPiece[1] === 'B') reason = 'Develops active piece'

    return { move: mv, notation, score, reason }
  })

  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, count)
}

