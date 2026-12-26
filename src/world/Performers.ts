import { Group, Mesh, MeshBasicMaterial } from 'three'
import { SHOTS } from '../game/Shots'
import type { Shot } from '../game/Shots'
import { clown, DARK, solid } from '../models'
import { CANNON, CLOWNS, REACH } from './Lot'
import type { Lot, Point } from './Lot'
import { Batch, shade } from './Shapes'

const RED = 0xe8281c, WHITE = 0xfff6e4, GOLD = 0xffbe3d, BLUE = 0x2f62b8, CREAM = 0xfff3d6
const FLAGS = [0xe4574c, GOLD, 0x3f7fb8, 0x3d9a5f, 0x7f56b8]
const paint = () => new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })
const pie = () => {
  const b = new Batch().stripes([0xd39a4c], 14, 0.55, 0, 0.8, 0.3).cylinder(CREAM, 0.74, 0.12, { y: 0.24 }, 14)
  for (let i = 0; i < 6; i++) b.blob(0xffffff, 0.27, { x: Math.cos(i) * 0.42, y: 0.42, z: Math.sin(i) * 0.42 })
  return b.blob(0xffffff, 0.4, { y: 0.5 }).blob(RED, 0.17, { y: 0.92 })
}
/** The Great Splatto: a star-spangled suit, a crash helmet, and arms out in front. Lies along +z. */
const splatto = () => {
  const b = new Batch().cylinder(BLUE, 0.55, 1.7, { z: -0.6, rx: Math.PI / 2 }, 10, 0.66).cylinder(GOLD, 0.67, 0.2, { z: 0.1, rx: Math.PI / 2 }, 10).blob(RED, 0.62, { z: 1.4 }, 2).blob(0xf0c9a4, 0.4, { y: -0.18, z: 1.7 }).box(WHITE, 0.2, 0.08, 1.1, { y: 0.56, z: 1.3 })
  for (const s of [-1, 1]) b.box(BLUE, 0.28, 0.28, 1.5, { x: s * 0.62, z: 1.7, ry: s * 0.12 }).blob(WHITE, 0.24, { x: s * 0.74, y: 0.14, z: 2.5 }).box(BLUE, 0.34, 0.34, 1.4, { x: s * 0.32, z: -1.2, ry: -s * 0.12 }).box(RED, 0.4, 0.42, 0.5, { x: s * 0.4, z: -2 })
  return b.taper(RED, 1.8, 0.06, 2, 1, 1.6, { y: 0.62, z: -1, rx: 0.12 }) // a cape
}
/** Where something is about to land. */
const target = (kind: Shot['kind']) => {
  const b = new Batch()
  if (kind === 'pie') return b.disc(DARK, 1.15, 0, 0, 0, 18).disc(CREAM, 0.95, 0, 0, 0.004, 18).disc(0xf0b75a, 0.6, 0, 0, 0.008, 18)
  ;[2.9, 2.6, 1.95, 1.3, 0.65].forEach((r, i) => b.disc([DARK, RED, WHITE, RED, WHITE][i], r, 0, 0, i * 0.004, 26))
  return b
}

/** Clowns to the left, cannon to the right, and whatever they have just fired. */
export class Performers {
  readonly root = new Group()
  private clowns: { root: Group; arm: Mesh; throwing: number }[]
  private cannon = new Group()
  private barrel: Mesh
  private kick = 0
  private aim = 0
  private flying = new Map<number, { body: Mesh; mark: Mesh }>()
  private shapes = { pie: pie().geometry(), cannon: splatto().geometry() }
  private marks = { pie: target('pie').geometry(), cannon: target('cannon').geometry() }
  private skin = solid(new Batch()).material as MeshBasicMaterial
  private splats: { mesh: Mesh; age: number }[] = []
  private next = 0
  constructor() {
    const hair = [0xf0731f, 0x3d9a5f, 0xe8281c, 0x3f7fb8]
    this.clowns = CLOWNS.map((p, i) => {
      const b = new Batch(), root = new Group(), arm = solid(new Batch().box(FLAGS[i], 0.24, 0.24, 1, { z: 0.1 }).blob(WHITE, 0.22, { y: 0.12, z: 1.15 }).add(this.shapes.pie, CREAM, { y: 0.3, z: 1.2, sx: 0.75, sy: 0.75, sz: 0.75 }))
      for (const s of [-1, 1]) b.box(DARK, 0.34, 0.18, 0.95, { x: s * 0.36, z: 0.3 }).box(shade(FLAGS[i], 0.8), 0.4, 0.5, 0.42, { x: s * 0.3, y: 0.1 })
      clown(b, FLAGS[i], hair[i], 0.5)
      arm.position.set(0.55, 1.25, 0.1); root.add(solid(b), arm); root.position.set(p.x, 1.15, p.z)
      return { root, arm, throwing: 0 }
    })
    const base = new Batch().cylinder(0x8a5f3c, 2.7, 0.5, {}, 20).stripes([RED, WHITE], 20, 3, 0, 2.7, 0.5)
    for (const s of [-1, 1]) base.cylinder(DARK, 1.35, 0.35, { x: s * 1.5 - 0.17, y: 1.3, rz: -Math.PI / 2 }, 16).cylinder(GOLD, 0.85, 0.4, { x: s * 1.5 - 0.2, y: 1.3, rz: -Math.PI / 2 }, 8)
    const tube = new Batch().cylinder(BLUE, 1.15, 4.6, { z: -1.4, rx: Math.PI / 2 }, 16, 0.95).cylinder(GOLD, 1.2, 0.35, { z: 3, rx: Math.PI / 2 }, 16).cylinder(DARK, 0.8, 0.05, { z: 3.32, rx: Math.PI / 2 }, 16).blob(BLUE, 1.15, { z: -1.4 }, 2)
    for (const z of [-0.7, 0.9]) tube.cylinder(RED, 1.17, 0.4, { z, rx: Math.PI / 2 }, 16)
    for (let i = 0; i < 3; i++) tube.cylinder(WHITE, 0.28, 0.06, { y: 1.08 - i * 0.02, z: -0.05 + i * 0.95 - 0.8 }, 5)
    this.barrel = solid(tube); this.barrel.position.y = 1.9; this.barrel.rotation.x = -0.6
    this.cannon.add(solid(base), this.barrel); this.cannon.position.set(CANNON.x, 0, CANNON.z)
    this.root.add(this.cannon, ...this.clowns.map(c => c.root))
  }
  /** One of them has just let go. */
  fire(shot: Shot) {
    if (shot.kind === 'cannon') { this.kick = 1; this.aim = Math.atan2(shot.x - shot.from.x, shot.z - shot.from.z) } else this.clowns[CLOWNS.indexOf(shot.from)].throwing = 1
  }
  /** A pie on the ground, where it stays for a while. */
  splat({ x, z }: Point) {
    let s = this.splats[this.next]
    if (!s) {
      const n = 18, b = new Batch().poly(CREAM, Array.from({ length: n }, (_, i): [number, number] => { const a = i / n * Math.PI * 2, r = i % 2 ? 1.5 + Math.sin(i * 5) * 0.35 : 0.85; return [Math.cos(a) * r, Math.sin(a) * r] })).disc(0xf0b75a, 0.4, 0.3, -0.2, 0.004)
      s = this.splats[this.next] = { mesh: new Mesh(b.geometry(), paint()), age: 0 }; this.root.add(s.mesh)
    }
    s.age = 0; s.mesh.position.set(x, 0.11, z); s.mesh.rotation.y = x; this.next = (this.next + 1) % 8
  }
  update(shots: Shot[], truck: Point, time: number, dt: number) {
    this.clowns.forEach((c, i) => {
      const p = CLOWNS[i]
      c.throwing = Math.max(0, c.throwing - dt * 2)
      c.root.rotation.y = Math.atan2(truck.x - p.x, truck.z - p.z); c.root.position.y = 1.15 + Math.abs(Math.sin(time * 5 + i)) * 0.14; c.root.rotation.z = Math.sin(time * 5 + i) * 0.07
      c.arm.rotation.x = c.throwing ? -2.2 + c.throwing * 2.6 : -0.9
    })
    this.kick = Math.max(0, this.kick - dt * 1.6)
    if (!this.kick) this.aim = Math.atan2(truck.x - CANNON.x, truck.z - CANNON.z)
    const turn = this.aim - this.cannon.rotation.y
    this.cannon.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * (this.kick ? 20 : 2.5))
    this.barrel.position.z = -this.kick * 0.9
    for (const [id, f] of this.flying) if (!shots.some(s => s.id === id)) { f.body.removeFromParent(); f.mark.removeFromParent(); this.flying.delete(id) }
    for (const s of shots) {
      let f = this.flying.get(s.id)
      if (!f) { this.flying.set(s.id, f = { body: new Mesh(this.shapes[s.kind], this.skin), mark: new Mesh(this.marks[s.kind], paint()) }); f.body.castShadow = true; this.root.add(f.body, f.mark) }
      const t = Math.min(1, s.age / SHOTS[s.kind].flight), high = s.kind === 'pie' ? 5 : 13
      f.body.position.set(s.from.x + (s.x - s.from.x) * t, 2.2 * (1 - t) + 4 * high * t * (1 - t) + 0.4, s.from.z + (s.z - s.from.z) * t)
      f.body.rotation.set(s.kind === 'pie' ? t * 5 : -1 + t * 2, Math.atan2(s.x - s.from.x, s.z - s.from.z), 0, 'YXZ')
      f.mark.position.set(s.x, 0.13, s.z); f.mark.scale.setScalar(s.kind === 'pie' ? 0.5 + t * 0.6 : 1.12 - 0.12 * Math.cos(time * 14)); (f.mark.material as MeshBasicMaterial).opacity = Math.min(0.9, t * 5)
    }
    for (const s of this.splats) if (s) { s.age += dt; s.mesh.scale.setScalar(Math.min(1, s.age * 8)); (s.mesh.material as MeshBasicMaterial).opacity = Math.max(0, Math.min(1, 4 - s.age / 2)) }
  }
  clear() { for (const s of this.splats) if (s) s.age = 99 }
}

/** Strings of flags over the road, which come down when a giraffe goes through them. */
export class Flags {
  readonly root = new Group()
  private strings: Mesh[]
  private fall: number[]
  private lot: Lot
  constructor(lot: Lot) {
    this.lot = lot; this.fall = lot.bunting.map(() => 0)
    const posts = new Batch()
    this.strings = lot.bunting.map(({ x, z, along }) => {
      const b = new Batch(), n = 13, ry = along === 'x' ? 0 : Math.PI / 2
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n * 2 - 1, y = 3.7 + u * u * 0.8
        b.poly(FLAGS[i % 5], [[-0.34, 0], [0.34, 0], [0, 1]], { x: u * REACH, y, rx: 0.7 }).poly(shade(FLAGS[i % 5], 0.7), [[-0.34, 0], [0, 1], [0.34, 0]], { x: u * REACH, y: y - 0.02, rx: 0.7 }).box(WHITE, REACH * 2 / n + 0.05, 0.06, 0.06, { x: u * REACH, y, rz: u * 0.33 })
      }
      const m = solid(b); m.position.set(x, 0, z); m.rotation.y = ry; m.receiveShadow = false
      for (const s of [-REACH, REACH]) { const p = { x: along === 'x' ? x + s : x, z: along === 'x' ? z : z + s }; for (let i = 0; i < 6; i++) posts.cylinder(i % 2 ? WHITE : RED, 0.14, 0.76, { ...p, y: i * 0.76 }, 8); posts.blob(GOLD, 0.26, { ...p, y: 4.7 }) }
      return m
    })
    this.root.add(solid(posts), ...this.strings)
  }
  update(dt: number) {
    this.lot.bunting.forEach((b, i) => {
      if (!b.down || this.fall[i] === 1) return
      const t = this.fall[i] = Math.min(1, this.fall[i] + dt * 2.2), m = this.strings[i]
      m.position.y = 0.12 * t; m.scale.set(1 - t * 0.12, 1 - t * 0.98, 1 + t * 0.5); m.rotation.y += dt * 0.3
    })
  }
}
