import * as THREE from 'three'

export function buildArena3D(scene, arena, shadowsEnabled = true) {
  while (scene.children.length > 0) {
    scene.remove(scene.children[0])
  }

  scene.background = new THREE.Color(arena.skyTop)
  scene.fog = new THREE.FogExp2(arena.fogColor, 0.032)

  // 3-Point Dramatic Arcade Lighting
  const hemi = new THREE.HemisphereLight('#e2e8f0', '#090d16', 0.9)
  scene.add(hemi)

  const keyLight = new THREE.DirectionalLight('#fff7ed', 1.65)
  keyLight.position.set(5, 11, 7)
  if (shadowsEnabled) {
    keyLight.castShadow = true
    keyLight.shadow.mapSize.set(1024, 1024)
    keyLight.shadow.camera.near = 1
    keyLight.shadow.camera.far = 28
    keyLight.shadow.camera.left = -9
    keyLight.shadow.camera.right = 9
    keyLight.shadow.camera.top = 7
    keyLight.shadow.camera.bottom = -4
  }
  scene.add(keyLight)

  const rimLight = new THREE.DirectionalLight(arena.accentColor, 0.95)
  rimLight.position.set(-6, 5, -7)
  scene.add(rimLight)

  // Fighting Stage Floor Platform
  const stageGroup = new THREE.Group()
  scene.add(stageGroup)

  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(9.6, 10.2, 0.5, 48),
    new THREE.MeshStandardMaterial({ color: arena.floorColor, roughness: 0.72, metalness: 0.14 })
  )
  deck.position.y = -0.25
  deck.receiveShadow = true
  stageGroup.add(deck)

  const outerRim = new THREE.Mesh(
    new THREE.TorusGeometry(9.6, 0.12, 12, 64),
    new THREE.MeshStandardMaterial({
      color: arena.ringColor,
      emissive: arena.accentColor,
      emissiveIntensity: 0.4,
      roughness: 0.3,
    })
  )
  outerRim.rotation.x = Math.PI / 2
  outerRim.position.y = 0.02
  stageGroup.add(outerRim)

  const combatLine = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 0.015, 0.12),
    new THREE.MeshStandardMaterial({ color: arena.accentColor, emissive: arena.accentColor, emissiveIntensity: 0.5 })
  )
  combatLine.position.set(0, 0.008, 0)
  stageGroup.add(combatLine)

  // Distant Surroundings
  const groundApron = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshStandardMaterial({ color: arena.skyBot, roughness: 0.95 })
  )
  groundApron.rotation.x = -Math.PI / 2
  groundApron.position.y = -0.52
  stageGroup.add(groundApron)

  // Unique 3D Scenery Props per Arena
  if (arena.id === 'forest-shrine') {
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.9 })
    const leafMat = new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.8 })
    const treePositions = [
      [-8, -5], [-4.8, -6.5], [-1.5, -7.2], [2.2, -7], [5.8, -6.4], [8.5, -4.8], [-9.2, -2.5], [9.2, -2.5],
    ]
    treePositions.forEach(([tx, tz], i) => {
      const h = 4.2 + (i % 3) * 1.1
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, h, 8), trunkMat)
      trunk.position.set(tx, h / 2 - 0.5, tz)
      trunk.castShadow = shadowsEnabled
      const foliage = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.2, 8), leafMat)
      foliage.position.set(tx, h + 0.5, tz)
      foliage.castShadow = shadowsEnabled
      stageGroup.add(trunk, foliage)
    })

    // Stone Torii Shrine Arch in center background
    const toriiMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.5 })
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.6, 0.32), toriiMat)
    p1.position.set(-1.6, 1.5, -5.2)
    const p2 = p1.clone()
    p2.position.x = 1.6
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.35, 0.45), toriiMat)
    topBar.position.set(0, 3.35, -5.2)
    stageGroup.add(p1, p2, topBar)
  } else if (arena.id === 'tiger-temple') {
    const colMat = new THREE.MeshStandardMaterial({ color: '#29170b', roughness: 0.65 })
    const screenMat = new THREE.MeshStandardMaterial({
      color: '#c89b45',
      emissive: '#78350f',
      emissiveIntensity: 0.22,
      roughness: 0.7,
    })
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(15, 5.2, 0.3), screenMat)
    backWall.position.set(0, 2.3, -5.4)
    backWall.receiveShadow = true
    stageGroup.add(backWall)

    for (let x = -6; x <= 6; x += 3) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.38, 5.4, 0.5), colMat)
      col.position.set(x, 2.4, -5.2)
      stageGroup.add(col)

      const lantern = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 12, 10),
        new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 1.1 })
      )
      lantern.scale.set(1, 1.3, 1)
      lantern.position.set(x, 4.1, -4.6)
      stageGroup.add(lantern)
    }
  } else if (arena.id === 'street-dojo') {
    const wallMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 })
    const wall = new THREE.Mesh(new THREE.BoxGeometry(16, 4.5, 0.4), wallMat)
    wall.position.set(0, 2.0, -5.6)
    stageGroup.add(wall)

    const neonMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.9 })
    for (let x = -6; x <= 6; x += 4) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 5.5, 0.26), new THREE.MeshStandardMaterial({ color: '#475569' }))
      post.position.set(x, 2.5, -5.1)
      const lightBar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.14), neonMat)
      lightBar.position.set(x, 4.4, -4.9)
      stageGroup.add(post, lightBar)
    }
  } else {
    // Cyber Skyline high-rise pillars & grid
    const grid = new THREE.GridHelper(20, 20, '#22d3ee', '#4c1d95')
    grid.position.y = 0.015
    stageGroup.add(grid)

    const bldgMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3, metalness: 0.6 })
    const winMat = new THREE.MeshStandardMaterial({ color: '#22d3ee', emissive: '#06b6d4', emissiveIntensity: 0.8 })
    for (let i = -5; i <= 5; i++) {
      if (i === 0) continue
      const h = 6 + (Math.abs(i * 7) % 7)
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.6, h, 1.6), bldgMat)
      tower.position.set(i * 2.3, h / 2 - 3.5, -8.5 - (Math.abs(i) % 2) * 2)
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, h * 0.8, 0.1), winMat)
      strip.position.set(i * 2.3, h / 2 - 3.5, tower.position.z + 0.82)
      stageGroup.add(tower, strip)
    }
  }

  return stageGroup
}
