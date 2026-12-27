import { Group, Mesh, MeshBasicMaterial, Scene, Vector3, WebGLRenderer } from 'three'
import { AnimalModel, TrafficModel, Truck, vehicleMood } from '../models'
import { BAY, CAGES, KERB_HEIGHT } from '../world/Lot'
import type { AnimalKind } from '../world/Lot'
import { Performers } from '../world/Performers'
import { dispose, Scenery } from '../world/Scenery'
import { Batch, snow } from '../world/Shapes'
import { billed, UI, unlocked } from '../ui/UI'
import { ANIMALS, HOP, LAND } from './Animal'
import { Bot } from './Bot'
import { Overhead } from './Camera'
import { headlights, Puffs, SkidMarks } from './Effects'
import { Input } from './Input'
import { Light } from './Mood'
import { SHIFTS, Shift, starsFor } from './Shift'
import type { ShiftEvent } from './Shift'
import { Sound } from './Sound'
import { loadMuted, saveMuted, saveBest } from './Storage'

const STEP = 1 / 120, WHITE = 0xfff6e4, YELLOW = 0xffbe3d, INK = 0x24262c
const DUST = 0xe0bd86, CREAM = 0xfff3d6

/** A dashed yellow ring on the ground, with a dark edge so it shows on sawdust and snow. */
function ring(radius: number) {
  const g = new Batch(), n = Math.round(radius * 3) * 2, r = (a: number, d: number): [number, number] => [Math.cos(a) * d, Math.sin(a) * d]
  for (const [colour, grow, y] of [[INK, 0.1, 0], [YELLOW, 0, 0.012]]) for (let i = 0; i < n; i += 2) {
    const e = grow / radius, a = i / n * Math.PI * 2 - e, b = (i + 1.3) / n * Math.PI * 2 + e
    g.poly(colour, [r(a, radius - 0.42 - grow), r(b, radius - 0.42 - grow), r(b, radius + grow), r(a, radius + grow)], { y })
  }
  return new Mesh(g.geometry(), new MeshBasicMaterial({ vertexColors: true }))
}

/** The arrow round the truck, and the marker and ring at the target. All drawn, never felt. */
class Pointers {
  readonly root = new Group()
  private arrow = new Group()
  private marker = new Group()
  private rings = { animal: ring(3), cage: ring(BAY) }
  private tint = new MeshBasicMaterial({ color: WHITE, depthTest: false, transparent: true })
  constructor() {
    const arrow = (grow: number): [number, number][] => [[0, 1.5 + grow * 1.5], [1.25 + grow * 1.3, -0.35 - grow * 0.4], [0.5 + grow, -0.35 - grow * 0.4], [0.5 + grow, -1.2 - grow], [-0.5 - grow, -1.2 - grow], [-0.5 - grow, -0.35 - grow * 0.4], [-1.25 - grow * 1.3, -0.35 - grow * 0.4]]
    const dark = new MeshBasicMaterial({ color: INK, depthTest: false, transparent: true })
    const outline = new Mesh(new Batch().poly(INK, arrow(0.24)).geometry(), dark), face = new Mesh(new Batch().poly(WHITE, arrow(0)).geometry(), this.tint)
    outline.renderOrder = 20; face.renderOrder = 21
    this.arrow.add(outline, face)
    const cone = new Mesh(new Batch().cone(WHITE, 1, 1.5, { y: 1.5, rx: Math.PI }, 4).geometry(), this.tint), shell = new Mesh(new Batch().cone(INK, 1.32, 1.95, { y: 1.72, rx: Math.PI }, 4).geometry(), dark)
    shell.renderOrder = 18; cone.renderOrder = 19
    this.marker.add(shell, cone)
    this.root.add(this.arrow, this.marker, ...Object.values(this.rings))
  }
  update(run: Shift, truck: Vector3, time: number, visible: boolean) {
    const t = run.target, pick = t.kind === 'animal'
    const distance = Math.hypot(t.x - truck.x, t.z - truck.z) || 1, dx = (t.x - truck.x) / distance, dz = (t.z - truck.z) / distance, near = distance < 11 || run.done
    this.arrow.visible = visible && !near; this.marker.visible = visible && !pick && !run.done && !run.busy // it would hide an animal
    this.tint.color.set(pick ? WHITE : YELLOW)
    this.arrow.position.set(truck.x + dx * 6.4, 4.4, truck.z + dz * 6.4)
    this.arrow.rotation.y = Math.atan2(dx, dz); this.arrow.scale.setScalar(1.05 + Math.sin(time * 6) * 0.06)
    this.marker.position.set(t.x, 4.4 + Math.abs(Math.sin(time * 4)) * 0.9, t.z); this.marker.rotation.y = time * 2
    for (const [name, m] of Object.entries(this.rings)) {
      m.visible = visible && !run.done && name === t.kind
      m.position.set(t.x, KERB_HEIGHT + 0.04, t.z); m.rotation.y = -time * (name === 'cage' ? 0.4 : 1); m.scale.setScalar(1 + Math.sin(time * 5) * 0.03)
    }
    return near || !visible ? null : { x: this.arrow.position.x + dx * 2.6, z: this.arrow.position.z + dz * 2.6, metres: Math.max(10, Math.round(distance / 10) * 10) }
  }
}

type Mode = 'title' | 'playing' | 'paused' | 'results'

export class Game {
  readonly renderer: WebGLRenderer
  readonly input = new Input()
  readonly ui: UI
  run!: Shift
  mode: Mode = 'title'
  private scene = new Scene()
  private view = new Overhead()
  private light: Light
  private scenery?: Scenery
  private truck = new Truck()
  private beams = headlights()
  private pointers = new Pointers()
  private skids = new SkidMarks()
  private puffs = new Puffs()
  private performers = new Performers()
  private animals: AnimalModel[] = []
  private traffic: TrafficModel[] = []
  private sound?: Sound
  private muted = loadMuted()
  private bot?: Bot
  private index = 0
  private accumulator = 0
  private last = 0
  private time = 0
  private ending = 0
  private ratio = Math.min(devicePixelRatio, 2)
  private slow = 0
  private controller = new AbortController()
  private canvas: HTMLCanvasElement

  constructor(canvas: HTMLCanvasElement, parent: HTMLElement) {
    this.canvas = canvas
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.light = new Light(this.scene, this.renderer)
    this.scene.add(this.truck.root, this.pointers.root, this.beams, this.skids.mesh, this.puffs.mesh, this.performers.root)
    this.ui = new UI(parent, this.input, {
      start: i => this.start(i), resume: () => this.pause(), restart: () => this.start(this.index), menu: () => this.title(), pause: () => this.pause(), mute: () => this.mute(), preview: i => this.mood(i),
    })
    this.ui.muted(this.muted)
    const { signal } = this.controller
    const sizer = new ResizeObserver(() => this.resize())
    sizer.observe(canvas); signal.addEventListener('abort', () => sizer.disconnect())
    addEventListener('blur', () => { if (this.mode === 'playing') this.pause() }, { signal })
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.mode === 'playing') this.pause() }, { signal })
    // Tapping the road sounds the horn.
    canvas.addEventListener('pointerdown', e => { if (this.mode === 'playing') this.input.press('horn', 'tap' + e.pointerId) }, { signal })
    for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) canvas.addEventListener(type, e => this.input.release('horn', 'tap' + e.pointerId), { signal })
    // Sound needs a tap or key press first, which ?shift= skips.
    const wake = () => { if (this.mode === 'playing') this.wake() }
    addEventListener('pointerdown', wake, { signal }); addEventListener('keydown', wake, { signal })
    this.title()
    this.resize()
    this.renderer.setAnimationLoop(() => this.frame())
  }
  private resize() {
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1
    this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false)
    this.view.resize(w, h); this.view.update(this.run.vehicle, this.run.vehicle.position, 0, this.aside, true)
    this.draw()
  }
  private get aside() { return this.mode === 'title' ? innerWidth > innerHeight ? 0.2 : 0.0001 : 0 }
  private wake() {
    try { this.sound ??= new Sound(this.muted); this.sound.setActive(true) } catch { /* sound is optional */ }
  }
  /** The truck's headlamps. They come on by themselves after dark, and L switches them. */
  private lights(on: boolean) { this.beams.visible = on; this.truck.lights(on) }
  private mood(i: number) {
    const { id } = SHIFTS[i], m = this.light.set(id)
    this.scenery?.mood(m.leaves, m.glow); vehicleMood(m.glow)
    this.lights(m.glow > 0); this.beams.material.opacity = m.glow ? m.glow ** 2 : 0.6
    snow.value = id === 'snow' ? 1 : 0
  }
  private load(run: Shift) {
    this.run = run
    if (this.scenery) { this.scenery.root.removeFromParent(); dispose(this.scenery.root) }
    this.scenery = new Scenery(run.lot)
    for (const m of this.traffic) m.root.removeFromParent()
    this.traffic = run.traffic.movers.map(m => new TrafficModel(m))
    this.scene.add(this.scenery.root, ...this.traffic.map(m => m.root))
    for (const m of this.animals) m.root.removeFromParent()
    this.animals = []; this.skids.clear(); this.performers.clear()
    this.accumulator = 0; this.ending = 0; this.last = performance.now()
    this.input.clear()
  }
  title() { this.mode = 'title'; this.sound?.setActive(false); this.demo(); this.ui.title() }
  /** The bot drives the latest shift behind the title, over and over. */
  private demo() {
    const i = Math.max(0, SHIFTS.findLastIndex((_, i) => unlocked(i)))
    this.load(new Shift(SHIFTS[i])); this.bot = new Bot(this.run)
    for (let t = 0; t < 12; t += STEP) this.run.step(STEP, this.bot.input(STEP)) // start somewhere along the way
    this.run.events = []; this.mood(i)
    this.view.update(this.run.vehicle, this.run.vehicle.position, 0, this.aside, true)
  }
  start(i: number) {
    this.mode = 'playing'; this.index = i; this.bot = undefined
    this.wake(); this.sound?.play('tap')
    this.load(new Shift(SHIFTS[i])); this.mood(i); this.ui.play(this.run)
    this.view.update(this.run.vehicle, this.run.vehicle.position, 0, 0, true)
    setTimeout(() => { if (this.mode === 'playing' && this.run.time < 1) this.brief() }, 500)
  }
  pause() {
    if (this.mode === 'playing') { this.mode = 'paused'; this.ui.pause(); this.sound?.setActive(false) }
    else if (this.mode === 'paused') { this.mode = 'playing'; this.ui.play(this.run); this.sound?.setActive(true); this.last = performance.now() }
    this.input.clear()
  }
  private mute() { this.muted = !this.muted; saveMuted(this.muted); this.sound?.setMuted(this.muted); this.ui.muted(this.muted) }
  /** Says who is missing. */
  private brief() {
    const { kind } = this.run.animal, again = this.run.animals.filter(a => a.kind === kind).length > 1
    this.ui.toast(again ? `Another ${ANIMALS[kind].name} is out!` : { lion: 'The lion has escaped! Creep up on it', elephant: 'The elephant has wandered off', giraffe: 'The giraffe is loose! Go gently' }[kind])
  }
  private finish() {
    const { def, time, lost } = this.run, stars = starsFor(def, time, lost), { best, record } = saveBest(def.id, time, stars)
    this.mode = 'results'
    this.ui.results(this.index, this.run, stars, best, record, i => this.sound?.play('star', i))
    this.input.clear()
  }

  private react(e: ShiftEvent) {
    const { x, z } = e.at, s = this.run, quiet = this.mode === 'title', near = Math.max(0, 1 - Math.hypot(x - s.vehicle.position.x, z - s.vehicle.position.z) / 70)
    const say = (text: string, warn = false) => { if (!quiet) this.ui.toast(text, warn) }, sound = (...a: Parameters<Sound['play']>) => { if (!quiet) this.sound?.play(...a) }, shake = (n: number) => { if (!quiet) this.view.shake(n) }
    const a = e.animal, kind = a?.kind, name = kind && ANIMALS[kind].name
    switch (e.type) {
      case 'next': this.brief(); break
      case 'bolt': say(kind === 'lion' ? 'It ran for it! Slow down when you are close' : 'You scared it! Go gently'); sound(kind!); this.puffs.burst(a!.x, 0.3, a!.z, [DUST], 6, 0.35, 3, 0); break
      case 'aboard':
        say({ lion: 'Got the lion! It jumps off if you hit things', elephant: 'She weighs a ton. Take your time', giraffe: 'Mind the bunting, and don\'t swerve' }[kind!])
        sound('aboard'); sound(kind!); this.later(HOP, () => { const p = s.vehicle.position; this.puffs.burst(p.x, 1, p.z, [DUST, WHITE], 8, 0.3, 4); if (kind === 'elephant') shake(0.7) })
        break
      case 'caged': sound('caged'); this.later(1.05, () => this.puffs.burst(a!.x, 0.6, a!.z, [YELLOW, WHITE, CAGES[kind!].colour], 18, 0.24, 6)); say(s.home < s.def.animals.length ? `Home safe! ${s.home} of ${s.def.animals.length}` : 'Everybody is home!'); break
      case 'knock':
        sound('knock'); sound(kind!); shake(0.8); this.later(LAND, () => { this.puffs.burst(a!.x, 0.3, a!.z, [DUST], 9, 0.45, 3, 0); sound('land') })
        say(e.why === 'wobble' ? 'Too wobbly! The giraffe fell off' : `The ${name} ${e.why === 'blast' ? 'was knocked' : 'jumped'} off! Go back for it`, true); break
      case 'bump': sound('bump', e.power); if (e.power! > 2) shake(e.power! * 0.09); break
      case 'honk': sound('honk', 1, near); break
      case 'pie': case 'cannon': this.performers.fire(e.shot!); sound(e.type, 1, near)
        if (e.type === 'cannon') { this.puffs.burst(x + (e.shot!.x - x) * 0.07, 3.6, z + (e.shot!.z - z) * 0.07, [0xd8d2ca, 0xb9b2ac], 14, 0.8, 4, 0); say('Human cannonball! Look out', true) }
        break
      case 'splat': sound('splat'); shake(0.25); this.puffs.burst(x, 1.6, z, [CREAM, 0xffffff], 16, 0.26, 6); if (!quiet) this.ui.splat(); break
      case 'miss': this.performers.splat(e.at); sound('splat', 1, near * 0.5); this.puffs.burst(x, 0.3, z, [CREAM], 8, 0.2, 4); break
      case 'blast': case 'thud': sound(e.type, 1, near); shake(e.type === 'blast' ? 1.1 : near * 0.35); this.puffs.burst(x, 0.5, z, [0xe8281c, WHITE, 0x2f62b8, YELLOW], 26, 0.26, 9); this.puffs.burst(x, 0.3, z, [DUST], 8, 0.6, 4, 0); if (e.type === 'blast' && !s.lost) say('Direct hit! Bravo!', true); break
      case 'bill':
        this.puffs.burst(x, 1, z, e.bill === 'light' ? [0x8f949c, 0xffe3a6] : e.bill === 'cart' ? [0xfff0bd, 0xffd873, WHITE] : e.bill === 'cone' ? [0xf07a22, WHITE] : [0xe4574c, YELLOW, 0x3f7fb8], e.bill === 'cart' ? 34 : e.bill === 'cone' ? 6 : 14, 0.22, 7)
        sound(e.bill === 'light' || e.bill === 'cart' ? 'felled' : 'knock'); shake(e.bill === 'cone' ? 0.15 : 0.4)
        say(billed(e.bill!), true); break
      case 'done':
        sound('done'); this.puffs.burst(x, 2, z, [YELLOW, WHITE, 0xe4574c, 0x3f7fb8, 0x3d9a5f], 60, 0.28, 12); this.ending = 1.6; break
    }
  }
  /** Does something a little later, unless the shift has been left by then. */
  private later(seconds: number, f: () => void) { const s = this.run; setTimeout(() => { if (this.run === s && this.mode !== 'paused') f() }, seconds * 1000) }

  private frame() {
    const now = performance.now(), raw = (now - this.last) / 1000, dt = Math.min(0.1, raw)
    this.last = now
    if (this.input.consume('mute')) this.mute()
    if (this.input.consume('pause') && (this.mode === 'playing' || this.mode === 'paused')) this.pause()
    if (this.mode === 'paused' || document.hidden) return
    if (this.input.consume('lights') && this.mode === 'playing') { this.lights(!this.beams.visible); this.sound?.play('tap') }
    if (this.input.consume('reset') && this.mode === 'playing') { this.run.recover(); this.view.update(this.run.vehicle, this.run.vehicle.position, 0, 0, true) }
    const s = this.run, v = s.vehicle
    this.time += dt; this.accumulator += dt
    while (this.accumulator >= STEP) {
      this.input.update(STEP, v.yaw)
      s.step(STEP, this.bot ? this.bot.input(STEP) : this.input)
      this.accumulator -= STEP
    }
    for (const e of s.events.splice(0)) this.react(e)

    this.truck.update(v, this.accumulator / STEP, dt, this.time)
    this.beams.position.set(this.truck.root.position.x, 0, this.truck.root.position.z); this.beams.rotation.y = v.yaw
    this.scenery!.update(dt); this.performers.update(s.shots.flying, v.position, this.time, dt)
    s.traffic.movers.forEach((m, i) => this.traffic[i].update(m, dt))
    s.animals.forEach((a, i) => {
      if (!this.animals[i]) this.scene.add((this.animals[i] = new AnimalModel(a.kind)).root)
      this.animals[i].update(a, this.truck, s.neck.angle, this.time, dt)
    })
    if (this.mode === 'playing' && s.aboard?.kind === 'giraffe' && s.neck.wobble > 0.8) this.sound?.play('wobble')
    this.skids.update(v)
    this.smoke(dt)
    this.puffs.update(dt)
    this.view.look = s.busy || s.done ? { x: s.animal.x, y: 0, z: s.animal.z + 6 } : undefined // watch it go in
    const at = this.truck.root.position
    this.view.update(v, at, dt, this.aside)
    const label = this.pointers.update(s, at, this.time, this.mode === 'playing')
    if (this.mode === 'playing') {
      this.sound?.update(v, this.input.throttle, this.input.isHeld('horn'))
      const p = label && new Vector3(label.x, 4, label.z).project(this.view.camera)
      this.ui.update(s, p && { x: (p.x + 1) / 2 * this.canvas.clientWidth, y: (1 - p.y) / 2 * this.canvas.clientHeight, metres: label.metres })
      if (s.done && (this.ending -= dt) <= 0) this.finish()
    } else this.sound?.update(v, 0, false)
    if (this.mode === 'title' && s.done && (this.ending -= dt) <= 0) this.demo()
    this.draw()
    this.adapt(raw)
  }
  private smoke(dt: number) {
    const v = this.run.vehicle, f = v.forward, turf = snow.value ? 0xeaf0ff : 0xc9a670
    v.wheels.forEach((w, i) => { if (w.grounded && w.surface.drag > 2 && v.speed > 3 && Math.random() < dt * v.speed * 0.9) this.puffs.add(w.point.x, 0.2, w.point.z, turf, 0.4 + Math.random() * 0.5, 0.9, v.velocity.x * 0.1, 0.6, v.velocity.z * 0.1)
      if (w.skid > 0.25 && w.grounded && Math.random() < dt * 26) this.puffs.add(w.point.x, 0.25, w.point.z, 0xf0ebe0, 0.32 + Math.random() * 0.4, 0.75, v.velocity.x * 0.18 + (i % 2 ? 1 : -1) * f.z * 0.6, 0.7, v.velocity.z * 0.18 - (i % 2 ? 1 : -1) * f.x * 0.6) })
    if (Math.random() < dt * (this.input.throttle && this.mode === 'playing' ? 9 : 2.5)) { // exhaust, from the stack behind the cab
      const x = v.position.x + f.x * 1.68 - f.z * 1.22, z = v.position.z + f.z * 1.68 + f.x * 1.22
      this.puffs.add(x, 3.3, z, 0x8d8a88, 0.2 + Math.random() * 0.14, 0.7, 0, 1.4, 0)
    }
  }
  private draw() { this.light.follow(this.view.focus, this.view.reach); this.renderer.render(this.scene, this.view.camera) }
  /** Lowers the resolution, a step at a time, if the device can't keep up. */
  private adapt(raw: number) {
    this.slow = raw > 0.2 ? this.slow : this.slow * 0.98 + raw * 0.02
    if (this.slow > 1 / 45 && this.ratio > 1) { this.ratio = Math.max(1, this.ratio - 0.25); this.slow = 1 / 60; this.renderer.setPixelRatio(this.ratio); this.draw() } // not resize(), which makes the camera jump
  }
  /** For development and artwork: brings this animal straight to the truck. */
  fetch(kind: AnimalKind) { const s = this.run, a = s.animal; Object.assign(a, { kind }); a.board(); a.age = 9; s.vehicle.carry(kind); this.animals.pop()?.root.removeFromParent() }
  dispose() { this.controller.abort(); this.renderer.setAnimationLoop(null); this.input.dispose(); this.sound?.dispose(); if (this.scenery) dispose(this.scenery.root); this.renderer.dispose(); this.ui.root.remove() }
}
