import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Flame, Maximize2, Minimize2, Shield, Swords, Users, Cpu } from 'lucide-react'
import { playSfx, unlockArcadeAudio } from '../../services/arcadeSound.js'

const W = 960
const H = 480
const GROUND_Y = 398

export const TEKKEN_FIGHTERS = [
  {
    id: 'jin',
    name: 'JIN KAZAMA',
    icon: '⚡',
    style: 'Kazama Style Karate',
    hair: '#111827',
    skin: '#F1C27D',
    top: '#1E293B',
    pants: '#0F172A',
    accent: '#EF4444',
    glow: '#38BDF8',
    specialName: 'ELECTRIC WIND FIST',
    speed: 5.4,
    power: 1.08,
  },
  {
    id: 'kazuya',
    name: 'KAZUYA MISHIMA',
    icon: '😈',
    style: 'Mishima Karate',
    hair: '#0F172A',
    skin: '#E0AC69',
    top: '#4C1D95',
    pants: '#1E1B4B',
    accent: '#F59E0B',
    glow: '#A855F7',
    specialName: 'DEVIL UPPERCUT',
    speed: 5.1,
    power: 1.15,
  },
  {
    id: 'hwoarang',
    name: 'HWOARANG',
    icon: '🌪️',
    style: 'Taekwondo Master',
    hair: '#EA580C',
    skin: '#F5CBA7',
    top: '#F8FAFC',
    pants: '#1D4ED8',
    accent: '#38BDF8',
    glow: '#06B6D4',
    specialName: 'TORNADO SPIN KICK',
    speed: 6.1,
    power: 1.0,
  },
  {
    id: 'king',
    name: 'KING',
    icon: '🐯',
    style: 'Lucha Libre Wrestling',
    hair: '#D97706',
    skin: '#D97706',
    top: '#92400E',
    pants: '#FACC15',
    accent: '#EF4444',
    glow: '#F59E0B',
    mask: true,
    specialName: 'GIANT JAGUAR SLAM',
    speed: 4.7,
    power: 1.22,
  },
  {
    id: 'paul',
    name: 'PAUL PHOENIX',
    icon: '🔥',
    style: 'Judo & Burning Fist',
    hair: '#FACC15',
    skin: '#F1C27D',
    top: '#DC2626',
    pants: '#991B1B',
    accent: '#FBBF24',
    glow: '#F97316',
    tallHair: true,
    specialName: 'BURNING DEATH FIST',
    speed: 4.9,
    power: 1.24,
  },
  {
    id: 'nina',
    name: 'NINA WILLIAMS',
    icon: '💜',
    style: 'Assassin Aikido',
    hair: '#FDE047',
    skin: '#FDE6C4',
    top: '#7E22CE',
    pants: '#581C87',
    accent: '#EC4899',
    glow: '#E879F9',
    specialName: 'BLONDE BOMB FLURRY',
    speed: 6.2,
    power: 0.98,
  },
]

const STAGES = [
  { id: 'dojo', name: 'Mishima Dojo', icon: '⛩️', skyTop: '#0F172A', skyBot: '#451232', floor: '#78350F', accent: '#F59E0B' },
  { id: 'kyoto', name: 'Kyoto Midnight', icon: '🌙', skyTop: '#040B1A', skyBot: '#1E1B4B', floor: '#1E293B', accent: '#38BDF8' },
  { id: 'helipad', name: 'Skyline Helipad', icon: '🚁', skyTop: '#050814', skyBot: '#132A3E', floor: '#334155', accent: '#10B981' },
  { id: 'tiger', name: 'Crimson Arena', icon: '🏟️', skyTop: '#1A060B', skyBot: '#450A0A', floor: '#292524', accent: '#F43F5E' },
]

function makeFighterState(def, x, facing) {
  return {
    def,
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    trailHp: 100,
    rage: 35,
    state: 'idle', // idle | walk | jump | block | jab | kick | special | hit | ko
    stateTimer: 0,
    hitRegistered: false,
    combo: 0,
    comboTimer: 0,
    wins: 0,
  }
}

export default function Tekken3Game({
  difficulty = 'normal',
  paused = false,
  isFullscreen = false,
  onToggleFullscreen,
  onScore,
  on2PScore,
  onMatchEnd,
}) {
  const [screen, setScreen] = useState('select') // 'select' | 'fight'
  const [vsMode, setVsMode] = useState('cpu') // 'cpu' | '2p'
  const [p1Idx, setP1Idx] = useState(0)
  const [p2Idx, setP2Idx] = useState(1)
  const [stageIdx, setStageIdx] = useState(0)

  const canvasRef = useRef(null)
  const keysRef = useRef({})
  const touchRef = useRef({
    p1: { left: false, right: false, up: false, down: false },
    p2: { left: false, right: false, up: false, down: false },
  })
  const actionQueueRef = useRef([])
  const gameStateRef = useRef(null)
  const endedRef = useRef(false)

  const initFight = useCallback(() => {
    unlockArcadeAudio()
    endedRef.current = false
    const f1 = TEKKEN_FIGHTERS[p1Idx] || TEKKEN_FIGHTERS[0]
    const f2 = TEKKEN_FIGHTERS[p2Idx] || TEKKEN_FIGHTERS[1]
    gameStateRef.current = {
      p1: makeFighterState(f1, 260, 1),
      p2: makeFighterState(f2, W - 260, -1),
      stage: STAGES[stageIdx] || STAGES[0],
      round: 1,
      roundsToWin: 2,
      timer: 99,
      timerFrames: 0,
      banner: 'ROUND 1',
      bannerSub: 'GET READY FOR THE NEXT BATTLE!',
      bannerFrames: 95,
      hitStop: 0,
      shake: 0,
      sparks: [],
      projectiles: [],
      score: 0,
      aiCooldown: 18,
    }
    setScreen('fight')
    playSfx('score')
  }, [p1Idx, p2Idx, stageIdx])

  const triggerAction = useCallback((who, move) => {
    unlockArcadeAudio()
    actionQueueRef.current.push({ who, move })
  }, [])

  // Keyboard bindings
  useEffect(() => {
    const onDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && screen === 'fight') {
        e.preventDefault()
      }
      keysRef.current[e.code] = true

      if (screen !== 'fight' || paused) return
      // P1 attacks
      if (e.code === 'KeyJ' || e.code === 'KeyF') triggerAction('p1', 'jab')
      else if (e.code === 'KeyK' || e.code === 'KeyG') triggerAction('p1', 'kick')
      else if (e.code === 'KeyL' || e.code === 'Space' || e.code === 'KeyH') triggerAction('p1', 'special')
      // P2 attacks (in 2P mode)
      if (vsMode === '2p') {
        if (e.code === 'Numpad1' || e.code === 'Comma') triggerAction('p2', 'jab')
        else if (e.code === 'Numpad2' || e.code === 'Period') triggerAction('p2', 'kick')
        else if (e.code === 'Numpad3' || e.code === 'Slash' || e.code === 'Enter') triggerAction('p2', 'special')
      }
    }
    const onUp = (e) => {
      keysRef.current[e.code] = false
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
    }
  }, [screen, paused, vsMode, triggerAction])

  // Main 60FPS Tekken Fighting Loop
  useEffect(() => {
    if (screen !== 'fight') return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0

    const spawnSparks = (x, y, color, count = 12) => {
      const gs = gameStateRef.current
      if (!gs) return
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2
        const spd = 2.5 + Math.random() * 6.5
        gs.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.5,
          life: 16 + Math.floor(Math.random() * 12),
          color,
          size: 2.5 + Math.random() * 3.5,
        })
      }
    }

    const startMove = (f, move) => {
      if (f.state === 'hit' || f.state === 'ko') return
      if (f.state === 'jab' || f.state === 'kick' || f.state === 'special') return
      if (move === 'special' && f.rage < 40) {
        move = 'kick'
      }
      f.state = move
      f.hitRegistered = false
      if (move === 'jab') {
        f.stateTimer = 18
        f.vx = f.facing * 2.5
        playSfx('punch')
      } else if (move === 'kick') {
        f.stateTimer = 24
        f.vx = f.facing * 4.2
        playSfx('kick')
      } else if (move === 'special') {
        f.rage = Math.max(0, f.rage - 40)
        f.stateTimer = 34
        f.vx = f.facing * 7.5
        if (f.y >= GROUND_Y - 2) f.vy = -7.5
        const gs = gameStateRef.current
        if (gs) {
          gs.projectiles.push({
            owner: f === gs.p1 ? 'p1' : 'p2',
            x: f.x + f.facing * 40,
            y: f.y - 72,
            vx: f.facing * 11,
            life: 28,
            color: f.def.glow,
          })
        }
        playSfx('special')
      }
    }

    const applyHit = (attacker, defender, rawDmg, knockX, knockY, isSpecial = false) => {
      const gs = gameStateRef.current
      if (!gs || defender.state === 'ko') return
      const blocked = defender.state === 'block'
      const dmg = blocked ? Math.max(2, Math.round(rawDmg * 0.2)) : Math.round(rawDmg * attacker.def.power)

      defender.hp = Math.max(0, defender.hp - dmg)
      attacker.rage = Math.min(100, attacker.rage + (blocked ? 6 : 16))
      defender.rage = Math.min(100, defender.rage + 10)

      if (!blocked) {
        defender.state = defender.hp <= 0 ? 'ko' : 'hit'
        defender.stateTimer = defender.hp <= 0 ? 120 : isSpecial ? 26 : 16
        defender.vx = attacker.facing * knockX
        if (knockY < 0) defender.vy = knockY
        attacker.combo += 1
        attacker.comboTimer = 95
        gs.hitStop = isSpecial ? 5 : 2
        gs.shake = isSpecial ? 11 : 5
        if (attacker === gs.p1) {
          gs.score += dmg * 15 + attacker.combo * 40
          onScore?.(gs.score)
        }
        spawnSparks(defender.x, defender.y - 75, isSpecial ? attacker.def.glow : '#FBBF24', isSpecial ? 22 : 12)
        playSfx(defender.hp <= 0 ? 'ko' : isSpecial ? 'special' : 'hit')
      } else {
        defender.vx = attacker.facing * (knockX * 0.45)
        spawnSparks(defender.x - defender.facing * 18, defender.y - 75, '#38BDF8', 7)
        playSfx('block')
      }
    }

    const resetRound = (gs) => {
      gs.p1.x = 260
      gs.p1.y = GROUND_Y
      gs.p1.vx = 0
      gs.p1.vy = 0
      gs.p1.hp = 100
      gs.p1.trailHp = 100
      gs.p1.state = 'idle'
      gs.p1.stateTimer = 0

      gs.p2.x = W - 260
      gs.p2.y = GROUND_Y
      gs.p2.vx = 0
      gs.p2.vy = 0
      gs.p2.hp = 100
      gs.p2.trailHp = 100
      gs.p2.state = 'idle'
      gs.p2.stateTimer = 0

      gs.timer = 99
      gs.timerFrames = 0
      gs.projectiles = []
      gs.banner = gs.p1.wins === gs.roundsToWin - 1 && gs.p2.wins === gs.roundsToWin - 1 ? 'FINAL ROUND' : `ROUND ${gs.round}`
      gs.bannerSub = 'FIGHT!'
      gs.bannerFrames = 80
    }

    const step = () => {
      const gs = gameStateRef.current
      if (!gs) return

      if (!paused) {
        if (gs.hitStop > 0) {
          gs.hitStop -= 1
        } else {
          // Process queued attack actions
          while (actionQueueRef.current.length > 0) {
            const act = actionQueueRef.current.shift()
            if (gs.bannerFrames > 45) continue
            if (act.who === 'p1') startMove(gs.p1, act.move)
            else if (act.who === 'p2') startMove(gs.p2, act.move)
          }

          if (gs.bannerFrames > 0) {
            gs.bannerFrames -= 1
          } else if (gs.p1.state !== 'ko' && gs.p2.state !== 'ko') {
            // Round clock
            gs.timerFrames += 1
            if (gs.timerFrames >= 60) {
              gs.timerFrames = 0
              gs.timer = Math.max(0, gs.timer - 1)
            }
          }

          const k = keysRef.current
          const t1 = touchRef.current.p1
          const t2 = touchRef.current.p2
          const freezeInputs = gs.bannerFrames > 42 || gs.p1.state === 'ko' || gs.p2.state === 'ko'

          // P1 movement
          if (!freezeInputs && (gs.p1.state === 'idle' || gs.p1.state === 'walk' || gs.p1.state === 'block' || gs.p1.state === 'jump')) {
            const left = k.KeyA || t1.left || (vsMode === 'cpu' && k.ArrowLeft)
            const right = k.KeyD || t1.right || (vsMode === 'cpu' && k.ArrowRight)
            const jump = k.KeyW || t1.up || (vsMode === 'cpu' && k.ArrowUp)
            const block = k.KeyS || t1.down || (vsMode === 'cpu' && k.ArrowDown)

            if (block && gs.p1.y >= GROUND_Y - 1) {
              gs.p1.state = 'block'
              gs.p1.vx *= 0.6
            } else {
              if (left) {
                gs.p1.vx = -gs.p1.def.speed
                if (gs.p1.y >= GROUND_Y - 1) gs.p1.state = 'walk'
              } else if (right) {
                gs.p1.vx = gs.p1.def.speed
                if (gs.p1.y >= GROUND_Y - 1) gs.p1.state = 'walk'
              } else {
                gs.p1.vx *= 0.72
                if (gs.p1.y >= GROUND_Y - 1) gs.p1.state = 'idle'
              }
              if (jump && gs.p1.y >= GROUND_Y - 1) {
                gs.p1.vy = -14.5
                gs.p1.state = 'jump'
              }
            }
          }

          // P2 or CPU AI
          if (!freezeInputs) {
            if (vsMode === '2p') {
              if (gs.p2.state === 'idle' || gs.p2.state === 'walk' || gs.p2.state === 'block' || gs.p2.state === 'jump') {
                const left = k.ArrowLeft || t2.left
                const right = k.ArrowRight || t2.right
                const jump = k.ArrowUp || t2.up
                const block = k.ArrowDown || t2.down
                if (block && gs.p2.y >= GROUND_Y - 1) {
                  gs.p2.state = 'block'
                  gs.p2.vx *= 0.6
                } else {
                  if (left) {
                    gs.p2.vx = -gs.p2.def.speed
                    if (gs.p2.y >= GROUND_Y - 1) gs.p2.state = 'walk'
                  } else if (right) {
                    gs.p2.vx = gs.p2.def.speed
                    if (gs.p2.y >= GROUND_Y - 1) gs.p2.state = 'walk'
                  } else {
                    gs.p2.vx *= 0.72
                    if (gs.p2.y >= GROUND_Y - 1) gs.p2.state = 'idle'
                  }
                  if (jump && gs.p2.y >= GROUND_Y - 1) {
                    gs.p2.vy = -14.5
                    gs.p2.state = 'jump'
                  }
                }
              }
            } else if (gs.p2.state === 'idle' || gs.p2.state === 'walk' || gs.p2.state === 'block') {
              const dist = Math.abs(gs.p2.x - gs.p1.x)
              const dir = gs.p1.x < gs.p2.x ? -1 : 1
              const agg = difficulty === 'hard' ? 0.085 : difficulty === 'easy' ? 0.025 : 0.05

              if (gs.aiCooldown > 0) gs.aiCooldown -= 1

              if (dist > 105) {
                gs.p2.vx = dir * (gs.p2.def.speed * (difficulty === 'easy' ? 0.68 : 0.88))
                gs.p2.state = 'walk'
              } else {
                gs.p2.vx *= 0.7
                gs.p2.state = 'idle'
                if (
                  (gs.p1.state === 'jab' || gs.p1.state === 'kick' || gs.p1.state === 'special') &&
                  Math.random() < (difficulty === 'hard' ? 0.55 : 0.25)
                ) {
                  gs.p2.state = 'block'
                } else if (gs.aiCooldown === 0 && Math.random() < agg * 3) {
                  const roll = Math.random()
                  if (gs.p2.rage >= 55 && roll < 0.25) startMove(gs.p2, 'special')
                  else if (roll < 0.6) startMove(gs.p2, 'kick')
                  else startMove(gs.p2, 'jab')
                  gs.aiCooldown = difficulty === 'hard' ? 16 : difficulty === 'easy' ? 42 : 26
                }
              }
            }
          }

          // Update both fighters physics & hit detection
          ;[
            [gs.p1, gs.p2],
            [gs.p2, gs.p1],
          ].forEach(([f, foe]) => {
            f.trailHp += (f.hp - f.trailHp) * 0.12
            if (f.comboTimer > 0) {
              f.comboTimer -= 1
              if (f.comboTimer === 0) f.combo = 0
            }

            if (f.state !== 'jab' && f.state !== 'kick' && f.state !== 'special' && f.state !== 'hit' && f.state !== 'ko') {
              f.facing = foe.x >= f.x ? 1 : -1
            }

            if (f.stateTimer > 0) {
              f.stateTimer -= 1
              // Active melee hit window
              if (!f.hitRegistered && (f.state === 'jab' || f.state === 'kick' || f.state === 'special')) {
                const reach = f.state === 'kick' ? 116 : f.state === 'special' ? 132 : 96
                const dx = (foe.x - f.x) * f.facing
                const dy = Math.abs(foe.y - f.y)
                if (dx >= -15 && dx <= reach && dy < 72 && f.stateTimer <= (f.state === 'jab' ? 13 : 18)) {
                  f.hitRegistered = true
                  if (f.state === 'jab') applyHit(f, foe, 8, 5.5, 0, false)
                  else if (f.state === 'kick') applyHit(f, foe, 14, 9.5, -5.5, false)
                  else applyHit(f, foe, 24, 13, -9, true)
                }
              }
              if (f.stateTimer === 0 && f.state !== 'ko') {
                f.state = f.y < GROUND_Y ? 'jump' : 'idle'
              }
            }

            f.x += f.vx
            f.y += f.vy
            if (f.y < GROUND_Y) {
              f.vy += 0.78
            } else {
              f.y = GROUND_Y
              f.vy = 0
            }
            if (f.state === 'hit' || f.state === 'ko' || f.state === 'jab' || f.state === 'kick') {
              f.vx *= 0.86
            }
            f.x = Math.max(58, Math.min(W - 58, f.x))
          })

          // Body pushbox separation
          const sep = 58
          const dxBody = gs.p2.x - gs.p1.x
          if (Math.abs(dxBody) < sep && Math.abs(gs.p2.y - gs.p1.y) < 60) {
            const push = (sep - Math.abs(dxBody)) / 2
            const sign = dxBody >= 0 ? 1 : -1
            gs.p1.x = Math.max(58, gs.p1.x - sign * push)
            gs.p2.x = Math.min(W - 58, gs.p2.x + sign * push)
          }

          // Projectiles update
          gs.projectiles = gs.projectiles.filter((pr) => {
            pr.x += pr.vx
            pr.life -= 1
            const target = pr.owner === 'p1' ? gs.p2 : gs.p1
            const attacker = pr.owner === 'p1' ? gs.p1 : gs.p2
            if (Math.abs(pr.x - target.x) < 42 && Math.abs(pr.y - (target.y - 70)) < 58 && target.state !== 'ko') {
              applyHit(attacker, target, 12, 8, -4, true)
              return false
            }
            return pr.life > 0 && pr.x > 0 && pr.x < W
          })

          // Sparks update
          gs.sparks = gs.sparks.filter((sp) => {
            sp.x += sp.vx
            sp.y += sp.vy
            sp.vy += 0.25
            sp.life -= 1
            return sp.life > 0
          })

          if (gs.shake > 0) gs.shake *= 0.82
          if (gs.shake < 0.3) gs.shake = 0

          // Check Round End (KO or Timer = 0)
          if (!endedRef.current && (gs.p1.hp <= 0 || gs.p2.hp <= 0 || gs.timer <= 0)) {
            if (gs.bannerFrames === 0 && !gs.roundOverHandled) {
              gs.roundOverHandled = true
              const p1WonRound = gs.p2.hp <= 0 || (gs.timer <= 0 && gs.p1.hp >= gs.p2.hp)
              if (p1WonRound) gs.p1.wins += 1
              else gs.p2.wins += 1

              on2PScore?.({ p1: gs.p1.wins, p2: gs.p2.wins })
              if (p1WonRound) {
                gs.score += 500 + Math.round(gs.p1.hp * 8)
                onScore?.(gs.score)
              }

              gs.banner = gs.timer <= 0 ? 'TIME OVER' : gs.p1.hp === 100 || gs.p2.hp === 100 ? 'PERFECT K.O.!' : 'K.O.!'
              gs.bannerSub = p1WonRound ? `${gs.p1.def.name} WINS THE ROUND` : `${gs.p2.def.name} WINS THE ROUND`
              gs.bannerFrames = 110

              setTimeout(() => {
                const cur = gameStateRef.current
                if (!cur || endedRef.current) return
                cur.roundOverHandled = false
                if (cur.p1.wins >= cur.roundsToWin || cur.p2.wins >= cur.roundsToWin) {
                  endedRef.current = true
                  const p1MatchWin = cur.p1.wins >= cur.roundsToWin
                  onMatchEnd?.({
                    won: p1MatchWin,
                    score: cur.score,
                    winnerLabel: p1MatchWin
                      ? `${cur.p1.def.name} Wins the Match (${cur.p1.wins}-${cur.p2.wins})!`
                      : `${cur.p2.def.name} Wins (${cur.p2.wins}-${cur.p1.wins})!`,
                  })
                } else {
                  cur.round += 1
                  resetRound(cur)
                }
              }, 1750)
            }
          }
        }
      }

      /* ---------------- RENDER TEKKEN 3 ARENA ---------------- */
      const st = gs.stage
      ctx.save()
      if (gs.shake > 0) {
        ctx.translate((Math.random() - 0.5) * gs.shake, (Math.random() - 0.5) * gs.shake)
      }

      drawStageBackground(ctx, st)

      // Draw Fighters
      drawFighter(ctx, gs.p1)
      drawFighter(ctx, gs.p2)

      // Draw Projectiles
      gs.projectiles.forEach((pr) => {
        ctx.save()
        ctx.shadowColor = pr.color
        ctx.shadowBlur = 18
        ctx.fillStyle = '#FFFFFF'
        ctx.beginPath()
        ctx.arc(pr.x, pr.y, 13, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = pr.color
        ctx.lineWidth = 5
        ctx.stroke()
        ctx.restore()
      })

      // Draw Hit Sparks
      gs.sparks.forEach((sp) => {
        ctx.fillStyle = sp.color
        ctx.globalAlpha = Math.min(1, sp.life / 16)
        ctx.beginPath()
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2)
        ctx.fill()
      })
      ctx.globalAlpha = 1

      // Draw Classic Tekken 3 Arcade HUD Bars
      drawArcadeHud(ctx, gs)

      // Center Big Announcement Banner
      if (gs.bannerFrames > 0 && gs.banner) {
        ctx.save()
        ctx.textAlign = 'center'
        ctx.fillStyle = 'rgba(0,0,0,0.52)'
        ctx.fillRect(0, 175, W, 92)
        ctx.font = '900 46px "Space Grotesk", sans-serif'
        ctx.fillStyle = '#FACC15'
        ctx.shadowColor = '#EF4444'
        ctx.shadowBlur = 18
        ctx.fillText(gs.banner, W / 2, 224)
        if (gs.bannerSub) {
          ctx.font = '700 15px "JetBrains Mono", monospace'
          ctx.shadowBlur = 0
          ctx.fillStyle = '#F8FAFC'
          ctx.fillText(gs.bannerSub, W / 2, 250)
        }
        ctx.restore()
      }

      ctx.restore()
      raf = requestAnimationFrame(step)
    }

    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [screen, paused, difficulty, vsMode, onScore, on2PScore, onMatchEnd])

  const setPad = (who, dir, val) => {
    if (val) unlockArcadeAudio()
    touchRef.current[who][dir] = val
  }

  /* ---------------- CHARACTER SELECT SCREEN ---------------- */
  if (screen === 'select') {
    const f1 = TEKKEN_FIGHTERS[p1Idx]
    const f2 = TEKKEN_FIGHTERS[p2Idx]
    return (
      <div className="w-full max-w-4xl mx-auto rounded-2xl border border-amber-400/35 bg-[#090D1C]/95 p-4 sm:p-6 space-y-5 shadow-[0_0_50px_rgba(245,158,11,0.2)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <div className="font-mono text-[10.5px] uppercase tracking-widest text-amber-400">
              Iron Fist Arcade · 60FPS Arena
            </div>
            <h3 className="font-display font-bold text-xl sm:text-2xl text-white">
              TEKKEN 3 — Select Fighter &amp; Stage
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setVsMode('cpu')}
              className={`inline-flex items-center gap-1.5 px-3 h-8 rounded-lg font-mono text-xs border ${
                vsMode === 'cpu' ? 'border-amber-400 bg-amber-500/20 text-amber-300 font-bold' : 'border-white/15 text-slate-300'
              }`}
            >
              <Cpu size={13} /> 1P vs CPU
            </button>
            <button
              type="button"
              onClick={() => setVsMode('2p')}
              className={`inline-flex items-center gap-1.5 px-3 h-8 rounded-lg font-mono text-xs border ${
                vsMode === '2p' ? 'border-rose-400 bg-rose-500/20 text-rose-300 font-bold' : 'border-white/15 text-slate-300'
              }`}
            >
              <Users size={13} /> 2P Local
            </button>
            {onToggleFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-sky-400/40 bg-sky-500/15 text-sky-300 font-mono text-xs"
              >
                {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                <span>{isFullscreen ? 'Exit Full' : 'Full Screen'}</span>
              </button>
            )}
          </div>
        </div>

        {/* VS Matchup Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-sky-400/35 bg-sky-500/10 p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl shadow shrink-0 border border-white/20"
                style={{ backgroundColor: `${f1.accent}33` }}
              >
                {f1.icon}
              </span>
              <div className="min-w-0">
                <div className="font-mono text-[10px] text-sky-300">PLAYER 1</div>
                <div className="font-display font-bold text-base sm:text-lg text-white truncate">{f1.name}</div>
                <div className="font-mono text-[10.5px] text-slate-300 truncate">{f1.style}</div>
              </div>
            </div>
            <span className="px-2.5 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-bold text-white shadow shrink-0" style={{ backgroundColor: f1.accent }}>
              P1
            </span>
          </div>

          <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl shadow shrink-0 border border-white/20"
                style={{ backgroundColor: `${f2.accent}33` }}
              >
                {f2.icon}
              </span>
              <div className="min-w-0">
                <div className="font-mono text-[10px] text-rose-300">{vsMode === '2p' ? 'PLAYER 2' : 'CPU RIVAL'}</div>
                <div className="font-display font-bold text-base sm:text-lg text-white truncate">{f2.name}</div>
                <div className="font-mono text-[10.5px] text-slate-300 truncate">{f2.style}</div>
              </div>
            </div>
            <span className="px-2.5 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-bold text-white shadow shrink-0" style={{ backgroundColor: f2.accent }}>
              {vsMode === '2p' ? 'P2' : 'CPU'}
            </span>
          </div>
        </div>

        {/* 6 Fighter Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
          {TEKKEN_FIGHTERS.map((f, idx) => {
            const isP1 = p1Idx === idx
            const isP2 = p2Idx === idx
            return (
              <div
                key={f.id}
                className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 transition-all ${
                  isP1
                    ? 'border-sky-400 bg-sky-500/15'
                    : isP2
                      ? 'border-rose-400 bg-rose-500/15'
                      : 'border-white/10 bg-white/5'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-xl border border-white/15 shrink-0"
                      style={{ backgroundColor: `${f.accent}28` }}
                    >
                      {f.icon}
                    </span>
                    <div className="h-1.5 flex-1 rounded-full" style={{ backgroundColor: f.accent }} />
                  </div>
                  <div className="font-display font-bold text-xs text-white truncate">{f.name}</div>
                  <div className="text-[10px] text-slate-400 truncate">{f.style}</div>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => { unlockArcadeAudio(); playSfx('click'); setP1Idx(idx) }}
                    className={`flex-1 h-7 rounded text-[10px] font-mono font-bold ${
                      isP1 ? 'bg-sky-500 text-white' : 'bg-white/10 text-slate-300 hover:bg-sky-500/40'
                    }`}
                  >
                    P1
                  </button>
                  <button
                    type="button"
                    onClick={() => { unlockArcadeAudio(); playSfx('click'); setP2Idx(idx) }}
                    className={`flex-1 h-7 rounded text-[10px] font-mono font-bold ${
                      isP2 ? 'bg-rose-500 text-white' : 'bg-white/10 text-slate-300 hover:bg-rose-500/40'
                    }`}
                  >
                    {vsMode === '2p' ? 'P2' : 'CPU'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {/* Stage Picker + Fight Button */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-1.5">
            {STAGES.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => { unlockArcadeAudio(); playSfx('click'); setStageIdx(idx) }}
                className={`inline-flex items-center gap-1.5 px-3 h-8 rounded-lg font-mono text-xs border ${
                  stageIdx === idx
                    ? 'border-amber-400 bg-amber-500/20 text-amber-300 font-semibold'
                    : 'border-white/10 bg-white/5 text-slate-300'
                }`}
              >
                <span>{st.icon}</span>
                <span>{st.name}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={initFight}
            className="inline-flex items-center gap-2 px-6 h-11 rounded-xl bg-gradient-to-r from-amber-500 via-rose-500 to-violet-600 text-white font-display font-bold text-sm shadow-[0_0_30px_rgba(245,158,11,0.45)] hover:scale-[1.02] transition-transform"
          >
            <Swords size={16} />
            <span>START FIGHT!</span>
          </button>
        </div>
      </div>
    )
  }

  /* ---------------- ACTIVE FIGHT ARENA ---------------- */
  return (
    <div className={`w-full flex flex-col items-center justify-between gap-2.5 ${isFullscreen ? 'h-full' : 'max-w-5xl mx-auto'}`}>
      {/* Arena Canvas Container */}
      <div className={`relative w-full overflow-hidden rounded-2xl border border-amber-400/35 bg-black shadow-2xl ${isFullscreen ? 'flex-1 flex items-center justify-center' : ''}`}>
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className={`w-full h-auto block select-none ${isFullscreen ? 'max-h-[calc(100vh-170px)] object-contain mx-auto' : ''}`}
        />

        {/* Top-right Arena quick controls */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScreen('select')}
            className="px-2.5 h-7 rounded-lg bg-black/70 border border-white/20 font-mono text-[10px] text-slate-200 hover:border-amber-400"
          >
            Fighters
          </button>
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              title="Toggle Full Screen"
              className="px-2.5 h-7 rounded-lg bg-black/70 border border-sky-400/40 font-mono text-[10px] text-sky-300 inline-flex items-center gap-1"
            >
              {isFullscreen ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
              <span>{isFullscreen ? 'Exit Full' : 'Full Screen'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Responsive Mobile & Desktop Arcade Pad */}
      <div className="w-full rounded-2xl border border-white/10 bg-[#0B1022]/95 px-2.5 sm:px-4 py-2.5 flex items-center justify-between gap-2 sm:gap-4 select-none touch-none shadow-xl">
        {/* Left Ergonomic D-Pad */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {[
            { label: '◀', sub: 'BACK', dir: 'left' },
            { label: '▲', sub: 'JUMP', dir: 'up' },
            { label: '▼', sub: 'BLK', dir: 'down' },
            { label: '▶', sub: 'FWD', dir: 'right' },
          ].map((btn) => (
            <button
              key={btn.dir}
              type="button"
              onPointerDown={() => setPad('p1', btn.dir, true)}
              onPointerUp={() => setPad('p1', btn.dir, false)}
              onPointerLeave={() => setPad('p1', btn.dir, false)}
              onPointerCancel={() => setPad('p1', btn.dir, false)}
              className={`w-11 h-11 sm:w-12 sm:h-11 rounded-2xl border flex flex-col items-center justify-center leading-none transition-transform active:scale-90 ${
                btn.dir === 'down'
                  ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                  : 'border-white/20 bg-white/10 active:bg-sky-500/45 text-white'
              }`}
            >
              <span className="text-sm font-bold">{btn.label}</span>
              <span className="font-mono text-[8px] opacity-75 mt-0.5">{btn.sub}</span>
            </button>
          ))}
        </div>

        {/* Center Keyboard Hint (Large Desktops only) */}
        <div className="hidden xl:block font-mono text-[10px] text-slate-400 text-center">
          P1: WASD Move/Block · J Punch · K Kick · L Special {vsMode === '2p' ? '| P2: Arrows · 1/2/3' : ''}
        </div>

        {/* Right Arcade Action Buttons (Iconic Phone Fight Buttons) */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onPointerDown={() => triggerAction('p1', 'jab')}
            aria-label="Punch"
            className="w-12 h-12 sm:w-auto sm:px-3.5 sm:h-11 rounded-full sm:rounded-xl bg-sky-500/25 border-2 border-sky-400/70 active:scale-90 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 font-mono text-[9px] sm:text-xs font-bold text-sky-100 shadow-lg"
          >
            <span className="text-sm sm:text-base leading-none">👊</span>
            <span>JAB</span>
          </button>
          <button
            type="button"
            onPointerDown={() => triggerAction('p1', 'kick')}
            aria-label="Kick"
            className="w-12 h-12 sm:w-auto sm:px-3.5 sm:h-11 rounded-full sm:rounded-xl bg-amber-500/25 border-2 border-amber-400/70 active:scale-90 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 font-mono text-[9px] sm:text-xs font-bold text-amber-100 shadow-lg"
          >
            <span className="text-sm sm:text-base leading-none">🦶</span>
            <span>KICK</span>
          </button>
          <button
            type="button"
            onPointerDown={() => triggerAction('p1', 'special')}
            aria-label="Special Rage Attack"
            className="w-12 h-12 sm:w-auto sm:px-3.5 sm:h-11 rounded-full sm:rounded-xl bg-gradient-to-br from-rose-500 via-orange-500 to-amber-500 border-2 border-amber-200/60 active:scale-90 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 font-mono text-[9px] sm:text-xs font-bold text-white shadow-[0_0_18px_rgba(244,63,94,0.55)]"
          >
            <Flame size={14} className="shrink-0" />
            <span>RAGE</span>
          </button>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- */
/* Canvas Drawing Helpers (Tekken 3 Stages, Fighters & HUD)         */
/* ---------------------------------------------------------------- */

function drawStageBackground(ctx, st) {
  const t = Date.now() * 0.0018

  // Sky Gradient
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y)
  sky.addColorStop(0, st.skyTop)
  sky.addColorStop(1, st.skyBot)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, GROUND_Y)

  if (st.id === 'dojo') {
    // Sunset Sun behind mountains
    const sun = ctx.createRadialGradient(W / 2, 185, 16, W / 2, 185, 130)
    sun.addColorStop(0, 'rgba(251, 146, 60, 0.9)')
    sun.addColorStop(0.5, 'rgba(239, 68, 68, 0.35)')
    sun.addColorStop(1, 'rgba(239, 68, 68, 0)')
    ctx.fillStyle = sun
    ctx.beginPath()
    ctx.arc(W / 2, 185, 130, 0, Math.PI * 2)
    ctx.fill()

    // Misty mountain silhouette
    ctx.fillStyle = 'rgba(15, 12, 24, 0.55)'
    ctx.beginPath()
    ctx.moveTo(0, GROUND_Y)
    ctx.lineTo(150, 260)
    ctx.lineTo(310, 325)
    ctx.lineTo(480, 230)
    ctx.lineTo(660, 320)
    ctx.lineTo(840, 250)
    ctx.lineTo(W, 305)
    ctx.lineTo(W, GROUND_Y)
    ctx.closePath()
    ctx.fill()

    // Classic Wooden Torii Gate centered in back
    ctx.fillStyle = '#7C2D12'
    ctx.fillRect(W / 2 - 125, 165, 18, GROUND_Y - 165)
    ctx.fillRect(W / 2 + 107, 165, 18, GROUND_Y - 165)
    ctx.fillStyle = '#B91C1C'
    ctx.fillRect(W / 2 - 165, 148, 330, 22)
    ctx.fillRect(W / 2 - 140, 195, 280, 14)
    ctx.fillStyle = '#F59E0B'
    ctx.fillRect(W / 2 - 10, 170, 20, 25)

    // Swaying Glowing Dojo Lanterns
    ;[150, 300, 660, 810].forEach((lx, i) => {
      const sway = Math.sin(t + i) * 3
      ctx.strokeStyle = 'rgba(245,158,11,0.4)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(lx, 0)
      ctx.lineTo(lx + sway, 126)
      ctx.stroke()

      ctx.fillStyle = '#FBBF24'
      ctx.beginPath()
      ctx.ellipse(lx + sway, 144, 15, 22, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(251,191,36,0.22)'
      ctx.beginPath()
      ctx.arc(lx + sway, 144, 34, 0, Math.PI * 2)
      ctx.fill()
    })
  } else if (st.id === 'kyoto') {
    // Full Glowing Moon
    const moon = ctx.createRadialGradient(720, 118, 18, 720, 118, 120)
    moon.addColorStop(0, 'rgba(224, 242, 254, 0.95)')
    moon.addColorStop(0.35, 'rgba(56, 189, 248, 0.35)')
    moon.addColorStop(1, 'rgba(56, 189, 248, 0)')
    ctx.fillStyle = moon
    ctx.beginPath()
    ctx.arc(720, 118, 120, 0, Math.PI * 2)
    ctx.fill()

    // Multi-tiered Pagoda silhouette
    ctx.fillStyle = '#090D1F'
    ;[295, 248, 205, 165].forEach((py, tier) => {
      const pw = 180 - tier * 32
      ctx.fillRect(W / 2 - pw / 2 + 18, py, pw - 36, 44)
      ctx.beginPath()
      ctx.moveTo(W / 2 - pw / 2 - 14, py + 4)
      ctx.lineTo(W / 2 + pw / 2 + 14, py + 4)
      ctx.lineTo(W / 2 + pw / 2 - 6, py - 14)
      ctx.lineTo(W / 2 - pw / 2 + 6, py - 14)
      ctx.closePath()
      ctx.fill()
    })
    ctx.fillRect(W / 2 - 4, 115, 8, 50)

    // Drifting Fireflies
    for (let i = 0; i < 18; i++) {
      const fx = ((i * 89 + t * 22) % W)
      const fy = 160 + Math.sin(t * 1.4 + i) * 65 + (i % 4) * 35
      ctx.fillStyle = i % 2 === 0 ? 'rgba(56,189,248,0.8)' : 'rgba(250,204,21,0.75)'
      ctx.beginPath()
      ctx.arc(fx, fy, 2.2, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (st.id === 'helipad') {
    // Sweeping Sky Searchlights
    ctx.save()
    ctx.fillStyle = 'rgba(16, 185, 129, 0.08)'
    for (let b = 0; b < 3; b++) {
      const bx = 200 + b * 280
      const sweep = Math.sin(t + b * 1.5) * 110
      ctx.beginPath()
      ctx.moveTo(bx, GROUND_Y)
      ctx.lineTo(bx + sweep - 65, 0)
      ctx.lineTo(bx + sweep + 65, 0)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()

    // Illuminated City Skyline
    const buildings = [
      [30, 180, 62], [105, 130, 74], [190, 210, 58], [265, 155, 80],
      [365, 195, 65], [535, 145, 76], [625, 190, 68], [715, 120, 82],
      [815, 175, 66], [890, 210, 60],
    ]
    buildings.forEach(([bx, topY, bw]) => {
      ctx.fillStyle = '#0B1324'
      ctx.fillRect(bx, topY, bw, GROUND_Y - topY)
      ctx.fillStyle = 'rgba(52, 211, 153, 0.35)'
      for (let wy = topY + 14; wy < GROUND_Y - 16; wy += 18) {
        for (let wx = bx + 10; wx < bx + bw - 12; wx += 14) {
          if (((wx + wy) % 3) !== 0) ctx.fillRect(wx, wy, 6, 8)
        }
      }
    })
  } else {
    // Crimson Arena Spotlights + Stadium Crowd Silhouettes
    ctx.fillStyle = 'rgba(244, 63, 94, 0.12)'
    ctx.beginPath()
    ctx.moveTo(220, 0)
    ctx.lineTo(390, GROUND_Y)
    ctx.lineTo(140, GROUND_Y)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(W - 220, 0)
    ctx.lineTo(W - 140, GROUND_Y)
    ctx.lineTo(W - 390, GROUND_Y)
    ctx.closePath()
    ctx.fill()

    // Animated Cheering Crowd Barrier
    ctx.fillStyle = '#19080E'
    ctx.fillRect(0, GROUND_Y - 52, W, 52)
    for (let cx = 20; cx < W; cx += 28) {
      const cheer = Math.abs(Math.sin(t * 3 + cx * 0.2)) * 8
      ctx.fillStyle = cx % 56 === 0 ? '#31101C' : '#240B14'
      ctx.beginPath()
      ctx.arc(cx, GROUND_Y - 46 - cheer, 11, 0, Math.PI * 2)
      ctx.fill()
    }
    // Glowing Ring Ropes
    ;[GROUND_Y - 72, GROUND_Y - 44, GROUND_Y - 18].forEach((ry) => {
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.5)'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(0, ry)
      ctx.lineTo(W, ry)
      ctx.stroke()
    })
  }

  // 3D Perspective Arena Floor
  const flr = ctx.createLinearGradient(0, GROUND_Y, 0, H)
  flr.addColorStop(0, st.floor)
  flr.addColorStop(1, '#020617')
  ctx.fillStyle = flr
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y)

  ctx.strokeStyle = `${st.accent}77`
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, GROUND_Y)
  ctx.lineTo(W, GROUND_Y)
  ctx.stroke()
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath()
    ctx.moveTo(W / 2 + i * 75, GROUND_Y)
    ctx.lineTo(W / 2 + i * 145, H)
    ctx.stroke()
  }
}

function drawArcadeHud(ctx, gs) {
  const { p1, p2, timer, round } = gs
  const barW = 328
  const barH = 22
  const topY = 24

  // Fighter Icon Badges + Names
  ctx.font = '800 13px "Space Grotesk", sans-serif'
  ctx.fillStyle = '#F8FAFC'
  ctx.textAlign = 'left'
  ctx.fillText(`${p1.def.icon || '🥊'} ${p1.def.name}`, 40, topY - 7)
  ctx.textAlign = 'right'
  ctx.fillText(`${p2.def.name} ${p2.def.icon || '🤖'}`, W - 40, topY - 7)

  // P1 Health Bar (fills from center inward)
  ctx.fillStyle = 'rgba(0,0,0,0.65)'
  ctx.fillRect(40, topY, barW, barH)
  ctx.fillStyle = '#EF4444'
  const p1TrailW = (Math.max(0, p1.trailHp) / 100) * (barW - 4)
  ctx.fillRect(42 + (barW - 4 - p1TrailW), topY + 2, p1TrailW, barH - 4)
  const p1HpW = (Math.max(0, p1.hp) / 100) * (barW - 4)
  const p1Grad = ctx.createLinearGradient(40, 0, 40 + barW, 0)
  p1Grad.addColorStop(0, '#F59E0B')
  p1Grad.addColorStop(1, '#FACC15')
  ctx.fillStyle = p1Grad
  ctx.fillRect(42 + (barW - 4 - p1HpW), topY + 2, p1HpW, barH - 4)
  ctx.strokeStyle = '#FFFFFF'
  ctx.lineWidth = 2
  ctx.strokeRect(40, topY, barW, barH)

  // P2 Health Bar
  const p2X = W - 40 - barW
  ctx.fillStyle = 'rgba(0,0,0,0.65)'
  ctx.fillRect(p2X, topY, barW, barH)
  ctx.fillStyle = '#EF4444'
  const p2TrailW = (Math.max(0, p2.trailHp) / 100) * (barW - 4)
  ctx.fillRect(p2X + 2, topY + 2, p2TrailW, barH - 4)
  const p2HpW = (Math.max(0, p2.hp) / 100) * (barW - 4)
  const p2Grad = ctx.createLinearGradient(p2X, 0, p2X + barW, 0)
  p2Grad.addColorStop(0, '#FACC15')
  p2Grad.addColorStop(1, '#F59E0B')
  ctx.fillStyle = p2Grad
  ctx.fillRect(p2X + 2, topY + 2, p2HpW, barH - 4)
  ctx.strokeStyle = '#FFFFFF'
  ctx.lineWidth = 2
  ctx.strokeRect(p2X, topY, barW, barH)

  // Center Timer Badge
  ctx.fillStyle = '#0B1024'
  ctx.fillRect(W / 2 - 34, 12, 68, 42)
  ctx.strokeStyle = '#FACC15'
  ctx.lineWidth = 2
  ctx.strokeRect(W / 2 - 34, 12, 68, 42)
  ctx.textAlign = 'center'
  ctx.font = '900 24px "JetBrains Mono", monospace'
  ctx.fillStyle = timer <= 15 ? '#F43F5E' : '#FACC15'
  ctx.fillText(String(timer).padStart(2, '0'), W / 2, 42)
  ctx.font = '700 9px "JetBrains Mono", monospace'
  ctx.fillStyle = '#94A3B8'
  ctx.fillText(`RND ${round}`, W / 2, 64)

  // Rage / Power Bars below Health
  ctx.fillStyle = 'rgba(0,0,0,0.55)'
  ctx.fillRect(40, topY + 28, 170, 7)
  ctx.fillStyle = p1.rage >= 40 ? '#38BDF8' : '#475569'
  ctx.fillRect(41, topY + 29, (p1.rage / 100) * 168, 5)

  ctx.fillStyle = 'rgba(0,0,0,0.55)'
  ctx.fillRect(W - 40 - 170, topY + 28, 170, 7)
  ctx.fillStyle = p2.rage >= 40 ? '#FB7185' : '#475569'
  ctx.fillRect(W - 40 - 170 + (170 - (p2.rage / 100) * 168), topY + 29, (p2.rage / 100) * 168, 5)

  // Round Win Dots
  for (let i = 0; i < gs.roundsToWin; i++) {
    ctx.beginPath()
    ctx.arc(365 - i * 16, topY + 32, 5, 0, Math.PI * 2)
    ctx.fillStyle = i < p1.wins ? '#FACC15' : 'rgba(255,255,255,0.2)'
    ctx.fill()

    ctx.beginPath()
    ctx.arc(W - 365 + i * 16, topY + 32, 5, 0, Math.PI * 2)
    ctx.fillStyle = i < p2.wins ? '#FACC15' : 'rgba(255,255,255,0.2)'
    ctx.fill()
  }

  // Combo Callouts
  if (p1.combo >= 2) {
    ctx.textAlign = 'left'
    ctx.font = '900 18px "Space Grotesk", sans-serif'
    ctx.fillStyle = '#38BDF8'
    ctx.fillText(`${p1.combo} HIT COMBO!`, 42, 92)
  }
  if (p2.combo >= 2) {
    ctx.textAlign = 'right'
    ctx.font = '900 18px "Space Grotesk", sans-serif'
    ctx.fillStyle = '#FB7185'
    ctx.fillText(`${p2.combo} HIT COMBO!`, W - 42, 92)
  }
}

function drawFighter(ctx, f) {
  const { def, x, y, facing, state, stateTimer } = f
  const t = Date.now() * 0.008
  const bob = state === 'idle' ? Math.sin(t) * 2.5 : state === 'walk' ? Math.abs(Math.sin(t * 2)) * 4 : 0

  ctx.save()
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)'
  ctx.beginPath()
  ctx.ellipse(x, GROUND_Y + 4, state === 'ko' ? 52 : 28, 8, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.translate(x, y - bob)
  if (state === 'ko') {
    ctx.rotate(-facing * (Math.PI / 2))
    ctx.translate(0, 18)
  } else {
    ctx.scale(facing, 1)
  }

  if (state === 'hit' && stateTimer % 4 < 2) {
    ctx.globalAlpha = 0.65
  }

  // Aura when Special Ready or executing
  if (state === 'special' || f.rage >= 80) {
    ctx.shadowColor = def.glow
    ctx.shadowBlur = state === 'special' ? 24 : 10
  }

  // Legs
  ctx.lineCap = 'round'
  ctx.lineWidth = 13
  ctx.strokeStyle = def.pants

  const walkSwing = state === 'walk' ? Math.sin(t * 2.4) * 14 : 0
  // Back Leg
  ctx.beginPath()
  ctx.moveTo(-8, -46)
  ctx.lineTo(-16 - walkSwing, -2)
  ctx.stroke()

  // Front Leg (animated during Kick!)
  ctx.beginPath()
  ctx.moveTo(8, -46)
  if (state === 'kick') {
    ctx.lineTo(52, -74)
  } else if (state === 'special') {
    ctx.lineTo(44, -66)
  } else {
    ctx.lineTo(18 + walkSwing, -2)
  }
  ctx.stroke()

  // Torso / Jacket
  ctx.fillStyle = def.top
  ctx.beginPath()
  ctx.roundRect(-18, -94, 36, 52, 8)
  ctx.fill()

  // Belt / Trim
  ctx.fillStyle = def.accent
  ctx.fillRect(-18, -54, 36, 7)

  // Head
  ctx.fillStyle = def.mask ? '#D97706' : def.skin
  ctx.beginPath()
  ctx.arc(2, -110, 16, 0, Math.PI * 2)
  ctx.fill()

  // Hair / Jaguar Mask details
  ctx.fillStyle = def.hair
  if (def.mask) {
    ctx.beginPath()
    ctx.moveTo(-10, -122)
    ctx.lineTo(-14, -134)
    ctx.lineTo(-2, -124)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(6, -122)
    ctx.lineTo(14, -134)
    ctx.lineTo(15, -120)
    ctx.fill()
  } else if (def.tallHair) {
    ctx.fillRect(-7, -142, 16, 22)
  } else {
    ctx.beginPath()
    ctx.moveTo(-14, -112)
    ctx.lineTo(-10, -130)
    ctx.lineTo(0, -124)
    ctx.lineTo(8, -132)
    ctx.lineTo(18, -116)
    ctx.closePath()
    ctx.fill()
  }

  // Bandana / Eyes
  ctx.fillStyle = def.accent
  ctx.fillRect(-10, -115, 25, 4)

  // Arms & Gloves
  ctx.strokeStyle = def.skin
  ctx.lineWidth = 10
  ctx.beginPath()
  if (state === 'block') {
    ctx.moveTo(10, -82)
    ctx.lineTo(20, -96)
  } else if (state === 'jab' || state === 'special') {
    ctx.moveTo(8, -84)
    ctx.lineTo(state === 'special' ? 58 : 48, -88)
  } else {
    ctx.moveTo(8, -82)
    ctx.lineTo(24, -72)
  }
  ctx.stroke()

  // Fighting Glove Highlight
  ctx.fillStyle = def.accent
  if (state === 'jab' || state === 'special') {
    ctx.beginPath()
    ctx.arc(state === 'special' ? 60 : 50, -88, state === 'special' ? 10 : 7, 0, Math.PI * 2)
    ctx.fill()
  } else if (state === 'block') {
    ctx.strokeStyle = '#38BDF8'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(22, -88, 22, -1.1, 1.1)
    ctx.stroke()
  }

  ctx.restore()
}
