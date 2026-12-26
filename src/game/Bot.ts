import { centre, dirOf, DIRS, exits, lane, route, TILE, tileAt } from '../world/Lot'
import type { Point } from '../world/Lot'
import { angle } from './Animal'
import type { Shift } from './Shift'
import { beside, SHOTS } from './Shots'
import { apart, clamp } from './Vehicle'
import type { DriveInput } from './Vehicle'

const OFFSET = 1.5 // metres left of the middle of the road: any less and oncoming traffic stops for it, any more and it clips corners
const STOP = 22 // metres from a bay where it starts to aim for the middle of it

/** Drives a shift carefully. It proves every shift can be finished, sets the par times and drives behind the title screen. */
export class Bot {
  private line: Point[] = []
  private corners: Point[] = []
  private goal = ''
  private i = 0
  private slow = 0
  private back = 0
  private shift: Shift
  constructor(shift: Shift) { this.shift = shift }

  private plan() {
    const { vehicle: v, target, aboard, lot } = this.shift, facing = dirOf(v.yaw), to = tileAt(target.x, target.z), tall = aboard?.kind === 'giraffe' ? lot.bunting.filter(b => !b.down) : []
    // From the next tile if it is too late to turn in this one.
    let from = tileAt(v.position.x, v.position.z)
    const [x, z] = DIRS[facing]
    for (let d = 5 - v.speed * 0.9; d < 0 && exits(from).includes(facing); d += TILE) from = [from[0] + x, from[1] + z]
    const states = route(from, to, facing, tall) ?? route(from, to, exits(from)[0] ?? 0, tall) ?? []
    const line = lane(states, OFFSET), end = line.findIndex(p => Math.hypot(p.x - target.x, p.z - target.z) < 6)
    this.line = [...line.slice(0, end < 0 ? undefined : end), target]; this.i = 0
    this.corners = states.flatMap(([t, into], i) => (i < states.length - 1 ? states[i + 1][1] !== into : !exits(t).includes(into)) ? [centre(t)] : []) // or a wall
  }
  input(dt: number): DriveInput {
    const { vehicle: v, target, lot, aboard, shots } = this.shift, p = v.position, stop = target.kind === 'cage', goal = target.kind + tileAt(target.x, target.z), wobbly = aboard?.kind === 'giraffe', heavy = aboard?.kind === 'elephant'
    const from = (q: Point) => Math.hypot(q.x - p.x, q.z - p.z)
    if (goal !== this.goal || !this.line.length || from(this.line[this.i]) > 9) { this.goal = goal; this.plan() }
    if (!stop) this.line[this.line.length - 1] = target // it may be on the move
    while (this.i < this.line.length - 1 && from(this.line[this.i + 1]) <= from(this.line[this.i])) this.i++
    let k = this.i
    const look = 4.5 + v.speed * 0.25
    while (k < this.line.length - 1 && from(this.line[k]) < look) k++
    const aim = this.line[k] ?? target, yaw = v.yaw, error = from(aim) < 1.5 ? 0 : angle(Math.atan2(aim.x - p.x, aim.z - p.z) - yaw) // positive to the left
    let want = wobbly ? 9 : 12
    const grip = lot.surfaceAt(p.x, p.z).grip
    for (const c of this.corners) {
      const ahead = (c.x - p.x) * Math.sin(yaw) + (c.z - p.z) * Math.cos(yaw)
      if (ahead > -3 && from(c) < 40) want = Math.min(want, Math.sqrt(((wobbly ? 14 : 25) + (heavy ? 6 : 10) * Math.max(0, from(c) - 6)) * grip))
    }
    if (Math.abs(error) > 0.6) want = Math.min(want, 4.5)
    if (stop && from(target) < STOP) want = Math.min(want, from(target) < 2.2 || this.shift.busy ? 0 : Math.sqrt((heavy ? 5 : 8) * grip * Math.max(0.3, from(target) - 1.5)))
    // Creep up on an animal, so that it doesn't run.
    if (!stop && from(target) < 24) want = Math.min(want, 6)
    // About to be under the human cannonball: stop short of it.
    for (const s of shots.flying) {
      const left = SHOTS[s.kind].flight - s.age, ahead = (s.x - p.x) * Math.sin(yaw) + (s.z - p.z) * Math.cos(yaw)
      if (s.kind === 'cannon' && ahead > 0 && (from(s) < v.speed * left + 9 || beside(v, s, 4))) want = 0
    }
    // Anything in the way within braking distance?
    let blocked = false
    for (let j = this.i, d = 0; j < this.line.length - 1 && d < 6 + v.speed * 1.1; j++) {
      const q = this.line[j]; d = from(q)
      if (d > 3 && lot.movers.some(w => apart(q.x, q.z, q.x, q.z, w) < 1.7)) { want = Math.min(want, Math.sqrt(8 * grip * Math.max(0, d - 6))); blocked = d < 9; break }
    }
    // Stuck against something: back up for a moment with the wheels turned the other way.
    this.slow = v.speed < 0.4 && this.shift.running && !this.shift.busy && (blocked || want > 0.5) ? this.slow + dt : 0
    if (this.slow > (blocked ? 5 : 1)) { this.back = 1.8; this.slow = 0 }
    if ((this.back -= dt) > 0) return { steer: Math.sign(error), throttle: 0, brake: 1, handbrake: 0 }
    if (stop && Math.abs(error) > 1.1 && from(target) < 7 && from(target) > 2.2) this.back = 1.2 // too close to turn in to it
    const speed = v.signedSpeed
    return { steer: clamp(-error * 2.2, -1, 1), throttle: speed < want ? 1 : 0, brake: speed > want + 1 || !want && speed > 0.3 ? 1 : 0, handbrake: want ? 0 : 1 }
  }
}
