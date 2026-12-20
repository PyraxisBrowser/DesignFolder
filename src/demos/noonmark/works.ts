/**
 * The watch as a real 3D object that comes apart along its own axis.
 * One unit is one dial-drawing unit / 100, so the case is 4.68 across (39 mm).
 * +z points out of the dial. Clockwise angles are in degrees from noon, as on the dial.
 */
import * as THREE from 'three'
import { coords, sunFor, type City } from './sun'
import { deg } from './Watch'

const RAD = Math.PI / 180
const CAM_N = 180
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
const lerp = THREE.MathUtils.lerp
/** Clockwise from the top, in the plane of the dial. */
const polar = (r: number, d: number) => new THREE.Vector2(Math.sin(d * RAD) * r, Math.cos(d * RAD) * r)

export const CHAPTERS = 9
export type PartName = 'crystal' | 'bezel' | 'hand' | 'ring' | 'fans' | 'disc' | 'cam' | 'works' | 'case' | 'back' | 'strap'

/**
 * Where each part sits along the axis in each chapter, and whether it can be seen.
 * [distance from its place in the closed watch, visibility]
 */
const PLAN: Record<PartName, [z: number, seen: number][]> = {
  //        closed   glass     hand      fans      cam       works     back      all        closed
  crystal: [[0, 1], [2.3, 1], [6.5, 0], [7, 0], [7, 0], [7, 0], [7, 0], [5.3, 1], [0, 1]],
  bezel: [[0, 1], [1.1, 1], [5.4, 0], [6, 0], [6, 0], [6, 0], [6, 0], [4.25, 1], [0, 1]],
  hand: [[0, 1], [0, 1], [1.25, 1], [5.5, 0], [5.5, 0], [5.5, 0], [5.5, 0], [3.35, 1], [0, 1]],
  ring: [[0, 1], [0, 1], [0, 1], [1.7, 1], [5, 0], [5, 0], [5, 0], [2.4, 1], [0, 1]],
  fans: [[0, 1], [0, 1], [0, 1], [0.5, 1], [4.5, 0], [4.5, 0], [4.5, 0], [1.4, 1], [0, 1]],
  disc: [[0, 1], [0, 1], [0, 1], [-0.35, 1], [4, 0], [4, 0], [4, 0], [0.75, 1], [0, 1]],
  cam: [[0, 1], [0, 1], [0, 1], [-0.6, 1], [0.7, 1], [4.4, 0], [4.4, 0], [-0.15, 1], [0, 1]],
  works: [[0, 1], [0, 1], [0, 1], [-0.8, 1], [-1.1, 1], [-0.9, 1], [0, 1], [-1.5, 1], [0, 1]],
  case: [[0, 1], [0, 1], [0, 1], [-1.2, 1], [-2.4, 1], [1.3, 1], [0, 1], [-2.9, 1], [0, 1]],
  back: [[0, 1], [0, 1], [0, 1], [-1.6, 1], [-3.2, 0], [-5, 0], [0, 1], [-4.3, 1], [0, 1]],
  strap: [[0, 1], [0, 0.0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 1]],
}

/**
 * Camera for each chapter: degrees round and above, the point on the axis it looks at,
 * and the width and height it must fit. `tall` is used when the stage is upright.
 */
type Shot = { az: number; el: number; z: number; w: number; h: number; tall?: Partial<Omit<Shot, 'tall'>> }
const SHOTS: Shot[] = [
  { az: 0, el: 0, z: 0, w: 5.4, h: 7.4 },
  { az: 38, el: 16, z: 0.9, w: 5.8, h: 5.4 },
  { az: 24, el: 24, z: 0.5, w: 5.9, h: 5.9 },
  { az: -27, el: 12, z: 0.35, w: 6.5, h: 5.3 },
  { az: 18, el: 10, z: 0.2, w: 5.1, h: 4.8 },
  { az: 206, el: 15, z: -0.6, w: 5.9, h: 5.3 },
  { az: 181, el: 3, z: -0.3, w: 5.4, h: 5.9 },
  { az: 60, el: 13, z: 0.5, w: 13.6, h: 5.9, tall: { az: 26, el: 58, z: 0.9, w: 6.4, h: 12.4 } },
  { az: 0, el: 0, z: 0, w: 5.4, h: 7.4 },
]

export type WorksOptions = { city: City; day: number; minutes: number; reduced: boolean; dark: boolean; strap: string; engraving: string }
export type Label = { name: PartName; x: number; top: number; foot: number; seen: number }
/** How far each part reaches from the axis, for its label. */
const REACH: Record<PartName, number> = { crystal: 2.05, bezel: 2.34, hand: 0.7, ring: 2.02, fans: 1.5, disc: 1.55, cam: 1.82, works: 1.96, case: 2.76, back: 2.3, strap: 0 }

export class Works {
  reduced: boolean
  /** Chapter position, 0 to CHAPTERS - 1. Set from the scroll. */
  target = 0
  onFrame?: (at: number, day: number, labels: Label[]) => void

  private at = 0
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(26, 1, 0.5, 80)
  private parts = {} as Record<PartName, { group: THREE.Group; base: number; mats: THREE.Material[] }>
  private city: City
  private today: number
  private day: number
  private minutes: number
  private running = false
  private raf = 0
  private last = 0
  private clock = 0
  private size = { w: 1, h: 1 }
  private slow = 0
  private env: THREE.Texture | null = null
  private key: THREE.DirectionalLight
  private trash: { dispose(): void }[] = []

  private handPivot = new THREE.Group()
  private mark = new THREE.Group()
  private blades: THREE.Mesh[][] = [[], []]
  private bladeGeo = new THREE.BufferGeometry()
  private bladeWidth = 0
  private cam!: THREE.Mesh
  private camNow: Float32Array
  private camTo: Float32Array
  private pips: THREE.Mesh[] = []
  private rack = new THREE.Group()
  private pinions: THREE.Object3D[] = []
  private wheels: { o: THREE.Object3D; rate: number }[] = []
  private balance = new THREE.Group()
  private spring!: THREE.Mesh
  private strapMat!: THREE.MeshStandardMaterial
  private backTex!: { canvas: HTMLCanvasElement; tex: THREE.CanvasTexture }
  private engraving: string

  constructor(canvas: HTMLCanvasElement, o: WorksOptions) {
    this.reduced = o.reduced
    this.city = o.city
    this.today = this.day = o.day
    this.minutes = o.minutes
    this.engraving = o.engraving
    this.camTo = camRadii(o.city)
    this.camNow = this.camTo.slice()

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.75 : 2))
    this.renderer.toneMapping = THREE.NeutralToneMapping
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap

    this.key = new THREE.DirectionalLight(0xffffff, 2)
    this.key.castShadow = true
    this.key.shadow.mapSize.set(1024, 1024)
    this.key.shadow.radius = 5
    this.key.shadow.bias = -0.0006
    this.key.shadow.normalBias = 0.02
    Object.assign(this.key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 })
    this.scene.add(this.key, this.key.target)

    this.buildAll(o)
    this.setDark(o.dark)
    this.setStrap(o.strap)
    this.applySun()
  }

  // ------------------------------------------------------------------ setters

  setCity(city: City) {
    this.city = city
    this.camTo = camRadii(city)
    this.drawBack()
    if (this.reduced) {
      this.camNow = this.camTo.slice()
      writeCam(this.cam.geometry, this.camNow)
      this.placePips()
    }
    this.poke()
  }
  setDay(day: number) {
    this.today = day
    if (this.reduced) this.day = day
    this.poke()
  }
  setMinutes(m: number) {
    this.minutes = m
    this.poke()
  }
  setStrap(color: string) {
    this.strapMat.color.set(color)
    this.poke()
  }
  setEngraving(text: string) {
    this.engraving = text
    this.drawBack()
    this.poke()
  }
  setDark(dark: boolean) {
    this.env?.dispose()
    this.env = studio(this.renderer, dark)
    this.scene.environment = this.env
    this.scene.environmentIntensity = dark ? 0.85 : 1
    this.key.intensity = dark ? 2 : 2.1
    this.renderer.toneMappingExposure = dark ? 0.9 : 1
    this.poke()
  }
  resize(w: number, h: number) {
    if (!w || !h) return
    this.size = { w, h }
    this.renderer.setSize(w, h, false)
    this.poke()
  }
  /** Only runs while it can be seen. */
  setRunning(on: boolean) {
    if (on === this.running) return
    this.running = on
    cancelAnimationFrame(this.raf)
    if (!on) return
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.tick)
  }
  private poke() {
    if (!this.running) return
    cancelAnimationFrame(this.raf)
    this.raf = requestAnimationFrame(this.tick)
  }

  // ------------------------------------------------------------------ the frame

  private tick = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000))
    this.last = now
    this.clock += dt
    if (this.reduced) this.at = Math.round(this.target)
    else this.at += (this.target - this.at) * (1 - Math.exp(-dt * 4.2))

    // While the fans or the cam are the subject, the year runs. Otherwise it comes back to today.
    const yearly = !this.reduced && this.at > 2.7 && this.at < 4.4
    if (yearly) this.day = (this.day + (dt * 365) / 16) % 365
    else if (this.day !== this.today) {
      const d = ((this.today - this.day + 547.5) % 365) - 182.5
      this.day = Math.abs(d) < 0.3 ? this.today : (this.day + d * (1 - Math.exp(-dt * 5)) + 365) % 365
    }
    let moving = false
    for (let i = 0; i < this.camNow.length; i++) {
      const d = this.camTo[i] - this.camNow[i]
      if (Math.abs(d) > 0.0004) {
        this.camNow[i] += d * (1 - Math.exp(-dt * 5))
        moving = true
      }
    }
    if (moving) {
      writeCam(this.cam.geometry, this.camNow)
      this.placePips()
    }
    this.applySun()

    if (!this.reduced) {
      for (const w of this.wheels) w.o.rotation.z += w.rate * dt
      const swing = Math.sin(this.clock * Math.PI * 2 * 1.1)
      this.balance.rotation.z = swing * 1.9
      this.spring.rotation.z = swing * 0.55
      this.spring.scale.setScalar(1 + swing * 0.045)
    }
    // On a slow machine, trade a little sharpness for smoothness.
    this.slow = dt > 0.024 ? this.slow + 1 : Math.max(0, this.slow - 2)
    const ratio = this.renderer.getPixelRatio()
    if (this.slow > 24 && ratio > 0.8) {
      this.slow = 0
      this.renderer.setPixelRatio(Math.max(0.8, ratio * 0.82))
    }
    this.pose()
    this.renderer.render(this.scene, this.camera)
    if (this.running && !this.reduced) this.raf = requestAnimationFrame(this.tick)
  }

  /** Jump straight to the target, for reduced motion and for taking stills. */
  settle() {
    this.at = this.target
    this.last = performance.now()
    this.poke()
  }

  private pose() {
    const i = Math.min(CHAPTERS - 2, Math.floor(this.at))
    // Each chapter holds still for a moment before the next move begins.
    const f = smoother(clamp01((this.at - i - 0.16) / 0.68))

    for (const name in this.parts) {
      const p = this.parts[name as PartName]
      const [z0, s0] = PLAN[name as PartName][i]
      const [z1, s1] = PLAN[name as PartName][i + 1]
      p.group.position.z = p.base + lerp(z0, z1, f)
      // Fade near the far end of a move, so parts travel before they go.
      const seen = s0 === s1 ? s0 : s1 < s0 ? 1 - smoother(clamp01((f - 0.3) / 0.45)) : smoother(clamp01((f - 0.15) / 0.5))
      p.group.visible = seen > 0.01
      for (const m of p.mats) {
        const full = (m.userData.opacity as number | undefined) ?? 1
        const fading = seen < 0.995
        if (m.transparent !== (fading || full < 1)) {
          m.transparent = fading || full < 1
          m.needsUpdate = true
        }
        m.opacity = full * seen
        m.depthWrite = full === 1 && seen > 0.6
      }
      if (name === 'strap') p.group.children.forEach((c, k) => (c.position.y = (k ? -1 : 1) * (1 - seen) * 1.6))
      if (name === 'fans') {
        const open = Math.abs(p.group.position.z - p.base) / 0.5
        this.blades.forEach((fan) => fan.forEach((b, k) => (b.position.z = k * (0.013 + Math.min(1, open) * 0.05))))
      }
    }

    const { w, h } = this.size
    const aspect = w / h
    const tall = aspect < 0.9
    const pick = (s: Shot) => (tall && s.tall ? { ...s, ...s.tall } : s)
    const a = pick(SHOTS[i])
    const b = pick(SHOTS[i + 1])
    const az = lerp(a.az, b.az, f) * RAD
    const el = lerp(a.el, b.el, f) * RAD
    const z = lerp(a.z, b.z, f)
    // The copy has the left of a wide stage, or the foot of a tall one. The wide shot takes the lot.
    const wide = lerp(SHOTS[i].w > 9 ? 1 : 0, SHOTS[i + 1].w > 9 ? 1 : 0, f)
    const uw = tall ? 0.94 : lerp(0.6, 0.94, wide)
    const uh = tall ? 0.6 : lerp(0.92, 0.72, wide)
    const reach = (s: Shot) => Math.max(s.w / (uw * aspect), s.h / uh) / (2 * Math.tan((this.camera.fov / 2) * RAD))
    const dist = lerp(reach(a), reach(b), f) + Math.sin(f * Math.PI) * 0.8
    const drift = this.reduced ? 0 : Math.sin(this.clock * 0.35) * 1.6 * RAD * (i === 0 && f < 0.5 ? 0.6 : 1)
    const cam = this.camera
    cam.position.set(Math.sin(az + drift) * Math.cos(el) * dist, Math.sin(el) * dist, z + Math.cos(az + drift) * Math.cos(el) * dist)
    cam.lookAt(0, 0, z)
    cam.aspect = aspect
    const sx = tall ? 0 : -(1 - uw) * 0.5 * (1 - wide * 0.4)
    const sy = tall ? (1 - uh) * 0.44 : lerp(0, -0.05, wide)
    cam.setViewOffset(w, h, w * sx, h * sy, w, h)
    cam.updateProjectionMatrix()
    // The light travels with the viewer, high on the left.
    this.key.position.copy(cam.position).normalize().multiplyScalar(12).add(new THREE.Vector3(Math.cos(az) * -6, 7, Math.sin(az) * 6))

    if (this.onFrame) {
      const labels: Label[] = []
      const v = new THREE.Vector3()
      for (const name in this.parts) {
        const p = this.parts[name as PartName]
        const r = REACH[name as PartName]
        const top = ((1 - v.set(0, r, p.group.position.z).project(cam).y) / 2) * h
        const foot = ((1 - v.set(0, -r, p.group.position.z).project(cam).y) / 2) * h
        labels.push({ name: name as PartName, x: ((v.x + 1) / 2) * w, top, foot, seen: clamp01(1 - Math.abs(this.at - 7) * 3.2) })
      }
      this.onFrame(this.at, Math.round(this.day) % 365, labels)
    }
  }

  /** Month marks follow the edge, wherever the edge is. */
  private placePips() {
    this.pips.forEach((pip, m) => {
      const r = this.camNow[Math.round((m / 12) * CAM_N)]
      const v = polar(r - 0.09, (-m / 12) * 360)
      pip.position.set(v.x, v.y, 0.056)
      pip.visible = r > 0.3
    })
  }

  private applySun() {
    const d = Math.floor(this.day) % 365
    const f = this.day - Math.floor(this.day)
    const a = sunFor(this.city, d)
    const b = sunFor(this.city, (d + 1) % 365)
    // Clock changes jump by an hour; don't blend across them.
    const noon = Math.abs(a.noon - b.noon) > 20 ? a.noon : lerp(a.noon, b.noon, f)
    const half = deg(720 + lerp(a.day, b.day, f))
    const centre = deg(noon)
    const night = Math.max(0, 180 - half)
    const n = this.blades[0].length
    const w = Math.min(26, night)
    if (Math.abs(w - this.bladeWidth) > 0.05) writeBlade(this.bladeGeo, (this.bladeWidth = w))
    this.blades[0].forEach((m, i) => {
      m.visible = night > 0.2
      m.rotation.z = -(centre + half + (i * (night - w)) / (n - 1)) * RAD
    })
    this.blades[1].forEach((m, i) => {
      m.visible = night > 0.2
      m.rotation.z = -(centre - half - w - (i * (night - w)) / (n - 1)) * RAD
    })
    this.mark.rotation.z = -centre * RAD
    this.handPivot.rotation.z = -deg(this.minutes) * RAD

    const turn = (this.day / 365) * Math.PI * 2
    this.cam.rotation.z = turn
    const k = (this.day / 365) * this.camNow.length
    const i0 = Math.floor(k) % this.camNow.length
    const r = lerp(this.camNow[i0], this.camNow[(i0 + 1) % this.camNow.length], k - Math.floor(k))
    this.rack.position.y = r + 0.075
    this.pinions.forEach((p, s) => (p.rotation.z = ((s ? -1 : 1) * r) / 0.17))
  }

  // ------------------------------------------------------------------ building

  private part(name: PartName, base: number) {
    const group = new THREE.Group()
    this.scene.add(group)
    return (this.parts[name] = { group, base, mats: [] as THREE.Material[] })
  }
  private keep<T extends { dispose(): void }>(x: T) {
    this.trash.push(x)
    return x
  }
  private mat(name: PartName, o: THREE.MeshPhysicalMaterialParameters) {
    // Only lacquer, enamel and glass need the costlier shader.
    const fine = o.clearcoat || o.anisotropy || o.sheen
    const m: THREE.MeshStandardMaterial = this.keep(fine ? new THREE.MeshPhysicalMaterial(o) : new THREE.MeshStandardMaterial(o))
    if (o.opacity !== undefined) m.userData.opacity = o.opacity
    this.parts[name].mats.push(m)
    return m
  }
  private mesh(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, shadow = true) {
    this.keep(geo)
    const m = new THREE.Mesh(geo, mat)
    m.castShadow = m.receiveShadow = shadow
    parent.add(m)
    return m
  }
  private tex(draw: (c: CanvasRenderingContext2D, s: number) => void, s = 1024, color = true) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = s
    draw(canvas.getContext('2d')!, s)
    const t = this.keep(new THREE.CanvasTexture(canvas))
    if (color) t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }

  private buildAll(o: WorksOptions) {
    const steel = { color: 0xd3d9df, metalness: 1, roughness: 0.2 }
    const brushed = { color: 0xd2d7dc, metalness: 0.62, roughness: 0.4 }
    const gilt = { color: 0xe2bd78, metalness: 0.75, roughness: 0.28 }
    const blued = { color: 0x2b4da0, metalness: 1, roughness: 0.26 }
    const rhodium = { color: 0xdde1e5, metalness: 0.5, roughness: 0.36 }
    const ruby = { color: 0xc01440, metalness: 0, roughness: 0.06, clearcoat: 1, emissive: 0x5a0018, emissiveIntensity: 0.7 }

    // Crystal: a shallow dome with a real edge
    {
      const p = this.part('crystal', 0.5)
      const dome = [new THREE.Vector2(0, 0.2)]
      for (let i = 1; i <= 16; i++) dome.push(new THREE.Vector2((i / 16) * 2.0, 0.2 - 0.15 * (i / 16) ** 2))
      dome.push(new THREE.Vector2(2.05, 0.02), new THREE.Vector2(2.05, -0.08))
      const g = this.mat('crystal', { color: 0xffffff, metalness: 0, roughness: 0.02, clearcoat: 1, opacity: 0.07, transparent: true, side: THREE.DoubleSide, envMapIntensity: 1.8 })
      this.mesh(p.group, lathe(dome), g, false)
      const rim = this.mat('crystal', { color: 0xe9f4ff, metalness: 0, roughness: 0.1, opacity: 0.5, transparent: true })
      this.mesh(p.group, torus(2.05, 0.022), rim, false)
    }
    // Bezel
    {
      const p = this.part('bezel', 0.38)
      const prof = [[2.04, 0], [2.04, 0.16], [2.08, 0.2], [2.14, 0.2], [2.31, 0.06], [2.34, 0.0], [2.34, -0.06], [2.04, -0.06], [2.04, 0]]
      this.mesh(p.group, lathe(prof.map(([x, y]) => new THREE.Vector2(x, y))), this.mat('bezel', { ...steel, side: THREE.DoubleSide }))
    }
    // Hand
    {
      const p = this.part('hand', 0.42)
      p.group.add(this.handPivot)
      const s = new THREE.Shape()
      s.moveTo(-0.034, -0.36)
      s.lineTo(-0.013, 1.46)
      s.lineTo(0, 1.57)
      s.lineTo(0.013, 1.46)
      s.lineTo(0.034, -0.36)
      s.closePath()
      const red = this.mat('hand', { color: 0xc0241b, metalness: 0.15, roughness: 0.28, clearcoat: 1 })
      this.mesh(this.handPivot, extrude(s, 0.018, 0.006), red)
      this.mesh(this.handPivot, disc(0.085, 0.05), this.mat('hand', steel))
      this.mesh(p.group, rod(0.022, 0.5, -0.28), this.mat('hand', steel))
    }
    // Dial ring, with the same printing as the drawn dial
    {
      const p = this.part('ring', 0.33)
      const print = this.tex((c, s) => drawRing(c, s), 2048)
      const face = this.mat('ring', { map: print, metalness: 0, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 })
      const ring = this.mesh(p.group, new THREE.RingGeometry(1.52, 2.02, 160), face)
      ring.position.z = 0.026
      const edge = [[1.52, 0.025], [2.02, 0.025], [2.02, -0.02], [1.52, -0.02], [1.52, 0.025]].map(([x, y]) => new THREE.Vector2(x, y))
      this.mesh(p.group, lathe(edge), this.mat('ring', { ...steel, side: THREE.DoubleSide }))
      const tri = new THREE.Shape([new THREE.Vector2(0, 1.535), new THREE.Vector2(-0.055, 1.415), new THREE.Vector2(0.055, 1.415)])
      this.mesh(this.mark, extrude(tri, 0.012, 0.003), this.mat('ring', { color: 0xb3261e, roughness: 0.35, clearcoat: 1 }))
      this.mark.position.z = 0.03
      p.group.add(this.mark)
    }
    // Two fans of eight leaves
    {
      const p = this.part('fans', 0.2)
      const tones = [0x7e98bd, 0x2f4878, 0x243b69, 0x20345e, 0x1c2f56, 0x192b50, 0x17284a, 0x152342]
      this.keep(this.bladeGeo)
      writeBlade(this.bladeGeo, (this.bladeWidth = 26))
      for (const s of [0, 1])
        for (let i = 0; i < tones.length; i++) {
          const m = new THREE.Mesh(this.bladeGeo, this.mat('fans', { color: tones[i], metalness: 0.55, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.15, side: THREE.DoubleSide }))
          m.castShadow = m.receiveShadow = true
          p.group.add(m)
          this.blades[s].push(m)
        }
      this.mesh(p.group, disc(0.19, 0.12), this.mat('fans', steel))
    }
    // The pale day disc
    {
      const p = this.part('disc', 0.15)
      this.mesh(p.group, disc(1.55, 0.03, 0.006), this.mat('disc', { color: 0xf5f3e4, metalness: 0, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 }))
    }
    // Year cam, rack and pinions
    {
      const p = this.part('cam', 0.02)
      const g = this.keep(new THREE.BufferGeometry())
      writeCam(g, this.camNow)
      this.cam = new THREE.Mesh(g, this.mat('cam', { color: 0xeceff1, metalness: 0.55, roughness: 0.24, side: THREE.DoubleSide, flatShading: false }))
      this.cam.castShadow = this.cam.receiveShadow = true
      p.group.add(this.cam)
      // Twelve pips, one a month; January is gilt.
      const blue = this.mat('cam', blued)
      const gold = this.mat('cam', gilt)
      for (let m = 0; m < 12; m++) this.pips.push(this.mesh(this.cam, disc(m ? 0.022 : 0.034, 0.02), m ? blue : gold, false))
      this.placePips()
      this.mesh(p.group, disc(0.13, 0.14), this.mat('cam', gilt))
      const bar = this.mat('cam', brushed)
      const body = this.mesh(this.rack, new THREE.BoxGeometry(0.11, 0.66, 0.06), bar)
      body.position.y = 0.4
      const teeth = new THREE.InstancedMesh(this.keep(new THREE.BoxGeometry(0.03, 0.022, 0.05)), bar, 28)
      for (let i = 0; i < 28; i++) teeth.setMatrixAt(i, new THREE.Matrix4().makeTranslation(i % 2 ? 0.066 : -0.066, 0.12 + (i >> 1) * 0.044, 0))
      this.rack.add(teeth)
      const jewel = this.mesh(this.rack, new THREE.CylinderGeometry(0.075, 0.075, 0.09, 28), this.mat('cam', ruby))
      jewel.rotation.x = Math.PI / 2
      this.rack.position.z = 0.02
      p.group.add(this.rack)
      for (const s of [-1, 1]) {
        const pin = this.mesh(p.group, gear(18, 0.2, 0.162, 0.06, 0), this.mat('cam', gilt))
        pin.position.set(s * 0.265, 1.62, 0.02)
        this.pinions.push(pin)
      }
    }
    // The movement, finished on the side you only see from the back
    {
      const p = this.part('works', -0.16)
      const grain = this.tex(drawPerlage, 1024)
      const plate = this.mat('works', { ...rhodium, map: grain })
      const base = this.mesh(p.group, disc(1.96, 0.1, 0.02), plate)
      planarUV(base.geometry, 1.96)
      base.position.z = 0.06
      const back = new THREE.Group() // everything on the far side, mirrored to face it
      back.rotation.y = Math.PI
      back.position.z = -0.0
      p.group.add(back)
      const g1 = this.mat('works', gilt)
      const st = this.mat('works', steel)
      const wheel = (x: number, y: number, z: number, n: number, r: number, spokes: number, rate: number, mat = g1) => {
        const o = this.mesh(back, gear(n, r, r * 0.93, 0.035, spokes), mat)
        o.position.set(x, y, z)
        this.wheels.push({ o, rate })
        const axle = this.mesh(back, rod(0.03, 0.22, 0), st)
        axle.position.set(x, y, z)
        return o
      }
      // Barrel with its mainspring showing
      wheel(-0.78, 0.82, 0.08, 78, 0.86, 0, 0.12)
      const drum = this.mesh(back, disc(0.66, 0.06, 0.01), this.mat('works', { ...gilt, roughness: 0.4 }))
      drum.position.set(-0.78, 0.82, 0.14)
      const coil = this.mesh(back, spiral(0.16, 0.58, 9, 0.011), this.mat('works', blued))
      coil.position.set(-0.78, 0.82, 0.2)
      const ratchet = this.mesh(back, gear(36, 0.26, 0.225, 0.04, 0), st)
      ratchet.position.set(-0.78, 0.82, 0.24)
      this.wheels.push({ o: ratchet, rate: 0.12 })
      wheel(0.12, 0.12, 0.16, 64, 0.6, 5, -0.28)
      wheel(0.86, 0.62, 0.1, 60, 0.5, 5, 0.5)
      wheel(1.12, -0.12, 0.2, 54, 0.42, 4, -0.9)
      wheel(0.42, -0.62, 0.1, 15, 0.22, 4, 1.6, st)
      // Balance and hairspring
      const bal = { x: -0.52, y: -0.92, z: 0.2 }
      this.balance.position.set(bal.x, bal.y, bal.z)
      back.add(this.balance)
      this.mesh(this.balance, torus(0.62, 0.035), g1)
      this.mesh(this.balance, new THREE.BoxGeometry(1.22, 0.06, 0.035), g1)
      for (let i = 0; i < 12; i++) {
        const v = polar(0.66, i * 30 + 15)
        const s = this.mesh(this.balance, new THREE.SphereGeometry(0.03, 12, 8), g1, false)
        s.position.set(v.x, v.y, 0)
      }
      this.spring = this.mesh(back, spiral(0.07, 0.36, 8, 0.007), this.mat('works', blued), false)
      this.spring.position.set(bal.x, bal.y, bal.z + 0.07)
      // Striped bridges, with a ruby at each end and a blued screw
      const stripes = this.tex(drawStripes, 512)
      stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping
      const br = this.mat('works', { ...rhodium, map: stripes, roughness: 0.3 })
      const jewel = this.mat('works', ruby)
      const screw = this.mat('works', blued)
      const bridge = (pts: [number, number][], z: number, w: number) => {
        for (let i = 0; i < pts.length - 1; i++) {
          const m = this.mesh(back, capsule(pts[i], pts[i + 1], w, 0.06), br)
          m.position.z = z
        }
        for (const [x, y] of pts) {
          const j = this.mesh(back, disc(0.06, 0.03, 0.01), jewel, false)
          j.position.set(x, y, z + 0.06)
          const c = this.mesh(back, torus(0.075, 0.012), g1, false)
          c.position.set(x, y, z + 0.07)
        }
      }
      bridge([[0.12, 0.12], [0.86, 0.62], [1.5, 0.95]], 0.27, 0.17)
      bridge([[1.12, -0.12], [1.62, -0.66]], 0.3, 0.15)
      bridge([[0.42, -0.62], [0.9, -1.32]], 0.2, 0.14)
      bridge([[bal.x, bal.y], [-1.4, -1.05]], 0.33, 0.17)
      for (const [x, y, z] of [[1.5, 0.95, 0.35], [1.62, -0.66, 0.38], [0.9, -1.32, 0.28], [-1.4, -1.05, 0.41]]) {
        const s = this.mesh(back, disc(0.085, 0.03, 0.008), screw, false)
        s.position.set(x, y, z)
        const slot = this.mesh(back, new THREE.BoxGeometry(0.14, 0.018, 0.01), this.mat('works', { color: 0x0b1430, roughness: 0.6 }), false)
        slot.position.set(x, y, z + 0.024)
        slot.rotation.z = x * 3
      }
    }
    // Case: band, lugs and crown
    {
      const p = this.part('case', 0)
      const band = [[2.06, 0.34], [2.34, 0.34], [2.36, 0.28], [2.36, -0.28], [2.3, -0.4], [2.06, -0.4], [2.06, 0.34]].map(([x, y]) => new THREE.Vector2(x, y))
      this.mesh(p.group, lathe(band), this.mat('case', { ...brushed, side: THREE.DoubleSide, anisotropy: 0.7 }))
      const lug = new THREE.Shape()
      lug.moveTo(1.02, 1.95)
      lug.bezierCurveTo(1.12, 2.2, 1.2, 2.4, 1.28, 2.66)
      lug.bezierCurveTo(1.34, 2.78, 1.52, 2.76, 1.54, 2.62)
      lug.bezierCurveTo(1.6, 2.25, 1.7, 1.95, 1.92, 1.36)
      lug.closePath()
      const lugs = this.mat('case', { ...steel, side: THREE.DoubleSide })
      for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const m = this.mesh(p.group, extrude(lug, 0.4, 0.05), lugs)
        m.scale.set(x, y, 1)
        m.position.z = -0.28
      }
      const crown = this.mesh(p.group, gear(30, 0.2, 0.178, 0.22, 0, 0), this.mat('case', steel))
      crown.rotation.y = Math.PI / 2
      crown.position.set(2.4, 0, 0)
    }
    // Back: engraved ring round a window
    {
      const p = this.part('back', -0.46)
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 2048
      const tex = this.keep(new THREE.CanvasTexture(canvas))
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = 8
      this.backTex = { canvas, tex }
      this.drawBack()
      const prof = [[1.46, 0.06], [1.46, -0.05], [1.5, -0.08], [2.2, -0.08], [2.28, -0.02], [2.3, 0.06], [1.46, 0.06]].map(([x, y]) => new THREE.Vector2(x, y))
      this.mesh(p.group, lathe(prof), this.mat('back', { ...steel, side: THREE.DoubleSide }))
      const face = this.mesh(p.group, new THREE.RingGeometry(1.51, 2.2, 160), this.mat('back', { map: tex, metalness: 0.6, roughness: 0.34 }))
      face.rotation.y = Math.PI
      face.position.z = -0.083
      const glass = this.mesh(p.group, disc(1.46, 0.02), this.mat('back', { color: 0xffffff, roughness: 0.03, clearcoat: 1, opacity: 0.12, transparent: true, envMapIntensity: 1.8 }), false)
      glass.position.z = -0.03
      const sc = this.mat('back', { ...steel, roughness: 0.3 })
      const slot = this.mat('back', { color: 0x4d5661, metalness: 1, roughness: 0.6 })
      for (let i = 0; i < 6; i++) {
        const v = polar(2.05, i * 60 + 30)
        const s = this.mesh(p.group, disc(0.07, 0.02, 0.005), sc, false)
        s.position.set(v.x, v.y, -0.09)
        const l = this.mesh(p.group, new THREE.BoxGeometry(0.12, 0.016, 0.01), slot, false)
        l.position.set(v.x, v.y, -0.108)
        l.rotation.z = i * 1.3
      }
    }
    // Strap
    {
      const p = this.part('strap', -0.05)
      this.strapMat = this.mat('strap', { color: o.strap, roughness: 0.62, metalness: 0, sheen: 0.4 })
      const thread = this.mat('strap', { color: 0xb9c4d8, roughness: 0.9 })
      for (const s of [1, -1]) {
        const half = new THREE.Group()
        p.group.add(half)
        const sh = new THREE.Shape()
        sh.moveTo(-1.1, s * 1.98)
        sh.lineTo(-0.96, s * 7)
        sh.lineTo(0.96, s * 7)
        sh.lineTo(1.1, s * 1.98)
        sh.closePath()
        this.mesh(half, extrude(sh, 0.1, 0.05), this.strapMat)
        const st = new THREE.InstancedMesh(this.keep(new THREE.CapsuleGeometry(0.011, 0.075, 2, 6)), thread, 56)
        const at = new THREE.Matrix4()
        for (let i = 0; i < 56; i++) st.setMatrixAt(i, at.makeTranslation((i % 2 ? 1 : -1) * (0.96 - (i >> 1) * 0.0045), s * (2.72 + (i >> 1) * 0.15), 0.158))
        half.add(st)
      }
    }
  }

  private drawBack() {
    const { canvas, tex } = this.backTex
    const c = canvas.getContext('2d')!
    const s = canvas.width
    const k = s / 2 / 2.2
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.fillStyle = '#c6cdd4'
    c.fillRect(0, 0, s, s)
    c.translate(s / 2, s / 2)
    // Fine circular brushing
    for (let i = 0; i < 260; i++) {
      c.strokeStyle = i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(60,70,82,.12)'
      c.lineWidth = 1
      c.beginPath()
      c.arc(0, 0, (1.5 + (i / 260) * 0.7) * k, 0, Math.PI * 2)
      c.stroke()
    }
    c.fillStyle = '#26303c'
    c.font = `500 ${0.2 * k}px "Ysabeau Office Variable", sans-serif`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    arcText(c, coords(this.city), 1.76 * k, false)
    arcText(c, this.engraving || 'Noonmark', 1.76 * k, true)
    tex.needsUpdate = true
  }

  dispose() {
    this.setRunning(false)
    this.env?.dispose()
    this.trash.forEach((t) => t.dispose())
    this.renderer.dispose()
  }
}

// -------------------------------------------------------------------- geometry

const lathe = (pts: THREE.Vector2[]) => new THREE.LatheGeometry(pts, 128).rotateX(Math.PI / 2)
const torus = (r: number, t: number) => new THREE.TorusGeometry(r, t, 10, 128)
const rod = (r: number, len: number, z: number) => new THREE.CylinderGeometry(r, r, len, 16).rotateX(Math.PI / 2).translate(0, 0, z)

function extrude(s: THREE.Shape, depth: number, bevel: number) {
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 24 })
}
/** A solid disc lying in the dial plane, with a chamfer. */
function disc(r: number, t: number, bevel = 0.008) {
  const b = Math.min(bevel, t / 3)
  return lathe([new THREE.Vector2(0, -t / 2), new THREE.Vector2(r - b, -t / 2), new THREE.Vector2(r, -t / 2 + b), new THREE.Vector2(r, t / 2 - b), new THREE.Vector2(r - b, t / 2), new THREE.Vector2(0, t / 2)].reverse())
}
function planarUV(g: THREE.BufferGeometry, r: number) {
  const p = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) / r + 1) / 2, (p.getY(i) / r + 1) / 2)
}
function gear(n: number, ro: number, ri: number, t: number, spokes: number, bevel = 0.005) {
  const s = new THREE.Shape()
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 360
    const w = 360 / n
    for (const [r, d] of [[ri, 0], [ri, 0.22], [ro, 0.38], [ro, 0.62], [ri, 0.78]]) {
      const v = polar(r, a + d * w)
      if (i === 0 && d === 0) s.moveTo(v.x, v.y)
      else s.lineTo(v.x, v.y)
    }
  }
  s.closePath()
  for (let k = 0; k < spokes; k++) {
    const w = 360 / spokes
    const a0 = k * w + 9
    const a1 = (k + 1) * w - 9
    const h = new THREE.Path()
    const inner = ri * 0.26
    const outer = ri * 0.83
    const steps = 10
    for (let i = 0; i <= steps; i++) {
      const v = polar(outer, lerp(a0, a1, i / steps))
      if (i) h.lineTo(v.x, v.y)
      else h.moveTo(v.x, v.y)
    }
    const e = (a0 + a1) / 2
    const v1 = polar(inner, e + w * 0.16)
    const v2 = polar(inner, e - w * 0.16)
    h.lineTo(v1.x, v1.y)
    h.lineTo(v2.x, v2.y)
    h.closePath()
    s.holes.push(h)
  }
  return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1 }).translate(0, 0, -t / 2)
}
function spiral(r0: number, r1: number, turns: number, t: number) {
  const pts: THREE.Vector3[] = []
  const n = turns * 40
  for (let i = 0; i <= n; i++) {
    const a = (i / 40) * Math.PI * 2
    const r = lerp(r0, r1, i / n)
    pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0))
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, t, 5)
}
function capsule(a: [number, number], b: [number, number], w: number, t: number) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0])
  const s = new THREE.Shape()
  s.absarc(b[0], b[1], w, ang - Math.PI / 2, ang + Math.PI / 2, false)
  s.absarc(a[0], a[1], w, ang + Math.PI / 2, ang + Math.PI * 1.5, false)
  s.closePath()
  return extrude(s, t, 0.018)
}

/** A leaf of the fan: a sector from 0 to `width` degrees clockwise. Rewritten in place. */
function writeBlade(g: THREE.BufferGeometry, width: number) {
  const N = 14
  const T = 0.007
  const pos: number[] = []
  const idx: number[] = []
  for (const z of [T, -T]) {
    for (let i = 0; i <= N; i++)
      for (const r of [0.16, 1.5]) {
        const v = polar(r, (i / N) * width)
        pos.push(v.x, v.y, z)
      }
  }
  const row = (N + 1) * 2
  for (let i = 0; i < N; i++) {
    const k = i * 2
    idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
    idx.push(row + k, row + k + 1, row + k + 2, row + k + 1, row + k + 3, row + k + 2)
    idx.push(k + 1, k + 3, row + k + 1, row + k + 1, k + 3, row + k + 3)
  }
  for (const k of [0, N * 2]) idx.push(k, k + 1, row + k, row + k, k + 1, row + k + 1)
  const old = g.attributes.position as THREE.BufferAttribute | undefined
  if (old) {
    old.copyArray(pos)
    old.needsUpdate = true
  } else {
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    const n: number[] = []
    for (const z of [1, -1]) for (let i = 0; i < row; i++) n.push(0, 0, z)
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
    g.setIndex(idx)
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2)
  }
}

/** The edge of the year cam. Centre to edge is the length of that day, to scale, down to the hub where there is none. */
export function camRadii(city: City) {
  const r = new Float32Array(CAM_N)
  for (let i = 0; i < CAM_N; i++) r[i] = Math.max(0.19, 1.32 * (sunFor(city, Math.floor((i / CAM_N) * 365)).day / 720))
  return r
}
function writeCam(g: THREE.BufferGeometry, r: Float32Array) {
  const T = 0.05
  const B = 0.022
  const HOLE = 0.14
  const n = r.length
  // Rings from the front hole, over the edge, to the back hole. Doubled where the edge is sharp.
  const rings: [(R: number) => number, number, number, number][] = [
    [() => HOLE, T, 0, 1],
    [(R) => R - B, T, 0, 1],
    [(R) => R - B, T, 0.7, 0.7],
    [(R) => R, T - B, 0.7, 0.7],
    [(R) => R, T - B, 1, 0],
    [(R) => R, -T, 1, 0],
    [(R) => R, -T, 0, -1],
    [() => HOLE, -T, 0, -1],
  ]
  const pos = new Float32Array(rings.length * n * 3)
  const nor = new Float32Array(rings.length * n * 3)
  for (let i = 0; i < n; i++) {
    const a = -(i / n) * Math.PI * 2 // anticlockwise, so the cam turning clockwise... brings the next day to the top
    const dr = (r[(i + 1) % n] - r[(i - 1 + n) % n]) / ((4 * Math.PI) / n)
    const sin = Math.sin(a)
    const cos = Math.cos(a)
    const len = Math.hypot(r[i], dr)
    const nx = (sin * r[i] + cos * dr) / len
    const ny = (cos * r[i] - sin * dr) / len
    rings.forEach(([f, z, out, up], k) => {
      const j = (k * n + i) * 3
      const R = f(r[i])
      pos[j] = sin * R
      pos[j + 1] = cos * R
      pos[j + 2] = z
      nor[j] = nx * out
      nor[j + 1] = ny * out
      nor[j + 2] = up
    })
  }
  if (g.attributes.position) {
    ;(g.attributes.position as THREE.BufferAttribute).copyArray(pos).needsUpdate = true
    ;(g.attributes.normal as THREE.BufferAttribute).copyArray(nor).needsUpdate = true
    return
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  const idx: number[] = []
  for (const k of [0, 2, 4, 6])
    for (let i = 0; i < n; i++) {
      const a = k * n + i
      const b = k * n + ((i + 1) % n)
      idx.push(a, a + n, b, b, a + n, b + n)
    }
  g.setIndex(idx)
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2)
}

// -------------------------------------------------------------------- surfaces

function arcText(c: CanvasRenderingContext2D, text: string, r: number, foot: boolean) {
  const gap = r * 0.012
  const widths = [...text].map((ch) => c.measureText(ch).width + gap)
  const total = widths.reduce((a, b) => a + b, 0) / r
  let a = -total / 2
  ;[...text].forEach((ch, i) => {
    const mid = a + widths[i] / r / 2
    c.save()
    c.rotate(foot ? -mid : mid)
    c.translate(0, foot ? r : -r)
    c.fillText(ch, 0, 0)
    c.restore()
    a += widths[i] / r
  })
}

function drawRing(c: CanvasRenderingContext2D, s: number) {
  const k = s / 2 / 202
  c.fillStyle = '#f4f3ea'
  c.fillRect(0, 0, s, s)
  c.translate(s / 2, s / 2)
  c.strokeStyle = c.fillStyle = '#16233d'
  for (let m = 0; m < 1440; m += 10) {
    const hour = m % 60 === 0
    const half = m % 30 === 0
    const a = polar(153, deg(m))
    const b = polar(hour ? 166 : half ? 161 : 157.5, deg(m))
    c.lineWidth = (hour ? 1.7 : half ? 0.9 : 0.6) * k
    c.beginPath()
    c.moveTo(a.x * k, -a.y * k)
    c.lineTo(b.x * k, -b.y * k)
    c.stroke()
  }
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (let h = 1; h <= 24; h++) {
    const v = polar(180.5, deg(h * 60))
    c.font = `${h % 6 === 0 ? 560 : 400} ${(h % 6 === 0 ? 21 : 15.5) * k}px "Ysabeau Office Variable", sans-serif`
    c.fillText(String(h), v.x * k, -v.y * k + k)
  }
}

/** Overlapping polished spots, as on the hidden side of a plate. */
function drawPerlage(c: CanvasRenderingContext2D, s: number) {
  c.fillStyle = '#d5d9dd'
  c.fillRect(0, 0, s, s)
  const r = s / 34
  for (let y = 0; y < s + r; y += r * 1.3)
    for (let x = (Math.round(y / (r * 1.3)) % 2) * r * 0.65; x < s + r; x += r * 1.3) {
      const g = c.createLinearGradient(x - r, y - r, x + r, y + r)
      g.addColorStop(0, '#f4f6f8')
      g.addColorStop(1, '#b3bac1')
      c.fillStyle = g
      c.beginPath()
      c.arc(x, y, r, 0, Math.PI * 2)
      c.fill()
      c.lineWidth = r * 0.05
      for (let k = 0.3; k < 1; k += 0.22) {
        c.strokeStyle = k > 0.8 ? 'rgba(70,80,92,.35)' : 'rgba(80,90,102,.16)'
        c.beginPath()
        c.arc(x, y, r * k, 0, Math.PI * 2)
        c.stroke()
      }
    }
}
function drawStripes(c: CanvasRenderingContext2D, s: number) {
  const n = 3
  for (let i = 0; i < n; i++) {
    const g = c.createLinearGradient((i * s) / n, 0, ((i + 1) * s) / n, 0)
    g.addColorStop(0, '#9fa7af')
    g.addColorStop(0.5, '#f2f4f6')
    g.addColorStop(1, '#9fa7af')
    c.fillStyle = g
    c.fillRect((i * s) / n, 0, s / n + 1, s)
  }
}

/** A small photographic studio: soft boxes for the metal to reflect. */
function studio(renderer: THREE.WebGLRenderer, dark: boolean) {
  const s = new THREE.Scene()
  const geo = new THREE.BoxGeometry()
  const mats: THREE.Material[] = []
  const box = (color: number, k: number, pos: [number, number, number], size: [number, number, number], side: THREE.Side = THREE.FrontSide) => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side })
    mats.push(m)
    const b = new THREE.Mesh(geo, m)
    b.position.set(...pos)
    b.scale.set(...size)
    b.lookAt(0, 0, 0)
    s.add(b)
  }
  // The room itself is a soft gradient, light overhead and dark underfoot.
  const sphere = new THREE.SphereGeometry(16, 32, 24)
  const up = new THREE.Color(dark ? 0x8796b2 : 0xffffff)
  const mid = new THREE.Color(dark ? 0x5d6c88 : 0xd2d8dd)
  const down = new THREE.Color(dark ? 0x0a1120 : 0x46515e)
  const cols: number[] = []
  const sp = sphere.attributes.position
  for (let i = 0; i < sp.count; i++) {
    const t = sp.getY(i) / 16
    const c = t > 0 ? mid.clone().lerp(up, t) : mid.clone().lerp(down, Math.min(1, -t * 1.6))
    cols.push(c.r, c.g, c.b)
  }
  sphere.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3))
  const room = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })
  mats.push(room)
  s.add(new THREE.Mesh(sphere, room))
  const k = dark ? 0.75 : 1
  box(0xffffff, 7 * k, [-7, 9, 7], [7, 5, 0.2])
  box(0xfff1dc, 5 * k, [9, 4, 5], [2.4, 9, 0.2])
  box(0xffffff, 5 * k, [0, 12, -2], [10, 4, 0.2])
  box(0xdfeaff, 5 * k, [-9, 2, -7], [3, 9, 0.2])
  box(0xffffff, 6 * k, [7, 8, -8], [6, 4, 0.2])
  box(0x0c1428, 1, [0, -9, 3], [14, 5, 0.2])
  box(0xffffff, 2.2 * k, [3.5, 5, 12], [3, 3, 0.2])
  box(0xffffff, 2.2 * k, [-3, 5, -12], [4, 3, 0.2])
  box(0x0c1428, 1, [-1.5, -3, 13], [5, 1.6, 0.2])
  const pm = new THREE.PMREMGenerator(renderer)
  const t = pm.fromScene(s, 0.03).texture
  pm.dispose()
  geo.dispose()
  sphere.dispose()
  mats.forEach((m) => m.dispose())
  return t
}
