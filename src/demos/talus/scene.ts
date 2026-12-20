import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { ARM, ARMS, PLINTH, RPM, armAngle, type ArmId, type PartId, type Side, type Speed, type StoneId, type Theme } from './data'
import { drawGlow, drawLabel, drawStone, drawStrobe, drawVinyl } from './textures'

/**
 * A camera position. Units are centimetres and radians.
 * sx and sy slide the picture across the frame, as a fraction of its size,
 * so the copy has somewhere to sit on wide screens.
 */
export type Shot = { theta: number; phi: number; dist: number; ty: number; sx: number; sy: number }

export const SHOTS = {
  hero: { theta: 0.5, phi: 1.02, dist: 96, ty: 4, sx: 0.215, sy: 0.02 },
  stone: { theta: -0.5, phi: 1.2, dist: 86, ty: 5, sx: -0.28, sy: 0.02 },
  parts: { theta: 0.72, phi: 1.2, dist: 128, ty: 20, sx: 0.17, sy: 0 },
  flip: { theta: 0.12, phi: 0.98, dist: 122, ty: 6, sx: 0, sy: -0.025 },
  order: { theta: -0.5, phi: 0.98, dist: 100, ty: 4, sx: -0.22, sy: 0 },
} satisfies Record<string, Shot>
export type ShotId = keyof typeof SHOTS

const CENTRE = new THREE.Vector3(-6.5, 0, 0)
const PIVOT = new THREE.Vector3(11.1, 0, -12.1)
const PLATTER_R = 15
const REST_YAW = -0.02
// heights
const Y = { plinth: 2, top: 2 + PLINTH.h, platter: 8.9, mat: 11.3, record: 11.6, arm: 14.2 }

type Projector = (id: PartId, x: number, y: number) => void

const smooth = (t: number) => t * t * (3 - 2 * t)
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))

/** The yaw that puts the needle at radius r (mm) on the record. */
function yawFor(r: number) {
  const toSpindle = Math.atan2(CENTRE.x - PIVOT.x, CENTRE.z - PIVOT.z)
  return toSpindle + armAngle(r)
}

/** Flat ring whose u runs round the record and v runs across it, so grooves catch light properly. */
function polarRing(r0: number, r1: number, seg = 160) {
  const pos: number[] = []
  const uv: number[] = []
  const nor: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2
    for (const [r, v] of [[r0, 0], [r1, 1]]) {
      pos.push(Math.cos(a) * r, 0, -Math.sin(a) * r)
      nor.push(0, 1, 0)
      uv.push(i / seg, v)
    }
    if (i < seg) {
      const k = i * 2
      idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}

/** Rounded slab with the stone pattern continuing from the top face over the edges, as it would in a cut block. */
function slabGeometry() {
  const { w, d, h, corner: c } = PLINTH
  const b = 0.35
  const s = new THREE.Shape()
  const x = w / 2 - b
  const y = d / 2 - b
  s.moveTo(-x + c, -y)
  s.lineTo(x - c, -y)
  s.absarc(x - c, -y + c, c, -Math.PI / 2, 0, false)
  s.lineTo(x, y - c)
  s.absarc(x - c, y - c, c, 0, Math.PI / 2, false)
  s.lineTo(-x + c, y)
  s.absarc(-x + c, y - c, c, Math.PI / 2, Math.PI, false)
  s.lineTo(-x, -y + c)
  s.absarc(-x + c, -y + c, c, Math.PI, Math.PI * 1.5, false)
  const g = new THREE.ExtrudeGeometry(s, { depth: h - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 16 })
  g.rotateX(-Math.PI / 2)
  g.translate(0, b, 0)
  const p = g.attributes.position
  const n = g.attributes.normal
  const uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i)
    const py = p.getY(i)
    const pz = p.getZ(i)
    const side = Math.abs(n.getX(i)) > 0.7 ? Math.abs(px) - w / 2 + (h - py) * Math.sign(px) : 0
    uv.setXY(i, (px + w / 2 + side) / w, 0.1 + (pz + d / 2 + (h - py) * 0.9) / (d * 1.4))
  }
  uv.needsUpdate = true
  return g
}

/** The belt: a closed loop round the platter and the motor pulley. */
function beltCurve(r1: number, c2: THREE.Vector2, r2: number) {
  const base = Math.atan2(c2.y, c2.x)
  const g = Math.acos((r1 - r2) / c2.length())
  const pts: THREE.Vector3[] = []
  for (let i = 0; i <= 60; i++) {
    const a = base + g + (i / 60) * (Math.PI * 2 - 2 * g)
    pts.push(new THREE.Vector3(Math.cos(a) * r1, 0, Math.sin(a) * r1))
  }
  for (let i = 0; i <= 12; i++) {
    const a = base - g + (i / 12) * 2 * g
    pts.push(new THREE.Vector3(c2.x + Math.cos(a) * r2, 0, c2.y + Math.sin(a) * r2))
  }
  return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.2)
}

type State = Shot & { explode: number; user: number; dark: number; flip: number; yaw: number; lift: number; rpm: number }
const KEYS = ['theta', 'phi', 'dist', 'ty', 'sx', 'sy', 'explode', 'user', 'dark', 'flip', 'yaw', 'lift', 'rpm'] as const
// Larger is quicker. The flip and the arm are meant to feel like a hand doing it.
const PACE: Partial<Record<(typeof KEYS)[number], number>> = { flip: 2.1, yaw: 2.4, lift: 3.2, rpm: 1.6, dark: 3 }

export class TurntableScene {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(30, 1, 1, 1000)
  private steel = new THREE.MeshStandardMaterial({ color: '#b4b8ba', metalness: 0.9, roughness: 0.34 })
  private armMat = new THREE.MeshStandardMaterial({ color: ARMS[0].color, metalness: 0.85, roughness: 0.3 })
  private stoneMat = new THREE.MeshStandardMaterial({ roughness: 0.75, bumpScale: 0.8 })
  private faceB!: THREE.MeshPhysicalMaterial
  private hemi = new THREE.HemisphereLight('#f4f6f5', '#a9a59b', 0.55)
  private key = new THREE.DirectionalLight('#fffaf2', 2.5)
  private lamp = new THREE.SpotLight('#ffc98e', 0, 0, 0.62, 0.8, 1.2)
  private gelA = new THREE.PointLight('#ff3d7f', 0, 0, 1.1)
  private gelB = new THREE.PointLight('#ff8a2a', 0, 0, 1.1)
  private pool: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  private shadowMat = new THREE.ShadowMaterial({ opacity: 0.22 })

  private body = new THREE.Group() // everything, lifted as it comes apart
  private spin = new THREE.Group() // platter, dots
  private record = new THREE.Group() // turns over
  private disc = new THREE.Group() // spins inside `record`
  private belt = new THREE.Group()
  private motor = new THREE.Group()
  private armBase = new THREE.Group()
  private arm = new THREE.Group()
  private plinth = new THREE.Group()
  private feet = new THREE.Group()
  private bearing = new THREE.Group()

  private stoneCache = new Map<StoneId, THREE.Texture[]>()
  private ro: ResizeObserver
  private raf = 0
  private dirty = true
  private disposed = false
  private cur: State
  private tgt: State
  private anchors: Record<PartId, [THREE.Object3D, THREE.Vector3]>
  private tmp = new THREE.Vector3()
  private playedAt = 0
  private playing = false
  private speed: Speed = 33
  private side: Side = 'a'
  visible = true
  reduced: boolean
  onProject?: Projector

  constructor(private canvas: HTMLCanvasElement, opts: { theme: Theme; side: Side; reduced: boolean }) {
    this.reduced = opts.reduced
    this.side = opts.side
    const s: State = {
      ...SHOTS.hero,
      explode: 0,
      user: 0,
      dark: opts.theme === 'dark' ? 1 : 0,
      flip: opts.side === 'b' ? 1 : 0,
      yaw: REST_YAW,
      lift: 1,
      rpm: 0,
    }
    this.cur = { ...s }
    this.tgt = { ...s }

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 0.92
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap

    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture
    pmrem.dispose()

    this.key.position.set(-46, 92, 40)
    this.key.castShadow = true
    this.key.shadow.mapSize.set(2048, 2048)
    this.key.shadow.radius = 7
    this.key.shadow.bias = -0.0005
    this.key.shadow.normalBias = 0.05
    const sc = this.key.shadow.camera
    sc.left = sc.bottom = -58
    sc.right = sc.top = 58
    sc.near = 10
    sc.far = 240
    this.lamp.position.set(34, 62, -18)
    this.lamp.target.position.set(-4, 6, 2)
    this.gelA.position.set(-48, 26, 26)
    this.gelB.position.set(44, 34, 30)
    this.scene.add(this.hemi, this.key, this.lamp, this.lamp.target, this.gelA, this.gelB)

    const ground = new THREE.Mesh(new THREE.CircleGeometry(150, 48), this.shadowMat)
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    const glow = new THREE.CanvasTexture(drawGlow())
    glow.colorSpace = THREE.SRGBColorSpace
    this.pool = new THREE.Mesh(
      new THREE.PlaneGeometry(150, 130),
      new THREE.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
    )
    this.pool.rotation.x = -Math.PI / 2
    this.pool.position.y = 0.03
    this.scene.add(ground, this.pool, this.body)

    this.buildPlinth()
    this.buildPlatter()
    this.buildRecord()
    this.buildMotor()
    this.buildArm()
    this.body.add(this.plinth, this.feet, this.bearing, this.spin, this.record, this.belt, this.motor, this.armBase)
    this.body.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true
    })

    this.anchors = {
      record: [this.record, new THREE.Vector3(13, 0.3, 6)],
      platter: [this.spin, new THREE.Vector3(14.6, 1.4, 4)],
      arm: [this.armBase, new THREE.Vector3(1.6, 5, 0)],
      motor: [this.motor, new THREE.Vector3(1.2, 1.2, 0)],
      plinth: [this.plinth, new THREE.Vector3(PLINTH.w / 2, PLINTH.h / 2, 12)],
      feet: [this.feet, new THREE.Vector3(19, 1, 13)],
    }

    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(canvas.parentElement!)
    this.resize()
    this.loop()
  }

  private buildPlinth() {
    this.plinth.position.y = Y.plinth
    this.plinth.add(new THREE.Mesh(slabGeometry(), this.stoneMat))
    // speed buttons, let into the front left corner
    for (const [i, x] of [-19.4, -16.6].entries()) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.35, 40), this.steel)
      b.position.set(x, PLINTH.h + 0.12, 14.4)
      b.name = `speed${i}`
      this.plinth.add(b)
    }
    const cork = new THREE.MeshStandardMaterial({ color: '#8a6b4a', roughness: 1 })
    for (const [x, z] of [[-18, 13], [18, 13], [0, -13]]) {
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.3, 1.6, 48), this.steel)
      cone.position.set(x, 1.2, z)
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.4, 40), cork)
      pad.position.set(x, 0.2, z)
      this.feet.add(cone, pad)
    }
    const well = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.9, 48), this.steel)
    const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 4.6, 24), this.steel)
    spindle.position.y = 1.9
    this.bearing.add(well, spindle)
    this.bearing.position.set(CENTRE.x, Y.top + 0.4, CENTRE.z)
  }

  private buildPlatter() {
    const h = Y.mat - Y.platter
    const dots = new THREE.CanvasTexture(drawStrobe())
    dots.colorSpace = THREE.SRGBColorSpace
    dots.wrapS = THREE.RepeatWrapping
    dots.repeat.set(60, 1)
    dots.anisotropy = 8
    const rim = new THREE.MeshStandardMaterial({ map: dots, metalness: 0.75, roughness: 0.36 })
    const top = new THREE.MeshStandardMaterial({ color: '#a9adaf', metalness: 0.9, roughness: 0.4 })
    const p = new THREE.Mesh(new THREE.CylinderGeometry(PLATTER_R + 0.4, PLATTER_R + 0.4, h, 160), [rim, top, top])
    p.position.y = h / 2
    const mat = new THREE.Mesh(new THREE.CylinderGeometry(14.6, 14.6, 0.3, 120), new THREE.MeshStandardMaterial({ color: '#2a2b2b', roughness: 1 }))
    mat.position.y = h + 0.15
    this.spin.add(p, mat)
    this.spin.position.set(CENTRE.x, Y.platter, CENTRE.z)
  }

  private buildRecord() {
    const face = (id: Side) => {
      const map = new THREE.CanvasTexture(drawVinyl(id))
      map.colorSpace = THREE.SRGBColorSpace
      map.wrapS = THREE.RepeatWrapping
      map.anisotropy = 8
      // Grooves run round the record, so highlights stretch across it.
      const m = new THREE.MeshPhysicalMaterial({ map, metalness: 0.05, roughness: 0.3, anisotropy: 0.9, envMapIntensity: 0.6 })
      if (id === 'b') this.faceB = m
      const label = new THREE.CanvasTexture(drawLabel(id))
      label.colorSpace = THREE.SRGBColorSpace
      label.anisotropy = 8
      const g = new THREE.Group()
      const ring = new THREE.Mesh(polarRing(5, 14.9), m)
      const lab = new THREE.Mesh(new THREE.CircleGeometry(5.05, 80), new THREE.MeshStandardMaterial({ map: label, color: '#b9b9b9', roughness: 0.95, envMapIntensity: 0.6 }))
      lab.rotation.x = -Math.PI / 2
      lab.position.y = 0.006
      g.add(ring, lab)
      g.position.y = 0.1
      return g
    }
    const a = face('a')
    const b = new THREE.Group()
    b.add(face('b'))
    b.rotation.x = Math.PI
    const edge = new THREE.Mesh(new THREE.CylinderGeometry(14.9, 14.9, 0.2, 120, 1, true), new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.5 }))
    this.disc.add(a, b, edge)
    this.record.add(this.disc)
    this.record.position.set(CENTRE.x, Y.record + 0.1, CENTRE.z)
  }

  private buildMotor() {
    const pos = new THREE.Vector2(-13, -13.6)
    const pulley = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.9, 48), this.steel)
    pulley.position.y = 0.95
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.25, 48), this.steel)
    cap.position.y = 2
    this.motor.add(pulley, cap)
    this.motor.position.set(CENTRE.x + pos.x, Y.top, CENTRE.z + pos.y)
    const belt = new THREE.Mesh(
      new THREE.TubeGeometry(beltCurve(PLATTER_R + 0.5, pos, 1.6), 260, 0.17, 8, true),
      new THREE.MeshStandardMaterial({ color: '#1c1b1a', roughness: 0.85 }),
    )
    this.belt.add(belt)
    this.belt.position.set(CENTRE.x, Y.platter + 0.55, CENTRE.z)
  }

  private buildArm() {
    const L = ARM.L / 10
    const H = Y.arm - Y.top
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.7, 64), this.steel)
    collar.position.y = 0.35
    const post = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, H - 1, 40), this.steel)
    post.position.y = (H - 1) / 2 + 0.6
    const rest = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, H - 0.9, 20), this.steel)
    rest.position.set(2.1, (H - 0.9) / 2, 8)
    const hook = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 0.7), this.steel)
    hook.position.set(1.1, H - 0.85, 8)
    this.armBase.add(collar, post, rest, hook, this.arm)
    this.armBase.position.set(PIVOT.x, Y.top, PIVOT.z)

    this.arm.position.y = H
    this.arm.rotation.order = 'YXZ'
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.7, 1.9), this.armMat)
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.5, L + 3, 32), this.armMat)
    tube.rotation.x = Math.PI / 2
    tube.position.z = (L - 3) / 2 - 0.6
    const weight = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 2.6, 64), this.armMat)
    weight.rotation.x = Math.PI / 2
    weight.position.z = -5
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 4.6, 24), this.armMat)
    tail.rotation.x = Math.PI / 2
    tail.position.z = -2.6
    // The headshell turns in by the offset angle, as the tracking section explains.
    const head = new THREE.Group()
    const shell = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.32, 4.4), this.armMat)
    shell.position.z = -0.6
    const cart = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 2.5), new THREE.MeshStandardMaterial({ color: '#22303a', roughness: 0.45 }))
    cart.position.set(0, -0.85, -0.1)
    const needle = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.75, 12), new THREE.MeshStandardMaterial({ color: '#e9e4d8', roughness: 0.3 }))
    needle.rotation.x = Math.PI
    needle.position.set(0, -1.95, 0.6)
    const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.2, 12), this.armMat)
    finger.rotation.z = Math.PI / 2
    finger.position.set(1.6, 0, -0.2)
    head.add(shell, cart, needle, finger)
    head.position.z = L - 0.6
    head.rotation.y = -ARM.offset
    this.arm.add(yoke, tube, tail, weight, head)
  }

  private resize() {
    const el = this.canvas.parentElement!
    const w = el.clientWidth
    const h = el.clientHeight
    if (!w || !h) return
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.dirty = true
  }

  setStone(id: StoneId) {
    let maps = this.stoneCache.get(id)
    if (!maps) {
      const { color, bump } = drawStone(id)
      const c = new THREE.CanvasTexture(color)
      c.colorSpace = THREE.SRGBColorSpace
      const b = new THREE.CanvasTexture(bump)
      for (const t of [c, b]) {
        t.anisotropy = 8
        t.wrapS = t.wrapT = THREE.RepeatWrapping
      }
      maps = [c, b]
      this.stoneCache.set(id, maps)
    }
    this.stoneMat.map = maps[0]
    this.stoneMat.bumpMap = maps[1]
    this.stoneMat.roughness = id === 'verde' ? 0.24 : id === 'basalt' ? 0.6 : 0.78
    this.stoneMat.needsUpdate = true
    this.dirty = true
  }

  setArm(id: ArmId) {
    this.armMat.color.set(ARMS.find((a) => a.id === id)!.color)
    this.armMat.roughness = id === 'black' ? 0.45 : 0.3
    this.dirty = true
  }

  /** Blend two camera positions. t runs 0 to 1. */
  setShot(a: ShotId, b: ShotId, t: number) {
    const k = smooth(clamp01(t))
    for (const key of ['theta', 'phi', 'dist', 'ty', 'sx', 'sy'] as const) this.tgt[key] = SHOTS[a][key] + (SHOTS[b][key] - SHOTS[a][key]) * k
    this.dirty = true
  }
  setExplode(v: number) {
    this.tgt.explode = smooth(clamp01(v))
    this.dirty = true
  }
  setTheme(t: Theme) {
    this.tgt.dark = t === 'dark' ? 1 : 0
    this.dirty = true
  }
  setSide(s: Side) {
    if (s !== this.side) this.playedAt = performance.now()
    this.side = s
    this.tgt.flip = s === 'b' ? 1 : 0
    this.dirty = true
  }
  setPlaying(on: boolean, speed: Speed) {
    if (on && !this.playing) this.playedAt = performance.now()
    this.playing = on
    this.speed = speed
    this.dirty = true
  }
  rotateBy(rad: number, immediate = false) {
    this.tgt.user += rad
    if (immediate) this.cur.user += rad
    this.dirty = true
  }

  private ease(dt: number) {
    let moving = false
    for (const key of KEYS) {
      const d = this.tgt[key] - this.cur[key]
      if (Math.abs(d) > 1e-4) {
        this.cur[key] += d * (this.reduced ? 1 : 1 - Math.exp(-dt * (PACE[key] ?? 5)))
        moving = true
      } else this.cur[key] = this.tgt[key]
    }
    return moving
  }

  private apply() {
    const c = this.cur
    const el = this.canvas.parentElement!
    const aspect = this.camera.aspect
    const stacked = aspect < 1.15
    const dist = c.dist * Math.max(1, (stacked ? 0.98 : 1.5) / aspect)
    const az = c.theta + c.user
    const tx = -2
    this.camera.position.set(tx + dist * Math.sin(c.phi) * Math.sin(az), c.ty + dist * Math.cos(c.phi), dist * Math.sin(c.phi) * Math.cos(az))
    this.camera.lookAt(tx, c.ty, 0)
    const w = el.clientWidth
    const h = el.clientHeight
    this.camera.setViewOffset(w, h, stacked ? 0 : -c.sx * w, stacked ? 0 : -c.sy * h, w, h)
    this.camera.updateProjectionMatrix()

    const e = c.explode
    this.body.position.y = e * 7
    this.feet.position.y = e * -7
    this.bearing.position.y = Y.top + 0.4 + e * 2.5
    this.belt.position.y = Y.platter + 0.55 + e * 6
    this.motor.position.y = Y.top + e * 6
    this.spin.position.y = Y.platter + e * 11
    this.armBase.position.y = Y.top + e * 9
    // turning the record over: up, round, down
    const f = clamp01(c.flip)
    this.record.position.y = Y.record + 0.1 + e * 19 + Math.sin(f * Math.PI) * 17
    this.record.rotation.x = f * Math.PI

    this.arm.rotation.y = c.yaw
    this.arm.rotation.x = -0.028 - c.lift * 0.05 + (1 - c.lift) * 0.028

    const k = c.dark
    const b = f
    this.hemi.intensity = 0.55 - 0.47 * k
    this.key.intensity = (2.5 - 0.5 * b) * (1 - 0.93 * k)
    this.scene.environmentIntensity = 0.85 - 0.63 * k
    this.lamp.intensity = k * (1 - b) * 1500
    this.gelA.intensity = b * (260 + 620 * k)
    this.gelB.intensity = b * (180 + 560 * k)
    this.pool.material.opacity = 0.3 * k * (1 - b * 0.35)
    this.pool.material.color.set(b > 0.5 ? '#ff5f8f' : '#ffd6a0')
    this.shadowMat.opacity = 0.24 * (1 - k * 0.2)
    this.faceB.emissive.set('#7a1500')
    this.faceB.emissiveIntensity = 0.25 * k
  }

  private project() {
    if (!this.onProject) return
    const w = this.canvas.clientWidth
    const h = this.canvas.clientHeight
    for (const id of Object.keys(this.anchors) as PartId[]) {
      const [obj, off] = this.anchors[id]
      this.tmp.copy(off).add(obj.position).add(this.body.position)
      this.tmp.project(this.camera)
      this.onProject(id, ((this.tmp.x + 1) / 2) * w, ((1 - this.tmp.y) / 2) * h)
    }
  }

  private last = performance.now()
  private loop = () => {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.loop)
    const now = performance.now()
    const dt = Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    if (!this.visible) return

    // Playing: lift, swing over, lower, then creep inward. Stopped or turning over: back to rest.
    const t = (now - this.playedAt) / 1000
    const flipping = Math.abs(this.cur.flip - this.tgt.flip) > 0.02
    const onRecord = this.playing && !flipping && t > 0.35 && this.cur.explode < 0.05
    this.tgt.yaw = onRecord ? yawFor(143 - Math.min(70, t * 0.25)) : REST_YAW
    const settled = Math.abs(this.tgt.yaw - this.cur.yaw) < 0.012
    this.tgt.lift = onRecord && settled ? 0 : 1
    this.tgt.rpm = this.playing ? RPM[this.speed] : 0

    const moving = this.ease(dt)
    const spinning = this.cur.rpm > 0.05 && !this.reduced
    if (spinning) {
      const a = (this.cur.rpm * Math.PI * 2 * dt) / 60
      this.spin.rotation.y -= a
      // the far face is upside down, so it turns the other way in its own frame
      this.disc.rotation.y -= this.cur.flip > 0.5 ? -a : a
    }
    if (moving || spinning || this.dirty) {
      this.apply()
      this.renderer.render(this.scene, this.camera)
      this.project()
      this.dirty = false
    }
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.ro.disconnect()
    const textures = new Set<THREE.Texture>()
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh
      m.geometry?.dispose()
      for (const mat of [m.material].flat()) {
        if (!mat) continue
        const map = (mat as THREE.MeshStandardMaterial).map
        if (map) textures.add(map)
        mat.dispose()
      }
    })
    this.stoneCache.forEach((t) => t.forEach((x) => textures.add(x)))
    textures.forEach((t) => t.dispose())
    this.scene.environment?.dispose()
    this.renderer.dispose()
  }
}
