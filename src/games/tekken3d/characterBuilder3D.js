import * as THREE from 'three'

const textureCache = new Map()

function loadFaceTexture(url) {
  if (!url || typeof window === 'undefined') return null
  if (textureCache.has(url)) return textureCache.get(url)
  try {
    const tex = new THREE.TextureLoader().load(url)
    tex.colorSpace = THREE.SRGBColorSpace
    textureCache.set(url, tex)
    return tex
  } catch {
    return null
  }
}

function mat(color, roughness = 0.44, metalness = 0.14, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra,
  })
}

function enableShadows(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true
      child.receiveShadow = true
    }
  })
}

/**
 * Builds an anatomical smooth 3D Fighter Rig (Capsules & Spheres — no blocky cubes!)
 * Supports mapping a real photo texture (e.g. /images/rajesh-face-ref.png or user upload) onto the fighter face.
 */
export function buildFighterRig3D(fighterDef, customFaceUrl = null) {
  const b = fighterDef.body
  const faceSrc = customFaceUrl || fighterDef.facePhoto || null
  const root = new THREE.Group()
  root.scale.setScalar(b.scale || 1.0)

  const bulk = b.bulk || 1.0
  const skinMat = mat(b.skin, 0.56, 0.04)
  const hairMat = mat(b.hair, 0.42, 0.14)
  const topMat = mat(b.top, 0.42, 0.18)
  const trimMat = mat(b.trim, 0.35, 0.28)
  const pantsMat = mat(b.pants, 0.52, 0.08)
  const stripeMat = mat(b.stripe, 0.32, 0.22, { emissive: b.stripe, emissiveIntensity: 0.18 })
  const gloveMat = mat(b.gloves, 0.3, 0.32)
  const bootMat = mat(b.boots, 0.38, 0.32)

  // Glowing floor energy aura
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.54, 0.72, 32),
    new THREE.MeshBasicMaterial({
      color: b.glow,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.25,
    })
  )
  auraRing.rotation.x = -Math.PI / 2
  auraRing.position.y = 0.02
  root.add(auraRing)

  // Articulated Hip Hub
  const hips = new THREE.Group()
  hips.position.y = 0.98
  root.add(hips)

  const pelvisMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.21 * bulk, 16, 12),
    pantsMat
  )
  pelvisMesh.scale.set(1.05, 0.75, 0.85)
  hips.add(pelvisMesh)

  const beltMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.215 * bulk, 0.215 * bulk, 0.075, 18),
    trimMat
  )
  beltMesh.scale.set(1.05, 1, 0.85)
  beltMesh.position.y = 0.08
  hips.add(beltMesh)

  let tailGroup = null
  if (b.tail) {
    tailGroup = new THREE.Group()
    tailGroup.position.set(0, 0.03, -0.17)
    const tailMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.46, 6, 10), stripeMat)
    tailMesh.position.set(0, -0.22, -0.14)
    tailMesh.rotation.x = -0.58
    tailGroup.add(tailMesh)
    hips.add(tailGroup)
  }

  // Sculpted Athletic Torso (V-tapered ribcage + traps)
  const torso = new THREE.Group()
  torso.position.y = 0.12
  hips.add(torso)

  const absMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24 * bulk, 0.19 * bulk, 0.34, 16),
    topMat
  )
  absMesh.scale.set(1.05, 1, 0.78)
  absMesh.position.y = 0.18
  torso.add(absMesh)

  const chestMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.27 * bulk, 16, 14),
    topMat
  )
  chestMesh.scale.set(1.06, 0.9, 0.78)
  chestMesh.position.y = 0.42
  torso.add(chestMesh)

  const collarMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.14 * bulk, 0.035, 10, 20),
    trimMat
  )
  collarMesh.rotation.x = Math.PI / 2
  collarMesh.position.y = 0.56
  torso.add(collarMesh)

  // Head + Photo Face Portrait Patch or Sculpted 3D Features
  const headGroup = new THREE.Group()
  headGroup.position.y = 0.62
  torso.add(headGroup)

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.14, 12), skinMat)
  neck.position.y = 0.05
  headGroup.add(neck)

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 20, 16), skinMat)
  head.position.y = 0.23
  head.scale.set(0.92, 1.08, 0.96)
  headGroup.add(head)

  const faceTex = faceSrc ? loadFaceTexture(faceSrc) : null
  if (faceTex) {
    // Curved front visor/portrait disc molded seamlessly onto the front of the 3D head
    const facePatch = new THREE.Mesh(
      new THREE.CircleGeometry(0.155, 24),
      new THREE.MeshBasicMaterial({ map: faceTex })
    )
    facePatch.position.set(0, 0.23, 0.175)
    headGroup.add(facePatch)

    const backHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.192, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.65),
      hairMat
    )
    backHair.position.set(0, 0.24, -0.015)
    backHair.rotation.x = -0.35
    headGroup.add(backHair)
  } else {
    // Crisp sculpted eyes + brows + unique headgear
    const eyeColor = b.headgear === 'visor' ? '#ef4444' : '#0f172a'
    const eyeMat = mat(eyeColor, 0.2, 0.4, b.headgear === 'visor' ? { emissive: '#ef4444', emissiveIntensity: 0.95 } : {})
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat)
    leftEye.position.set(-0.058, 0.245, 0.165)
    const rightEye = leftEye.clone()
    rightEye.position.x = 0.058
    headGroup.add(leftEye, rightEye)

    if (b.headgear === 'spikes') {
      for (let i = -2; i <= 2; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 8), hairMat)
        spike.position.set(i * 0.05, 0.4, -0.02 + Math.abs(i) * -0.015)
        spike.rotation.z = -i * 0.28
        spike.rotation.x = -0.2
        headGroup.add(spike)
      }
    } else if (b.headgear === 'mask') {
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.13, 8), hairMat)
      earL.position.set(-0.12, 0.4, 0.02)
      earL.rotation.z = 0.25
      const earR = earL.clone()
      earR.position.x = 0.12
      earR.rotation.z = -0.25
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), hairMat)
      snout.scale.set(1.1, 0.75, 1.1)
      snout.position.set(0, 0.18, 0.16)
      headGroup.add(earL, earR, snout)
    } else if (b.headgear === 'bandana') {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.192, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat)
      cap.position.y = 0.24
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.024, 8, 20), trimMat)
      band.rotation.x = Math.PI / 2
      band.position.y = 0.3
      headGroup.add(cap, band)
    } else if (b.headgear === 'horns') {
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 12), topMat)
      helm.position.y = 0.24
      const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.24, 8), trimMat)
      hornL.position.set(-0.12, 0.43, 0.05)
      hornL.rotation.z = 0.4
      const hornR = hornL.clone()
      hornR.position.x = 0.12
      hornR.rotation.z = -0.4
      headGroup.add(helm, hornL, hornR)
    } else if (b.headgear === 'flattop') {
      const flat = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.2, 14), hairMat)
      flat.position.y = 0.4
      headGroup.add(flat)
    } else if (b.headgear === 'buns') {
      const bunL = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), hairMat)
      bunL.position.set(-0.17, 0.35, -0.02)
      const bunR = bunL.clone()
      bunR.position.x = 0.17
      const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat)
      hairTop.position.y = 0.24
      headGroup.add(bunL, bunR, hairTop)
    } else if (b.headgear === 'visor') {
      const visor = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.16, 6, 10), eyeMat)
      visor.rotation.z = Math.PI / 2
      visor.position.set(0, 0.25, 0.165)
      const crest = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.16, 6, 10), hairMat)
      crest.rotation.x = Math.PI / 2
      crest.position.y = 0.41
      headGroup.add(visor, crest)
    } else if (b.headgear === 'leaf') {
      const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.2, 8), trimMat)
      sprout.position.set(0, 0.44, 0)
      headGroup.add(sprout)
    } else {
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.192, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat)
      hair.position.set(0, 0.25, -0.015)
      headGroup.add(hair)
      if (b.headgear === 'ponytail' || b.headgear === 'dreads') {
        const backHair = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.22, 6, 10), hairMat)
        backHair.position.set(0, 0.16, -0.2)
        backHair.rotation.x = 0.4
        headGroup.add(backHair)
      }
    }
  }

  // Articulated Anatomical Arms (Deltoid -> Upper Capsule -> Elbow Sphere -> Forearm Capsule -> Glove)
  function buildArm(side) {
    const sign = side === 'left' ? -1 : 1
    const shoulder = new THREE.Group()
    shoulder.position.set(sign * (0.31 * bulk), 0.49, 0)
    torso.add(shoulder)

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.095 * bulk, 12, 10), topMat)
    shoulder.add(deltoid)

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.064 * bulk, 0.2, 8, 12), skinMat)
    upper.position.y = -0.15
    shoulder.add(upper)

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.06 * bulk, 10, 10), skinMat)
    elbow.position.y = -0.3
    shoulder.add(elbow)

    const forearm = new THREE.Group()
    forearm.position.y = -0.31
    shoulder.add(forearm)

    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.056 * bulk, 0.18, 8, 12), skinMat)
    lower.position.y = -0.14
    forearm.add(lower)

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.088 * bulk, 12, 10), gloveMat)
    glove.scale.set(0.95, 1.15, 1.05)
    glove.position.y = -0.29
    forearm.add(glove)

    if (side === 'right' && b.weapon === 'katana') {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.045, 0.92),
        mat('#34d399', 0.2, 0.7, { emissive: '#10b981', emissiveIntensity: 0.7 })
      )
      blade.position.set(0, -0.31, 0.45)
      forearm.add(blade)
    }

    return { shoulder, forearm, glove }
  }

  // Articulated Anatomical Legs (Hip -> Thigh Capsule -> Knee Sphere -> Calf Capsule -> Boot)
  function buildLeg(side) {
    const sign = side === 'left' ? -1 : 1
    const hip = new THREE.Group()
    hip.position.set(sign * 0.135, -0.04, 0)
    hips.add(hip)

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088 * bulk, 0.28, 8, 12), pantsMat)
    thigh.position.y = -0.22
    hip.add(thigh)

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.078 * bulk, 10, 10), pantsMat)
    knee.position.y = -0.43
    hip.add(knee)

    const shin = new THREE.Group()
    shin.position.y = -0.44
    hip.add(shin)

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.072 * bulk, 0.28, 8, 12), pantsMat)
    calf.position.y = -0.22
    shin.add(calf)

    const legStripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.34, 6, 8), stripeMat)
    legStripe.position.set(sign * 0.065 * bulk, -0.22, 0.035)
    shin.add(legStripe)

    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.13, 8, 10), bootMat)
    boot.rotation.x = Math.PI / 2
    boot.position.set(0, -0.44, 0.065)
    shin.add(boot)

    return { hip, shin, boot }
  }

  const leftArm = buildArm('left')
  const rightArm = buildArm('right')
  const leftLeg = buildLeg('left')
  const rightLeg = buildLeg('right')

  const blockShield = new THREE.Mesh(
    new THREE.SphereGeometry(0.84, 16, 12),
    new THREE.MeshBasicMaterial({ color: b.glow, transparent: true, opacity: 0, wireframe: true })
  )
  blockShield.position.set(0, 1.05, 0.32)
  root.add(blockShield)

  enableShadows(root)

  return {
    root,
    hips,
    torso,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    auraRing,
    blockShield,
    tailGroup,
  }
}

/**
 * Full-range martial arts animations ("poori leg uthana, poori haath uthana"):
 * High kicks reaching head level, snapping straight punches, uppercuts, tornado jumps, & guard!
 */
export function animateFighter3D(rig, f, timeSec) {
  const { hips, torso, headGroup, leftArm, rightArm, leftLeg, rightLeg, auraRing, blockShield, tailGroup } = rig
  const s = f.state
  const bob = Math.sin(timeSec * 4.8) * 0.035

  // Dynamic Martial Arts Guard Stance Defaults
  hips.position.y = 0.96 + bob
  hips.rotation.set(0, 0, 0)
  torso.rotation.set(0.1, 0.28, 0)
  headGroup.rotation.set(0, -0.22, 0)

  leftArm.shoulder.rotation.set(-1.1, 0.25, 0.25)
  leftArm.forearm.rotation.set(-1.25, 0, -0.22)
  rightArm.shoulder.rotation.set(-0.9, -0.22, -0.25)
  rightArm.forearm.rotation.set(-1.4, 0, 0.22)

  leftLeg.hip.rotation.set(-0.22, 0, 0.1)
  leftLeg.shin.rotation.set(0.28, 0, 0)
  rightLeg.hip.rotation.set(0.26, 0, -0.1)
  rightLeg.shin.rotation.set(0.22, 0, 0)

  if (tailGroup) tailGroup.rotation.z = Math.sin(timeSec * 5.2) * 0.26
  auraRing.material.opacity = f.rage >= 35 || s === 'special' ? 0.6 + Math.sin(timeSec * 10) * 0.2 : 0.18
  blockShield.material.opacity = s === 'block' ? 0.5 : 0

  if (s === 'walk') {
    const stride = Math.sin(timeSec * 12)
    hips.position.y = 0.95 + Math.abs(stride) * 0.06
    leftLeg.hip.rotation.x = stride * 0.65
    leftLeg.shin.rotation.x = Math.max(0.12, -stride * 0.5)
    rightLeg.hip.rotation.x = -stride * 0.65
    rightLeg.shin.rotation.x = Math.max(0.12, stride * 0.5)
    leftArm.shoulder.rotation.x = -0.9 - stride * 0.35
    rightArm.shoulder.rotation.x = -0.9 + stride * 0.35
    torso.rotation.y = stride * 0.2
  } else if (s === 'crouch') {
    hips.position.y = 0.65
    leftLeg.hip.rotation.x = -0.85
    leftLeg.shin.rotation.x = 1.25
    rightLeg.hip.rotation.x = -0.75
    rightLeg.shin.rotation.x = 1.15
    torso.rotation.x = 0.38
  } else if (s === 'jump') {
    hips.position.y = 1.06
    leftLeg.hip.rotation.x = -0.9
    leftLeg.shin.rotation.x = 1.15
    rightLeg.hip.rotation.x = -0.45
    rightLeg.shin.rotation.x = 0.75
    leftArm.shoulder.rotation.set(-1.5, 0, 0.5)
    rightArm.shoulder.rotation.set(-1.5, 0, -0.5)
  } else if (s === 'block') {
    hips.position.y = 0.88
    torso.rotation.y = 0.05
    leftArm.shoulder.rotation.set(-1.55, -0.35, 0.35)
    leftArm.forearm.rotation.set(-1.5, 0, -0.55)
    rightArm.shoulder.rotation.set(-1.55, 0.35, -0.35)
    rightArm.forearm.rotation.set(-1.5, 0, 0.55)
  } else if (s === 'punch') {
    // Full straight snap jab/cross — 100% arm extension!
    const prog = Math.min(1, 1 - f.stateTimer / 16)
    const ext = Math.sin(prog * Math.PI)
    torso.rotation.y = 0.78 * ext
    torso.rotation.x = 0.18 * ext
    leftArm.shoulder.rotation.set(-1.75 * ext - 0.15, 0, 0.1)
    leftArm.forearm.rotation.set(-0.05 * ext, 0, 0)
    rightArm.shoulder.rotation.set(-0.85, 0.2, -0.4)
  } else if (s === 'heavy') {
    // Full sweeping rising Uppercut — hand reaches skyward past head!
    const prog = Math.min(1, 1 - f.stateTimer / 22)
    const ext = Math.sin(prog * Math.PI)
    hips.position.y = 0.98 + ext * 0.14
    torso.rotation.y = -0.82 * ext
    torso.rotation.x = -0.18 * ext
    rightArm.shoulder.rotation.set(-2.45 * ext, 0, -0.2 * ext)
    rightArm.forearm.rotation.set(-0.22 * ext, 0, 0)
  } else if (s === 'kick') {
    // Full High Head-Level Tekken Roundhouse Kick! ("poori leg uthana")
    const prog = Math.min(1, 1 - f.stateTimer / 24)
    const ext = Math.sin(prog * Math.PI)
    hips.position.y = 1.0 + ext * 0.1
    torso.rotation.x = -0.48 * ext
    torso.rotation.y = -0.75 * ext
    leftLeg.hip.rotation.set(0.18, 0, 0.15)
    rightLeg.hip.rotation.set(-2.15 * ext, 0, -0.42 * ext)
    rightLeg.shin.rotation.set(0.04, 0, 0)
    leftArm.shoulder.rotation.set(-1.4, 0, 0.65 * ext)
    rightArm.shoulder.rotation.set(-1.4, 0, -0.65 * ext)
  } else if (s === 'special') {
    // Full Aerial 360 Spinning Tornado Kick + Double Outstretched Arms!
    const prog = Math.min(1, 1 - f.stateTimer / 34)
    const arc = Math.sin(prog * Math.PI)
    hips.position.y = 1.02 + arc * 0.42
    hips.rotation.y = prog * Math.PI * 4
    torso.rotation.x = 0.22
    rightArm.shoulder.rotation.set(-1.65, 0, -0.65)
    rightArm.forearm.rotation.set(0, 0, 0)
    leftArm.shoulder.rotation.set(-1.65, 0, 0.65)
    leftArm.forearm.rotation.set(0, 0, 0)
    rightLeg.hip.rotation.set(-1.85, 0, -0.55)
    rightLeg.shin.rotation.set(0.05, 0, 0)
  } else if (s === 'hit') {
    torso.rotation.x = -0.52
    headGroup.rotation.x = -0.38
    leftArm.shoulder.rotation.set(-0.4, 0, 0.6)
    rightArm.shoulder.rotation.set(-0.4, 0, -0.6)
  } else if (s === 'ko' || s === 'defeat') {
    hips.position.y = 0.24
    hips.rotation.x = -Math.PI / 2
    leftArm.shoulder.rotation.set(-0.2, 0, 0.7)
    rightArm.shoulder.rotation.set(-0.2, 0, -0.7)
  } else if (s === 'victory') {
    const cheer = Math.sin(timeSec * 5.5) * 0.14
    hips.position.y = 1.04
    torso.rotation.y = -0.15
    rightArm.shoulder.rotation.set(-3.0 + cheer, 0, -0.32)
    rightArm.forearm.rotation.set(-0.1, 0, 0)
    leftArm.shoulder.rotation.set(-0.85, 0.2, 0.45)
  }
}
