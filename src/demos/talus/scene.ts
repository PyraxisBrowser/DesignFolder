import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { BASE_PROFILE, type LightLevel, type PartId, type StoneId } from './data'
import { drawGlow, drawStone } from './textures'

export type Shot = { theta: number; phi: number; dist: number; targetY: number; explode: number }

export const SHOTS: Shot[] = [
  { theta: 0.55, phi: 1.24, dist: 128, targetY: 23, explode: 0 }, // intro
  { theta: -0.35, phi: 1.12, dist: 92, targetY: 9, explode: 0 }, // stone
  { theta: 0.15, phi: 1.34, dist: 124, targetY: 24, explode: 0 }, // light
  { theta: 0.85, phi: 1.3, dist: 200, targetY: 36, explode: 1 }, // anatomy
  { theta: -0.6, phi: 1.2, dist: 132, targetY: 22, explode: 0 }, // reserve
]

type Projector = (id: PartId, x: number, y: number, visible: boolean) => void

const STEEL = new THREE.MeshStandardMaterial({ color: '#9a9d9f', metalness: 0.85, roughness: 0.38 })

/** Resample a polyline so lathe UVs run evenly along its length. */
function resample(points: [number, number][], n: number) {
  const segs: number[] = []
  let total = 0
  for (let i = 1; i < points.length; i++) {
    const d = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
    segs.push(d)
    total += d
  }
  const out: THREE.Vector2[] = []
  for (let k = 0; k <= n; k++) {
    let t = (k / n) * total
    let i = 0
    while (i < segs.length - 1 && t > segs[i]) {
      t -= segs[i]
      i++
    }
    const f = segs[i] ? Math.min(1, t / segs[i]) : 0
    const [x1, y1] = points[i]
    const [x2, y2] = points[i + 1]
    out.push(new THREE.Vector2(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f))
  }
  return out
}

export class LampScene {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(30, 1, 1, 2000)
  private parts: Record<PartId, THREE.Object3D>
  private baseMat: THREE.MeshStandardMaterial
  private shadeMat: THREE.MeshStandardMaterial
  private bulbMat: THREE.MeshStandardMaterial
  private hemi: THREE.HemisphereLight
  private sun: THREE.DirectionalLight
  private bulb: THREE.PointLight
  private glow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  private stoneCache = new Map<StoneId, THREE.Texture[]>()
  private ro: ResizeObserver
  private raf = 0
  private dirty = true
  private disposed = false
  private reduced: boolean
  private anchors: Record<PartId, THREE.Vector3>

  // animated state: current values ease toward targets
  private cur = { ...SHOTS[0], user: 0, level: 0 }
  private tgt = { ...SHOTS[0], user: 0, level: 0 }
  private mobile = false
  onProject?: Projector

  constructor(private canvas: HTMLCanvasElement) {
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.0
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap

    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    pmrem.dispose()

    // Lights
    this.hemi = new THREE.HemisphereLight('#f2f4f6', '#b5ada0', 0.9)
    this.scene.add(this.hemi)
    this.sun = new THREE.DirectionalLight('#ffffff', 2.4)
    this.sun.position.set(70, 140, 90)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    this.sun.shadow.radius = 6
    this.sun.shadow.bias = -0.0004
    const sc = this.sun.shadow.camera
    sc.left = sc.bottom = -90
    sc.right = sc.top = 90
    sc.near = 10
    sc.far = 400
    this.scene.add(this.sun)

    // Ground: catches shadow and the pool of lamp light
    const ground = new THREE.Mesh(new THREE.CircleGeometry(160, 64), new THREE.ShadowMaterial({ opacity: 0.14 }))
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    this.scene.add(ground)
    const glowTex = new THREE.CanvasTexture(drawGlow())
    glowTex.colorSpace = THREE.SRGBColorSpace
    this.glow = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 110),
      new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
    )
    this.glow.rotation.x = -Math.PI / 2
    this.glow.position.y = 0.05
    this.scene.add(this.glow)

    // Base: turned stone
    this.baseMat = new THREE.MeshStandardMaterial({ roughness: 0.75, bumpScale: 0.6 })
    const base = new THREE.Mesh(new THREE.LatheGeometry(resample(BASE_PROFILE, 90), 128), this.baseMat)
    base.castShadow = true
    base.receiveShadow = true

    // Dimmer ring
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.4, 0.7, 64), STEEL)
    ring.position.y = 14.55
    ring.castShadow = true
    const ringGroup = new THREE.Group()
    ringGroup.add(ring)

    // Stem
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 25, 32), STEEL)
    stem.position.y = 14.6 + 12.5
    stem.castShadow = true
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.2, 3.2, 32), STEEL)
    socket.position.y = 38.4
    const stemGroup = new THREE.Group()
    stemGroup.add(stem, socket)

    // Bulb
    this.bulbMat = new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.2, emissive: new THREE.Color('#ffcf8a'), emissiveIntensity: 0 })
    const bulbMesh = new THREE.Mesh(new THREE.SphereGeometry(2.6, 32, 24), this.bulbMat)
    bulbMesh.position.y = 42.2
    this.bulb = new THREE.PointLight('#ffc58a', 0, 0, 1.15)
    this.bulb.position.y = 41
    const bulbGroup = new THREE.Group()
    bulbGroup.add(bulbMesh, this.bulb)

    // Shade: opal glass dome with a rolled lip
    const shadePts: THREE.Vector2[] = []
    shadePts.push(new THREE.Vector2(13.2, 36.4))
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * (Math.PI / 2)
      shadePts.push(new THREE.Vector2(13 * Math.cos(t), 37 + 11.5 * Math.sin(t)))
    }
    this.shadeMat = new THREE.MeshStandardMaterial({
      color: '#f5f2ec',
      roughness: 0.32,
      metalness: 0,
      side: THREE.DoubleSide,
      emissive: new THREE.Color('#ffd7a3'),
      emissiveIntensity: 0,
    })
    const shade = new THREE.Mesh(new THREE.LatheGeometry(shadePts, 128), this.shadeMat)
    shade.castShadow = true
    const shadeGroup = new THREE.Group()
    shadeGroup.add(shade)

    // Cable in braided cotton, leaving the back of the base
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 1.2, -7.6),
          new THREE.Vector3(0, 0.45, -12),
          new THREE.Vector3(-6, 0.45, -28),
          new THREE.Vector3(-24, 0.45, -42),
          new THREE.Vector3(-70, 0.45, -50),
          new THREE.Vector3(-220, 0.45, -60),
        ]),
        80,
        0.42,
        12,
      ),
      new THREE.MeshStandardMaterial({ color: '#cfc8bb', roughness: 0.95 }),
    )
    cable.castShadow = true

    this.parts = { base, ring: ringGroup, stem: stemGroup, bulb: bulbGroup, shade: shadeGroup }
    this.anchors = {
      shade: new THREE.Vector3(12.6, 42, 0),
      bulb: new THREE.Vector3(2.6, 42.2, 0),
      stem: new THREE.Vector3(0.6, 27, 0),
      ring: new THREE.Vector3(2.4, 14.6, 0),
      base: new THREE.Vector3(8, 7, 0),
    }
    this.scene.add(base, ringGroup, stemGroup, bulbGroup, shadeGroup, cable)

    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(canvas.parentElement!)
    this.resize()
    this.loop()
  }

  private resize() {
    const el = this.canvas.parentElement!
    const w = el.clientWidth
    const h = el.clientHeight
    if (!w || !h) return
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.mobile = w / h < 0.95
    this.camera.updateProjectionMatrix()
    this.dirty = true
  }

  setStone(id: StoneId) {
    let maps = this.stoneCache.get(id)
    if (!maps) {
      const { color, bump } = drawStone(id)
      const c = new THREE.CanvasTexture(color)
      c.colorSpace = THREE.SRGBColorSpace
      c.anisotropy = 8
      const b = new THREE.CanvasTexture(bump)
      maps = [c, b]
      this.stoneCache.set(id, maps)
    }
    this.baseMat.map = maps[0]
    this.baseMat.bumpMap = maps[1]
    this.baseMat.roughness = id === 'verde' ? 0.22 : id === 'basalt' ? 0.55 : 0.78
    this.baseMat.needsUpdate = true
    this.dirty = true
  }

  setShot(i: number) {
    Object.assign(this.tgt, SHOTS[i])
    this.dirty = true
  }

  setLevel(level: LightLevel) {
    this.tgt.level = level
    this.dirty = true
  }

  /** immediate: follow the pointer directly instead of easing */
  rotateBy(rad: number, immediate = false) {
    this.tgt.user += rad
    if (immediate) this.cur.user += rad
    this.dirty = true
  }

  private ease(dt: number) {
    const k = this.reduced ? 1 : 1 - Math.exp(-dt * 4.2)
    let moving = false
    for (const key of ['theta', 'phi', 'dist', 'targetY', 'explode', 'user', 'level'] as const) {
      const d = this.tgt[key] - this.cur[key]
      if (Math.abs(d) > 1e-4) {
        this.cur[key] += d * k
        moving = true
      } else this.cur[key] = this.tgt[key]
    }
    return moving
  }

  private apply() {
    const { theta, phi, dist, targetY, explode, user, level } = this.cur
    const d = dist * (this.mobile ? 1.32 : 1)
    const az = theta + user
    this.camera.position.set(
      d * Math.sin(phi) * Math.sin(az),
      targetY + d * Math.cos(phi),
      d * Math.sin(phi) * Math.cos(az),
    )
    this.camera.lookAt(0, targetY, 0)

    const e = explode
    this.parts.shade.position.y = e * 24
    this.parts.bulb.position.y = e * 14
    this.parts.stem.position.y = e * 7
    this.parts.ring.position.y = e * 3

    const on = level / 3
    const lit = Math.min(1, level) // 0 when off, 1 when any level
    this.hemi.intensity = 0.9 - 0.78 * lit
    this.hemi.color.set(lit > 0.5 ? '#9fb0c8' : '#f2f4f6')
    this.sun.intensity = 2.4 - 2.15 * lit
    this.scene.environmentIntensity = 1 - 0.8 * lit
    this.bulb.intensity = 2400 * on
    this.shadeMat.emissiveIntensity = 1.5 * on
    this.bulbMat.emissiveIntensity = 3 * on
    this.glow.material.opacity = 0.55 * on
  }

  private project() {
    if (!this.onProject) return
    const w = this.canvas.clientWidth
    const h = this.canvas.clientHeight
    const v = new THREE.Vector3()
    for (const id of Object.keys(this.anchors) as PartId[]) {
      v.copy(this.anchors[id])
      v.y += this.parts[id].position.y
      v.project(this.camera)
      this.onProject(id, ((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h, this.cur.explode > 0.6)
    }
  }

  private last = performance.now()
  private loop = () => {
    if (this.disposed) return
    const now = performance.now()
    const dt = Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    const moving = this.ease(dt)
    if (moving || this.dirty) {
      this.apply()
      this.renderer.render(this.scene, this.camera)
      this.project()
      this.dirty = false
    }
    this.raf = requestAnimationFrame(this.loop)
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.ro.disconnect()
    this.stoneCache.forEach((t) => t.forEach((x) => x.dispose()))
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.geometry) m.geometry.dispose()
    })
    this.renderer.dispose()
  }
}
