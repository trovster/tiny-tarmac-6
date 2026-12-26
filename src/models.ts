import { Group, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import type { Object3D } from 'three'
import { HOME, HOP, LAND } from './game/Animal'
import type { Animal } from './game/Animal'
import { KINDS } from './game/Traffic'
import type { Kind, Mover } from './game/Traffic'
import { TUNING } from './game/Vehicle'
import type { Vehicle } from './game/Vehicle'
import type { AnimalKind } from './world/Lot'
import { Batch, flat, shade } from './world/Shapes'

export const RED = 0xdf3b30
export const DARK = 0x2f2430, STEEL = 0x8f949c, CREAM = 0xf3ead6, GLASS = 0x2c3f4d
/** How far the bed and cab stand above the chassis (m), and the underside of the bed in the body's own frame. */
const RAISE = 0.4, UNDER = 0.85, WHEEL = 0.52
const paint = flat() // shared by everything that moves
/** Moving things are lifted and warmed at night, so the truck and the animals still stand out. */
export const vehicleMood = (glow: number) => { paint.color.setRGB(1 + glow * 2.4, 1 + glow * 1.5, 1 + glow * 0.5) }
const lamps = { head: new MeshBasicMaterial({ color: 0xfff2cf }), tail: new MeshBasicMaterial({ color: 0x7a1d1a }) }
export const solid = (b: Batch) => b.mesh(paint)

export function wheel(r: number, w: number, hub: number) {
  const b = new Batch()
  b.cylinder(DARK, r, w, { x: -w / 2, rz: -Math.PI / 2 }, 14).cylinder(hub, r * 0.55, w + 0.05, { x: -w / 2 - 0.025, rz: -Math.PI / 2 }, 8).box(STEEL, w + 0.08, r * 0.9, 0.12, { y: -r * 0.45 })
  return b.geometry()
}

const TAWNY = 0xe2a23d, MANE = 0x9c4f1a, GREY = 0x929cad, STRAW = 0xf0c052, PATCH = 0x9f5a24, GOLD = 0xffbe3d
/** An animal in pieces, so that its legs, head and ears can move. Feet on the ground, facing +z. `hips`: how high and how far apart the legs start. */
interface Parts { body: Batch; leg: Batch; head: Batch; ear?: Batch; hips: [x: number, y: number, back: number, front: number]; neck: [y: number, z: number]; ears?: [x: number, y: number, z: number] }
const ANIMAL: Record<AnimalKind, () => Parts> = {
  lion() {
    const body = new Batch(), leg = new Batch(), head = new Batch()
    body.blob(TAWNY, 0.82, { y: 1.12, z: 0.35, sz: 1.35 }).blob(TAWNY, 0.76, { y: 1.08, z: -0.75, sz: 1.25 }).blob(0xf3cf86, 0.5, { y: 0.78, z: -0.1, sz: 2 })
    body.box(TAWNY, 0.14, 0.14, 1.2, { y: 1.25, z: -2, rx: 0.45 }).blob(MANE, 0.26, { y: 1.62, z: -2.62 })
    leg.box(TAWNY, 0.36, 0.86, 0.4, { y: -0.86 }).box(0xf3cf86, 0.42, 0.2, 0.56, { y: -0.86, z: 0.08 })
    head.blob(MANE, 1.02, { sz: 0.62, y: 0.05 }).blob(shade(MANE, 1.35), 0.86, { sz: 0.6, y: 0.08, z: 0.22, rx: 0.5 })
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; head.cone(i % 2 ? MANE : shade(MANE, 1.35), 0.3, 0.55, { x: Math.sin(a) * 0.72, y: 0.05 + Math.cos(a) * 0.72, z: 0.05, rz: -a }, 5) }
    head.blob(TAWNY, 0.58, { z: 0.55, y: 0.05 }).box(0xf8e6bd, 0.52, 0.32, 0.36, { y: -0.3, z: 0.92 }).box(DARK, 0.24, 0.14, 0.14, { y: -0.02, z: 1.1 })
    for (const s of [-1, 1]) head.blob(TAWNY, 0.2, { x: s * 0.46, y: 0.56, z: 0.45 }).blob(DARK, 0.09, { x: s * 0.24, y: 0.3, z: 1 })
    return { body, leg, head, hips: [0.44, 0.86, -1.1, 0.85], neck: [1.5, 1.2] }
  },
  elephant() {
    const body = new Batch(), leg = new Batch(), head = new Batch(), ear = new Batch(), pink = 0xd9a7a7
    body.blob(GREY, 1.32, { y: 1.95, z: -0.35, sy: 0.95, sz: 1.42 }, 2).box(GREY, 0.12, 0.12, 0.9, { y: 1.9, z: -2.5, rx: 0.9 })
    body.box(0xc4322f, 2.1, 0.14, 1.7, { y: 3.06, z: -0.4 }).box(GOLD, 2.2, 0.1, 1.86, { y: 3.03, z: -0.4 }).cylinder(GOLD, 0.5, 0.06, { y: 3.18, z: -0.4 }, 5) // her best blanket
    for (const s of [-1, 1]) body.box(0xc4322f, 0.12, 0.8, 1.66, { x: s * 1.12, y: 2.34, z: -0.4, rz: s * 0.16 })
    leg.cylinder(GREY, 0.42, 1.3, { y: -1.3 }, 9, 0.38).cylinder(shade(GREY, 1.25), 0.45, 0.16, { y: -1.3 }, 9)
    head.blob(GREY, 0.98, { z: 0.35 }, 2).cylinder(GOLD, 0.44, 0.1, { y: 0.88, z: 0.32 }, 8).cone(0xc4322f, 0.28, 0.42, { y: 0.94, z: 0.32 }, 8)
    const trunk: [number, number, number][] = [[-0.05, 1.1, 0.34], [-0.2, 1.52, 0.3], [-0.12, 1.92, 0.26], [0.14, 2.24, 0.23], [0.5, 2.4, 0.2]] // held up, ready to trumpet
    trunk.forEach(([y, z, r], i) => head.blob(shade(GREY, i % 2 ? 0.92 : 1.04), r, { y, z, sz: 1.25 }))
    for (const s of [-1, 1]) head.cone(0xfff6e4, 0.12, 0.85, { x: s * 0.42, y: -0.3, z: 0.95, rx: 1.3, ry: s * 0.2 }, 6).blob(DARK, 0.1, { x: s * 0.62, y: 0.34, z: 1 })
    ear.cylinder(shade(GREY, 0.88), 0.92, 0.12, { x: 0.72, rz: 0.25, sz: 1.12 }, 10).cylinder(pink, 0.66, 0.04, { x: 0.74, y: 0.12, rz: 0.25, sz: 1.12 }, 10)
    return { body, leg, head, ear, hips: [0.72, 1.3, -1.35, 0.7], neck: [2.3, 1.5], ears: [0.72, 0.35, 0.05] }
  },
  giraffe() {
    const body = new Batch(), leg = new Batch(), head = new Batch()
    body.taper(STRAW, 1.24, 1.15, 2.4, 1.02, 2.1, { y: 1.9 }).box(STRAW, 0.1, 0.9, 0.1, { y: 1.9, z: -1.35, rx: 0.35 }).blob(DARK, 0.17, { y: 1.9, z: -1.55 })
    for (const [x, z, w, d] of [[-0.28, 0.72, 0.4, 0.5], [0.26, 0.66, 0.36, 0.42], [0, 0.12, 0.5, 0.44], [-0.32, -0.36, 0.34, 0.42], [0.3, -0.42, 0.4, 0.5], [-0.12, -0.86, 0.44, 0.36]]) body.box(PATCH, w, 0.03, d, { x, y: 3.05, z, ry: x * 2 })
    for (const s of [-1, 1]) for (const z of [-0.75, -0.1, 0.6]) body.box(PATCH, 0.05, 0.5, 0.46, { x: s * 0.59, y: 2.2, z, rz: s * 0.09 })
    leg.box(STRAW, 0.27, 1.95, 0.3, { y: -1.95 }).box(DARK, 0.33, 0.2, 0.38, { y: -1.95 }).box(PATCH, 0.3, 0.34, 0.33, { y: -0.7 })
    // The neck stands up along +y here, and is leant forwards as it is drawn.
    head.taper(STRAW, 0.72, 3.1, 0.74, 0.42, 0.42, { y: -0.25 }).box(PATCH, 0.14, 2.9, 0.2, { y: -0.1, z: -0.3, rx: 0.045 })
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) head.box(PATCH, 0.24 - i * 0.015, 0.3, 0.05, { x: s * 0.13 * (i % 2 ? 1 : 0.6), y: 0.15 + i * 0.44, z: -0.36 + i * 0.026 }).box(PATCH, 0.05, 0.3, 0.3 - i * 0.02, { x: s * (0.34 - i * 0.022), y: 0.05 + i * 0.44 })
    head.box(STRAW, 0.54, 0.5, 0.8, { y: 2.72, z: 0.16, rx: -0.65 }).box(0xf7dfa4, 0.44, 0.38, 0.56, { y: 2.98, z: 0.62, rx: -0.65 }).box(DARK, 0.3, 0.05, 0.1, { y: 3.42, z: 0.86 })
    for (const s of [-1, 1]) head.cylinder(STRAW, 0.06, 0.4, { x: s * 0.16, y: 3.02, z: -0.2, rx: -0.65 }, 6).blob(DARK, 0.11, { x: s * 0.16, y: 3.36, z: -0.44 }).box(STRAW, 0.42, 0.08, 0.2, { x: s * 0.46, y: 2.98, z: -0.12, rz: s * 0.3 }).blob(DARK, 0.09, { x: s * 0.28, y: 3.12, z: 0.32 })
    return { body, leg, head, hips: [0.4, 1.95, -0.88, 0.88], neck: [2.75, 0.85] }
  },
}
const LEAN = 0.86 // how far forwards the giraffe holds its neck (rad), so that it shows from above
/** Where each animal's feet go on the bed, in the body's own frame, and how it is thrown about. */
const STAND: Record<AnimalKind, number> = { lion: -1.05, elephant: -0.95, giraffe: -1.7 }
const at = new Vector3()

export class AnimalModel {
  readonly root = new Group()
  private body = new Group()
  private head: Mesh
  private legs: Mesh[]
  private ears: Mesh[] = []
  private stride = 0
  constructor(kind: AnimalKind) {
    const p = ANIMAL[kind](), leg = p.leg.geometry(), [x, y, back, front] = p.hips
    this.head = solid(p.head); this.head.position.set(0, ...p.neck)
    this.legs = [[-x, back], [x, back], [-x, front], [x, front]].map(([x, z]) => { const m = new Mesh(leg, paint); m.castShadow = true; m.position.set(x, y, z); return m })
    if (p.ear && p.ears) { const g = p.ear.geometry(), [ex, ey, ez] = p.ears; this.ears = [-1, 1].map(s => { const m = new Mesh(g, paint); m.castShadow = true; m.position.set(s * ex, ey, ez); m.rotation.y = s < 0 ? Math.PI : 0; return m }); this.head.add(...this.ears) }
    this.body.add(solid(p.body), this.head, ...this.legs); this.root.add(this.body)
  }
  /** neck: how far a giraffe's neck has swung to the side (rad). */
  update(a: Animal, truck: Truck, neck: number, time: number, dt: number) {
    const aboard = a.state === 'aboard', length = aboard ? HOP : a.state === 'home' ? HOME : LAND, t = a.from ? Math.min(1, a.age / length) : 1, { root } = this
    if (aboard) truck.stand(root, STAND[a.kind])
    else { root.position.set(a.x, a.state === 'home' ? 0.12 : 0, a.z); root.rotation.set(0, a.yaw, 0) }
    if (t < 1) { // through the air: on, off or into its cage
      const bed = aboard ? 0 : 1.6
      at.set(a.from!.x, bed, a.from!.z).lerp(root.position, t)
      root.position.copy(at); root.position.y += Math.sin(Math.PI * t) * (aboard ? 2.4 : 4.5)
      if (a.state === 'loose') root.rotation.set(Math.sin(t * Math.PI) * 0.5, a.yaw + (1 - t) * 7, 0)
    }
    this.stride += dt * (a.speed * (a.kind === 'giraffe' ? 1.5 : 2.4))
    const pace = Math.min(1, a.speed / 3), flying = t < 1 ? 0.9 : 0
    this.legs.forEach((m, i) => { m.rotation.x = flying ? (i < 2 ? 1 : -1) * flying : Math.sin(this.stride + (i === 0 || i === 3 ? 0 : Math.PI)) * (0.25 + pace * 0.4) * Math.min(1, a.speed * 2) })
    this.body.position.y = Math.abs(Math.sin(this.stride)) * 0.14 * pace; this.body.rotation.x = a.running ? Math.sin(this.stride * 2) * 0.08 : 0
    const idle = Math.sin(time * 1.3 + a.x) * 0.1
    if (a.kind === 'giraffe') this.head.rotation.set(LEAN - Math.abs(neck) * 0.4 + idle * 0.3, 0, aboard ? -neck * 1.5 : idle, 'ZXY')
    else this.head.rotation.set(a.kind === 'elephant' ? idle * 0.5 : 0, aboard || a.running ? idle : Math.sin(time * 0.8 + a.z) * 0.35, 0)
    this.ears.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * (0.1 + Math.sin(time * 3.2) * 0.22) })
  }
}

const CAGE_TOP = 3 // how high the cage on the truck is (m): above the lion, below the giraffe's shoulders
export class Truck {
  readonly root = new Group()
  private body = new Group()
  private wheels: Object3D[] = []
  private beacons: Mesh
  private head: Mesh
  private tail: Mesh
  private spin = 0

  constructor() {
    const base = new Batch(), b = new Batch(), head = new Batch(), tail = new Batch(), lift = -0.92
    // Chassis: stays with the wheels while the body sways above it.
    base.box(DARK, 0.3, 0.16, 0.7, { y: 0.45, z: -3.8 }).box(DARK, 1.5, 0.3, 7, { y: 0.45 }).box(DARK, 2.7, 0.34, 0.3, { y: 0.4, z: 3.55 }).box(STEEL, 0.5, 0.45, 1.2, { x: 1.1, y: 0.35, z: 0.2 }).box(STEEL, 0.5, 0.45, 1.2, { x: -1.1, y: 0.35, z: 0.2 })
    // Bed: planks, side rails and a headboard.
    b.box(0x9b3029, 2.9, 0.22, 5.3, { y: 0.85, z: -1.1 })
    for (let i = 0; i < 9; i++) b.box(shade(0x9a7550, 0.9 + (i % 3) * 0.08), 0.29, 0.06, 5.1, { x: -1.24 + i * 0.31, y: 1.06, z: -1.1 })
    for (const s of [-1, 1]) {
      b.box(RED, 0.12, 0.5, 5.3, { x: s * 1.44, y: 1.05, z: -1.1 }).box(shade(RED, 0.72), 0.16, 0.08, 5.3, { x: s * 1.44, y: 1.55, z: -1.1 })
      for (let i = 0; i < 5; i++) b.box(shade(RED, 0.72), 0.17, 0.5, 0.14, { x: s * 1.45, y: 1.05, z: -3.6 + i * 1.25 })
    }
    b.box(RED, 2.9, 0.5, 0.12, { y: 1.05, z: -3.7 }).box(CREAM, 1.6, 0.26, 0.06, { y: 1.16, z: -3.78 })
    b.box(shade(RED, 0.8), 2.9, 1.5, 0.14, { y: 1.05, z: 1.5 })
    // The cage: bars all round, and open at the top for the giraffe.
    for (const s of [-1, 1]) {
      b.box(GOLD, 0.18, 0.14, 5.24, { x: s * 1.42, y: CAGE_TOP, z: -1.1 }).box(GOLD, 2.9, 0.14, 0.18, { y: CAGE_TOP, z: -1.1 + s * 2.55 })
      for (const z of [-3.65, 1.45]) b.cylinder(GOLD, 0.1, CAGE_TOP - 1.1, { x: s * 1.42, y: 1.1, z }, 8).blob(GOLD, 0.2, { x: s * 1.42, y: CAGE_TOP + 0.2, z })
      for (let i = 1; i < 10; i++) b.cylinder(STEEL, 0.05, CAGE_TOP - 1.5, { x: s * 1.42, y: 1.55, z: -3.65 + i * 0.51 }, 5)
      for (let i = 1; i < 6; i++) b.cylinder(STEEL, 0.05, CAGE_TOP - 1.5, { x: -1.42 + i * 0.473, y: 1.55, z: -1.1 + s * 2.55 }, 5)
    }
    // Cab: a fat, round-shouldered box with a big windscreen.
    b.taper(RED, 2.94, 1.15, 2.1, 2.94, 2.1, { y: 0.7, z: 2.68 }).taper(GLASS, 2.84, 0.78, 2.1, 2.5, 1.0, { y: 1.85, z: 2.58 })
    b.taper(0x7fa3b0, 2.3, 0.64, 2.14, 2.06, 1.16, { y: 1.93, z: 2.62 }) // sky in the windscreen
    b.taper(RED, 2.58, 0.24, 1.24, 2.4, 1.02, { y: 2.6, z: 2.42 }).box(CREAM, 0.5, 0.03, 0.96, { y: 2.83, z: 2.42 }).box(CREAM, 2.96, 0.16, 2.12, { y: 1.5, z: 2.68 })
    for (const s of [-1, 1]) {
      b.box(RED, 0.12, 0.85, 0.12, { x: s * 1.32, y: 1.84, z: 3.52, rx: -0.6 }).box(RED, 0.12, 0.85, 0.12, { x: s * 1.3, y: 1.84, z: 1.75 })
      b.box(DARK, 0.4, 0.07, 0.07, { x: s * 1.62, y: 2.1, z: 3.3 }).box(DARK, 0.1, 0.5, 0.34, { x: s * 1.78, y: 1.8, z: 3.3 })
      head.box(0xffffff, 0.5, 0.3, 0.1, { x: s * 1.02, y: 0.98, z: 3.72 })
      tail.box(0xffffff, 0.42, 0.18, 0.08, { x: s * 1.15, y: 0.88, z: -3.78 })
    }
    b.box(DARK, 1.3, 0.42, 0.08, { y: 0.88, z: 3.73 }).cylinder(STEEL, 0.13, 2.1, { x: -1.22, y: 1.1, z: 1.68 }, 8).cylinder(DARK, 0.16, 0.2, { x: -1.22, y: 3.2, z: 1.68 }, 8)
    b.box(DARK, 1.5, 0.08, 0.34, { y: 2.84, z: 2.08 })
    b.box(DARK, 2, RAISE, 6.6, { y: UNDER - RAISE, z: -0.2 }) // the frame, never taller than the bed's floor
    const lights = new Batch()
    for (const s of [-1, 1]) lights.cylinder(0xff9d2e, 0.17, 0.2, { x: s * 0.55, y: 2.92, z: 2.08 }, 8)
    this.beacons = lights.mesh(new MeshBasicMaterial({ vertexColors: true }), false)
    this.head = head.mesh(lamps.head.clone(), false); this.tail = tail.mesh(lamps.tail.clone(), false)
    this.body.add(solid(b), this.head, this.tail, this.beacons)
    const chassis = solid(base), g = wheel(WHEEL, 0.44, CREAM)
    this.wheels = [[-1, TUNING.rearAxle], [1, TUNING.rearAxle], [-1, TUNING.frontAxle], [1, TUNING.frontAxle]].map(([s, z]) => {
      const pivot = new Group(), m = new Mesh(g, paint)
      m.castShadow = true; pivot.add(m); pivot.position.set(s * TUNING.wheelX, 0, z); return pivot
    })
    chassis.position.y = lift; this.body.position.y = lift + RAISE
    this.root.add(chassis, this.body, ...this.wheels)
  }
  /** Stands something on the bed, `z` metres along it, leaning as the bed does. */
  stand(o: Object3D, z: number) {
    this.root.updateMatrixWorld()
    this.body.localToWorld(o.position.set(0, 1.12, z)); this.body.getWorldQuaternion(o.quaternion)
  }
  /** Headlamps on or off. */
  lights(on: boolean) { (this.head.material as MeshBasicMaterial).color.set(on ? 0xfff2cf : 0x8f8b80) }
  /**
   * The highest a wheel's middle can be drawn: just under the bed as it leans. A hard sway would carry the wheels up through
   * the planks, so past this they sink into the road instead, which can't be seen from above. See "wheels" in tests/sim.test.mjs.
   */
  private ceiling(x: number) {
    const a = this.body.rotation.z, low = x - Math.sign(a) * 0.25 // the edge of the tyre that the bed comes down on
    return this.body.position.y + UNDER * Math.cos(a) + (low + UNDER * Math.sin(a)) * Math.tan(a) - WHEEL - 0.02
  }
  update(v: Vehicle, alpha: number, dt: number, time: number) {
    const { position, rotation } = v.interpolated(alpha)
    this.root.position.copy(position); this.root.quaternion.copy(rotation)
    this.body.rotation.z = v.roll - v.lean
    this.spin += v.signedSpeed * dt / WHEEL
    this.wheels.forEach((w, i) => {
      w.position.y = Math.min(v.wheels[i].mount.y - v.wheels[i].length + 0.09, this.ceiling(w.position.x))
      w.rotation.set(0, i > 1 ? -v.steerAngle : 0, 0); w.children[0].rotation.x = this.spin
    })
    ;(this.tail.material as MeshBasicMaterial).color.set(v.reversing ? 0xffffff : v.braking ? 0xff4a3a : 0x7a1d1a)
    ;(this.beacons.material as MeshBasicMaterial).color.setScalar(v.cargo !== 'empty' || v.reversing ? 0.55 + 0.6 * Math.max(0, Math.sin(time * 9)) : 0.6)
  }
}

/** A clown from the waist up, or all of one: white face, red nose and two tufts of hair. */
export function clown(b: Batch, coat: number, hair: number, y: number, z = 0) {
  b.cylinder(coat, 0.62, 0.95, { y, z }, 10, 0.4).stripes([GOLD, 0xfff6e4], 12, 0.78, y + 0.9, 0.3, y + 1.02, { z })
  b.blob(0xfff3e6, 0.52, { y: y + 1.4, z }).blob(0xe8281c, 0.17, { y: y + 1.46, z: z + 0.52 }).cylinder(coat, 0.3, 0.1, { y: y + 1.82, z: z - 0.05 }, 10).cylinder(coat, 0.18, 0.34, { y: y + 1.86, z: z - 0.05 }, 10)
  for (const s of [-1, 1]) b.blob(hair, 0.32, { x: s * 0.5, y: y + 1.5, z: z - 0.08 }).blob(DARK, 0.07, { x: s * 0.18, y: y + 1.62, z: z + 0.44 })
}
type Build = (b: Batch, colour: number) => void
const BODIES: Record<Kind, Build> = {
  clown(b, c) { // far too small for its driver
    b.taper(c, 1.9, 0.75, 3.1, 1.7, 2.8, { y: 0.35 }).taper(shade(c, 1.12), 1.5, 0.16, 1, 1.3, 0.8, { y: 1.1, z: 1 }).box(DARK, 1.3, 0.05, 1.2, { y: 1.1, z: -0.3 })
    for (const [x, z, k] of [[-0.55, 1.05, 0xe4574c], [0.5, 0.75, 0x7f56b8], [0, 1.25, 0x3d9a5f], [-0.6, -1.15, 0x3f7fb8], [0.55, -1.2, 0xe4574c], [0, -1.3, 0x7f56b8]]) b.cylinder(k, 0.2, 0.03, { x, y: z > 0 ? 1.25 : 1.1, z }, 8)
    clown(b, 0x7f56b8, 0xf0731f, 1, -0.3)
    b.cylinder(GOLD, 0.07, 0.6, { x: 0.8, y: 1.2, z: 0.4, rx: 1.2 }, 6).cone(GOLD, 0.26, 0.4, { x: 0.8, y: 1.35, z: 1.2, rx: -1.7 }, 8).blob(0xe8281c, 0.2, { x: 0.8, y: 1.25, z: 0.3 })
  },
  popcorn(b, c) { // a van with a striped roof and a great tub of popcorn on it
    b.box(c, 2.3, 1.7, 4.9, { y: 0.45 }).taper(GLASS, 2.2, 0.6, 1.3, 2, 0.8, { y: 2.1, z: 1.6 }).box(CREAM, 2.34, 0.3, 4.92, { y: 1.1 })
    for (let i = 0; i < 7; i++) b.box(i % 2 ? CREAM : c, 0.34, 0.12, 3.3, { x: -1.02 + i * 0.34, y: 2.15, z: -0.75 })
    b.stripes([CREAM, 0xc4322f], 12, 0.62, 2.2, 0.85, 3.1, { z: -0.8 })
    for (let i = 0; i < 9; i++) b.blob(i % 3 ? 0xfff0bd : 0xffd873, 0.32, { x: Math.sin(i * 2.4) * 0.24 * Math.sqrt(i), y: 3.15 + (i < 3 ? 0.2 : 0), z: -0.8 + Math.cos(i * 2.4) * 0.24 * Math.sqrt(i) })
  },
  organ(b, c) { // a steam organ, all gold pipes
    b.box(DARK, 2.2, 0.35, 6.4, { y: 0.55 }).box(c, 2.4, 1.3, 1.8, { y: 0.6, z: 2.3 }).box(CREAM, 2.5, 0.16, 1.9, { y: 2.9, z: 2.3 }).box(shade(c, 0.8), 2.6, 0.1, 2, { y: 2.82, z: 2.3 }).box(DARK, 1.8, 0.9, 0.1, { y: 1.9, z: 1.5 })
    for (const x of [-1.1, 1.1]) for (const z of [1.5, 3.1]) b.cylinder(GOLD, 0.06, 1, { x, y: 1.9, z }, 6)
    b.box(c, 2.4, 1.1, 4.2, { y: 0.85, z: -1 }).box(GOLD, 2.5, 0.14, 4.3, { y: 1.9, z: -1 })
    for (let i = 0; i < 3; i++) for (let k = 0; k < 7; k++) b.cylinder(k % 2 ? GOLD : shade(GOLD, 0.85), 0.15, 0.7 + (3 - Math.abs(k - 3)) * 0.22, { x: -0.93 + k * 0.31, y: 2, z: -2.3 + i * 1.1 }, 8, 0.17)
  },
  hay(b, c) { // a tractor and its trailer
    b.box(c, 1.1, 0.9, 1.9, { y: 0.8, z: 2 }).box(shade(c, 0.8), 1.5, 0.12, 1.3, { y: 2.5, z: 0.7 }).box(DARK, 0.9, 0.5, 0.6, { y: 1.2, z: 0.6 }).cylinder(DARK, 0.09, 0.8, { x: 0.35, y: 1.7, z: 2.3 }, 6)
    for (const x of [-0.6, 0.6]) for (const z of [0.2, 1.2]) b.box(STEEL, 0.08, 1.5, 0.08, { x, y: 1.1, z })
    b.box(0x8a5f3c, 2.2, 0.25, 3, { y: 0.75, z: -1.4 })
    for (const x of [-0.55, 0.55]) for (const z of [-2.3, -1.4, -0.5]) b.box(shade(STRAW, 0.9 + (x + z) * 0.05), 1, 0.7, 0.82, { x, y: 1, z })
    b.box(STRAW, 1, 0.66, 0.84, { y: 1.7, z: -1.6, ry: 0.3 })
  },
}
/** The other vehicles: oversized, and they sway too. */
export class TrafficModel {
  readonly root = new Group()
  private body = new Group()
  private wheels: Mesh[] = []
  private brakes: Mesh
  private spin = 0
  constructor(m: Mover) {
    const { length, width, axle } = KINDS[m.kind], head = new Batch(), tail = new Batch(), r = m.kind === 'clown' ? 0.4 : 0.48, g = wheel(r, 0.34, STEEL)
    for (const s of [-1, 1]) { head.box(0xffffff, 0.42, 0.24, 0.08, { x: s * (width / 2 - 0.36), y: 0.72, z: length / 2 + 0.02 }); tail.box(0xffffff, 0.34, 0.2, 0.08, { x: s * (width / 2 - 0.3), y: 0.75, z: -length / 2 - 0.02 }) }
    const b = new Batch()
    BODIES[m.kind](b, m.colour)
    this.brakes = tail.mesh(lamps.tail.clone(), false)
    this.body.add(solid(b), head.mesh(lamps.head, false), this.brakes)
    for (const s of [-1, 1]) for (const z of [-axle, axle]) { const w = new Mesh(g, paint); w.position.set(s * (width / 2 - 0.2), r, z); w.castShadow = true; this.wheels.push(w); this.root.add(w) }
    this.root.add(this.body)
  }
  update(m: Mover, dt: number) {
    this.root.position.set(m.x, 0, m.z); this.root.rotation.y = m.yaw; this.body.rotation.z = -m.lean
    this.spin += m.v * dt / 0.48
    for (const w of this.wheels) w.rotation.x = this.spin
    ;(this.brakes.material as MeshBasicMaterial).color.set(m.v < 0.3 ? 0xff4a3a : 0x7a1d1a)
  }
}
