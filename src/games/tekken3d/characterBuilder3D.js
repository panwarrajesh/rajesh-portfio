import * as THREE from 'three'

function mat(color, roughness = 0.52, metalness = 0.12, extra = {}) {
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

export function buildFighterRig3D(fighterDef) {
  const b = fighterDef.body
  const root = new THREE.Group()
  root.scale.setScalar(b.scale || 1.0)

  const bulk = b.bulk || 1.0
  const skinMat = mat(b.skin, 0.62, 0.05)
  const hairMat = mat(b.hair, 0.45, 0.15)
  const topMat = mat(b.top, 0.48, 0.14)
  const trimMat = mat(b.trim, 0.4, 0.25)
  const pantsMat = mat(b.pants, 0.56, 0.08)
  const stripeMat = mat(b.stripe, 0.35, 0.2, { emissive: b.stripe, emissiveIntensity: 0.15 })
  const gloveMat = mat(b.gloves, 0.35, 0.28)
  const bootMat = mat(b.boots, 0.42, 0.3)

  // Aura ring on floor
  const auraGeo = new THREE.RingGeometry(0.55, 0.72, 32)
  const auraMat = new THREE.MeshBasicMaterial({
    color: b.glow,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.25,
  })
  const auraRing = new THREE.Mesh(auraGeo, auraMat)
  auraRing.rotation.x = -Math.PI / 2
  auraRing.position.y = 0.02
  root.add(auraRing)

  // Hip / Pelvis Hub (center of articulation)
  const hips = new THREE.Group()
  hips.position.y = 0.98
  root.add(hips)

  const pelvisMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42 * bulk, 0.2, 0.28 * bulk), pantsMat)
  hips.add(pelvisMesh)

  const beltMesh = new THREE.Mesh(new THREE.BoxGeometry(0.45 * bulk, 0.07, 0.3 * bulk), trimMat)
  beltMesh.position.y = 0.09
  hips.add(beltMesh)

  // Optional Tiger Tail Sash (El Tigre)
  let tailGroup = null
  if (b.tail) {
    tailGroup = new THREE.Group()
    tailGroup.position.set(0, 0.02, -0.15)
    const tailSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.58, 8), stripeMat)
    tailSeg.position.set(0, -0.22, -0.16)
    tailSeg.rotation.x = -0.65
    tailGroup.add(tailSeg)
    hips.add(tailGroup)
  }

  // Torso (athletic V-taper + shoulders)
  const torso = new THREE.Group()
  torso.position.y = 0.11
  hips.add(torso)

  const chestMesh = new THREE.Mesh(new THREE.BoxGeometry(0.52 * bulk, 0.56, 0.3 * bulk), topMat)
  chestMesh.position.y = 0.28
  torso.add(chestMesh)

  const collarMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32 * bulk, 0.1, 0.32 * bulk), trimMat)
  collarMesh.position.y = 0.54
  torso.add(collarMesh)

  // Head + Unique Face & Hair / Mask / Helmet
  const headGroup = new THREE.Group()
  headGroup.position.y = 0.62
  torso.add(headGroup)

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.14, 10), skinMat)
  neck.position.y = 0.04
  headGroup.add(neck)

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), skinMat)
  head.position.y = 0.22
  head.scale.set(0.92, 1.06, 0.96)
  headGroup.add(head)

  // Eyes (so forward facing +Z is unmistakably clear in 3D!)
  const eyeColor = b.headgear === 'visor' ? '#ef4444' : '#0f172a'
  const eyeMat = mat(eyeColor, 0.2, 0.4, b.headgear === 'visor' ? { emissive: '#ef4444', emissiveIntensity: 0.9 } : {})
  const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.022, 0.03), eyeMat)
  leftEye.position.set(-0.055, 0.24, 0.16)
  const rightEye = leftEye.clone()
  rightEye.position.x = 0.055
  headGroup.add(leftEye, rightEye)

  // Distinct Headgear / Hairstyle per Fighter
  if (b.headgear === 'spikes') {
    for (let i = -2; i <= 2; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.2, 6), hairMat)
      spike.position.set(i * 0.05, 0.39, -0.02 + Math.abs(i) * -0.015)
      spike.rotation.z = -i * 0.28
      spike.rotation.x = -0.2
      headGroup.add(spike)
    }
  } else if (b.headgear === 'mask') {
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.13, 6), hairMat)
    earL.position.set(-0.12, 0.39, 0.02)
    earL.rotation.z = 0.25
    const earR = earL.clone()
    earR.position.x = 0.12
    earR.rotation.z = -0.25
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.09), hairMat)
    snout.position.set(0, 0.18, 0.17)
    headGroup.add(earL, earR, snout)
  } else if (b.headgear === 'bandana') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat)
    cap.position.y = 0.23
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.05, 16), trimMat)
    band.position.y = 0.29
    headGroup.add(cap, band)
  } else if (b.headgear === 'horns') {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.195, 12, 10), topMat)
    helm.position.y = 0.23
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.24, 6), trimMat)
    hornL.position.set(-0.12, 0.42, 0.05)
    hornL.rotation.z = 0.4
    const hornR = hornL.clone()
    hornR.position.x = 0.12
    hornR.rotation.z = -0.4
    headGroup.add(helm, hornL, hornR)
  } else if (b.headgear === 'flattop') {
    const flat = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), hairMat)
    flat.position.y = 0.39
    headGroup.add(flat)
  } else if (b.headgear === 'buns') {
    const bunL = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), hairMat)
    bunL.position.set(-0.17, 0.34, -0.02)
    const bunR = bunL.clone()
    bunR.position.x = 0.17
    headGroup.add(bunL, bunR)
  } else if (b.headgear === 'visor') {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.12), eyeMat)
    visor.position.set(0, 0.24, 0.14)
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.26), hairMat)
    crest.position.y = 0.4
    headGroup.add(visor, crest)
  } else if (b.headgear === 'leaf') {
    const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 6), trimMat)
    sprout.position.set(0, 0.44, 0)
    headGroup.add(sprout)
  } else {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), hairMat)
    hair.position.set(0, 0.27, -0.02)
    headGroup.add(hair)
    if (b.headgear === 'ponytail' || b.headgear === 'dreads') {
      const backHair = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.26, 8), hairMat)
      backHair.position.set(0, 0.15, -0.2)
      backHair.rotation.x = 0.4
      headGroup.add(backHair)
    }
  }

  // Helper to build articulated Arm (Upper + Elbow Forearm + Glove + Optional Weapon)
  function buildArm(side) {
    const sign = side === 'left' ? -1 : 1
    const shoulder = new THREE.Group()
    shoulder.position.set(sign * (0.31 * bulk), 0.48, 0)
    torso.add(shoulder)

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.095 * bulk, 10, 10), topMat)
    shoulder.add(deltoid)

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.072 * bulk, 0.065 * bulk, 0.3, 10), skinMat)
    upper.position.y = -0.16
    shoulder.add(upper)

    const forearm = new THREE.Group()
    forearm.position.y = -0.32
    shoulder.add(forearm)

    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.064 * bulk, 0.055 * bulk, 0.28, 10), skinMat)
    lower.position.y = -0.14
    forearm.add(lower)

    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.12 * bulk, 0.14, 0.12 * bulk), gloveMat)
    glove.position.y = -0.3
    forearm.add(glove)

    if (side === 'right' && b.weapon === 'katana') {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, 0.05, 0.92),
        mat('#34d399', 0.2, 0.7, { emissive: '#10b981', emissiveIntensity: 0.65 })
      )
      blade.position.set(0, -0.31, 0.45)
      forearm.add(blade)
    }

    return { shoulder, forearm, glove }
  }

  // Helper to build articulated Leg (Thigh + Knee Shin + Boot)
  function buildLeg(side) {
    const sign = side === 'left' ? -1 : 1
    const hip = new THREE.Group()
    hip.position.set(sign * 0.13, -0.05, 0)
    hips.add(hip)

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.095 * bulk, 0.08 * bulk, 0.44, 10), pantsMat)
    thigh.position.y = -0.22
    hip.add(thigh)

    const shin = new THREE.Group()
    shin.position.y = -0.45
    hip.add(shin)

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.078 * bulk, 0.062 * bulk, 0.44, 10), pantsMat)
    calf.position.y = -0.22
    shin.add(calf)

    const legStripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.36, 0.03), stripeMat)
    legStripe.position.set(sign * 0.065 * bulk, -0.21, 0.04)
    shin.add(legStripe)

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.24), bootMat)
    boot.position.set(0, -0.44, 0.05)
    shin.add(boot)

    return { hip, shin, boot }
  }

  const leftArm = buildArm('left')
  const rightArm = buildArm('right')
  const leftLeg = buildLeg('left')
  const rightLeg = buildLeg('right')

  // Guard Block Energy Bubble
  const shieldMat = new THREE.MeshBasicMaterial({
    color: b.glow,
    transparent: true,
    opacity: 0,
    wireframe: true,
  })
  const blockShield = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12), shieldMat)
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

export function animateFighter3D(rig, f, timeSec) {
  const { hips, torso, headGroup, leftArm, rightArm, leftLeg, rightLeg, auraRing, blockShield, tailGroup } = rig
  const s = f.state
  const bob = Math.sin(timeSec * 4.5) * 0.035

  // Reset baseline pose each frame before layering action kinematics
  hips.position.y = 0.98 + bob
  hips.rotation.set(0, 0, 0)
  torso.rotation.set(0.08, 0.25, 0)
  headGroup.rotation.set(0, -0.2, 0)

  // Combat Guard Stance Defaults
  leftArm.shoulder.rotation.set(-0.95, 0.2, 0.22)
  leftArm.forearm.rotation.set(-1.15, 0, -0.25)
  rightArm.shoulder.rotation.set(-0.78, -0.25, -0.25)
  rightArm.forearm.rotation.set(-1.35, 0, 0.2)

  leftLeg.hip.rotation.set(-0.18, 0, 0.08)
  leftLeg.shin.rotation.set(0.24, 0, 0)
  rightLeg.hip.rotation.set(0.22, 0, -0.08)
  rightLeg.shin.rotation.set(0.18, 0, 0)

  if (tailGroup) {
    tailGroup.rotation.z = Math.sin(timeSec * 5) * 0.25
  }

  auraRing.material.opacity = f.rage >= 35 || s === 'special' ? 0.55 + Math.sin(timeSec * 9) * 0.2 : 0.18
  blockShield.material.opacity = s === 'block' ? 0.48 : 0

  if (s === 'walk') {
    const stride = Math.sin(timeSec * 11)
    hips.position.y = 0.96 + Math.abs(stride) * 0.05
    leftLeg.hip.rotation.x = stride * 0.55
    leftLeg.shin.rotation.x = Math.max(0.1, -stride * 0.45)
    rightLeg.hip.rotation.x = -stride * 0.55
    rightLeg.shin.rotation.x = Math.max(0.1, stride * 0.45)
    torso.rotation.y = stride * 0.15
  } else if (s === 'crouch') {
    hips.position.y = 0.68
    leftLeg.hip.rotation.x = -0.75
    leftLeg.shin.rotation.x = 1.1
    rightLeg.hip.rotation.x = -0.65
    rightLeg.shin.rotation.x = 1.0
    torso.rotation.x = 0.35
  } else if (s === 'jump') {
    hips.position.y = 1.05
    leftLeg.hip.rotation.x = -0.7
    leftLeg.shin.rotation.x = 0.95
    rightLeg.hip.rotation.x = -0.4
    rightLeg.shin.rotation.x = 0.65
  } else if (s === 'block') {
    hips.position.y = 0.9
    torso.rotation.y = 0
    leftArm.shoulder.rotation.set(-1.35, -0.4, 0.4)
    leftArm.forearm.rotation.set(-1.4, 0, -0.6)
    rightArm.shoulder.rotation.set(-1.35, 0.4, -0.4)
    rightArm.forearm.rotation.set(-1.4, 0, 0.6)
  } else if (s === 'punch' || s === 'heavy') {
    const prog = Math.min(1, 1 - f.stateTimer / (s === 'heavy' ? 22 : 16))
    const thrust = Math.sin(prog * Math.PI)
    torso.rotation.y = s === 'heavy' ? -0.65 * thrust : 0.55 * thrust
    if (s === 'heavy') {
      rightArm.shoulder.rotation.set(-1.55 * thrust - 0.3, 0, 0)
      rightArm.forearm.rotation.set(-0.2, 0, 0)
    } else {
      leftArm.shoulder.rotation.set(-1.55 * thrust - 0.3, 0, 0)
      leftArm.forearm.rotation.set(-0.1, 0, 0)
    }
  } else if (s === 'kick') {
    const prog = Math.min(1, 1 - f.stateTimer / 24)
    const ext = Math.sin(prog * Math.PI)
    torso.rotation.x = -0.35 * ext
    torso.rotation.y = -0.6 * ext
    rightLeg.hip.rotation.set(-1.75 * ext, 0, -0.35 * ext)
    rightLeg.shin.rotation.set(0.05, 0, 0)
  } else if (s === 'special') {
    const spin = (1 - f.stateTimer / 34) * Math.PI * 4
    hips.rotation.y = spin
    torso.rotation.x = 0.18
    rightArm.shoulder.rotation.set(-1.5, 0, -0.5)
    rightArm.forearm.rotation.set(0, 0, 0)
    leftArm.shoulder.rotation.set(-1.5, 0, 0.5)
    leftArm.forearm.rotation.set(0, 0, 0)
    rightLeg.hip.rotation.set(-1.45, 0, -0.5)
    rightLeg.shin.rotation.set(0.1, 0, 0)
  } else if (s === 'hit') {
    torso.rotation.x = -0.45
    headGroup.rotation.x = -0.35
  } else if (s === 'ko' || s === 'defeat') {
    hips.position.y = 0.26
    hips.rotation.x = -Math.PI / 2
  } else if (s === 'victory') {
    const cheer = Math.sin(timeSec * 5) * 0.12
    hips.position.y = 1.04
    torso.rotation.y = -0.15
    rightArm.shoulder.rotation.set(-2.9 + cheer, 0, -0.35)
    rightArm.forearm.rotation.set(-0.15, 0, 0)
    leftArm.shoulder.rotation.set(-0.6, 0.2, 0.4)
  }
}
