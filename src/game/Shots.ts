import { CANNON, CLOWNS, exits, tileAt } from '../world/Lot'
import type { Point } from '../world/Lot'
import { TUNING } from './Vehicle'
import type { Vehicle } from './Vehicle'

export type ShotKind = 'pie' | 'cannon'
/** flight: seconds in the air. hits: how near the side of the truck it has to land (m). reach: how far it carries (m). */
export const SHOTS: Record<ShotKind, { flight: number; hits: number; reach: number; from: Point[] }> = {
  pie: { flight: 1.3, hits: 0.9, reach: 36, from: CLOWNS },
  cannon: { flight: 2.2, hits: 1.8, reach: 62, from: [CANNON] },
}
const ROLLING = 5 // any slower and the shot comes down too close to brake for (m/s)
/** Something in the air: where it left from and where it will come down. */
export interface Shot extends Point { kind: ShotKind; from: Point; age: number; id: number }

/** Is a spot within `d` metres of the side of the truck? */
export function beside(v: Vehicle, p: Point, d: number) {
  const f = v.forward, dx = p.x - v.position.x, dz = p.z - v.position.z
  return Math.hypot(Math.max(0, Math.abs(dx * f.x + dz * f.z) - TUNING.halfLength), Math.max(0, Math.abs(dx * f.z - dz * f.x) - TUNING.halfWidth)) < d
}

/** Clowns to the left, cannon to the right. Both aim at where the truck is about to be, so slowing down or turning makes them miss. */
export class Shots {
  flying: Shot[] = []
  private wait: Record<ShotKind, number>
  private every: Record<ShotKind, number>
  private ids = 0
  constructor(every: Record<ShotKind, number>) { this.every = every; this.wait = { pie: every.pie / 2, cannon: every.cannon / 2 } }
  /** Returns what has just been fired, and what has just landed and whether it hit. */
  step(dt: number, v: Vehicle, hold: boolean) {
    const fired: Shot[] = [], landed: { shot: Shot; hit: boolean }[] = []
    for (const kind of ['pie', 'cannon'] as const) {
      const { flight, reach, from } = SHOTS[kind]
      this.wait[kind] -= dt
      if (this.wait[kind] > 0 || hold || v.speed < ROLLING) continue
      const off = (p: Point) => Math.hypot(p.x - v.position.x, p.z - v.position.z), thrower = from.reduce((a, b) => off(b) < off(a) ? b : a)
      const to = { x: v.position.x + v.velocity.x * flight, z: v.position.z + v.velocity.z * flight }
      if (off(thrower) > reach || !exits(tileAt(to.x, to.z)).length) continue
      const shot: Shot = { ...to, kind, from: thrower, age: 0, id: ++this.ids }
      this.wait[kind] = this.every[kind]; this.flying.push(shot); fired.push(shot)
    }
    this.flying = this.flying.filter(s => {
      if ((s.age += dt) < SHOTS[s.kind].flight) return true
      landed.push({ shot: s, hit: beside(v, s, SHOTS[s.kind].hits) }); return false
    })
    return { fired, landed }
  }
}
