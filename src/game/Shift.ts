import { BAY, CAGES, centre, exits, headingOf, Lot, roomy, START, tileAt } from '../world/Lot'
import type { AnimalKind, Bill, Point, Thing } from '../world/Lot'
import { angle, Animal, ANIMALS, far, Neck, tangled } from './Animal'
import { Shots } from './Shots'
import type { Shot } from './Shots'
import { Traffic } from './Traffic'
import { Vehicle } from './Vehicle'
import type { DriveInput } from './Vehicle'

export type ShiftId = 'rehearsal' | 'matinee' | 'parade' | 'night' | 'snow'
/** every: seconds between custard pies and between shots from the cannon. */
export interface ShiftDef { id: ShiftId; name: string; animals: AnimalKind[]; traffic: number; every: { pie: number; cannon: number }; seed: number; par: number }
/** par: the bot's time (s), checked by tests/sim.test.mjs. Beat it for the second star. */
export const SHIFTS: ShiftDef[] = [
  { id: 'rehearsal', name: 'Rehearsal', animals: ['lion', 'elephant'], traffic: 2, every: { pie: 9, cannon: 13 }, seed: 1, par: 95 },
  { id: 'matinee', name: 'Matinee', animals: ['giraffe', 'lion', 'elephant'], traffic: 3, every: { pie: 8, cannon: 11 }, seed: 2, par: 145 },
  { id: 'parade', name: 'Big Parade', animals: ['elephant', 'giraffe', 'lion', 'giraffe'], traffic: 4, every: { pie: 7, cannon: 10 }, seed: 3, par: 195 },
  { id: 'night', name: 'Night Show', animals: ['lion', 'giraffe', 'elephant', 'lion', 'giraffe'], traffic: 5, every: { pie: 6, cannon: 9 }, seed: 4, par: 285 },
  { id: 'snow', name: 'Snow Show', animals: ['giraffe', 'elephant', 'lion', 'giraffe', 'elephant', 'lion'], traffic: 6, every: { pie: 6, cannon: 8 }, seed: 5, par: 330 },
]
const BLAST = 5 // how hard the human cannonball hits (m/s): only an elephant stays put
const GRACE = 1 // seconds before anything else can be lost
const FAR_APART = 60 // metres from a cage to the animal that belongs in it
export const starsFor = (def: ShiftDef, time: number, lost: number) => [true, time <= def.par, lost === 0]

/** What you pay for hitting, how much (£), and why. */
export const BILLS: Record<Bill, { cost: number; why: string }> = {
  cone: { cost: 5, why: 'That was a cone' },
  tub: { cost: 20, why: 'That was the elephant\'s tub' },
  bunting: { cost: 50, why: 'That was the bunting' },
  cart: { cost: 150, why: 'That was the popcorn' },
  light: { cost: 250, why: 'That was a lamppost' },
}
export interface ShiftEvent {
  type: 'next' | 'bolt' | 'aboard' | 'knock' | 'caged' | 'bill' | 'bump' | 'honk' | 'pie' | 'cannon' | 'splat' | 'miss' | 'blast' | 'thud' | 'done'
  at: Point; power?: number; animal?: Animal; bill?: Bill; shot?: Shot; why?: 'wobble' | 'blast' | 'hit'
}

const random = (seed: number) => () => { // mulberry32
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
}
/** Where an animal could be hiding: among the clowns on the left, or near the cannon on the right. */
const PLACES = roomy.map(centre).filter(p => Math.abs(p.x - 125) > 40)
/** Where each runaway hides: always the same for a shift, by turns to the left and to the right, and a proper drive from its cage. */
export function hidingPlaces({ animals, seed }: Pick<ShiftDef, 'animals' | 'seed'>): Point[] {
  const next = random(seed), used: Point[] = []
  return animals.map((kind, i) => {
    const left = (i + seed) % 2 === 1, choice = PLACES.filter(p => p.x < 125 === left && far(p, CAGES[kind].bay) >= FAR_APART && used.every(q => far(p, q) > 25))
    const p = choice[Math.floor(next() * choice.length)]
    used.push(p); return p
  })
}

/** One shift: the whole game without any drawing. */
export class Shift {
  readonly def: ShiftDef
  readonly lot: Lot
  readonly vehicle = new Vehicle()
  readonly traffic: Traffic
  readonly shots: Shots
  events: ShiftEvent[] = []
  time = 0
  running = false
  done = false
  /** Standing at a cage while its animal gets off: the truck can't be driven. */
  busy = false
  /** Every runaway so far. The last is the one to find, or to take home. */
  readonly animals: Animal[] = []
  /** The neck of the giraffe on board. */
  neck = new Neck()
  /** Animals thrown off. */
  lost = 0
  /** Custard pies in the windscreen. */
  pies = 0
  /** How many of each thing you have hit and have to pay for. */
  readonly hits: Record<Bill, number> = { cone: 0, tub: 0, bunting: 0, cart: 0, light: 0 }
  private readonly places: Point[]
  private readonly random: () => number
  private grace = 0
  private wait = 0
  private toppled = 0

  constructor(def: ShiftDef) {
    this.def = def
    this.lot = new Lot(def.id === 'snow')
    this.traffic = new Traffic(def.traffic)
    this.shots = new Shots(def.every)
    this.places = hidingPlaces(def); this.random = random(def.seed * 31 + 7)
    this.vehicle.reset(START.x, START.z, START.yaw)
    this.next()
  }
  /** The animal to find, or to take home. */
  get animal() { return this.animals[this.animals.length - 1] }
  get aboard() { return this.animal.state === 'aboard' ? this.animal : undefined }
  /** How many are back in their cages. */
  get home() { return this.animals.filter(a => a.state === 'home').length }
  /** Everything you have to pay (£). */
  get owed() { return (Object.keys(BILLS) as Bill[]).reduce((sum, b) => sum + this.hits[b] * BILLS[b].cost, 0) }
  /** Where the arrow points: the animal, then its cage. */
  get target(): Point & { kind: 'animal' | 'cage' } {
    const { animal: a, aboard } = this
    return aboard || a.state === 'home' ? { ...CAGES[a.kind].bay, kind: 'cage' } : { x: a.x, z: a.z, kind: 'animal' }
  }
  private emit(type: ShiftEvent['type'], more: Partial<ShiftEvent> = {}) { this.events.push({ type, at: { x: this.vehicle.position.x, z: this.vehicle.position.z }, ...more }) }
  /** Lets the next animal out. */
  private next() { const i = this.animals.length; this.animals.push(new Animal(this.def.animals[i], this.places[i], this.random)) }

  step(dt: number, input: DriveInput) {
    const v = this.vehicle, { lot, traffic } = this
    if (this.busy || this.done) input = { steer: 0, throttle: 0, brake: 0, handbrake: 1 }
    else if (input.throttle || input.brake) this.running = true
    if (this.running && !this.done) this.time += dt
    lot.movers = traffic.movers.map(m => m.wall)
    v.step(dt, input, lot)
    traffic.step(dt, v, this.animal.state === 'loose' ? [this.animal.wall] : [])
    for (const m of traffic.honks) this.emit('honk', { at: { x: m.x, z: m.z } })
    this.toppled = v.up.y < 0.4 ? this.toppled + dt : 0
    if (this.toppled > 1.5 || !Number.isFinite(v.position.x)) this.recover()
    this.grace -= dt
    for (const a of this.animals) if (a.step(dt, v) && !this.done) this.emit('bolt', { animal: a })
    if (this.done) return

    const { wall, bump, post } = v.events, felled = v.events.felled as Thing[]
    for (const p of felled) this.charge(p.kind, p)
    if (wall > 1) {
      this.emit('bump', { power: wall })
      for (const m of traffic.movers) if (far(m, v.position) < 8) m.leanSpeed += wall * 0.12
    } else if (post > 1 && !felled.length) this.emit('bump', { power: post })
    else if (bump > 0.8) this.emit('bump', { power: bump * 0.5 })
    this.knock(Math.max(wall, ...felled.filter(p => !p.soft).map(() => post)), 'hit')

    this.dodge(dt)
    if (this.animal.meets(v)) { this.animal.board(); this.neck = new Neck(); v.carry(this.animal.kind); this.emit('aboard', { animal: this.animal }) }
    if (this.aboard?.kind === 'giraffe') this.balance(dt)
    this.deliver(dt)
  }
  /** Pies only get in the way. The human cannonball stops the truck and throws off whatever is on it. */
  private dodge(dt: number) {
    const v = this.vehicle, { fired, landed } = this.shots.step(dt, v, this.busy || !this.running)
    for (const shot of fired) this.emit(shot.kind, { shot, at: shot.from })
    for (const { shot, hit } of landed) {
      if (shot.kind === 'pie') { if (hit) this.pies++; this.emit(hit ? 'splat' : 'miss', { shot, at: shot }); continue }
      this.emit(hit ? 'blast' : 'thud', { shot, at: shot })
      if (hit) { v.velocity.multiplyScalar(0.35); this.knock(BLAST, 'blast') }
    }
  }
  /** The giraffe sticks out of the top: it sways, tangles with the bunting, and falls off if it sways too far. */
  private balance(dt: number) {
    const v = this.vehicle
    this.neck.step(dt, v.lean)
    for (const b of tangled(this.lot, v)) { b.down = true; this.charge('bunting', b) }
    if (this.neck.wobble === 1) this.knock(Infinity, 'wobble')
  }
  /** Stopped at its cage: it gets off, and the next one is found to be missing. */
  private deliver(dt: number) {
    const v = this.vehicle, a = this.aboard
    if (!this.busy) {
      this.wait = a && far(v.position, CAGES[a.kind].bay) < BAY && v.speed < 1.5 ? this.wait + dt : 0
      if (this.wait < 0.35) return
      a!.cage(v.position, this.animals.filter(b => b.kind === a!.kind).length - 1)
      v.carry('empty'); this.busy = true; this.wait = 1.2
      this.emit('caged', { animal: a })
    } else if ((this.wait -= dt) < 0) {
      this.busy = false; this.wait = 0
      this.done = this.home === this.def.animals.length
      if (!this.done) this.next()
      this.emit(this.done ? 'done' : 'next')
    }
  }
  private charge(bill: Bill, { x, z }: Point) { this.hits[bill]++; this.emit('bill', { bill, at: { x, z } }) }
  /** Throws the animal off on to a clear spot near by, if it was hit hard enough to let go. */
  private knock(power: number, why: ShiftEvent['why']) {
    const a = this.aboard
    if (!a || this.grace > 0 || this.busy || power <= ANIMALS[a.kind].hold) return
    const { x, z } = this.vehicle.position
    a.fall({ x, z }, this.lot.clearNear(x, z, 8)); this.vehicle.carry('empty')
    this.grace = GRACE; this.lost++
    this.emit('knock', { animal: a, why })
  }
  /** Puts the truck back in the middle of the nearest clear spot, facing a way it can go. */
  recover() {
    const v = this.vehicle, x = Number.isFinite(v.position.x) ? v.position.x : START.x, z = Number.isFinite(v.position.z) ? v.position.z : START.z, yaw = v.yaw || 0
    const p = this.lot.clearNear(x, z), ways = exits(tileAt(p.x, p.z)).map(headingOf), turn = (a: number) => Math.abs(angle(a - yaw))
    v.reset(p.x, p.z, ways.reduce((a, b) => turn(b) < turn(a) ? b : a, ways[0] ?? START.yaw))
    this.neck = new Neck(); this.toppled = 0
  }
}
