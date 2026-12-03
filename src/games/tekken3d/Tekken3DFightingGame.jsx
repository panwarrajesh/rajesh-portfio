import React, { useCallback, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import {
  Maximize2,
  Minimize2,
  RotateCw,
  Settings,
  Volume2,
  VolumeX,
  Music,
  Mic,
  Swords,
  Trophy,
  ArrowLeft,
  Cpu,
  Users,
  Dumbbell,
  Play,
  Camera,
} from 'lucide-react'
import { FIGHTERS_3D, ARENAS_3D } from './fightersData.js'
import { buildFighterRig3D, animateFighter3D } from './characterBuilder3D.js'
import { buildArena3D } from './arenaBuilder3D.js'
import TouchControls3D from './TouchControls3D.jsx'
import { FighterPortraitSvg } from './FighterPortraitSvg.jsx'
import {
  loadAudioSettings,
  saveAudioSettings,
  unlockTekkenAudio,
  playCombatSfx,
  startArcadeMusic,
  stopArcadeMusic,
  speakArcadeCue,
} from './audioEngine.js'

function createFighterRuntime(def, x, facing) {
  return {
    def,
    x,
    y: 0,
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    trailHp: 100,
    rage: 35,
    state: 'idle', // idle | walk | jump | crouch | block | punch | heavy | kick | special | hit | ko | victory | defeat
    stateTimer: 0,
    hitRegistered: false,
    comboStep: 0,
    comboResetFrames: 0,
    comboHits: 0,
    comboDisplayFrames: 0,
    wins: 0,
  }
}

export default function Tekken3DFightingGame({
  difficulty: propDiff = 'normal',
  paused = false,
  isFullscreen = false,
  onToggleFullscreen,
  onScore,
  on2PScore,
  onMatchEnd,
}) {
  const [screen, setScreen] = useState('loading') // loading | menu | select | arena | battle | winner | settings
  const [loadPct, setLoadPct] = useState(12)
  const [mode, setMode] = useState('arcade') // arcade | 2p | practice | aivsai
  const [arcadeStage, setArcadeStage] = useState(1) // 1..5 Arcade Tournament Ladder
  const [p1Idx, setP1Idx] = useState(0) // Rajesh Panwar (with /images/rajesh-face-ref.png)
  const [p2Idx, setP2Idx] = useState(2) // Tae-Ho Park
  const [arenaIdx, setArenaIdx] = useState(0)
  const [customFaces, setCustomFaces] = useState({ p1: null, p2: null })

  const handleFaceUpload = (slot, file) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomFaces((prev) => ({ ...prev, [slot]: reader.result }))
      }
    }
    reader.readAsDataURL(file)
  }
  const [settings, setSettings] = useState(() => ({
    ...loadAudioSettings(),
    shadows: true,
    autoLandscape: true,
    difficulty: propDiff || 'normal',
    showTouch: true,
  }))

  const [hud, setHud] = useState({
    p1Hp: 100,
    p1Trail: 100,
    p1Rage: 35,
    p1Wins: 0,
    p1Combo: 0,
    p2Hp: 100,
    p2Trail: 100,
    p2Rage: 35,
    p2Wins: 0,
    p2Combo: 0,
    timer: 60,
    round: 1,
    banner: 'ROUND 1',
    bannerSub: 'READY?',
    callout: '',
    calloutColor: 'text-amber-300',
    score: 0,
  })
  const [winnerInfo, setWinnerInfo] = useState(null)

  const [portraitDismissed, setPortraitDismissed] = useState(false)
  const [isPortraitMobile, setIsPortraitMobile] = useState(false)

  const mountRef = useRef(null)
  const keysRef = useRef({})
  const touchMoveRef = useRef({
    p1: { left: false, right: false, up: false, down: false },
    p2: { left: false, right: false, up: false, down: false },
  })
  const touchBlockRef = useRef({ p1: false, p2: false })
  const actionQueueRef = useRef([])
  const gameRef = useRef(null)
  const endedRef = useRef(false)

  // Loading screen animation
  useEffect(() => {
    if (screen !== 'loading') return
    let pct = 10
    const id = setInterval(() => {
      pct += 18
      setLoadPct(Math.min(100, pct))
      if (pct >= 100) {
        clearInterval(id)
        setScreen('menu')
      }
    }, 110)
    return () => clearInterval(id)
  }, [screen])

  // Track Portrait / Landscape on Mobile & auto-request landscape lock when entering Battle
  useEffect(() => {
    const checkViewport = () => {
      const mobileNarrow = window.innerWidth <= 900
      setIsPortraitMobile(mobileNarrow && window.innerHeight > window.innerWidth)
    }
    checkViewport()
    window.addEventListener('resize', checkViewport)
    window.addEventListener('orientationchange', checkViewport)
    return () => {
      window.removeEventListener('resize', checkViewport)
      window.removeEventListener('orientationchange', checkViewport)
    }
  }, [])

  const requestLandscapeMode = useCallback(async () => {
    unlockTekkenAudio()
    try {
      if (!isFullscreen && onToggleFullscreen) {
        onToggleFullscreen()
      }
      if (window.screen?.orientation?.lock) {
        await window.screen.orientation.lock('landscape')
      }
    } catch {}
  }, [isFullscreen, onToggleFullscreen])

  useEffect(() => {
    if (screen === 'battle') {
      if (settings.autoLandscape && window.innerWidth <= 900) {
        window.screen?.orientation?.lock?.('landscape').catch(() => {})
      }
      if (settings.music) startArcadeMusic(settings)
    } else {
      stopArcadeMusic()
    }
    return () => stopArcadeMusic()
  }, [screen, settings])

  const updateSetting = (partial) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial }
      saveAudioSettings({ sfx: next.sfx, music: next.music, voice: next.voice })
      return next
    })
  }

  const startBattle = useCallback(() => {
    unlockTekkenAudio()
    endedRef.current = false
    setPortraitDismissed(false)
    const f1 = FIGHTERS_3D[p1Idx] || FIGHTERS_3D[0]
    const f2 = FIGHTERS_3D[p2Idx] || FIGHTERS_3D[1]
    gameRef.current = {
      p1: createFighterRuntime(f1, -2.4, 1),
      p2: createFighterRuntime(f2, 2.4, -1),
      arena: ARENAS_3D[arenaIdx] || ARENAS_3D[0],
      round: 1,
      roundsToWin: 2,
      timer: mode === 'practice' ? 99 : 60,
      timerFrames: 0,
      banner: 'ROUND 1',
      bannerSub: 'READY?',
      bannerFrames: 95,
      hitStop: 0,
      shake: 0,
      score: 0,
      aiCooldown1: 20,
      aiCooldown2: 20,
      roundHandled: false,
    }
    setScreen('battle')
    playCombatSfx('round', settings)
    speakArcadeCue('Round 1. Fight!', settings)
    if (settings.autoLandscape && window.innerWidth <= 900) {
      requestLandscapeMode()
    }
  }, [p1Idx, p2Idx, arenaIdx, mode, settings, requestLandscapeMode])

  const queueAction = useCallback((who, move) => {
    unlockTekkenAudio()
    actionQueueRef.current.push({ who, move })
  }, [])

  // Keyboard Controls: P1 (WASD + F/G/R/T & O/P/K/L alias) | P2 (Arrows + 1/2/3/0)
  useEffect(() => {
    const onDown = (e) => {
      if (screen !== 'battle' || paused) return
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault()
      }
      keysRef.current[e.code] = true

      // P1 Strikes: F Punch, G Kick, R Special (+ laptop O/P/K/L in non-2P modes)
      if (e.code === 'KeyF' || (mode !== '2p' && e.code === 'KeyO')) {
        queueAction('p1', 'punch')
      } else if (e.code === 'KeyG' || (mode !== '2p' && e.code === 'KeyK')) {
        queueAction('p1', 'kick')
      } else if (e.code === 'KeyR' || (mode !== '2p' && (e.code === 'KeyL' || e.code === 'Space'))) {
        queueAction('p1', 'special')
      } else if (mode !== '2p' && e.code === 'KeyP') {
        queueAction('p1', 'heavy')
      }

      // P2 Strikes (2P Local Mode): 1 Punch, 2 Kick, 3 Special
      if (mode === '2p') {
        if (e.code === 'Digit1' || e.code === 'Numpad1') queueAction('p2', 'punch')
        else if (e.code === 'Digit2' || e.code === 'Numpad2') queueAction('p2', 'kick')
        else if (e.code === 'Digit3' || e.code === 'Numpad3') queueAction('p2', 'special')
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
  }, [screen, paused, mode, queueAction])

  // Real 60 FPS Three.js WebGL Engine Loop
  useEffect(() => {
    if (screen !== 'battle') return
    const container = mountRef.current
    if (!container || !gameRef.current) return

    const width = Math.max(300, container.clientWidth || 800)
    const height = Math.max(220, container.clientHeight || 420)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120)
    camera.position.set(0, 2.35, 7.6)

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
    renderer.setSize(width, height)
    renderer.shadowMap.enabled = settings.shadows
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const gs = gameRef.current
    buildArena3D(scene, gs.arena, settings.shadows)

    const rig1 = buildFighterRig3D(gs.p1.def, customFaces.p1)
    const rig2 = buildFighterRig3D(gs.p2.def, customFaces.p2)
    scene.add(rig1.root, rig2.root)

    // 3D Impact Spark Particles + Glowing Special Energy Waves
    const sparks = []
    const waves = []
    const sparkGeo = new THREE.SphereGeometry(0.06, 6, 6)
    const waveGeo = new THREE.SphereGeometry(0.26, 12, 10)
    const spawnSparks3D = (x, y, z, color, count = 12) => {
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(
          sparkGeo,
          new THREE.MeshBasicMaterial({ color })
        )
        mesh.position.set(x, y, z)
        scene.add(mesh)
        sparks.push({
          mesh,
          vx: (Math.random() - 0.5) * 0.24,
          vy: (Math.random() - 0.2) * 0.22,
          vz: (Math.random() - 0.5) * 0.18,
          life: 16 + Math.floor(Math.random() * 8),
        })
      }
    }

    const spawnEnergyWave3D = (attacker) => {
      const orb = new THREE.Mesh(
        waveGeo,
        new THREE.MeshBasicMaterial({ color: attacker.def.body.glow, transparent: true, opacity: 0.9 })
      )
      orb.position.set(attacker.x + attacker.facing * 0.65, attacker.y + 1.22, 0)
      scene.add(orb)
      waves.push({
        owner: attacker === gs.p1 ? 'p1' : 'p2',
        mesh: orb,
        vx: attacker.facing * 0.24,
        life: 36,
      })
    }

    const startMove = (f, move) => {
      if (f.state === 'hit' || f.state === 'ko' || f.state === 'victory' || f.state === 'defeat') return
      if (['punch', 'heavy', 'kick', 'special'].includes(f.state)) return

      if (move === 'special' && f.rage < 35) {
        move = 'kick'
      }

      if (move === 'punch') {
        f.comboStep = f.comboResetFrames > 0 ? (f.comboStep + 1) % 3 : 0
        f.comboResetFrames = 38
        f.state = f.comboStep === 2 ? 'heavy' : 'punch'
        f.stateTimer = f.state === 'heavy' ? 22 : 16
        f.vx = f.facing * (f.state === 'heavy' ? 0.08 : 0.05)
        playCombatSfx(f.state, settings)
      } else if (move === 'heavy') {
        f.state = 'heavy'
        f.stateTimer = 22
        f.vx = f.facing * 0.08
        playCombatSfx('heavy', settings)
      } else if (move === 'kick') {
        f.state = 'kick'
        f.stateTimer = 24
        f.vx = f.facing * 0.07
        playCombatSfx('kick', settings)
      } else if (move === 'special') {
        f.rage = Math.max(0, f.rage - 35)
        f.state = 'special'
        f.stateTimer = 34
        f.vx = f.facing * 0.15
        if (f.y <= 0.02) f.vy = 0.14
        spawnEnergyWave3D(f)
        playCombatSfx('special', settings)
      }
      f.hitRegistered = false
    }

    const applyHit3D = (attacker, defender, rawDmg, knockX, knockY, isSpecial = false) => {
      if (defender.state === 'ko' || defender.state === 'defeat' || defender.state === 'victory') return
      const blocked = defender.state === 'block' || defender.state === 'crouch'
      const effPower = attacker.def.power / Math.max(0.7, defender.def.defense)
      const dmg = blocked ? Math.max(2, Math.round(rawDmg * 0.22)) : Math.round(rawDmg * effPower)

      defender.hp = Math.max(0, defender.hp - dmg)
      attacker.rage = Math.min(100, attacker.rage + (blocked ? 7 : 18))
      defender.rage = Math.min(100, defender.rage + 11)

      if (!blocked) {
        defender.state = defender.hp <= 0 ? 'ko' : 'hit'
        defender.stateTimer = defender.hp <= 0 ? 120 : isSpecial ? 26 : 16
        defender.vx = attacker.facing * knockX
        if (knockY > 0) defender.vy = knockY
        attacker.comboHits += 1
        attacker.comboDisplayFrames = 90
        gs.hitStop = isSpecial ? 5 : 2
        gs.shake = isSpecial ? 0.32 : 0.14
        gs.callout = isSpecial ? `⚡ SPECIAL -${dmg}!` : `💥 HIT -${dmg}!`
        gs.calloutColor = isSpecial ? 'text-amber-300' : 'text-rose-300'
        gs.calloutFrames = 34
        if (attacker === gs.p1) {
          gs.score += dmg * 20 + attacker.comboHits * 50
          onScore?.(gs.score)
        }
        spawnSparks3D(
          (attacker.x + defender.x) / 2,
          defender.y + 1.25,
          0.1,
          isSpecial ? attacker.def.body.glow : '#facc15',
          isSpecial ? 20 : 11
        )
        playCombatSfx(defender.hp <= 0 ? 'ko' : isSpecial ? 'special' : 'punch', settings)
        if (defender.hp <= 0) speakArcadeCue('K.O.!', settings)
      } else {
        defender.vx = attacker.facing * (knockX * 0.45)
        gs.callout = `🛡️ GUARDED (-${dmg})`
        gs.calloutColor = 'text-cyan-300'
        gs.calloutFrames = 26
        spawnSparks3D(defender.x - defender.facing * 0.35, defender.y + 1.2, 0.2, '#38bdf8', 7)
        playCombatSfx('block', settings)
      }
    }

    const resetRound3D = (cur) => {
      cur.p1.x = -2.4
      cur.p1.y = 0
      cur.p1.vx = 0
      cur.p1.vy = 0
      cur.p1.hp = 100
      cur.p1.trailHp = 100
      cur.p1.state = 'idle'
      cur.p1.stateTimer = 0
      cur.p2.x = 2.4
      cur.p2.y = 0
      cur.p2.vx = 0
      cur.p2.vy = 0
      cur.p2.hp = 100
      cur.p2.trailHp = 100
      cur.p2.state = 'idle'
      cur.p2.stateTimer = 0
      cur.timer = mode === 'practice' ? 99 : 60
      cur.timerFrames = 0
      cur.roundHandled = false
      const bannerTitle = cur.p1.wins === cur.roundsToWin - 1 && cur.p2.wins === cur.roundsToWin - 1
        ? 'FINAL ROUND'
        : `ROUND ${cur.round}`
      cur.banner = bannerTitle
      cur.bannerSub = 'READY?'
      cur.bannerFrames = 85
      playCombatSfx('round', settings)
      speakArcadeCue(`${bannerTitle}. Fight!`, settings)
    }

    const onResize = () => {
      if (!container) return
      const w = Math.max(300, container.clientWidth)
      const h = Math.max(220, container.clientHeight)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    const ro = new ResizeObserver(onResize)
    ro.observe(container)

    let raf = 0
    let hudSync = 0
    const startMs = performance.now()

    const step = () => {
      const cur = gameRef.current
      if (!cur) return
      const timeSec = (performance.now() - startMs) * 0.001

      if (!paused) {
        if (cur.hitStop > 0) {
          cur.hitStop -= 1
        } else {
          // Process queued moves
          while (actionQueueRef.current.length > 0) {
            const act = actionQueueRef.current.shift()
            if (cur.bannerFrames > 36) continue
            if (act.who === 'p1') startMove(cur.p1, act.move)
            else if (act.who === 'p2') startMove(cur.p2, act.move)
          }

          if (cur.bannerFrames > 0) {
            cur.bannerFrames -= 1
          } else if (cur.p1.state !== 'ko' && cur.p2.state !== 'ko' && !cur.roundHandled) {
            if (mode !== 'practice') {
              cur.timerFrames += 1
              if (cur.timerFrames >= 60) {
                cur.timerFrames = 0
                cur.timer = Math.max(0, cur.timer - 1)
              }
            } else {
              // Practice regenerates dummy HP when idle
              if (cur.p2.state === 'idle' && cur.p2.hp < 100) {
                cur.p2.hp = Math.min(100, cur.p2.hp + 0.3)
              }
              cur.p1.rage = 100
            }
          }

          const k = keysRef.current
          const t1 = touchMoveRef.current.p1
          const t2 = touchMoveRef.current.p2
          const freeze = cur.bannerFrames > 34 || cur.p1.state === 'ko' || cur.p2.state === 'ko' || cur.roundHandled

          // AI driver helper for AI vs AI or Single Player AI
          const driveAI = (ai, foe, cdKey, mult = 1) => {
            if (ai.state !== 'idle' && ai.state !== 'walk' && ai.state !== 'block') return
            const dist = Math.abs(ai.x - foe.x)
            const dir = foe.x > ai.x ? 1 : -1
            const agg = settings.difficulty === 'hard' ? 0.095 : settings.difficulty === 'easy' ? 0.03 : 0.06

            if (cur[cdKey] > 0) cur[cdKey] -= 1
            if (dist > 1.72) {
              ai.vx = dir * 0.068 * ai.def.speed * mult
              ai.state = 'walk'
            } else {
              ai.vx *= 0.68
              ai.state = 'idle'
              if (['punch', 'heavy', 'kick', 'special'].includes(foe.state) && Math.random() < (settings.difficulty === 'hard' ? 0.55 : 0.25)) {
                ai.state = 'block'
              } else if (cur[cdKey] === 0 && Math.random() < agg * 3) {
                const r = Math.random()
                if (ai.rage >= 50 && r < 0.24) startMove(ai, 'special')
                else if (r < 0.55) startMove(ai, 'kick')
                else startMove(ai, 'punch')
                cur[cdKey] = settings.difficulty === 'hard' ? 16 : settings.difficulty === 'easy' ? 38 : 24
              }
            }
          }

          // Player 1 Input or AI Battle Mode
          if (!freeze) {
            if (mode === 'aivsai') {
              driveAI(cur.p1, cur.p2, 'aiCooldown1', 1)
            } else if (['idle', 'walk', 'block', 'jump', 'crouch'].includes(cur.p1.state)) {
              const left = k.KeyA || t1.left || (mode !== '2p' && k.ArrowLeft)
              const right = k.KeyD || t1.right || (mode !== '2p' && k.ArrowRight)
              const jump = k.KeyW || t1.up || (mode !== '2p' && k.ArrowUp)
              const crouch = k.KeyS || t1.down || (mode !== '2p' && k.ArrowDown)
              const blk = k.KeyT || (mode !== '2p' && k.KeyQ) || touchBlockRef.current.p1

              if (blk && cur.p1.y <= 0.02) {
                cur.p1.state = 'block'
                cur.p1.vx *= 0.6
              } else if (crouch && cur.p1.y <= 0.02) {
                cur.p1.state = 'crouch'
                cur.p1.vx *= 0.6
              } else {
                if (left) {
                  cur.p1.vx = -0.074 * cur.p1.def.speed
                  if (cur.p1.y <= 0.02) cur.p1.state = 'walk'
                } else if (right) {
                  cur.p1.vx = 0.074 * cur.p1.def.speed
                  if (cur.p1.y <= 0.02) cur.p1.state = 'walk'
                } else {
                  cur.p1.vx *= 0.72
                  if (cur.p1.y <= 0.02) cur.p1.state = 'idle'
                }
                if (jump && cur.p1.y <= 0.02) {
                  cur.p1.vy = 0.24
                  cur.p1.state = 'jump'
                }
              }
            }

            // Player 2 Input or AI Opponent
            if (mode === '2p') {
              if (['idle', 'walk', 'block', 'jump', 'crouch'].includes(cur.p2.state)) {
                const left = k.ArrowLeft || t2.left
                const right = k.ArrowRight || t2.right
                const jump = k.ArrowUp || t2.up
                const crouch = k.ArrowDown || t2.down
                const blk = k.Digit0 || k.Numpad0 || touchBlockRef.current.p2

                if (blk && cur.p2.y <= 0.02) {
                  cur.p2.state = 'block'
                  cur.p2.vx *= 0.6
                } else if (crouch && cur.p2.y <= 0.02) {
                  cur.p2.state = 'crouch'
                  cur.p2.vx *= 0.6
                } else {
                  if (left) {
                    cur.p2.vx = -0.074 * cur.p2.def.speed
                    if (cur.p2.y <= 0.02) cur.p2.state = 'walk'
                  } else if (right) {
                    cur.p2.vx = 0.074 * cur.p2.def.speed
                    if (cur.p2.y <= 0.02) cur.p2.state = 'walk'
                  } else {
                    cur.p2.vx *= 0.72
                    if (cur.p2.y <= 0.02) cur.p2.state = 'idle'
                  }
                  if (jump && cur.p2.y <= 0.02) {
                    cur.p2.vy = 0.24
                    cur.p2.state = 'jump'
                  }
                }
              }
            } else if (mode !== 'practice') {
              driveAI(cur.p2, cur.p1, 'aiCooldown2', 0.96)
            } else {
              cur.p2.vx *= 0.7
            }
          }

          // Fighter Physics & Collision Detection
          ;[
            [cur.p1, cur.p2],
            [cur.p2, cur.p1],
          ].forEach(([f, foe]) => {
            f.trailHp += (f.hp - f.trailHp) * 0.12
            if (f.comboResetFrames > 0) f.comboResetFrames -= 1
            if (f.comboDisplayFrames > 0) {
              f.comboDisplayFrames -= 1
              if (f.comboDisplayFrames === 0) f.comboHits = 0
            }

            if (!['punch', 'heavy', 'kick', 'special', 'hit', 'ko', 'victory', 'defeat'].includes(f.state)) {
              f.facing = foe.x >= f.x ? 1 : -1
            }

            if (f.stateTimer > 0) {
              f.stateTimer -= 1
              if (!f.hitRegistered && ['punch', 'heavy', 'kick', 'special'].includes(f.state)) {
                const reach = f.state === 'special' ? 2.3 : f.state === 'kick' ? 1.95 : f.state === 'heavy' ? 1.75 : 1.55
                const dx = (foe.x - f.x) * f.facing
                const dy = Math.abs(foe.y - f.y)
                if (dx >= -0.25 && dx <= reach && dy < 1.3 && f.stateTimer <= (f.state === 'punch' ? 12 : 18)) {
                  f.hitRegistered = true
                  if (f.state === 'punch') applyHit3D(f, foe, 8, 0.11, 0, false)
                  else if (f.state === 'heavy') applyHit3D(f, foe, 14, 0.16, 0.1, false)
                  else if (f.state === 'kick') applyHit3D(f, foe, 13, 0.18, 0.11, false)
                  else applyHit3D(f, foe, 24, 0.26, 0.16, true)
                }
              }
              if (f.stateTimer === 0 && !['ko', 'victory', 'defeat'].includes(f.state)) {
                f.state = f.y > 0.02 ? 'jump' : 'idle'
              }
            }

            f.x += f.vx
            f.y += f.vy
            if (f.y > 0) {
              f.vy -= 0.014
            } else {
              f.y = 0
              f.vy = 0
              if (f.state === 'jump') f.state = 'idle'
            }
            f.x = Math.max(-7.6, Math.min(7.6, f.x))
          })

          // Body Push-Apart Collision
          const sep = 1.02
          const dxBody = cur.p2.x - cur.p1.x
          if (Math.abs(dxBody) < sep && Math.abs(cur.p2.y - cur.p1.y) < 1.1) {
            const push = (sep - Math.abs(dxBody)) / 2
            const sgn = dxBody >= 0 ? 1 : -1
            cur.p1.x = Math.max(-7.6, cur.p1.x - sgn * push)
            cur.p2.x = Math.min(7.6, cur.p2.x + sgn * push)
          }

          // Round End Detection (Best of 3)
          if (mode !== 'practice' && !endedRef.current && (cur.p1.hp <= 0 || cur.p2.hp <= 0 || cur.timer <= 0)) {
            if (!cur.roundHandled) {
              cur.roundHandled = true
              const p1Won = cur.p2.hp <= 0 || (cur.timer <= 0 && cur.p1.hp >= cur.p2.hp)
              if (p1Won) {
                cur.p1.wins += 1
                cur.p1.state = 'victory'
                cur.p2.state = cur.p2.hp <= 0 ? 'ko' : 'defeat'
              } else {
                cur.p2.wins += 1
                cur.p2.state = 'victory'
                cur.p1.state = cur.p1.hp <= 0 ? 'ko' : 'defeat'
              }
              on2PScore?.({ p1: cur.p1.wins, p2: cur.p2.wins })
              if (p1Won) {
                cur.score += 500 + Math.round(cur.p1.hp * 10)
                onScore?.(cur.score)
              }
              cur.banner = cur.timer <= 0 ? 'TIME OVER' : cur.p1.hp === 100 || cur.p2.hp === 100 ? 'PERFECT!' : 'K.O.!'
              cur.bannerSub = p1Won ? `${cur.p1.def.name} WINS` : `${cur.p2.def.name} WINS`
              cur.bannerFrames = 115

              setTimeout(() => {
                const live = gameRef.current
                if (!live || endedRef.current) return
                if (live.p1.wins >= live.roundsToWin || live.p2.wins >= live.roundsToWin) {
                  endedRef.current = true
                  const won = live.p1.wins >= live.roundsToWin
                  playCombatSfx('win', settings)
                  speakArcadeCue(won ? `${live.p1.def.name} wins!` : `${live.p2.def.name} wins!`, settings)
                  setWinnerInfo({
                    winner: won ? live.p1.def : live.p2.def,
                    p1Wins: live.p1.wins,
                    p2Wins: live.p2.wins,
                    score: live.score,
                    wonByP1: won,
                  })
                  onMatchEnd?.({
                    won,
                    score: live.score,
                    winnerLabel: `${won ? live.p1.def.name : live.p2.def.name} Wins (${live.p1.wins}-${live.p2.wins})`,
                  })
                  setScreen('winner')
                } else {
                  live.round += 1
                  resetRound3D(live)
                }
              }, 1900)
            }
          }
        }
      }

      // Sync Three.js Rigs (3/4 angled stance so real faces & photo textures are clearly visible!)
      rig1.root.position.set(cur.p1.x, cur.p1.y, 0)
      rig1.root.rotation.y = cur.p1.facing === 1 ? Math.PI * 0.34 : -Math.PI * 0.34
      animateFighter3D(rig1, cur.p1, timeSec)

      rig2.root.position.set(cur.p2.x, cur.p2.y, 0)
      rig2.root.rotation.y = cur.p2.facing === 1 ? Math.PI * 0.34 : -Math.PI * 0.34
      animateFighter3D(rig2, cur.p2, timeSec)

      // Update 3D Energy Wave Projectiles & Hit Sparks
      for (let i = waves.length - 1; i >= 0; i--) {
        const wv = waves[i]
        wv.mesh.position.x += wv.vx
        wv.mesh.rotation.z += 0.25
        wv.life -= 1
        const atk = wv.owner === 'p1' ? cur.p1 : cur.p2
        const def = wv.owner === 'p1' ? cur.p2 : cur.p1
        if (Math.abs(wv.mesh.position.x - def.x) < 0.72 && Math.abs(wv.mesh.position.y - (def.y + 1.2)) < 1.1 && def.state !== 'ko') {
          applyHit3D(atk, def, 14, 0.18, 0.12, true)
          scene.remove(wv.mesh)
          waves.splice(i, 1)
          continue
        }
        if (wv.life <= 0) {
          scene.remove(wv.mesh)
          waves.splice(i, 1)
        }
      }
      if (cur.calloutFrames > 0) cur.calloutFrames -= 1

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i]
        sp.mesh.position.x += sp.vx
        sp.mesh.position.y += sp.vy
        sp.mesh.position.z += sp.vz
        sp.vy -= 0.012
        sp.life -= 1
        sp.mesh.scale.setScalar(Math.max(0.05, sp.life / 18))
        if (sp.life <= 0) {
          scene.remove(sp.mesh)
          sparks.splice(i, 1)
        }
      }

      if (cur.shake > 0) cur.shake *= 0.85
      if (cur.shake < 0.01) cur.shake = 0

      const midX = (cur.p1.x + cur.p2.x) * 0.5
      const sepDist = Math.abs(cur.p2.x - cur.p1.x)
      const targetZ = Math.max(5.8, Math.min(9.8, 4.4 + sepDist * 0.62))
      camera.position.x += (midX - camera.position.x) * 0.1 + (Math.random() - 0.5) * cur.shake
      camera.position.z += (targetZ - camera.position.z) * 0.08
      camera.position.y += (2.25 - camera.position.y) * 0.08 + (Math.random() - 0.5) * cur.shake
      camera.lookAt(midX, 1.28, 0)

      renderer.render(scene, camera)

      hudSync += 1
      if (hudSync % 4 === 0) {
        setHud({
          p1Hp: cur.p1.hp,
          p1Trail: cur.p1.trailHp,
          p1Rage: cur.p1.rage,
          p1Wins: cur.p1.wins,
          p1Combo: cur.p1.comboHits,
          p2Hp: cur.p2.hp,
          p2Trail: cur.p2.trailHp,
          p2Rage: cur.p2.rage,
          p2Wins: cur.p2.wins,
          p2Combo: cur.p2.comboHits,
          timer: cur.timer,
          round: cur.round,
          banner: cur.bannerFrames > 0 ? cur.banner : '',
          bannerSub: cur.bannerFrames > 0 ? (cur.bannerSub === 'READY?' && cur.bannerFrames < 32 ? 'FIGHT!' : cur.bannerSub) : '',
          callout: cur.calloutFrames > 0 ? cur.callout : '',
          calloutColor: cur.calloutColor || 'text-amber-300',
          score: cur.score,
        })
      }

      raf = requestAnimationFrame(step)
    }

    raf = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      renderer.dispose()
    }
  }, [screen, paused, mode, settings, customFaces, onScore, on2PScore, onMatchEnd])

  const selectedP1 = FIGHTERS_3D[p1Idx]
  const selectedP2 = FIGHTERS_3D[p2Idx]
  const selectedArena = ARENAS_3D[arenaIdx]

  /* ---------------- 1. ANIMATED LOADING SCREEN ---------------- */
  if (screen === 'loading') {
    return (
      <div className="w-full max-w-3xl mx-auto rounded-2xl border border-amber-400/35 bg-[#070a17] p-8 text-center space-y-6 shadow-2xl">
        <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-amber-500 via-rose-500 to-violet-600 flex items-center justify-center text-4xl shadow-[0_0_40px_rgba(245,158,11,0.5)] animate-pulse">
          🥊
        </div>
        <div>
          <div className="font-mono text-xs uppercase tracking-[0.3em] text-amber-400">
            WebGL 3D Combat Engine
          </div>
          <h2 className="mt-1 font-display font-bold text-3xl text-white">
            IRON FIST 3D TOURNAMENT
          </h2>
        </div>
        <div className="max-w-sm mx-auto space-y-2">
          <div className="h-3 rounded-full bg-white/10 overflow-hidden border border-white/15">
            <div
              style={{ width: `${loadPct}%` }}
              className="h-full bg-gradient-to-r from-cyan-400 via-amber-400 to-rose-500 transition-all duration-150"
            />
          </div>
          <div className="font-mono text-[11px] text-slate-400">
            Loading 10 3D Fighters &amp; Arenas... {loadPct}%
          </div>
        </div>
      </div>
    )
  }

  /* ---------------- 2. MAIN MENU SCREEN ---------------- */
  if (screen === 'menu') {
    return (
      <div className="w-full max-w-4xl mx-auto rounded-2xl border border-amber-400/35 bg-[#080c1c]/95 p-5 sm:p-8 space-y-6 shadow-2xl touch-pan-y">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 font-mono text-[10px] uppercase text-amber-300">
              Three.js 3D · 60 FPS Arcade
            </span>
            <h2 className="mt-2 font-display font-bold text-2xl sm:text-4xl text-white">
              IRON FIST <span className="text-amber-400">3D</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              10 Original 3D Martial Artists · Best of 3 Rounds · 4 Interactive 3D Arenas
            </p>
          </div>

          <div className="flex items-center gap-2">
            {onToggleFullscreen && (
              <button
                type="button"
                onClick={requestLandscapeMode}
                className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-sky-400/45 bg-sky-500/15 text-sky-300 font-mono text-xs"
              >
                <Maximize2 size={14} /> Full Landscape
              </button>
            )}
            <button
              type="button"
              onClick={() => { unlockTekkenAudio(); playCombatSfx('menu', settings); setScreen('settings') }}
              className="w-9 h-9 rounded-xl border border-white/15 bg-white/5 flex items-center justify-center text-slate-200 hover:border-amber-400"
              aria-label="Game Settings"
            >
              <Settings size={16} />
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          {[
            { id: 'arcade', title: 'ARCADE MODE', sub: '1P vs Smart CPU Tournament (Best of 3)', icon: Cpu, grad: 'from-amber-500/25 to-rose-500/20 border-amber-400/50' },
            { id: '2p', title: '2 PLAYER LOCAL', sub: 'Same Device · Dual Keyboard & Split Mobile Touch', icon: Users, grad: 'from-sky-500/25 to-violet-500/20 border-sky-400/50' },
            { id: 'practice', title: 'PRACTICE MODE', sub: 'Train Combos · Auto HP Regen & Infinite Rage', icon: Dumbbell, grad: 'from-emerald-500/25 to-teal-500/20 border-emerald-400/50' },
            { id: 'aivsai', title: 'AI BATTLE MODE', sub: 'Watch 2 3D CPU Fighters Clash Automatically', icon: Swords, grad: 'from-fuchsia-500/25 to-rose-500/20 border-fuchsia-400/50' },
          ].map((m) => {
            const Icon = m.icon
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  unlockTekkenAudio()
                  playCombatSfx('menu', settings)
                  setMode(m.id)
                  setArcadeStage(1)
                  setScreen('select')
                }}
                className={`text-left p-4 rounded-2xl border bg-gradient-to-br ${m.grad} hover:scale-[1.01] transition-transform flex items-center gap-4`}
              >
                <span className="w-12 h-12 rounded-xl bg-black/40 border border-white/15 flex items-center justify-center text-white shrink-0">
                  <Icon size={22} />
                </span>
                <div>
                  <div className="font-display font-bold text-base sm:text-lg text-white">{m.title}</div>
                  <div className="text-xs text-slate-300 mt-0.5">{m.sub}</div>
                </div>
              </button>
            )
          })}
        </div>

        <div className="rounded-xl border border-white/10 bg-black/40 p-3 font-mono text-[11px] text-slate-300 flex flex-wrap justify-between gap-2">
          <span>P1 Keyboard: WASD Move · F Punch · G Kick · R Special · T Block</span>
          <span>P2 Keyboard: Arrows · 1 Punch · 2 Kick · 3 Special · 0 Block</span>
        </div>
      </div>
    )
  }

  /* ---------------- 3. CHARACTER SELECTION (10 FIGHTERS) ---------------- */
  if (screen === 'select') {
    return (
      <div className="w-full max-w-5xl mx-auto rounded-2xl border border-amber-400/35 bg-[#080c1c]/95 p-4 sm:p-6 space-y-4 shadow-2xl touch-pan-y">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setScreen('menu')}
              className="px-2.5 h-8 rounded-lg border border-white/15 bg-white/5 text-xs font-mono text-slate-200 inline-flex items-center gap-1"
            >
              <ArrowLeft size={13} /> Menu
            </button>
            <div>
              <div className="font-mono text-[10px] uppercase text-amber-400">
                Mode: {mode.toUpperCase()}
              </div>
              <h3 className="font-display font-bold text-lg sm:text-2xl text-white">
                SELECT YOUR 3D FIGHTER
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => { unlockTekkenAudio(); playCombatSfx('menu', settings); setScreen('arena') }}
            className="inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-gradient-to-r from-amber-500 via-rose-500 to-violet-600 text-white font-display font-bold text-sm shadow-lg"
          >
            <span>Next: Choose Arena</span>
            <Play size={14} className="fill-white" />
          </button>
        </div>

        {/* 3 Pro Difficulty Tiers Bar */}
        <div className="grid grid-cols-3 gap-2 font-mono text-[10.5px] sm:text-xs">
          {[
            { id: 'easy', label: '🟢 Level 1: Rookie' },
            { id: 'normal', label: '🔥 Level 2: Pro Warrior' },
            { id: 'hard', label: '👑 Level 3: Iron Fist Pro' },
          ].map((lvl) => (
            <button
              key={lvl.id}
              type="button"
              onClick={() => { unlockTekkenAudio(); playCombatSfx('click', settings); updateSetting({ difficulty: lvl.id }) }}
              className={`h-8 px-2 rounded-xl border font-semibold transition-all ${
                settings.difficulty === lvl.id
                  ? 'border-amber-400 bg-gradient-to-r from-amber-500/25 to-rose-500/20 text-amber-200 shadow'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25'
              }`}
            >
              {lvl.label}
            </button>
          ))}
        </div>

        {/* Arcade Header Banner */}
        <div className="rounded-xl bg-black/55 border border-white/10 px-3 py-1.5 flex items-center justify-between font-mono text-[10px] sm:text-xs">
          <span className="text-rose-400 font-bold tracking-widest">INSERT COIN · FREE PLAY</span>
          <span className="text-amber-300 font-bold">SELECT YOUR FIGHTER · 11 CHAMPIONS</span>
          <span className="text-cyan-300 font-bold">{mode === '2p' ? 'VS MODE' : 'ARCADE MODE'}</span>
        </div>

        {/* VS Preview Strip with Photo Face Upload */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { slot: 'p1', tag: 'PLAYER 1', f: selectedP1, photo: customFaces.p1, border: 'border-sky-400/50 bg-sky-500/10' },
            { slot: 'p2', tag: mode === '2p' ? 'PLAYER 2' : mode === 'arcade' ? `STAGE ${arcadeStage}/5 BOSS` : 'CPU OPPONENT', f: selectedP2, photo: customFaces.p2, border: 'border-rose-400/50 bg-rose-500/10' },
          ].map((item) => (
            <div key={item.slot} className={`rounded-xl border p-3 flex items-center justify-between gap-2.5 ${item.border}`}>
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-amber-400/70 shrink-0 shadow-lg">
                  <FighterPortraitSvg fighter={item.f} customPhoto={item.photo} />
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-[10px] text-slate-300">{item.tag}</div>
                  <div className="font-display font-bold text-base sm:text-lg text-white truncate">{item.f.name}</div>
                  <div className="font-mono text-[10px] text-amber-300 truncate">{item.f.title}</div>
                  <label className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 border border-white/20 text-[9.5px] font-mono text-sky-200 cursor-pointer">
                    <Camera size={10} />
                    <span>{item.photo || item.f.facePhoto ? 'Change Face Photo' : 'Use My Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFaceUpload(item.slot, e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>
              <div className="space-y-1 text-[9.5px] font-mono w-20 shrink-0">
                <div className="flex justify-between"><span>PWR</span><span>{item.f.stats.power}</span></div>
                <div className="h-1 bg-white/10 rounded"><div style={{ width: `${item.f.stats.power}%` }} className="h-full bg-rose-400 rounded" /></div>
                <div className="flex justify-between"><span>SPD</span><span>{item.f.stats.speed}</span></div>
                <div className="h-1 bg-white/10 rounded"><div style={{ width: `${item.f.stats.speed}%` }} className="h-full bg-cyan-400 rounded" /></div>
              </div>
            </div>
          ))}
        </div>

        {/* 10 Original Fighters Roster Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {FIGHTERS_3D.map((f, idx) => {
            const isP1 = p1Idx === idx
            const isP2 = p2Idx === idx
            return (
              <div
                key={f.id}
                className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 transition-all ${
                  isP1 ? 'border-sky-400 bg-sky-500/15 shadow-[0_0_20px_rgba(56,189,248,0.25)]'
                    : isP2 ? 'border-rose-400 bg-rose-500/15 shadow-[0_0_20px_rgba(244,63,94,0.25)]'
                      : 'border-white/10 bg-white/5'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className="w-11 h-11 rounded-lg overflow-hidden border border-white/20 shrink-0 shadow">
                    <FighterPortraitSvg fighter={f} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-xs text-white truncate">{f.name}</div>
                    <div className="text-[9.5px] text-slate-400 truncate">{f.title}</div>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => { unlockTekkenAudio(); playCombatSfx('click', settings); setP1Idx(idx) }}
                    className={`flex-1 h-7 rounded font-mono text-[10px] font-bold ${isP1 ? 'bg-sky-500 text-white' : 'bg-white/10 text-slate-300'}`}
                  >
                    P1
                  </button>
                  <button
                    type="button"
                    onClick={() => { unlockTekkenAudio(); playCombatSfx('click', settings); setP2Idx(idx) }}
                    className={`flex-1 h-7 rounded font-mono text-[10px] font-bold ${isP2 ? 'bg-rose-500 text-white' : 'bg-white/10 text-slate-300'}`}
                  >
                    {mode === '2p' ? 'P2' : 'CPU'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  /* ---------------- 4. ARENA SELECTION SCREEN ---------------- */
  if (screen === 'arena') {
    return (
      <div className="w-full max-w-4xl mx-auto rounded-2xl border border-amber-400/35 bg-[#080c1c]/95 p-4 sm:p-6 space-y-5 shadow-2xl touch-pan-y">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setScreen('select')}
              className="px-2.5 h-8 rounded-lg border border-white/15 bg-white/5 text-xs font-mono text-slate-200 inline-flex items-center gap-1"
            >
              <ArrowLeft size={13} /> Fighters
            </button>
            <h3 className="font-display font-bold text-xl sm:text-2xl text-white">
              CHOOSE 3D ARENA STAGE
            </h3>
          </div>

          <button
            type="button"
            onClick={startBattle}
            className="inline-flex items-center gap-2 px-6 h-11 rounded-xl bg-gradient-to-r from-amber-500 via-rose-500 to-violet-600 text-white font-display font-bold text-sm shadow-[0_0_25px_rgba(245,158,11,0.45)]"
          >
            <Swords size={16} /> START 3D FIGHT!
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          {ARENAS_3D.map((ar, idx) => {
            const active = arenaIdx === idx
            return (
              <button
                key={ar.id}
                type="button"
                onClick={() => { unlockTekkenAudio(); playCombatSfx('click', settings); setArenaIdx(idx) }}
                className={`text-left p-4 rounded-2xl border transition-all flex items-center gap-4 ${
                  active
                    ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_25px_rgba(245,158,11,0.25)]'
                    : 'border-white/10 bg-white/5 hover:border-white/25'
                }`}
              >
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl border border-white/20 shrink-0"
                  style={{ background: `linear-gradient(135deg, ${ar.skyTop}, ${ar.skyBot})` }}
                >
                  {ar.icon}
                </div>
                <div>
                  <div className="font-display font-bold text-base text-white">{ar.name}</div>
                  <div className="text-xs text-slate-300 mt-0.5">{ar.subtitle}</div>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  /* ---------------- 5. SETTINGS SCREEN ---------------- */
  if (screen === 'settings') {
    return (
      <div className="w-full max-w-xl mx-auto rounded-2xl border border-white/15 bg-[#080c1c]/95 p-5 sm:p-6 space-y-5 shadow-2xl touch-pan-y">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="font-display font-bold text-xl text-white">3D FIGHTER SETTINGS</h3>
          <button
            type="button"
            onClick={() => setScreen('menu')}
            className="px-3 h-8 rounded-lg bg-sky-500 text-white font-mono text-xs font-bold"
          >
            Done
          </button>
        </div>

        <div className="space-y-3">
          {[
            { key: 'sfx', label: 'Punch, Kick & Impact SFX', icon: Volume2 },
            { key: 'music', label: 'Arcade Combat Music (BGM)', icon: Music },
            { key: 'voice', label: 'Announcer Voice ("Round 1, K.O.!")', icon: Mic },
            { key: 'shadows', label: '3D Real-Time Floor Shadows', icon: Swords },
            { key: 'autoLandscape', label: 'Auto-Request Mobile Landscape', icon: RotateCw },
          ].map((item) => {
            const Icon = item.icon
            const on = settings[item.key]
            return (
              <div key={item.key} className="flex items-center justify-between p-3 rounded-xl border border-white/10 bg-white/5">
                <div className="flex items-center gap-2.5 text-sm text-white">
                  <Icon size={16} className="text-amber-400" />
                  <span>{item.label}</span>
                </div>
                <button
                  type="button"
                  onClick={() => updateSetting({ [item.key]: !on })}
                  className={`px-3 h-7 rounded-lg font-mono text-xs font-bold ${
                    on ? 'bg-emerald-500 text-white' : 'bg-white/10 text-slate-400'
                  }`}
                >
                  {on ? 'ON' : 'OFF'}
                </button>
              </div>
            )
          })}

          <div className="p-3 rounded-xl border border-white/10 bg-white/5 flex items-center justify-between">
            <span className="text-sm text-white">CPU Difficulty</span>
            <div className="flex gap-1.5">
              {['easy', 'normal', 'hard'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => updateSetting({ difficulty: d })}
                  className={`px-2.5 h-7 rounded-lg font-mono text-xs capitalize ${
                    settings.difficulty === d ? 'bg-amber-500 text-white font-bold' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  /* ---------------- 6. WINNER SCREEN ---------------- */
  if (screen === 'winner' && winnerInfo) {
    const canAdvanceLadder = mode === 'arcade' && winnerInfo.wonByP1 && arcadeStage < 5
    return (
      <div className="w-full max-w-2xl mx-auto rounded-2xl border border-amber-400/50 bg-gradient-to-b from-[#131936] to-[#070a17] p-6 sm:p-8 text-center space-y-5 shadow-[0_0_60px_rgba(245,158,11,0.3)] touch-pan-y">
        <div className="w-24 h-24 mx-auto rounded-2xl border-2 border-amber-400 overflow-hidden shadow-[0_0_30px_rgba(245,158,11,0.45)]">
          <FighterPortraitSvg fighter={winnerInfo.winner} customPhoto={winnerInfo.wonByP1 ? customFaces.p1 : customFaces.p2} />
        </div>
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-amber-300">
            <Trophy size={14} /> KNOCKOUT VICTORY · {winnerInfo.p1Wins} - {winnerInfo.p2Wins}
            {mode === 'arcade' && ` · STAGE ${arcadeStage}/5`}
          </div>
          <h2 className="mt-1 font-display font-bold text-3xl sm:text-4xl text-white">
            {winnerInfo.winner.name} WINS!
          </h2>
          <p className="mt-2 italic text-sm text-slate-300">“{winnerInfo.winner.quote}”</p>
          <div className="mt-3 font-mono text-xs text-cyan-300">Match Score: {winnerInfo.score.toLocaleString()}</div>
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {canAdvanceLadder && (
            <button
              type="button"
              onClick={() => {
                const nextStage = arcadeStage + 1
                setArcadeStage(nextStage)
                setP2Idx((cur) => (cur + 2) % FIGHTERS_3D.length === p1Idx ? (cur + 3) % FIGHTERS_3D.length : (cur + 2) % FIGHTERS_3D.length)
                setArenaIdx((a) => (a + 1) % ARENAS_3D.length)
                startBattle()
              }}
              className="px-5 h-10 rounded-xl bg-gradient-to-r from-emerald-500 to-sky-500 text-white font-display font-bold text-sm shadow-lg"
            >
              ▶ Next Challenger (Stage {arcadeStage + 1}/5)
            </button>
          )}
          <button
            type="button"
            onClick={startBattle}
            className="px-5 h-10 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 text-white font-display font-bold text-sm"
          >
            Rematch
          </button>
          <button
            type="button"
            onClick={() => setScreen('select')}
            className="px-5 h-10 rounded-xl border border-white/20 bg-white/10 text-white font-mono text-xs"
          >
            Change Fighters
          </button>
          <button
            type="button"
            onClick={() => setScreen('menu')}
            className="px-5 h-10 rounded-xl border border-white/15 bg-white/5 text-slate-300 font-mono text-xs"
          >
            Main Menu
          </button>
        </div>
      </div>
    )
  }

  /* ---------------- 7. REAL 3D WEBGL BATTLE SCREEN ---------------- */
  return (
    <div className={`w-full flex flex-col gap-2 ${isFullscreen ? 'h-full' : 'max-w-5xl mx-auto'}`}>
      {/* Battle Canvas & Overlay HUD Container */}
      <div className={`relative w-full overflow-hidden rounded-2xl border border-amber-400/40 bg-black shadow-2xl ${isFullscreen ? 'flex-1 min-h-0' : 'aspect-[16/9] min-h-[300px] sm:min-h-[430px]'}`}>
        {/* Three.js WebGL Viewport */}
        <div ref={mountRef} className="w-full h-full" />

        {/* Classic Arcade Top HUD Overlay */}
        <div className="pointer-events-none absolute inset-x-0 top-0 p-2 sm:p-4 z-10 space-y-1.5">
          {/* Gold Stage / Quick Actions Strip */}
          <div className="flex items-center justify-between text-[10px] sm:text-xs font-mono">
            <span className="text-amber-300 font-bold drop-shadow">
              STAGE {hud.round} · {selectedArena.name}
            </span>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateSetting({ sfx: !settings.sfx, music: !settings.music })}
                className="px-2 h-6 rounded bg-black/65 border border-white/20 text-white flex items-center gap-1 text-[10px]"
                title="Toggle Sound & Music"
              >
                {settings.sfx ? <Volume2 size={11} /> : <VolumeX size={11} />}
              </button>
              <button
                type="button"
                onClick={() => updateSetting({ showTouch: !settings.showTouch })}
                className="px-2 h-6 rounded bg-black/65 border border-white/20 text-amber-300 text-[10px]"
              >
                {settings.showTouch ? 'Touch ON' : 'Touch OFF'}
              </button>
              <button
                type="button"
                onClick={() => setScreen('select')}
                className="px-2 h-6 rounded bg-black/65 border border-white/20 text-slate-200 text-[10px]"
              >
                Roster
              </button>
              {onToggleFullscreen && (
                <button
                  type="button"
                  onClick={requestLandscapeMode}
                  className="px-2 h-6 rounded bg-black/65 border border-sky-400/50 text-sky-300 inline-flex items-center gap-1 text-[10px]"
                >
                  {isFullscreen ? <Minimize2 size={11} /> : <Maximize2 size={11} />}
                  <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Full'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Health Bars + Portraits + Center Timer */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg overflow-hidden border-2 border-sky-400/80 shrink-0 shadow-md">
              <FighterPortraitSvg fighter={selectedP1} customPhoto={customFaces.p1} />
            </div>

            {/* P1 HP & Rage */}
            <div className="flex-1 space-y-1">
              <div className="h-4 sm:h-5 bg-black/75 border-2 border-slate-200 relative overflow-hidden">
                <div
                  style={{ width: `${Math.max(0, hud.p1Trail)}%` }}
                  className="absolute right-0 inset-y-0 bg-red-600 transition-all duration-150"
                />
                <div
                  style={{ width: `${Math.max(0, hud.p1Hp)}%` }}
                  className="absolute right-0 inset-y-0 bg-gradient-to-b from-cyan-200 via-cyan-400 to-teal-700"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded bg-black/75 border border-sky-400/50 font-display font-bold text-[10px] sm:text-xs text-white truncate">
                  {selectedP1.name}
                </span>
                <div className="w-16 sm:w-28 h-1.5 bg-black/70 rounded overflow-hidden">
                  <div style={{ width: `${hud.p1Rage}%` }} className={`h-full ${hud.p1Rage >= 35 ? 'bg-cyan-400' : 'bg-slate-500'}`} />
                </div>
              </div>
            </div>

            {/* Center Arcade Timer */}
            <div className="w-11 sm:w-14 text-center shrink-0">
              <div className={`font-display italic font-black text-xl sm:text-3xl drop-shadow-[0_2px_4px_#000] ${hud.timer <= 10 ? 'text-rose-400' : 'text-white'}`}>
                {mode === 'practice' ? '∞' : String(hud.timer).padStart(2, '0')}
              </div>
              <div className="flex justify-center gap-1 mt-0.5">
                {[0, 1].map((i) => (
                  <span key={`p1w-${i}`} className={`w-2 h-2 rounded-full border border-white ${i < hud.p1Wins ? 'bg-amber-400' : 'bg-slate-700'}`} />
                ))}
                <span className="mx-0.5" />
                {[0, 1].map((i) => (
                  <span key={`p2w-${i}`} className={`w-2 h-2 rounded-full border border-white ${i < hud.p2Wins ? 'bg-amber-400' : 'bg-slate-700'}`} />
                ))}
              </div>
            </div>

            {/* P2 HP & Rage */}
            <div className="flex-1 space-y-1">
              <div className="h-4 sm:h-5 bg-black/75 border-2 border-slate-200 relative overflow-hidden">
                <div
                  style={{ width: `${Math.max(0, hud.p2Trail)}%` }}
                  className="absolute left-0 inset-y-0 bg-red-600 transition-all duration-150"
                />
                <div
                  style={{ width: `${Math.max(0, hud.p2Hp)}%` }}
                  className="absolute left-0 inset-y-0 bg-gradient-to-b from-cyan-200 via-cyan-400 to-teal-700"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="w-16 sm:w-28 h-1.5 bg-black/70 rounded overflow-hidden">
                  <div style={{ width: `${hud.p2Rage}%` }} className={`h-full ${hud.p2Rage >= 35 ? 'bg-rose-400' : 'bg-slate-500'}`} />
                </div>
                <span className="px-2 py-0.5 rounded bg-black/75 border border-rose-400/50 font-display font-bold text-[10px] sm:text-xs text-white truncate">
                  {selectedP2.name}
                </span>
              </div>
            </div>

            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg overflow-hidden border-2 border-rose-400/80 shrink-0 shadow-md">
              <FighterPortraitSvg fighter={selectedP2} customPhoto={customFaces.p2} />
            </div>
          </div>

          {/* Combo Popups + Floating Impact Damage Callout */}
          <div className="flex items-center justify-between font-display italic font-black text-xs sm:text-base">
            <span className="text-cyan-300 drop-shadow">{hud.p1Combo >= 2 ? `${hud.p1Combo} HIT COMBO!` : ''}</span>
            {hud.callout && (
              <span className={`px-2.5 py-0.5 rounded-full bg-black/60 border border-white/15 font-mono text-xs sm:text-sm ${hud.calloutColor} animate-bounce`}>
                {hud.callout}
              </span>
            )}
            <span className="text-rose-300 drop-shadow">{hud.p2Combo >= 2 ? `${hud.p2Combo} HIT COMBO!` : ''}</span>
          </div>
        </div>

        {/* Center ROUND 1 / READY? / FIGHT! / K.O.! Announcement */}
        {hud.banner && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-10 text-center">
            <div className="font-display italic font-black text-4xl sm:text-6xl text-slate-100 drop-shadow-[0_4px_10px_rgba(0,0,0,0.95)]">
              {hud.banner}
            </div>
            {hud.bannerSub && (
              <div className="mt-1 font-display italic font-black text-3xl sm:text-5xl text-transparent bg-clip-text bg-gradient-to-b from-amber-300 via-orange-500 to-red-600 drop-shadow-[0_4px_8px_rgba(0,0,0,0.95)]">
                {hud.bannerSub}
              </div>
            )}
          </div>
        )}

        {/* Mobile Touch Controls (Left Joystick + Action Buttons | Dual 2P in 2P mode) */}
        {settings.showTouch && mode !== 'aivsai' && (
          <TouchControls3D
            mode={mode}
            onJoystick={(who, dir) => {
              unlockTekkenAudio()
              touchMoveRef.current[who] = dir
            }}
            onAction={(who, move) => queueAction(who, move)}
            onBlockChange={(who, val) => {
              unlockTekkenAudio()
              touchBlockRef.current[who] = val
            }}
          />
        )}

        {/* Rotate Your Phone Portrait Prompt (with Fullscreen Landscape Lock + Graceful Override) */}
        {isPortraitMobile && !portraitDismissed && (
          <div className="absolute inset-0 z-30 bg-[#050814]/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-4">
            <RotateCw size={48} className="text-amber-400 animate-spin" style={{ animationDuration: '4s' }} />
            <h3 className="font-display font-bold text-2xl text-white">Rotate Your Phone</h3>
            <p className="text-xs text-slate-300 max-w-xs">
              3D Iron Fist plays best in Landscape Mode with full-width virtual joystick and combat controls.
            </p>
            <div className="flex flex-col gap-2 w-full max-w-xs">
              <button
                type="button"
                onClick={requestLandscapeMode}
                className="h-10 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 text-white font-display font-bold text-sm"
              >
                Switch to Landscape Fullscreen
              </button>
              <button
                type="button"
                onClick={() => setPortraitDismissed(true)}
                className="h-9 rounded-xl border border-white/20 bg-white/10 text-slate-200 font-mono text-xs"
              >
                Play in Portrait Anyway
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Compact Keyboard Reference Strip */}
      <div className="rounded-xl border border-white/10 bg-[#0a0f22]/90 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-slate-300">
        <span>
          <strong className="text-sky-300">P1:</strong> WASD Move · F Punch · G Kick · R Special · T Block
          {mode !== '2p' && ' (Also: O/P/K/L + Q)'}
        </span>
        {mode === '2p' && (
          <span>
            <strong className="text-rose-300">P2:</strong> Arrows Move · 1 Punch · 2 Kick · 3 Special · 0 Block
          </span>
        )}
      </div>
    </div>
  )
}
