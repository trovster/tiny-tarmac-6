import { CanvasTexture, Color, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import type { Material, Object3D } from 'three'
import { pool, Things } from '../game/Effects'
import { BIG_TOP, at, CAGES, CANNON, CAROUSEL, centre, CLOWN_HOUSE, COLS, DIRS, KERB, KERB_HEIGHT, open, ROWS, TENTS, TILE, tiles } from './Lot'
import type { Lot, Tile } from './Lot'
import { Flags } from './Performers'
import { Batch, flat, Grid, seeded, shade, snowy } from './Shapes'
import { buildings, tree } from './Tents'
import type { Kit } from './Tents'

type XZ = [number, number]
const TARMAC = 0x4b4c57, CONCRETE = 0xb5aa9c, PAVING = 0xa39a90, KERBSTONE = 0xc4bbae, PAINT = 0xd8d2c4, GRASS = 0x87964f, HEDGE = 0x5f7440, SAWDUST = 0xcfa467
const OUT = 4 // tiles of town drawn round the edge

/** Everything that stands still. Colours are neutral: the shift's light sets the mood. */
export class Scenery {
  readonly root = new Group()
  private leaves = snowy()
  private clean = flat()
  private names: MeshLambertMaterial[] = []
  private glow = 0
  private bulbs = new MeshBasicMaterial({ vertexColors: true })
  private pools: InstancedMesh
  private things: Things
  private flags: Flags

  constructor(lot: Lot) {
    const rand = seeded(4711), kit: Kit = { ground: new Grid(), solid: new Grid(), clean: new Grid(), leaves: new Grid(), bulbs: new Grid(), rand, pick: list => list[Math.floor(rand() * list.length)] }, { ground } = kit
    const lay: Record<string, typeof road> = { '.': road, ',': grass, d: sawdust, a: apron }
    for (const t of tiles) lay[at(...t)](ground, t, rand)
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (at(c, r) === '#') ground.at(c * TILE, r * TILE).quad(shade(PAVING, 0.9), TILE, TILE, 0, 0, KERB_HEIGHT)
    const labels = buildings(kit)
    fence(kit); town(kit)
    this.pools = lights(kit); this.things = new Things(lot.things); this.flags = new Flags(lot)
    this.root.add(...ground.meshes(snowy(), false), ...kit.solid.meshes(snowy()), ...kit.clean.meshes(this.clean), ...kit.leaves.meshes(this.leaves), ...kit.bulbs.meshes(this.bulbs, false), this.pools, this.things.root, this.flags.root)
    void document.fonts.load('italic 900 100px Barlow').then(() => {
      const paint = '#d8d2c4', quarter = Math.PI / 2, names = labels.map(l => words(...l, 1))
      this.names = names.map(m => m.material); this.shine()
      this.root.add(...names, words('← CLOWNS', paint, 9, 96, 121.4, 0), words('CANNON →', paint, 9, 150, 118.6, 0), words('MIND THE PIES', paint, 9.4, 45, 121.4, 0), words('LOOK UP!', paint, 7, 205, 118.6, 0),
        words('SLOW', paint, 2.6, 8.3, 82, -quarter), words('SLOW', paint, 2.6, 241.7, 82, quarter), words('NO TALL ANIMALS', paint, 9.4, 60, 48.6, 0), words('NO TALL ANIMALS', paint, 9.4, 190, 51.4, 0))
    })
  }
  /** leaves: tint for every tree. glow: how brightly everything is lit, 0 to 1. */
  mood(leaves: number, glow: number) {
    this.leaves.color.set(leaves).multiplyScalar(1 + glow * 1.2)
    this.bulbs.color.setScalar(glow ? 1.15 : 0.85)
    this.pools.visible = glow > 0; (this.pools.material as MeshBasicMaterial).opacity = glow ** 2
    this.things.mood(glow); this.glow = glow; this.shine()
  }
  /** Names and the things they are on stand out after dark. */
  private shine() { this.clean.color.setRGB(1 + this.glow * 1.5, 1 + this.glow, 1 + this.glow * 0.5); for (const m of this.names) m.emissive.setScalar(this.glow * 0.75) }
  update(dt: number) { this.things.update(dt); this.flags.update(dt) }
}

/** Painted lettering that lies flat, worn unless it is `fresh`. */
function words(text: string, colour: string, width: number, x: number, z: number, ry: number, y = 0.03, fresh = 0) {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')!, font = 'italic 900 150px Barlow, sans-serif'
  ctx.font = font
  canvas.width = Math.ceil(ctx.measureText(text).width) + 30; canvas.height = 150
  ctx.font = font; ctx.fillStyle = colour; ctx.textBaseline = 'middle'; ctx.fillText(text, 15, 80)
  ctx.globalCompositeOperation = 'destination-out'
  const rand = seeded(text.length * 97 + 5)
  if (!fresh) for (let i = 0; i < canvas.width / 5; i++) ctx.fillRect(rand() * canvas.width, rand() * 150, 3 + rand() * 16, 2 + rand() * 4)
  const map = new CanvasTexture(canvas); map.colorSpace = SRGBColorSpace; map.anisotropy = 4
  const m = new Mesh(new PlaneGeometry(width, width * canvas.height / canvas.width).rotateX(-Math.PI / 2), new MeshLambertMaterial({ map, emissive: 0x000000, emissiveMap: map, transparent: true, depthWrite: false, opacity: fresh ? 1 : 0.85 }))
  m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true
  return m
}
/** Patched tarmac, kerbs, pavements and road markings for one tile of service road. */
function road(g: Grid, t: Tile, rand: () => number) {
  const b = tileOf(g, t), h = TILE / 2, side = (TILE - 2 * KERB) / 2, y = KERB_HEIGHT
  const beside = (d: number) => at(t[0] + DIRS[d][0], t[1] + DIRS[d][1]), all = [0, 1, 2, 3], ways = all.filter(d => beside(d) === '.'), shut = all.filter(d => !open(t[0] + DIRS[d][0], t[1] + DIRS[d][1]))
  const straight = ways.length === 2 && (ways[0] + ways[1]) % 2 === 0, eastWest = ways.includes(0) && ways.includes(2)
  b.quad(shade(TARMAC, 0.97 + rand() * 0.06), TILE, TILE, 0, 0); patches(b, TARMAC, rand, 9, eastWest)
  if (straight) for (const lane of [-2.55, -1.0, 1.0, 2.55]) for (let i = 0; i < 2; i++) { // old tyre streaks
    const l = 2 + rand() * 6, a = (rand() - 0.5) * (TILE - l), o = lane + (rand() - 0.5) * 0.3
    b.quad(shade(TARMAC, 0.72), eastWest ? l : 0.14, eastWest ? 0.14 : l, eastWest ? a : o, eastWest ? o : a, 0.011)
  }
  if (rand() < 0.3) { const x = (rand() - 0.5) * 4, z = (rand() - 0.5) * 4; b.disc(shade(TARMAC, 0.6), 0.48, x, z, 0.012).disc(shade(TARMAC, 1.25), 0.38, x, z, 0.0125).disc(shade(TARMAC, 0.75), 0.3, x, z, 0.013) }

  // Pavement along each closed side, a line along each open one, then each corner.
  for (const d of all) {
    const [dx, dz] = DIRS[d], across = dx !== 0, o = KERB + side / 2
    if (!shut.includes(d)) { if (beside(d) !== '.') b.quad(PAINT, across ? 0.2 : TILE, across ? TILE : 0.2, dx * 4.6, dz * 4.6, 0.014); continue }
    b.quad(shade(PAVING, 0.97 + rand() * 0.06), across ? side : 2 * KERB, across ? 2 * KERB : side, dx * o, dz * o, y)
    b.quad(KERBSTONE, across ? 0.22 : 2 * KERB, across ? 2 * KERB : 0.22, dx * (KERB + 0.11), dz * (KERB + 0.11), y + 0.004)
    for (let i = -3; i <= 3; i++) b.quad(shade(PAVING, 0.84), across ? side - 0.3 : 0.05, across ? 0.05 : side - 0.3, dx * (o + 0.13) + (across ? 0 : i), dz * (o + 0.13) + (across ? i : 0), y + 0.003)
    if (rand() < 0.4) b.quad(shade(TARMAC, 0.5), across ? 0.35 : 0.8, across ? 0.8 : 0.35, dx * (KERB - 0.22), dz * (KERB - 0.22), 0.014) // drain
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const ex = open(t[0] + sx, t[1]), ez = open(t[0], t[1] + sz), o = KERB + side / 2
    const arc = (cx: number, cz: number, r: number, from: number, to: number, n = 7): XZ[] => Array.from({ length: n + 1 }, (_, i) => { const a = from + (to - from) * i / n; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r] })
    if (ex && ez) {
      if (open(t[0] + sx, t[1] + sz)) continue
      const a = Math.atan2(-sz, -sx), edge = arc(sx * h, sz * h, side, a - Math.PI / 4, a + Math.PI / 4), inner = arc(sx * h, sz * h, side - 0.22, a + Math.PI / 4, a - Math.PI / 4)
      b.poly(KERBSTONE, [...edge, [sx * h, sz * h]], { y }).poly(PAVING, [...inner, [sx * h, sz * h]], { y: y + 0.004 })
      continue
    }
    b.quad(PAVING, side, side, sx * o, sz * o, y)
    if (ex || ez) b.quad(KERBSTONE, ex ? side : 0.22, ex ? 0.22 : side, ex ? sx * o : sx * (KERB + 0.11), ex ? sz * (KERB + 0.11) : sz * o, y + 0.004)
    else { // outside of a bend: round it off
      const r = 2.6, k = KERB - r, a = Math.atan2(sz, sx), edge = arc(sx * k, sz * k, r, a - Math.PI / 4, a + Math.PI / 4), outer = arc(sx * k, sz * k, r + 0.22, a + Math.PI / 4, a - Math.PI / 4)
      const far = KERB + 0.24, ends: XZ[] = [[sx * k, sz * far], [sx * far, sz * far], [sx * far, sz * k]] // wide enough to cover the straight kerbs
      b.poly(PAVING, [...edge, ...(sx === sz ? ends : ends.reverse())], { y: y + 0.006 }).poly(KERBSTONE, [...edge, ...outer], { y: y + 0.008 })
    }
  }

  const dash = (x: number, z: number, l: number, w: number, ew: boolean) => b.quad(shade(PAINT, 0.88 + rand() * 0.16), ew ? l : w, ew ? w : l, x, z, 0.016)
  if (straight) for (const o of [-2.5, 2.5]) dash(eastWest ? o : 0, eastWest ? 0 : o, 2.4, 0.16, eastWest)
  else if (ways.length > 2) for (const d of ways) { // a junction: give way from the side road
    if (ways.length === 3 ? ways.includes((d + 2) % 4) : d % 2 === 0) continue
    const [dx, dz] = DIRS[d]
    for (const row of [0, 0.32]) for (let i = 0; i < 4; i++) { const o = 0.55 + i * 0.85; dash(dx * (h - 0.5 + row) + dz * -o, dz * (h - 0.5 + row) + dx * o, 0.5, 0.14, dz !== 0) }
  }
}

/** Repairs, laid one way or the other, on any hard ground. */
function patches(b: Batch, colour: number, rand: () => number, n: number, along: boolean, deep = 0.18) {
  for (let i = 0; i < n; i++) {
    const l = 1.2 + rand() * 5.5, w = 0.5 + rand() * 2, x = (rand() - 0.5) * (TILE - (along ? l : w)), z = (rand() - 0.5) * (TILE - (along ? w : l))
    b.quad(shade(colour, 1 - deep + rand() * deep * 2), along ? l : w, along ? w : l, x, z, 0.003 + i * 0.0008)
  }
}
const tileOf = (g: Grid, t: Tile) => { const c = centre(t); return g.at(c.x, c.z) }
function grass(g: Grid, t: Tile, rand: () => number) {
  const b = tileOf(g, t)
  b.quad(shade(GRASS, 0.95 + rand() * 0.06), TILE, TILE, 0, 0)
  for (let i = 0; i < 2; i++) b.quad(shade(GRASS, 1.07), TILE, 2.5, 0, -3.75 + i * 5, 0.004) // mown stripes
  for (let i = 0; i < 9; i++) b.quad(shade(GRASS, 0.8 + rand() * 0.4), 0.5 + rand() * 1.2, 0.15 + rand() * 0.2, (rand() - 0.5) * 8.5, (rand() - 0.5) * 9.4, 0.007, rand() * 0.5)
  if (rand() < 0.5) for (let i = 0; i < 6; i++) b.disc([0xf0ead6, 0xe8d9a0][i % 2], 0.13, (rand() - 0.5) * 9, (rand() - 0.5) * 9, 0.01, 5)
}
function apron(g: Grid, t: Tile, rand: () => number) {
  const b = tileOf(g, t)
  for (const u of [-2.5, 2.5]) for (const v of [-2.5, 2.5]) b.quad(shade(CONCRETE, 0.93 + rand() * 0.12), 5, 5, u, v)
  for (const o of [-5, 0]) b.quad(shade(CONCRETE, 0.76), 0.09, TILE, o, 0, 0.004).quad(shade(CONCRETE, 0.76), TILE, 0.09, 0, o, 0.004)
  if (rand() < 0.4) { const x = (rand() - 0.5) * 6, z = (rand() - 0.5) * 6, r = 0.4 + rand() * 0.9; b.disc(shade(CONCRETE, 0.8), r, x, z, 0.006, 9).disc(shade(CONCRETE, 0.7), r * 0.5, x + 0.2, z, 0.007, 8) } // oil
  if (rand() < 0.5) { const x = (rand() - 0.5) * 3, z = (rand() - 0.5) * 7; for (const o of [-0.9, 0.9]) b.quad(shade(CONCRETE, 0.85), 5 + rand() * 2, 0.22, x, z + o, 0.008, 0.06) } // tyres
}

function sawdust(g: Grid, t: Tile, rand: () => number) {
  const b = tileOf(g, t)
  b.quad(shade(SAWDUST, 0.97 + rand() * 0.05), TILE, TILE, 0, 0); patches(b, SAWDUST, rand, 8, rand() < 0.5, 0.07)
  for (let i = 0; i < 12; i++) b.quad(shade(SAWDUST, 0.78 + rand() * 0.5), 0.5 + rand() * 0.7, 0.09, (rand() - 0.5) * 9, (rand() - 0.5) * 9, 0.012 + i * 0.0004, rand() * 3) // straw
}
/** A striped fence all the way round. */
function fence({ solid }: Kit) {
  for (const [c, r] of tiles) DIRS.forEach(([x, z], d) => {
    if (at(c + x, r + z) !== 'x') return
    const b = solid.at(c * TILE, r * TILE), o = 5.45, along = d % 2 === 1
    for (let i = 0; i < 6; i++) { const u = (i - 2.5) * TILE / 6, w = TILE / 6; b.box(i % 2 ? 0xf3ead6 : 0xc9453a, along ? w : 0.4, 1.9, along ? 0.4 : w, { x: x * o + (along ? u : 0), z: z * o + (along ? 0 : u) }) }
    b.box(0xe0a83a, along ? TILE : 0.6, 0.2, along ? 0.6 : TILE, { x: x * o, y: 1.9, z: z * o })
  })
}
/** The village beyond the fence: rooftops, gardens and trees. */
function town(kit: Kit) {
  const { ground: g, solid, rand, pick } = kit
  for (let r = -OUT; r < ROWS + OUT; r++) for (let c = -OUT; c < COLS + OUT; c++) {
    if (at(c, r) !== 'x') continue
    const x = c * TILE, z = r * TILE, edge = c >= 0 && r >= 0 && c < COLS && r < ROWS, what = rand()
    g.at(x, z).quad(shade(edge ? GRASS : pick([GRASS, 0x99a35c, 0x7d9150, 0xb7a05a]), 0.95 + rand() * 0.08), TILE, TILE, 0, 0, 0.05)
    if (edge) { if (what < 0.45) tree(kit, x + (c === 0 ? -1 : c === COLS - 1 ? 1 : 0), z + (r === 0 ? -1.5 : r === ROWS - 1 ? 1.5 : 0), 1.5 + rand() * 0.6); continue }
    if (what < 0.32) {
      const w = 4 + rand() * 4, d = 3 + rand() * 3, h = 2 + rand() * 2, wall = pick([0xe2ddd2, 0xd9b48c, 0xc98f7a, 0x9fb2c4])
      solid.at(x, z).box(wall, w, h, d).gable(pick([0xb5563c, 0x7d5d43, 0x5d6472]), shade(wall, 0.85), w + 0.5, 1.6, d + 0.5, { y: h })
    } else if (what < 0.68) tree(kit, x + (rand() - 0.5) * 6, z + (rand() - 0.5) * 6, 1.4 + rand())
    else if (what < 0.8) solid.at(x, z).box(shade(HEDGE, 0.9 + rand() * 0.2), TILE, 1.1, 1.1)
  }
}

/** Little lamps along the outer roads, and the pools of light that they and the tents make after dark. */
function lights({ bulbs }: Kit) {
  const spots: [number, number, number, number][] = [], add = (x: number, z: number, colour: number, r = 3) => { bulbs.at(x, z).box(colour, 0.4, 0.25, 0.4); spots.push([x, z, r, colour]) }
  for (let x = 12; x <= 236; x += 12.5) for (const z of [5.3, 164.7]) add(x, z, 0xffe9b0)
  for (let z = 17; z <= 155; z += 12.5) for (const x of [5.3, 244.7]) add(x, z, 0xffe9b0)
  spots.push([BIG_TOP.x, BIG_TOP.z, 38, 0xffd39a], [CLOWN_HOUSE.x, CLOWN_HOUSE.z, 24, 0xffd0c0], [CANNON.x, CANNON.z, 26, 0xc8dcff], [CAROUSEL.x, CAROUSEL.z, 20, 0xffe0a0], [65, 145, 12, 0xffd0a0], [125, 40, 24, 0xffd39a], [215, 40, 18, 0xffe0b0], [205, 125, 18, 0xffe0b0], [45, 45, 18, 0xffe0b0])
  for (const { bay } of Object.values(CAGES)) spots.push([bay.x, 19, 14, 0xffd39a], [bay.x, bay.z, 8, 0xffd39a])
  for (const x of [95, 125, 155]) spots.push([x, 126, 11, 0xffc27a])
  for (const t of TENTS) spots.push([t.x, t.z, 9, 0xffd39a])
  const pools = new InstancedMesh(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), pool(0xffffff), spots.length), m = new Matrix4()
  spots.forEach(([x, z, r, colour], i) => { pools.setMatrixAt(i, m.makeScale(r, 1, r).setPosition(x, 0.15 + i * 0.0002, z)); pools.setColorAt(i, new Color(colour).multiplyScalar(r > 12 ? 0.26 : 0.55)) })
  pools.frustumCulled = false
  return pools
}
export function dispose(o: Object3D) {
  o.traverse(c => { const m = c as Mesh; m.geometry?.dispose(); (m as InstancedMesh).isInstancedMesh && (m as InstancedMesh).dispose(); for (const x of [m.material ?? []].flat() as Material[]) { (x as MeshBasicMaterial).map?.dispose(); x.dispose() } })
}
