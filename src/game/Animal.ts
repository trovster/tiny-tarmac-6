import { CAGES, centre, DIRS, exits, roomy, tileAt } from '../world/Lot'
import type { AnimalKind, Bunting, Lot, Point, Tile } from '../world/Lot'
import { clamp, TUNING } from './Vehicle'
import type { Vehicle } from './Vehicle'

/**
 * hold: a hit harder than this (m/s) throws it off the truck. bolts: how many times it runs away before it tires.
 * walk and run: its speeds (m/s). rest: seconds it stands about between strolls. size: half its width on the road (m).
 */
export const ANIMALS: Record<AnimalKind, { name: string; hold: number; bolts: number; walk: number; run: number; rest: number; size: number }> = {
  lion: { name: 'lion', hold: 3, bolts: 2, walk: 1.8, run: 9.5, rest: 2.5, size: 0.8 },
  elephant: { name: 'elephant', hold: 7, bolts: 0, walk: 1.3, run: 1.3, rest: 0, size: 1.4 },
  giraffe: { name: 'giraffe', hold: 4, bolts: 1, walk: 1.6, run: 7, rest: 4, size: 0.9 },
}
export const LAND = 0.9 // seconds an animal that is thrown off spends in the air
export const HOP = 0.55 // seconds it takes to jump aboard
export const HOME = 1.1 // and into its cage
const SCARE = 19, HASTY = 6.5 // a truck this near (m) and faster than this (m/s) makes it run
const NEAR = 5.5, GENTLE = 4 // it climbs aboard a truck this near (m) and slower than this (m/s)
const FLEE = 5 // tiles it runs before it stops to look back

export const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
const known = new Set(roomy.map(t => t.join()))
/** Ways an animal can go: only where there is room for the truck to follow, and not into the cages' yard. */
const ways = (t: Tile) => exits(t).map((d): Tile => [t[0] + DIRS[d][0], t[1] + DIRS[d][1]]).filter(n => known.has(n.join()) && Object.values(CAGES).every(c => far(c.bay, centre(n)) > 11))

/** One runaway: about the circus, on the truck, or back in its cage. */
export class Animal implements Point {
  x: number
  z: number
  yaw = 0
  readonly kind: AnimalKind
  state: 'loose' | 'aboard' | 'home' = 'loose'
  /** Seconds since `state` changed, and where it was then. `from` is only set if it has to get from there to here through the air. */
  age = 0
  from?: Point
  speed = 0
  running = false
  bolts: number
  private path: Point[] = []
  private rest = 1
  private random: () => number
  constructor(kind: AnimalKind, at: Point, random: () => number) {
    this.kind = kind; this.x = at.x; this.z = at.z; this.random = random; this.bolts = ANIMALS[kind].bolts; this.yaw = random() * 6
  }
  get wall() { return { x0: this.x, z0: this.z, x1: this.x, z1: this.z, r: ANIMALS[this.kind].size } }
  private to(state: Animal['state'], from?: Point) { this.state = state; this.from = from && { x: from.x, z: from.z }; this.age = 0; this.path = []; this.speed = 0; this.running = false }
  board() { this.to('aboard', this) }
  /** Off the truck and on to a clear spot near by, too dizzy to run away again. */
  fall(from: Point, spot: Point) { this.to('loose', from); this.x = spot.x; this.z = spot.z; this.bolts = 0; this.rest = 5 }
  /** Into its cage, where another of its kind may be already. */
  cage(from: Point, place: number) { this.to('home', from); const p = CAGES[this.kind].pens[place % 2]; this.x = p.x; this.z = p.z; this.yaw = p.yaw }

  /** Is the truck touching it, or close by and slow enough to climb on to? */
  meets(v: Vehicle) {
    if (this.state !== 'loose' || this.from && this.age < LAND) return false
    const f = v.forward, dx = this.x - v.position.x, dz = this.z - v.position.z
    return Math.hypot(dx, dz) < NEAR && v.speed < GENTLE || Math.abs(dx * f.x + dz * f.z) < TUNING.halfLength + 0.9 && Math.abs(dx * f.z - dz * f.x) < TUNING.halfWidth + 0.9
  }
  /** Picks tiles to walk through: a stroll goes anywhere, and a run goes away from the truck. */
  private plan(steps: number, away?: Point) {
    let at = tileAt(this.x, this.z), last = at
    this.path = []
    for (let i = 0; i < steps; i++) {
      const next = ways(at).filter(n => n.join() !== last.join() || steps === 1)
      if (!next.length) break
      const score = new Map(next.map(n => [n, this.random() * (away ? 8 : 1) + (away ? far(centre(n), away) : 0)]))
      last = at; at = next.reduce((a, b) => score.get(b)! > score.get(a)! ? b : a)
      this.path.push(centre(at))
    }
  }
  /** Returns true if it has just taken fright. */
  step(dt: number, v: Vehicle) {
    this.age += dt
    if (this.state !== 'loose' || this.from && this.age < LAND) return false
    const { walk, run, rest } = ANIMALS[this.kind], scared = this.bolts > 0 && !this.running && v.speed > HASTY && far(this, v.position) < SCARE
    if (scared) { this.bolts--; this.plan(FLEE, v.position); this.running = this.path.length > 0 }
    else if (!this.path.length && (this.rest -= dt) < 0) { this.plan(rest ? 1 : 4); this.rest = rest * (0.6 + this.random()) + 0.2 }
    const goal = this.path[0]
    if (!goal) { this.speed = Math.max(0, this.speed - 12 * dt); this.running = false; return scared }
    const turn = angle(Math.atan2(goal.x - this.x, goal.z - this.z) - this.yaw)
    this.yaw += clamp(turn, -1, 1) * Math.min(1, dt * (this.running ? 11 : 4))
    this.speed += clamp((this.running ? run : walk) - this.speed, -10 * dt, 14 * dt)
    const d = far(this, goal), go = Math.min(d, this.speed * dt)
    this.x += (goal.x - this.x) / (d || 1) * go; this.z += (goal.z - this.z) / (d || 1) * go
    if (d < 0.4) this.path.shift()
    return scared
  }
}

/** The giraffe's neck: a tall, springy thing that lags behind the truck's lean and swings further each time it is caught out. */
export const FALLS = 0.62 // the angle (rad) at which it topples off
export class Neck {
  angle = 0
  rate = 0
  /** 0 is upright and 1 is over the side. */
  get wobble() { return Math.min(1, Math.abs(this.angle) / FALLS) }
  step(dt: number, lean: number) { this.rate += ((lean * 1.12 - this.angle) * 17 - this.rate * 1.5) * dt; this.angle += this.rate * dt }
}
/** The strings of bunting a giraffe on the back of the truck is going through. */
export const tangled = (lot: Lot, v: Vehicle): Bunting[] => lot.bunting.filter(b => {
  const across = b.along === 'x' ? v.position.z - b.z : v.position.x - b.x, aside = b.along === 'x' ? v.position.x - b.x : v.position.z - b.z
  return !b.down && Math.abs(across) < 0.8 && Math.abs(aside) < 4.7
})
