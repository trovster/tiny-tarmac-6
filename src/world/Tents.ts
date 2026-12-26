import { CREAM, DARK, RED, STEEL } from '../models'
import { BIG_TOP, CAGE, CAGES, CAROUSEL, CLOWN_HOUSE, CLOWNS, KERB_HEIGHT, PARKED, SLIDE, TENTS } from './Lot'
import type { AnimalKind, Point } from './Lot'
import { Batch, shade } from './Shapes'
import type { Colour, Grid } from './Shapes'

type Pick = <T>(list: readonly T[]) => T
/** clean: like solid, but no snow settles on it and it is lit up at night. bulbs: little lights. */
export interface Kit { ground: Grid; solid: Grid; clean: Grid; leaves: Grid; bulbs: Grid; rand: () => number; pick: Pick }
/** Lettering for Scenery.ts to paint: text, colour, width (m), x, z, turn and height. */
export type Label = [text: string, colour: string, width: number, x: number, z: number, ry: number, y: number]

const TIMBER = 0x9a6b43, GOLD = 0xffbe3d, STRAW = 0xe5c169, WHITE = 0xfff6e4
const BRIGHT = [0xe4574c, 0x3f7fb8, GOLD, 0x3d9a5f, 0x7f56b8]
const Y = KERB_HEIGHT

/** A round striped tent: a wall, a roof in two pitches, a scalloped edge, and a flag on top. */
function tent(b: Batch, colours: Colour[], n: number, r: number, wall: number, height: number, flag: Colour) {
  const knee = r * 0.42, lift = wall + (height - wall) * 0.52
  b.stripes(colours, n, r * 0.93, 0, r * 0.93, wall).stripes(colours, n, r, wall, knee, lift).stripes(colours, n, knee, lift, 0.12, height)
  b.cylinder(DARK, r * 0.97, 0.04, { y: wall - 0.05 }, n) // an underside, or the roof casts no shadow
  for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2; b.box(flag, r * 6 / n * 0.86, r * 0.045 + 0.2, 0.12, { x: Math.cos(a) * r * 0.99, y: wall - r * 0.03 - 0.12, z: Math.sin(a) * r * 0.99, ry: Math.PI / 2 - a }) }
  b.cylinder(DARK, 0.1 + r * 0.006, 1.6 + r * 0.05, { y: height - 0.2 }, 6)
  b.box(flag, 1 + r * 0.07, 0.08, 0.6 + r * 0.045, { x: 0.6 + r * 0.035, y: height + 1.1 + r * 0.04, rz: 0.1, rx: 0.6 })
}
/** A ring of little lights. */
function ring({ bulbs }: Kit, p: Point, r: number, y: number, n: number) {
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; bulbs.at(p.x, p.z).blob([0xffe08a, 0xff8a7a, 0x8fd8ff, 0xb8f09a][i % 4], 0.2, { x: Math.cos(a) * r, y, z: Math.sin(a) * r }, 0) }
}
function bigTop(kit: Kit, labels: Label[]) {
  const { x, z, r } = BIG_TOP, b = kit.clean.put(BIG_TOP, 0, 0)
  tent(b, [RED, WHITE], 28, r, 4, 11, GOLD)
  for (let i = 0; i < 14; i++) if (i !== 3) { const a = (i + 0.25) / 14 * Math.PI * 2; b.cylinder(DARK, 0.07, 1.3, { x: Math.cos(a) * r * 0.97, y: 4, z: Math.sin(a) * r * 0.97 }, 5).box(BRIGHT[i % 5], 0.8, 0.06, 0.45, { x: Math.cos(a) * r * 0.97 + 0.42, y: 5, z: Math.sin(a) * r * 0.97, rx: 0.6 }) }
  ring(kit, BIG_TOP, r + 0.15, 3.9, 56); ring(kit, BIG_TOP, r * 0.42 + 0.1, 7.8, 24)
  // The way in, facing south, with no flag in front of its sign.
  b.box(DARK, 6, 3.2, 0.3, { z: r * 0.93 }).box(0x3f7fb8, 11, 1.9, 0.5, { y: 3.3, z: r + 0.2, rx: -0.75 }).box(GOLD, 11.6, 0.18, 0.7, { y: 3.1, z: r + 0.5 })
  for (const s of [-1, 1]) b.cylinder(WHITE, 0.28, 3.6, { x: s * 5.2, z: r + 0.2 }, 8).blob(GOLD, 0.45, { x: s * 5.2, y: 3.8, z: r + 0.4 })
  labels.push(['THE BIG TOP', '#fff6e4', 9.6, x, z + r - 0.35, 0, 4.92])
}
/** The clowns' house: a great face looking up at the sky. */
function clownHouse(kit: Kit) {
  const { r } = CLOWN_HOUSE, b = kit.clean.put(CLOWN_HOUSE, 0, 0), top = 5.2
  b.stripes([0x3f7fb8, GOLD], 20, r * 0.94, 0, r * 0.94, 4).stripes([0xe4574c, WHITE, 0x3d9a5f, GOLD], 24, r, 4, r * 0.82, 4.7) // a ruff
  b.cylinder(0xfff3e6, r * 0.8, 1, { y: 4.2 }, 28).blob(0xe8281c, 1.5, { y: top + 0.7, z: 0.3 }, 2)
  for (const s of [-1, 1]) {
    for (const [u, v, q] of [[6, -3.4, 2.1], [7.1, -0.9, 2], [6.5, 1.5, 1.6]]) b.blob(0xf0731f, q, { x: s * u, y: 4.7, z: v })
    b.disc(0x3f7fb8, 1.25, s * 2.4, -2.2, top + 0.02, 16).disc(0xffffff, 0.92, s * 2.4, -2.1, top + 0.04, 16).disc(DARK, 0.5, s * 2.4, -1.9, top + 0.06, 12).disc(0xf2a0a0, 1, s * 4, 1.4, top + 0.02, 16)
  }
  const arc = (d: number, drop: number): [number, number][] => Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 2.1; return [Math.sin(a) * d, Math.cos(a) * d - drop] })
  b.band(0xe8281c, arc(4.6, 0), arc(3.5, 0.5), top + 0.03).band(WHITE, arc(4.15, 0.1), arc(3.85, 0.3), top + 0.05)
  b.cylinder(0x7f56b8, 1.9, 0.5, { y: 4.9, z: -5.2 }, 16).cylinder(0x7f56b8, 1.2, 2, { y: 5.2, z: -5.2 }, 16, 0.95).cylinder(GOLD, 1.24, 0.4, { y: 5.5, z: -5.2 }, 16, 1.18) // a hat that is too small
  ring(kit, CLOWN_HOUSE, r + 0.05, 4.05, 24)
}
/** Two of a kind live in each cage. The roof is left off so that you can see who is at home. */
function cage(kit: Kit, labels: Label[], kind: AnimalKind) {
  const { name, colour, bay } = CAGES[kind], { half, back, front } = CAGE, b = kit.solid.put({ x: bay.x, z: 0 }, 0, Y), c = kit.clean.put({ x: bay.x, z: 0 }, 0, Y), g = kit.ground.put({ x: bay.x, z: 0 }, 0, Y), { rand } = kit, w = half * 2, H = 2.6
  g.quad(shade(STRAW, 0.92), w, front - back, 0, (front + back) / 2, 0.02)
  for (let i = 0; i < 46; i++) g.quad(shade(STRAW, 0.72 + rand() * 0.5), 0.9 + rand(), 0.14, (rand() - 0.5) * (w - 2), back + 0.8 + rand() * (front - back - 1.6), 0.03 + i * 0.0004, rand() * 3)
  c.box(colour, w, H + 0.6, 0.5, { z: back }).box(shade(colour, 0.7), w + 0.2, 0.2, 0.8, { y: H + 0.6, z: back })
  for (const s of [-1, 1]) {
    c.box(colour, 0.4, 0.3, front - back, { x: s * (half - 0.2), y: H, z: (front + back) / 2 }).box(colour, 0.7, H + 0.8, 0.7, { x: s * (half - 0.3), z: front }).blob(GOLD, 0.45, { x: s * (half - 0.3), y: H + 1.1, z: front })
    for (let z = back + 1; z < front - 0.5; z += 0.95) b.cylinder(STEEL, 0.08, H, { x: s * (half - 0.2), z }, 5)
  }
  c.box(colour, w, 0.3, 0.4, { y: H, z: front }).box(shade(colour, 0.75), 11, 1.7, 0.35, { y: H - 0.4, z: front + 0.3, rx: -0.8 })
  for (let x = -half + 1; x < half - 0.5; x += 0.95) b.cylinder(STEEL, 0.08, H, { x, z: front }, 5)
  labels.push([name, '#fff6e4', name.length * 1.02, bay.x, front - 0.24, 0, Y + H + 0.95])
  for (const s of [-1, 1]) kit.bulbs.at(bay.x, front).blob(0xffe08a, 0.24, { x: s * 5.9, y: H + 0.5, z: 0.6 }, 0)
  if (kind === 'lion') b.blob(0x9b938a, 1.3, { x: 10, z: 16.4, sy: 0.7 }).blob(0x8b847c, 0.9, { x: 8.7, z: 16, sy: 0.6 }).stripes([RED, WHITE], 10, 1.2, 0, 0.9, 0.9, { x: -10, z: 22 }).disc(GOLD, 0.92, -10, 22, 0.9)
  else if (kind === 'elephant') b.cylinder(0x8d9196, 2.1, 0.5, { z: 21.4 }, 18).cylinder(0x5fb4d6, 1.85, 0.06, { y: 0.49, z: 21.4 }, 18).box(STRAW, 1.5, 0.9, 1, { x: -10.6, z: 22.4, ry: 0.3 }).box(shade(STRAW, 0.9), 1.5, 0.9, 1, { x: 10.6, z: 22.6, ry: -0.4 })
  else { b.cylinder(0x7a5638, 0.3, 4, { x: 0, z: 17 }, 7); for (const [u, v, q] of [[0, 0, 1.7], [1.2, 0.6, 1.2], [-1.1, 0.7, 1.2], [0.1, -1.1, 1.2]]) kit.leaves.at(bay.x, 17).blob(0xffffff, q, { x: u, y: 4.4, z: v, sy: 0.7 }) }
  // The bay, in the cage's colour.
  const y = kit.ground.put(bay)
  y.stripes([shade(colour, 1.15)], 40, 4.6, 0.03, 4.15, 0.03).stripes([WHITE], 40, 4.15, 0.032, 3.95, 0.032)
}
const carved = (b: Batch, colour: Colour, x: number, y: number, z: number, ry: number) => { // a wooden horse
  const s = Math.sin(ry), c = Math.cos(ry), to = (u: number, v: number) => ({ x: x + v * s + u * c, z: z + v * c - u * s })
  b.box(colour, 0.5, 0.6, 1.4, { ...to(0, 0), y, ry }).box(colour, 0.36, 0.9, 0.4, { ...to(0, 0.7), y: y + 0.4, ry }).box(colour, 0.34, 0.34, 0.7, { ...to(0, 1), y: y + 1.1, ry }).box(RED, 0.56, 0.12, 0.6, { ...to(0, -0.05), y: y + 0.6, ry }).cylinder(GOLD, 0.06, 2.6, { x, y: y - 0.6, z }, 5)
}
function carousel(kit: Kit) {
  const { r } = CAROUSEL, b = kit.clean.put(CAROUSEL, 0, 0)
  b.cylinder(TIMBER, r * 0.97, 0.4, {}, 28).stripes([RED, GOLD], 24, r * 0.99, 0, r * 0.99, 0.42).cylinder(0x3f7fb8, 1.5, 4, { y: 0.4 }, 12)
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; carved(b, i % 2 ? WHITE : 0xc98a52, Math.cos(a) * r * 0.82, 0.8 + (i % 3) * 0.25, Math.sin(a) * r * 0.82, -a) }
  // A roof that stops short of the edge, so that the horses can be seen.
  b.cylinder(DARK, r * 0.67, 0.04, { y: 3.85 }, 24).stripes([0x3f7fb8, WHITE, GOLD, WHITE], 24, r * 0.68, 3.9, 0.2, 6).stripes([GOLD], 24, r * 0.69, 3.5, r * 0.68, 3.9).blob(GOLD, 0.6, { y: 6.2 })
  ring(kit, CAROUSEL, r * 0.7, 3.8, 20)
}
/** A helter-skelter: a slide winding down round a striped tower. */
function slide(kit: Kit) {
  const { r } = SLIDE, b = kit.clean.put(SLIDE, 0, 0), n = 40
  b.cylinder(DARK, r * 0.34, 6.9, {}, 14).stripes([RED, WHITE], 14, r * 0.62, 0, r * 0.36, 7).stripes([0x3f7fb8, GOLD], 12, r * 0.52, 7, 0.1, 9.4).cylinder(DARK, 0.06, 1, { y: 9.3 }, 5)
  for (let i = 0; i < n; i++) { const t = i / n, a = t * Math.PI * 4.4, d = r * (0.9 - t * 0.36); b.box(i % 2 ? GOLD : shade(GOLD, 0.88), 0.95, 0.2, 1.1 - t * 0.5, { x: Math.cos(a) * d, y: 0.3 + t * 6, z: Math.sin(a) * d, ry: -a }) }
  b.quad(TIMBER, 2, 2.2, r * 0.7, 0.8, 0.06)
}
/** A long stall with a striped awning, and people queueing. */
function stall(kit: Kit, labels: Label[], x: number, name: string, colour: number) {
  const z = 137, b = kit.clean.put({ x, z }, 0, Y), s = kit.solid.put({ x, z }, 0, Y), { rand, pick } = kit
  s.box(CREAM, 16.5, 3, 11).box(shade(colour, 0.8), 17, 0.3, 11.5, { y: 3 })
  for (let i = 0; i < 14; i++) b.box(i % 2 ? WHITE : colour, 17 / 14, 0.14, 7.2, { x: -8.5 + (i + 0.5) * 17 / 14, y: 3.7, z: -2.2, rx: 0.22 }).box(i % 2 ? WHITE : colour, 17 / 14, 0.14, 5.4, { x: -8.5 + (i + 0.5) * 17 / 14, y: 3.8, z: 3.4, rx: -0.3 })
  b.box(shade(colour, 0.7), Math.min(15.4, name.length * 1.25 + 1.4), 0.3, 2.9, { y: 4.7, z: 0.9 })
  labels.push([name, '#fff6e4', Math.min(14, name.length * 1.25), x, z + 0.95, 0, Y + 5.06])
  for (let i = 0; i < 9; i++) person(s, pick, -7.5 + i * 1.8 + rand() * 0.7, -9 + rand() * 1.7, rand() < 0.35)
}
function person(b: Batch, pick: Pick, x: number, z: number, small = false) {
  const k = small ? 0.7 : 1
  b.cylinder(pick([...BRIGHT, 0x5d6472, 0xe7e2d8]), 0.36 * k, 1.2 * k, { x, z }, 7, 0.24 * k).blob(pick([0xf0c9a4, 0xc68e63, 0x8a5a3a, 0xf6d7b8]), 0.28 * k, { x, y: 1.42 * k, z }).blob(pick([0x3a2a22, 0x6b4526, 0xd9b04a, 0x8f949c, RED]), 0.27 * k, { x, y: 1.54 * k, z: z - 0.06, sy: 0.75 })
}
/** A showman's wagon, pointing along its own +z. */
function wagon(b: Batch, colour: number, l: number) {
  b.box(DARK, 2, 0.3, l - 0.4, { y: 0.5 }).box(colour, 2.5, 1.9, l, { y: 0.8 }).box(GOLD, 2.6, 0.16, l + 0.1, { y: 1.5 })
  for (let i = 0; i < 5; i++) b.box(shade(CREAM, 0.94 - Math.abs(i - 2) * 0.05), 0.62, 0.16, l + 0.5, { x: (i - 2) * 0.58, y: 3 - Math.abs(i - 2) ** 2 * 0.12, rz: -(i - 2) * 0.2 })
  b.box(shade(colour, 0.7), 0.7, 0.3, 0.7, { x: 0.3, y: 3, z: -l * 0.22 }).cylinder(DARK, 0.14, 0.8, { x: -0.6, y: 2.8, z: l * 0.3 }, 6)
  for (const s of [-1, 1]) for (const v of [-l * 0.32, l * 0.32]) b.cylinder(RED, 0.6, 0.18, { x: s * 1.2 - 0.09, y: 0.6, z: v, rz: -Math.PI / 2 }, 12).cylinder(GOLD, 0.22, 0.24, { x: s * 1.2 - 0.12, y: 0.6, z: v, rz: -Math.PI / 2 }, 8)
}
/** Where the show people live: wagons side by side round a bit of grass. */
function camp(kit: Kit, x: number, z: number, i: number) {
  const { solid, leaves, rand } = kit
  kit.ground.put({ x, z }, 0, Y).quad(0x87964f, 18.6, 18.6, 0, 0, 0.02)
  for (let k = 0; k < 3; k++) wagon(solid.put({ x: x - 6 + k * 6, z: z + (k === 1 ? -3 : -1.5) }, (rand() - 0.5) * 0.16, Y), BRIGHT[(i + k) % 5], 6.4)
  const b = solid.put({ x, z }, 0, Y) // the washing
  b.cylinder(TIMBER, 0.08, 2.4, { x: -7, z: 6.4 }, 5).cylinder(TIMBER, 0.08, 2.4, { x: 5, z: 6.4 }, 5).box(CREAM, 12, 0.04, 0.05, { x: -1, y: 2.35, z: 6.4 })
  for (let k = 0; k < 6; k++) b.box(BRIGHT[(k * 2 + i) % 5], 1 + rand() * 0.4, 0.06, 0.9, { x: -5.8 + k * 1.9, y: 1.95, z: 6.7, rx: 0.9 })
  leaves.at(x, z).blob(shade(0xffffff, 0.8), 1, { x: 7.6, y: 0.7, z: 6.6 }).blob(shade(0xffffff, 0.9), 0.7, { x: 6.6, y: 0.5, z: 7.4 })
}
function barn({ solid, clean }: Kit, labels: Label[]) {
  const p = { x: 215, z: 25 }, b = solid.put(p, 0, Y)
  b.box(0xb5432f, 37, 4.4, 15, { z: -1 }).gable(0x6f7480, 0xb5432f, 38, 4, 16.4, { y: 4.4, z: -1 }).box(WHITE, 5, 3.4, 0.2, { z: 6.55 }).box(0x8f3323, 4.4, 3.1, 0.3, { z: 6.55 })
  for (let i = 0; i < 6; i++) b.box(shade(STRAW, 0.9 + (i % 3) * 0.08), 1.6, 1, 1.1, { x: -14 + i * 1.7 + (i > 2 ? 18 : 0), z: 7.8, ry: (i % 3 - 1) * 0.1 })
  clean.put(p, 0, Y).box(0x3d9a5f, 16, 0.3, 3.4, { y: 6.8, z: 3.2, rx: 0.45 })
  const [x, z] = [p.x, p.z + 3.3]
  labels.push(['HAY BARN', '#fff6e4', 11.4, x, z, 0, Y + 7.25])
}

const PAINTS = [0x3f7fb8, 0x3d9a5f, 0x7f56b8]
/** Odds and ends left about the ground, each pointing along its own +z. */
function parked(kit: Kit) {
  const { solid, clean, rand, pick } = kit
  PARKED.forEach((p, i) => {
    const b = solid.put(p, p.yaw)
    if (p.kind === 'wagon') wagon(b, PAINTS[i % 3], 5.6)
    else if (p.kind === 'trailer') wagon(b, 0xe4574c, 6)
    else if (p.kind === 'popcorn') {
      const c = clean.put(p, p.yaw)
      c.box(RED, 2, 1.1, 3.4, { y: 0.4 })
      for (let k = 0; k < 7; k++) c.box(k % 2 ? WHITE : RED, 2.7, 0.14, 0.58, { y: 2.6, z: -1.74 + k * 0.58 })
      for (const s of [-1, 1]) for (const v of [-1.5, 1.5]) c.cylinder(GOLD, 0.07, 1.2, { x: s * 0.9, y: 1.5, z: v }, 6)
      c.stripes([WHITE, RED], 10, 0.5, 2.7, 0.75, 3.3); for (let k = 0; k < 7; k++) c.blob(k % 2 ? 0xfff0bd : 0xffd873, 0.3, { x: Math.sin(k * 2.4) * 0.42, y: 3.35, z: Math.cos(k * 2.4) * 0.42 })
    } else if (p.kind === 'hay') {
      for (const u of [-0.7, 0.7]) for (const v of [-0.6, 0.6]) b.box(shade(STRAW, 0.88 + rand() * 0.16), 1.3, 0.95, 1.1, { x: u, z: v })
      b.box(shade(STRAW, 1.05), 1.3, 0.95, 1.1, { y: 0.95, ry: 0.4 })
    } else if (p.kind === 'crates') for (let k = 0; k < 4; k++) {
      const u = k % 2 ? 0.7 : -0.7, v = k < 2 ? -0.75 : 0.75, h = 0.6 + rand() * 1.1
      b.box(pick([0xc39a63, ...BRIGHT]), 1.25, h, 1.3, { x: u, z: v, ry: rand() * 0.2 }).box(GOLD, 1.29, 0.14, 1.34, { x: u, y: h * 0.6, z: v })
    } else { // the high striker: a target, a bell and a tall ruler
      clean.put(p, 0).box(RED, 1.3, 0.4, 1.3, { z: 0.6 }).cylinder(DARK, 0.4, 0.2, { y: 0.4, z: 0.7 }, 10).box(WHITE, 0.7, 6, 0.3, { z: -0.5 }).box(GOLD, 1, 1, 0.34, { y: 6, z: -0.5 }).blob(0xffe08a, 0.45, { y: 6.6, z: -0.2 })
      for (let k = 0; k < 6; k++) clean.put(p, 0).box(BRIGHT[k % 5], 0.72, 0.4, 0.34, { y: 0.8 + k * 0.9, z: -0.5 })
    }
  })
}
export function tree({ solid, leaves, rand }: Kit, x: number, z: number, r = 1.6 + rand() * 0.9) {
  solid.at(x, z).cylinder(0x6b5140, 0.18, r * 1.3, {}, 6)
  const b = leaves.at(x, z), light = 0.74 + rand() * 0.16
  b.blob(shade(0xffffff, light * 0.66), r, { y: r * 1.5, sy: 0.75, ry: rand() * 6 })
  for (let i = 0, a = rand() * 6; i < 5; i++, a += 1.26 + rand() * 0.3) { // clumps round the crown, lighter towards the top
    const q = r * (0.42 + rand() * 0.16), high = rand()
    b.blob(shade(0xffffff, light * (0.8 + high * 0.24)), q, { x: Math.cos(a) * r * 0.62, y: r * (1.75 + high * 0.35), z: Math.sin(a) * r * 0.62, sy: 0.85, ry: rand() * 6, rx: rand() })
  }
  b.blob(shade(0xffffff, light * 1.12), r * 0.5, { x: -r * 0.1, y: r * 2.2, z: -r * 0.1, sy: 0.8, ry: rand() * 6 })
}

/** Everything built, and the names to paint on it. */
export function buildings(kit: Kit): Label[] {
  const labels: Label[] = []
  bigTop(kit, labels); clownHouse(kit); carousel(kit); slide(kit); barn(kit, labels); parked(kit)
  for (const t of TENTS) { tent(kit.clean.put(t, 0, 0), [t.colour, WHITE], 14, t.r, 2.2, 5.4, GOLD); ring(kit, t, t.r + 0.05, 2.1, 12) }
  for (const p of CLOWNS) kit.clean.put(p, 0, 0).stripes([RED, WHITE], 12, 1.2, 0, 1, 1.1).cylinder(GOLD, 1.02, 0.1, { y: 1.08 }, 16)
  for (const kind of ['lion', 'elephant', 'giraffe'] as const) cage(kit, labels, kind)
  stall(kit, labels, 95, 'TICKETS', 0x3f7fb8); stall(kit, labels, 125, 'TOFFEE APPLES', 0xc4322f); stall(kit, labels, 155, 'PRIZES', 0x3d9a5f)
  ;[[25, 25], [60, 25], [185, 135], [215, 135]].forEach(([x, z], i) => camp(kit, x, z, i))
  return labels
}
