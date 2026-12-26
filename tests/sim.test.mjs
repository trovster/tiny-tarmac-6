import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { modules } from './harness.mjs'

const { server, result: [{ Vehicle, apart }, L, S, A, { Shots, SHOTS }, { Traffic }, { Bot }, { stickDrive }, Storage, { unlocked }, { Truck }] } =
  await modules(['game/Vehicle', 'world/Lot', 'game/Shift', 'game/Animal', 'game/Shots', 'game/Traffic', 'game/Bot', 'game/Input', 'game/Storage', 'ui/UI', 'models'])
after(() => server.close())
const DT = 1 / 120, idle = { steer: 0, throttle: 0, brake: 0, handbrake: 0 }, KINDS = ['lion', 'elephant', 'giraffe'], CARGO = ['empty', ...KINDS]
const open = { surfaceAt: () => ({ grip: 1, drag: 1 }), heightAt: () => 0, postsNear: () => [], wallsNear: () => [] }
function truck(cargo = 'empty', speed = 0) {
  const v = new Vehicle(); v.carry(cargo); v.reset(0, 0, 0); drive(v, 1)
  while (v.speed < speed) v.step(DT, { ...idle, throttle: 1 }, open)
  return v
}
function drive(v, seconds, input = idle, world = open, each) {
  for (let t = 0; t < seconds; t += DT) { v.step(DT, { ...idle, ...(typeof input === 'function' ? input(t) : input) }, world); each?.(v) }
}
/** A swerve: hard one way, then hard the other. */
const flick = t => ({ steer: t < 0.7 ? 1 : t < 1.4 ? -1 : 0, throttle: 1 })
const { far } = A, name = p => `${p.x.toFixed(0)},${p.z.toFixed(0)}`
/** A show with these animals and nothing else: no traffic, no pies and no cannon. */
const show = (animals, more = {}) => new S.Shift({ id: 'rehearsal', name: '', animals, traffic: 0, every: { pie: 1e9, cannon: 1e9 }, seed: 11, par: 99, ...more })
const place = (s, p, yaw = 0) => { s.vehicle.reset(p.x, p.z, yaw); s.step(DT, idle) }
const wait = (s, seconds, input = idle, each) => { for (let t = 0; t < seconds; t += DT) { s.step(DT, { ...idle, ...input }); each?.(s) } }
const kinds = s => s.events.splice(0).map(e => e.type)
/** With this animal on board, out on the open road, heading east. */
function loaded(kind, more) {
  const s = show([kind], more); place(s, s.animal); assert.equal(s.aboard?.kind, kind)
  s.vehicle.reset(30, 120, Math.PI / 2); wait(s, 1); s.events = []
  return s
}

test('map: closed in, with no dead ends, and nothing out of reach', () => {
  assert(L.MAP.every(r => r.length === L.COLS))
  for (const [c, r] of L.tiles) assert(c > 0 && r > 0 && c < L.COLS - 1 && r < L.ROWS - 1, 'open at the edge')
  const free = L.tiles.filter(t => L.exits(t).length), start = L.tileAt(L.START.x, L.START.z), seen = new Set([start.join()]), queue = [start]
  while (queue.length) { const t = queue.pop(); for (const d of L.exits(t)) { const n = [t[0] + L.DIRS[d][0], t[1] + L.DIRS[d][1]]; if (!seen.has(n.join())) { seen.add(n.join()); queue.push(n) } } }
  for (const t of free) assert(seen.has(t.join()), `can't get to ${t}`)
  for (const t of free.filter(t => L.at(...t) === '.')) assert(L.exits(t).length > 1, `dead end at ${t}`)
})
test('map: every cage has room in front for the truck, and a way there from the others that a giraffe fits under', () => {
  for (const a of L.BAYS) {
    assert(L.room(a, a) > 3.4, `too tight at ${name(a)}`)
    for (const b of L.BAYS) for (const d of L.exits(L.tileAt(a.x, a.z))) assert(L.route(L.tileAt(a.x, a.z), L.tileAt(b.x, b.z), d), `${name(a)} to ${name(b)}`)
  }
  const { bunting } = new L.Lot(), low = new Set(bunting.map(b => L.tileAt(b.x + 0.1, b.z + 0.1).join())), to = L.CAGES.giraffe.bay
  for (const t of L.roomy.filter(t => !low.has(t.join()))) assert(L.exits(t).some(d => L.route(t, L.tileAt(to.x, to.z), d, bunting)?.every(([q]) => !low.has(q.join()))), `no way round the bunting from ${t}`)
})
test('map: lamps, tubs, carts and cones stand clear of walls, bays and each other', () => {
  const { things } = new L.Lot()
  assert(things.filter(t => t.kind === 'light').length > 15)
  for (const [i, t] of things.entries()) {
    assert(L.room(t, t) > 0, `a ${t.kind} in a wall at ${name(t)}`)
    for (const b of L.BAYS) assert(far(t, b) > L.BAY, `a ${t.kind} in the bay at ${name(b)}`)
    for (const o of things.slice(i + 1)) assert(far(t, o) > 1, `two things at ${name(t)}`)
  }
})
test('hiding places: far from the right cage, with room to stop, and always the same for a show', () => {
  for (let seed = 1; seed < 60; seed++) {
    const def = { animals: [...KINDS, ...KINDS], seed }, list = S.hidingPlaces(def); assert.deepEqual(S.hidingPlaces(def), list)
    list.forEach((p, i) => { assert(L.room(p, p) > 3.4, name(p)); assert(far(p, L.CAGES[def.animals[i]].bay) >= 60, name(p)) })
  }
})
test('surfaces: grass and sawdust are slower than the road, and snow takes grip from all of them', () => {
  const dry = new L.Lot(), snow = new L.Lot(true), of = c => L.centre(L.tiles.find(t => L.at(...t) === c)), grass = of(','), dust = of('d'), hard = L.START
  assert(dry.surfaceAt(grass.x, grass.z).drag > dry.surfaceAt(hard.x, hard.z).drag * 4)
  assert(dry.surfaceAt(dust.x, dust.z).drag > dry.surfaceAt(hard.x, hard.z).drag * 2)
  for (const p of [grass, dust, hard]) assert(snow.surfaceAt(p.x, p.z).grip < dry.surfaceAt(p.x, p.z).grip * 0.8)
})

test('truck: settles level and still with anything on board', () => {
  for (const c of CARGO) { const v = truck(c); drive(v, 3); assert(v.up.y > 0.999, c); assert(v.speed < 0.02, c); assert.equal(v.grounded, 4) }
})
test('truck: steering right turns to the driver\'s right', () => {
  const v = truck('empty', 5); drive(v, 1, { steer: 1 }) // heading south, so right is west
  assert(v.position.x < -0.5, String(v.position.x))
})
test('truck: the elephant is slow to get going, the giraffe leans the furthest, and nothing ever topples', () => {
  const lean = c => { const v = truck(c, 10); let most = 0; drive(v, 4, flick, open, v => { most = Math.max(most, Math.abs(v.lean)); assert(v.up.y > 0.9) }); return most }
  const pace = c => { const v = truck(c); drive(v, 3, { throttle: 1 }); return v.speed }
  assert(pace('elephant') < pace('empty') * 0.6, `${pace('elephant')} / ${pace('empty')}`)
  for (const c of ['empty', 'lion', 'elephant']) assert(lean('giraffe') > lean(c), c)
})
test('truck: bumps into round things with its nose, not only with its tail', () => {
  const v = truck(), wall = { x0: 0, z0: 14, x1: 0, z1: 14, r: 3 }; let hit = 0
  drive(v, 4, { throttle: 1 }, { ...open, wallsNear: () => [wall] }, v => { hit = Math.max(hit, v.events.wall) })
  assert(hit > 2); assert(v.position.z < 14 - 3 - 3.4, `the nose is ${(v.position.z + 3.75 - 11).toFixed(1)} m inside it`)
})
test('wheels: nothing shows through the bed, however hard the truck rocks', () => {
  const model = new Truck(), ray = new Raycaster(), down = new Vector3(), at = new Vector3()
  /** Looks straight down on an empty bed: the first thing to be seen has to be the planks. */
  const check = (v, what) => {
    model.update(v, 1, DT, 0); model.root.updateMatrixWorld(true)
    const bed = model.root.children[1]
    for (let x = -1.3; x <= 1.31; x += 0.2) for (const z of [-3.4, -2.7, -2.45, -2.2, -1.95, -1.7, -0.6, 0.6, 1.3]) {
      bed.localToWorld(at.set(x, 2.5, z)); down.set(0, -1, 0).transformDirection(bed.matrixWorld)
      ray.set(at, down)
      const [hit] = ray.intersectObject(model.root).filter(h => h.object.visible)
      assert(hit.object.parent === bed && Math.abs(bed.worldToLocal(hit.point).y - 1.12) < 0.02, `${what}: something shows through the bed at ${x.toFixed(2)}, ${z}`)
    }
  }
  for (const c of CARGO) {
    const v = truck(c, 9); let k = 0
    check(v, 'level')
    drive(v, 4, flick, open, v => { if (k++ % 6 === 0) check(v, `${c}, lean ${v.lean.toFixed(2)}`) })
  }
})

test('animals: each runs away as often as it should, stays where the truck can follow, then can be picked up', () => {
  for (const kind of KINDS) for (let seed = 1; seed < 6; seed++) {
    const s = show([kind], { seed }), a = s.animal, v = s.vehicle; let bolts = 0
    for (let t = 0; t < 40; t += DT) {
      // A truck that is always right behind it, going fast.
      v.reset(a.x + 9, a.z, 0); v.velocity.z = 9
      if (a.step(DT, v)) bolts++
      assert(L.room(a, a) > 1.5, `${kind} in a wall at ${name(a)}`)
    }
    assert.equal(bolts, A.ANIMALS[kind].bolts, kind)
    place(s, a); assert.equal(s.aboard, a)
  }
})
test('animals: driving up gently doesn\'t scare them', () => {
  const s = show(['lion']), a = s.animal; s.vehicle.reset(a.x + 9, a.z, 0); s.vehicle.velocity.z = 5
  assert(!a.step(DT, s.vehicle)); assert.equal(a.bolts, 2)
})
test('animals: one at a time, each to its own cage, once the truck has stopped there', () => {
  const s = show(KINDS)
  for (const [i, kind] of KINDS.entries()) {
    assert.equal(s.animals.length, i + 1); assert.equal(s.target.kind, 'animal'); place(s, s.target); assert.equal(s.aboard?.kind, kind); assert.equal(s.vehicle.cargo, kind)
    assert.deepEqual([s.target.kind, s.target.x, s.target.z], ['cage', L.CAGES[kind].bay.x, L.CAGES[kind].bay.z])
    place(s, L.CAGES[KINDS[(i + 1) % 3]].bay); wait(s, 2); assert.equal(s.home, i, 'the wrong cage takes nothing')
    place(s, L.CAGES[kind].bay); wait(s, 1); assert(s.busy); assert.equal(s.home, i + 1); wait(s, 1.5); assert(!s.busy); assert.equal(s.vehicle.cargo, 'empty')
  }
  assert(s.done); assert.equal(s.lost, 0); assert.equal(kinds(s).filter(k => k === 'caged').length, 3)
})
test('animals: a hard hit throws off a lion but not an elephant, and it can be picked up again', () => {
  for (const [kind, lost] of [['lion', 1], ['elephant', 0]]) {
    const s = loaded(kind); s.vehicle.reset(95, 118, 0); s.vehicle.velocity.z = 5.5; wait(s, 0.8, { throttle: 1 })
    assert.equal(s.lost, lost, kind)
    if (!lost) continue
    assert.equal(s.vehicle.cargo, 'empty'); assert.equal(s.target.kind, 'animal'); assert(L.room(s.animal, s.animal) > 3.4)
    wait(s, 1.2); place(s, s.animal); assert(s.aboard)
  }
})

test('giraffe: rides upright in a straight line, wobbles in a bend, and falls off in a slalom', () => {
  const ride = steer => { const s = loaded('giraffe'), v = s.vehicle; let most = 0; s.lot.walls.length = s.lot.things.length = 0
    for (let t = 0; t < 5 && !s.lost; t += DT) { s.step(DT, { ...idle, throttle: v.speed < 10 ? 1 : 0, steer: t > 1.5 ? steer(t) : 0 }); most = Math.max(most, s.neck.wobble) }
    return s.lost ? s.events.find(e => e.type === 'knock').why : most }
  const straight = ride(() => 0), bend = ride(t => t < 2.6 ? 0.6 : 0)
  assert(straight < 0.15, `straight ${straight}`); assert(bend > 0.25 && bend < 1, `bend ${bend}`)
  assert.equal(ride(t => Math.sin(t * 3.6) > 0 ? 1 : -1), 'wobble')
})
test('giraffe: bunting is too low for it, and only for it', () => {
  for (const [kind, cost] of [['giraffe', 50], ['elephant', 0]]) {
    const s = loaded(kind), [b] = s.lot.bunting; assert.equal(b.along, 'x')
    s.vehicle.reset(b.x, b.z + 7, Math.PI); wait(s, 4, { throttle: 0.6 })
    assert.equal(b.down, cost > 0); assert.equal(s.owed, cost)
  }
})

/** Fires one kind of shot at a truck driving down a clear road past it. */
function under(kind, input, animal = 'lion') {
  const s = loaded(animal, { every: { pie: 1e9, cannon: 1e9, [kind]: 0.02 } }), v = s.vehicle; s.shots.flying = []
  s.vehicle.reset(...(kind === 'pie' ? [35, 50, Math.PI / 2] : [180, 80, Math.PI])); v.velocity.set(kind === 'pie' ? 8 : 0, 0, kind === 'pie' ? 0 : -8)
  s.lost = s.pies = 0; s.lot.bunting.length = 0; let id
  for (let t = 0; t < 4; t += DT) {
    s.step(DT, { ...idle, ...input(v) }); id ??= s.shots.flying[0]?.id
    for (const e of s.events.splice(0)) if (e.shot && e.shot.id === id && ['splat', 'miss', 'blast', 'thud'].includes(e.type)) return { s, end: e.type }
  }
  assert.fail(`no ${kind} came down`)
}
const steady = v => ({ throttle: v.speed < 8 ? 1 : 0 }), stop = () => ({ brake: 1, handbrake: 1 })
test('clowns: a pie hits a truck that carries on, misses one that brakes, and never costs an animal', () => {
  const { s, end } = under('pie', steady); assert.equal(end, 'splat'); assert.equal(s.pies, 1); assert.equal(s.lost, 0); assert(s.aboard)
  assert.equal(under('pie', stop).end, 'miss')
})
test('cannon: a hit throws off the lion but not the elephant, and braking always dodges it', () => {
  const { s, end } = under('cannon', steady); assert.equal(end, 'blast'); assert.equal(s.lost, 1)
  assert.equal(under('cannon', steady, 'elephant').s.lost, 0)
  for (const kind of KINDS) assert.equal(under('cannon', stop, kind).end, 'thud', kind)
})
test('shots: nothing is fired at a truck that is slow, busy or out of reach', () => {
  const v = truck(), shots = new Shots({ pie: 0.1, cannon: 0.1 }), fired = (p, speed, hold = false) => { v.reset(p.x, p.z, 0); v.velocity.z = speed; return Array.from({ length: 30 }, () => shots.step(DT, v, hold).fired).flat().length }
  const near = { x: 180, z: 70 }
  assert.equal(fired(near, 4), 0); assert.equal(fired(near, 9, true), 0); assert.equal(fired({ x: 120, z: 120 }, 9), 0); assert(fired(near, 9) > 0)
  assert(SHOTS.cannon.flight > SHOTS.pie.flight)
})

test('bills: everything costs what it says, and a lamppost costs you the lion too', () => {
  for (const [kind, cost, lost] of [['cone', 5, 0], ['tub', 20, 0], ['cart', 150, 1], ['light', 250, 1]]) {
    const s = loaded('lion'), clear = (t, [x, z]) => L.room({ x: t.x - x * 7, z: t.z - z * 7 }, t) > 0.8
    const t = s.lot.things.find(t => t.kind === kind && L.DIRS.some(d => clear(t, d))), [x, z] = L.DIRS.find(d => clear(t, d))
    s.lot.things.splice(0, Infinity, t) // on its own
    s.vehicle.reset(t.x - x * 7, t.z - z * 7, Math.atan2(x, z)); s.vehicle.velocity.set(x * 9, 0, z * 9)
    for (let k = 0; k < 1 && !t.down; k += DT) s.step(DT, idle)
    assert(t.down, kind); assert.equal(s.hits[kind], 1); assert.equal(s.owed, cost); assert.equal(s.lost, lost, kind)
  }
})
test('throwing the truck about never puts it out of the ground', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const s = show(['lion'], { seed, traffic: 6 }), v = s.vehicle; let k = seed * 7.3
    for (let t = 0; t < 40; t += DT) {
      if (Math.floor(t) !== Math.floor(t - DT)) k = Math.sin(k * 91.7) * 43.1
      s.step(DT, { ...idle, steer: Math.sin(k), throttle: k % 1 > -0.6 ? 1 : 0, brake: k % 1 > -0.6 ? 0 : 1 })
      assert(Number.isFinite(v.position.x + v.position.z), 'lost'); assert(L.open(...L.tileAt(v.position.x, v.position.z)), `out at ${name(v.position)}`)
    }
  }
})
test('recovering puts the truck on clear ground, upright, with its giraffe still on it', () => {
  const s = loaded('giraffe'); s.vehicle.rotation.setFromAxisAngle({ x: 0, y: 0, z: 1 }, 3); s.neck.step = () => {}; wait(s, 2.2)
  assert(s.vehicle.up.y > 0.9); assert(L.room(s.vehicle.position, s.vehicle.position) > 3.4)
})
test('stars', () => {
  const [d] = S.SHIFTS
  assert.deepEqual(S.starsFor(d, d.par, 0), [true, true, true]); assert.deepEqual(S.starsFor(d, d.par + 1, 2), [true, false, false])
})
test('traffic: ten minutes at the busiest never jams or crashes', () => {
  const traffic = new Traffic(6), truck = new Vehicle(); truck.reset(120, 90, 0)
  let worst = 0, laps = traffic.movers.map(() => 0)
  for (let t = 0; t < 600; t += DT) {
    traffic.step(DT, truck)
    traffic.movers.forEach((m, i) => { laps[i] += m.v * DT / m.path.length; worst = Math.max(worst, m.blocked) })
    if (Math.floor(t * 4) !== Math.floor((t - DT) * 4)) for (const [i, a] of traffic.movers.entries()) for (const b of traffic.movers.slice(i + 1)) assert(apart(a.wall.x0, a.wall.z0, a.wall.x1, a.wall.z1, b.wall) - a.wall.r > -0.3, `${a.kind} and ${b.kind} touch at ${name(a)}`)
  }
  assert(worst < 25, `something waited ${worst.toFixed(0)} s`); assert(laps.every(n => n > 6), laps.map(n => n.toFixed(1)).join())
})
for (const def of S.SHIFTS) test(`the bot works ${def.name} in the par time without losing anything`, () => {
  const s = new S.Shift(def), bot = new Bot(s)
  while (!s.done && s.time < def.par * 2) s.step(DT, bot.input(DT))
  assert(s.done, 'not finished'); assert.equal(s.lost, 0); assert.equal(s.owed, 0)
  assert(s.time <= def.par && s.time > def.par * 0.9, `par ${def.par} but the bot took ${s.time.toFixed(1)}`)
})

test('thumbstick: turns the short way round to the heading, and backs up when pulled behind', () => {
  assert.equal(stickDrive(0.1, 0, 0).throttle, 0)
  assert(stickDrive(1, 0, 0).steer < 0); assert(stickDrive(1, 0, Math.PI).steer > 0)
  const ahead = stickDrive(0, 1, 0); assert.equal(ahead.throttle, 1); assert(Math.abs(ahead.steer) < 1e-6)
  const back = stickDrive(0, -1, 0); assert.equal(back.throttle, 0); assert.equal(back.brake, 1)
})
test('progress: finishing a show opens the next, stars are kept, and unreadable data starts fresh', () => {
  const data = new Map()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) } })
  assert.deepEqual([0, 1, 2].map(unlocked), [true, false, false])
  Storage.saveBest('rehearsal', 100, [true, true, false])
  assert.deepEqual([0, 1, 2].map(unlocked), [true, true, false])
  assert.deepEqual(Storage.saveBest('rehearsal', 120, [true, false, true]), { best: { time: 100, stars: [true, true, true] }, record: false })
  for (const bad of ['{oops', '7', '{"time":"x"}', '[]']) { data.set('tt6:best:rehearsal', bad); assert.equal(Storage.loadBest('rehearsal'), null, bad); assert(!unlocked(1)) }
  globalThis.location = { search: '?unlock' }
  try { assert(S.SHIFTS.every((_, i) => unlocked(i))) } finally { delete globalThis.location }
  assert(!unlocked(1))
})
