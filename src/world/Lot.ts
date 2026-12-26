import { apart } from '../game/Vehicle'
import type { Ground, Post, Surface, Wall } from '../game/Vehicle'

/**
 * The circus ground, one character per 10 m tile, north up: `.` road, `a` paving, `d` sawdust, `,` grass, `#` building or cage,
 * `x` outside the fence. The big top and the clowns' tents are round, so they stand on open tiles: see WALLS.
 */
export const MAP = [
  'xxxxxxxxxxxxxxxxxxxxxxxxxx',
  'x........................x',
  'x.##d##,.########.,,####.x',
  'x.##d##,.dddddddd.,,####.x',
  'x.dddddd.dddddddd.,,,,,,.x',
  'x........................x',
  'x.dddddd.dddddddd.,,,,,,.x',
  'x.dddddd.dddddddd.,dddd,.x',
  'x.dddddd.dddddddd.,dddd,.x',
  'x.dddddd.dddddddd.,dddd,.x',
  'x.dddddd.dddddddd.,dddd,.x',
  'x.dddddd.dddddddd.,,,,,,.x',
  'x........................x',
  'x.aaaaaa.##a##a##.##,##,.x',
  'x.aaaaaa.##a##a##.##,##,.x',
  'x.aaaaaa.aaaaaaaa.,,,,,,.x',
  'x........................x',
  'xxxxxxxxxxxxxxxxxxxxxxxxxx',
]
export const TILE = 10
export const KERB = 3.5 // half the width of a carriageway (m); beyond it is pavement, on sides with a building or the fence
export const LANE = 1.75 // middle of the left-hand lane, from the centre line (m)
export const KERB_HEIGHT = 0.1
export const COLS = MAP[0].length, ROWS = MAP.length
export type Tile = readonly [col: number, row: number]
export interface Point { x: number; z: number }
export interface Pose extends Point { yaw: number }
/** East, south, west, north: turning right adds one. */
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const

export const at = (col: number, row: number) => MAP[row]?.[col] ?? 'x'
export const open = (col: number, row: number) => !'#x'.includes(at(col, row))
export const centre = ([col, row]: Tile): Point => ({ x: col * TILE, z: row * TILE })
export const tileAt = (x: number, z: number): Tile => [Math.round(x / TILE), Math.round(z / TILE)]
export const headingOf = (d: number) => Math.atan2(DIRS[d][0], DIRS[d][1])
/** Nearest compass direction to a heading (atan2(x, z)). */
export const dirOf = (yaw: number) => DIRS.reduce((best, [x, z], d) =>
  x * Math.sin(yaw) + z * Math.cos(yaw) > DIRS[best][0] * Math.sin(yaw) + DIRS[best][1] * Math.cos(yaw) ? d : best, 0)
export const tiles: Tile[] = MAP.flatMap((row, r) => [...row].flatMap((_, c) => open(c, r) ? [[c, r] as Tile] : []))

// Where things are.
export const START: Pose = { x: 120, z: 120, yaw: -Math.PI / 2 }
export const BAY = 4.6 // radius of a painted bay (m)
export type AnimalKind = 'lion' | 'elephant' | 'giraffe'
/** Each kind's cage: where to stop, and where two of them can stand once they are home. */
export const CAGES: Record<AnimalKind, { name: string; colour: number; bay: Point; pens: [Pose, Pose] }> = {
  lion: { name: 'LIONS', colour: 0xe08a1e, bay: { x: 98, z: 32 }, pens: [{ x: 93.6, z: 18.4, yaw: 0.5 }, { x: 102, z: 19.4, yaw: -0.4 }] },
  elephant: { name: 'ELEPHANTS', colour: 0x3f7fb8, bay: { x: 125, z: 32 }, pens: [{ x: 120, z: 18.6, yaw: 0.3 }, { x: 130, z: 18.6, yaw: -0.3 }] },
  giraffe: { name: 'GIRAFFES', colour: 0x7f56b8, bay: { x: 152, z: 32 }, pens: [{ x: 147.4, z: 18, yaw: 0.35 }, { x: 156, z: 18.6, yaw: -0.5 }] },
}
/** Half a cage's width, and its back and front (m). */
export const CAGE = { half: 12.4, back: 14.6, front: 24.4 }
export const BIG_TOP = { x: 125, z: 85, r: 21 }
export const CLOWN_HOUSE = { x: 45, z: 85, r: 8 }
/** The clowns' own tents. */
export const TENTS: (Point & { r: number; colour: number })[] = [
  { x: 30, z: 70, r: 4.2, colour: 0x3f7fb8 }, { x: 60, z: 70, r: 4.2, colour: 0xe08a1e }, { x: 30, z: 100, r: 4.2, colour: 0x3d9a5f }, { x: 60, z: 100, r: 4.2, colour: 0x7f56b8 },
]
/** Clowns stand on tubs, out of the way of the wheels. */
export const CLOWNS: Point[] = [{ x: 45, z: 65 }, { x: 25, z: 85 }, { x: 65, z: 85 }, { x: 45, z: 105 }]
export const CANNON = { x: 205, z: 85, r: 3 }
export const CAROUSEL = { x: 40, z: 140, r: 7.4 }
export const SLIDE = { x: 65, z: 145, r: 3.8 }
export const BAYS: Point[] = Object.values(CAGES).map(c => c.bay)
/** Bunting hung across a road, too low for a giraffe. It runs along x or z, between two posts. */
export interface Bunting extends Point { along: 'x' | 'z'; down: boolean }
export const REACH = 4.7 // from the middle of the road to a post (m)
const BUNTING: [number, number, 'x' | 'z'][] = [[80, 80, 'x'], [170, 80, 'x'], [125, 50, 'z'], [45, 50, 'z'], [205, 50, 'z'], [105, 120, 'z']]

/** Things parked about the place: solid, and drawn by Sets.ts. `length` runs along z before turning. */
export type ParkedKind = 'wagon' | 'popcorn' | 'hay' | 'crates' | 'hook' | 'trailer'
export const PARKED: { kind: ParkedKind; x: number; z: number; yaw: number; length: number; r: number }[] = [
  { kind: 'wagon', x: 25, z: 45, yaw: 1.4, length: 5.6, r: 1.3 },
  { kind: 'wagon', x: 65, z: 45, yaw: 1.75, length: 5.6, r: 1.3 },
  { kind: 'crates', x: 45, z: 37, yaw: 0.3, length: 3, r: 1.3 },
  { kind: 'popcorn', x: 95, z: 65, yaw: 0.6, length: 4, r: 1.3 },
  { kind: 'wagon', x: 155, z: 65, yaw: 2.3, length: 5.6, r: 1.3 },
  { kind: 'popcorn', x: 155, z: 105, yaw: -0.6, length: 4, r: 1.3 },
  { kind: 'crates', x: 95, z: 105, yaw: 1.1, length: 3, r: 1.3 },
  { kind: 'hay', x: 185, z: 105, yaw: 0.4, length: 3.4, r: 1.5 },
  { kind: 'hay', x: 225, z: 65, yaw: 1.2, length: 3.4, r: 1.5 },
  { kind: 'hay', x: 195, z: 45, yaw: 1.5, length: 3.4, r: 1.5 },
  { kind: 'hook', x: 25, z: 155, yaw: 0, length: 3, r: 1.4 },
  { kind: 'popcorn', x: 125, z: 155, yaw: 1.57, length: 4, r: 1.3 },
  { kind: 'trailer', x: 205, z: 155, yaw: 1.5, length: 6, r: 1.4 },
]
const bar = (x0: number, z0: number, x1: number, z1: number, r: number): Wall => ({ x0, z0, x1, z1, r })
const disc = ({ x, z }: Point, r: number) => bar(x, z, x, z, r)

function edges(): Wall[] {
  const walls: Wall[] = [], h = TILE / 2
  // Runs of closed tiles along each side of an open row (or column) become one long wall.
  for (const [across, length, width] of [[false, COLS, ROWS], [true, ROWS, COLS]] as const) {
    const free = (i: number, j: number) => across ? open(j, i) : open(i, j)
    for (let j = 0; j < width; j++) for (const s of [-1, 1]) {
      let start = -1
      for (let i = 0; i <= length; i++) {
        const edge = i < length && free(i, j) && !free(i, j + s)
        if (edge && start < 0) start = i
        if (!edge && start >= 0) {
          const a = start * TILE - h, b = i * TILE - h, k = j * TILE + s * h
          walls.push(across ? bar(k, a, k, b, 0.05) : bar(a, k, b, k, 0.05))
          start = -1
        }
      }
    }
  }
  return walls
}
/** Every solid thing that never moves. */
export const WALLS: Wall[] = [
  ...edges(),
  ...[BIG_TOP, CLOWN_HOUSE, CANNON, CAROUSEL, SLIDE, ...TENTS].map(p => disc(p, p.r)), ...CLOWNS.map(p => disc(p, 1.2)),
  ...BUNTING.flatMap(([x, z, along]) => [-REACH, REACH].map(d => disc(along === 'x' ? { x: x + d, z } : { x, z: z + d }, 0.14))),
  ...PARKED.map(({ x, z, yaw, length, r }) => { const k = length / 2 - r, u = Math.sin(yaw) * k, v = Math.cos(yaw) * k; return bar(x - u, z - v, x + u, z + v, r) }),
]
/** Room between a line and the nearest of some walls (m). */
export const room = (a: Point, b: Point, walls: Wall[] = WALLS) => walls.reduce((d, w) => Math.min(d, apart(a.x, a.z, b.x, b.z, w)), Infinity)

/** Room either side of the way from the middle of each tile to the middle of the next, in each direction. Negative if it is shut. */
const gaps = new Map(tiles.map(t => [t[1] * COLS + t[0], DIRS.map(([x, z]) => { const n: Tile = [t[0] + x, t[1] + z]; return open(...n) ? room(centre(t), centre(n)) : -1 })]))
const NARROW = 2.1 // the truck needs this much each side
/** Ways out of a tile for the truck. */
export const exits = (t: Tile) => (gaps.get(t[1] * COLS + t[0]) ?? []).flatMap((g, d) => g > NARROW ? [d] : [])
/** Tiles with room to stop, turn and be found in: where dropped things land. */
export const roomy = tiles.filter(t => room(centre(t), centre(t)) > 3.4 && exits(t).length > 1)

/** Best way from one tile to another without turning round. `dir` is the way the driver is facing. Keeps to the hard ground, and if `tall` out from under these. */
export function route(from: Tile, to: Tile, dir: number, tall: Bunting[] = []): [Tile, number][] | undefined {
  const low = new Set(tall.map(b => tileAt(b.x + 0.1, b.z + 0.1).join()))
  interface State { tile: Tile; dir: number; cost: number; last?: State }
  const key = (t: Tile, d: number) => (t[1] * COLS + t[0]) * 4 + d, best = new Map<number, number>([[key(from, dir), 0]]), edge: State[] = [{ tile: from, dir, cost: 0 }]
  while (edge.length) {
    let k = 0
    for (let i = 1; i < edge.length; i++) if (edge[i].cost < edge[k].cost) k = i
    const [s] = edge.splice(k, 1), { tile: t, dir: d } = s
    if (s.cost > best.get(key(t, d))!) continue
    if (t[0] === to[0] && t[1] === to[1]) {
      const path: [Tile, number][] = []
      for (let q: State | undefined = s; q; q = q.last) path.unshift([q.tile, q.dir])
      return path
    }
    const gap = gaps.get(t[1] * COLS + t[0])
    for (const n of exits(t)) {
      if (n === (d + 2) % 4) continue
      const next: Tile = [t[0] + DIRS[n][0], t[1] + DIRS[n][1]], g = gap![n]
      const cost = s.cost + (at(...next) === ',' ? 2.5 : 1) + (n === d ? 0 : 0.4) + (g < 3.6 ? 1.5 : 0) + (low.has(next.join()) ? 40 : 0)
      if (cost < (best.get(key(next, n)) ?? Infinity)) { best.set(key(next, n), cost); edge.push({ tile: next, dir: n, cost, last: s }) }
    }
  }
}

/** A smooth line through a list of [tile, direction entered], `off` metres left of the middle of the road. */
export function lane(path: [Tile, number][], off: number, loop = false): Point[] {
  const points: Point[] = [], last = path.length - 1
  path.forEach(([tile, into], i) => {
    const out = i < last ? path[i + 1][1] : loop ? path[0][1] : into, c = centre(tile)
    const [ix, iz] = DIRS[into], [ox, oz] = DIRS[out], h = TILE / 2
    // Left of a direction (x, z) is (z, -x).
    const a = { x: c.x - ix * h + iz * off, z: c.z - iz * h - ix * off }, b = { x: c.x + ox * h + oz * off, z: c.z + oz * h - ox * off }
    const m = into === out ? { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 } : { x: c.x + (iz + oz) * off, z: c.z - (ix + ox) * off }
    for (let k = 0; k < 6; k++) {
      const t = k / 6, u = 1 - t
      points.push({ x: u * u * a.x + 2 * u * t * m.x + t * t * b.x, z: u * u * a.z + 2 * u * t * m.z + t * t * b.z })
    }
    if (i === last && !loop) points.push(b)
  })
  return points
}

/** True on the flat, false on the pavement beside a service road. */
export function flatAt(x: number, z: number) {
  const [c, r] = tileAt(x, z)
  if (at(c, r) !== '.') return open(c, r)
  const dx = x - c * TILE, dz = z - r * TILE, ex = Math.abs(dx) > KERB ? Math.sign(dx) : 0, ez = Math.abs(dz) > KERB ? Math.sign(dz) : 0
  if (ex && ez) return open(c + ex, r) && open(c, r + ez) && open(c + ex, r + ez)
  return open(c + ex, r + ez)
}

export type Bill = 'cone' | 'tub' | 'bunting' | 'cart' | 'light'
/** Something that gives way when it is hit. `facing`: the way a lamp points. */
export interface Thing extends Post { kind: Exclude<Bill, 'bunting'>; facing: number }
const RADIUS: Record<Thing['kind'], number> = { cone: 0.3, tub: 0.65, cart: 0.8, light: 0.12 }
const thing = (kind: Thing['kind'], x: number, z: number, facing = 0): Thing => ({ kind, x, z, facing, r: RADIUS[kind], dx: 0, dz: 0, down: false, wobble: 0, soft: kind === 'cone' || kind === 'tub' })
/** Lamps: beside every other stretch of road that has a building or the wall along it, half a metre behind the kerb. */
const lamps = () => tiles.filter(([c, r]) => at(c, r) === '.').flatMap(([c, r], i) => {
  const sides = DIRS.map((_, d) => d).filter(d => !open(c + DIRS[d][0], r + DIRS[d][1]))
  if (i % 2 || !sides.length || sides.length > 2 || sides.length === 2 && (sides[0] + sides[1]) % 2) return []
  const d = sides[(i / 2) % sides.length], [x, z] = DIRS[d]
  return [thing('light', c * TILE + x * (KERB + 0.5), r * TILE + z * (KERB + 0.5), Math.atan2(-x, -z))]
})
/** Tubs for elephants to stand on, popcorn carts, and cones. */
const TUBS: [number, number][] = [[111.5, 25.2], [138.5, 25.2], [95, 85], [155, 84], [105, 115], [145, 115], [35, 75], [74.4, 95], [185, 74], [225, 95]]
const CARTS: [number, number][] = [[105, 57], [145, 57], [74.5, 74], [119, 146.3], [151, 146.3], [55, 135], [185, 58]]
const CONES: [number, number][] = [
  [35, 65.5], [54.6, 75], [35, 94.6], [56, 104.6], // clown alley
  [195, 75], [215, 75], [195, 95], [215, 95], // round the cannon
  [52, 152], [54, 148],
]

/** The circus ground as the truck feels it. `movers` holds whatever is solid and moves: the other vehicles. */
export class Lot implements Ground {
  readonly things: Thing[] = [...lamps(), ...TUBS.map(([x, z]) => thing('tub', x, z)), ...CARTS.map(([x, z]) => thing('cart', x, z, x % 3)), ...CONES.map(([x, z]) => thing('cone', x, z))]
  readonly bunting: Bunting[] = BUNTING.map(([x, z, along]) => ({ x, z, along, down: false }))
  movers: Wall[] = []
  readonly walls: Wall[] = [...WALLS]
  private hard: Surface
  private grass: Surface
  private sawdust: Surface
  constructor(snow = false) {
    const grip = snow ? 0.75 : 1, drag = snow ? 1.15 : 1
    this.hard = { grip, drag }; this.grass = { grip: 0.75 * grip, drag: 9 * drag }; this.sawdust = { grip: 0.88 * grip, drag: 2.5 * drag }
  }
  surfaceAt(x: number, z: number) { const c = at(...tileAt(x, z)); return c === ',' ? this.grass : c === 'd' ? this.sawdust : this.hard }
  heightAt(x: number, z: number) { return flatAt(x, z) ? 0 : KERB_HEIGHT }
  postsNear(x: number, z: number) { return this.things.filter(p => !p.down && Math.abs(p.x - x) < 7 && Math.abs(p.z - z) < 7) }
  wallsNear(x: number, z: number, reach = 5) {
    const near = (w: Wall) => x > Math.min(w.x0, w.x1) - w.r - reach && x < Math.max(w.x0, w.x1) + w.r + reach && z > Math.min(w.z0, w.z1) - w.r - reach && z < Math.max(w.z0, w.z1) + w.r + reach
    return [...this.walls, ...this.movers].filter(near)
  }
  /** Middle of the closest roomy tile that is at least `min` metres away and passes the test. */
  clearNear(x: number, z: number, min = 0, ok: (p: Point) => boolean = () => true): Point {
    let best: Point = START, distance = Infinity
    for (const t of roomy) {
      const p = centre(t), d = Math.hypot(p.x - x, p.z - z)
      if (d >= min && d < distance && ok(p)) { best = p; distance = d }
    }
    return best
  }
}
