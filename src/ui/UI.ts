import { icons } from '../game/icons'
import type { Control, Input } from '../game/Input'
import { BILLS, SHIFTS } from '../game/Shift'
import type { Shift } from '../game/Shift'
import { loadBest, loadSteering, saveSteering } from '../game/Storage'
import type { Best, Steering } from '../game/Storage'
import type { Bill } from '../world/Lot'
import { LOGO } from './logo'

export const clockTime = (s: number) => { const t = Math.floor(s * 10 + 1e-6); return `${Math.floor(t / 600)}:${String(Math.floor(t / 10) % 60).padStart(2, '0')}.${t % 10}` }
const pounds = (n: number) => `£${n.toLocaleString('en-GB')}`
export const billed = (b: Bill) => `${BILLS[b].why}: −${pounds(BILLS[b].cost)}`
/** ?unlock opens every shift. Never saved. */
export const unlocked = (i: number) => i === 0 || new URLSearchParams(globalThis.location?.search).has('unlock') || !!loadBest(SHIFTS[i - 1].id)
const BREAKS: Record<string, string> = { matinee: 'Ice cream time', parade: 'Toffee apple time', night: 'Interval', snow: 'Mince pie time' }
export interface Actions { start(i: number): void; resume(): void; restart(): void; menu(): void; pause(): void; mute(): void; preview(i: number): void }

const starRow = (stars: boolean[]) => `<span class="stars" aria-label="${stars.filter(Boolean).length} of 3 stars">${stars.map(s => `<i class="${s ? 'on' : ''}">${icons.star}</i>`).join('')}</span>`
const pad = (control: Control, label: string, icon: string, text = '') => `<button class="pad ${control}" data-control="${control}" aria-label="${label}">${icon}${text && `<span>${text}</span>`}</button>`

export class UI {
  readonly root = document.createElement('div')
  private $ = <T extends HTMLElement>(s: string) => this.root.querySelector<T>(s)!
  private clock = ''
  private load = ''
  private toastTimer = 0
  private steering: Steering = loadSteering()

  private actions: Actions
  constructor(parent: HTMLElement, input: Input, actions: Actions) {
    this.actions = actions
    this.root.className = 'ui'
    this.root.innerHTML = `
      <section class="title" aria-label="Title screen">
        <div class="lockup">${LOGO}</div>
        <div class="levels"></div>
        <p class="keys"><span><kbd>← → ↑ ↓</kbd> or <kbd>WASD</kbd> Drive</span><span><kbd>Space</kbd> Handbrake</span><span><kbd>H</kbd> Horn</span><span><kbd>L</kbd> Lights</span><span><kbd>R</kbd> Reset</span></p>
      </section>
      <div class="pies" aria-hidden="true"></div>
      <section class="hud" aria-label="Show">
        <div class="card load"><div class="slots"></div></div>
        <div class="card time"><b>0:00.0</b><span class="bill"></span></div>
        <div class="neck" role="meter" aria-label="Wobble" aria-valuemin="0" aria-valuemax="100"><b>Wobble</b><span><i></i></span></div>
        <div class="distance"></div>
        <div class="toast" role="status" aria-live="polite"></div>
      </section>
      <nav class="tools" aria-label="Game controls"><button class="mute"></button><button class="pause" aria-label="Pause">${icons.pause}</button></nav>
      <div class="touch-controls">
        <div class="steer">${pad('left', 'Steer left', icons.left)}${pad('right', 'Steer right', icons.right)}</div>
        <div class="stick" aria-label="Thumbstick: push the way you want to go"><i></i></div>
        <div class="pedals">${pad('handbrake', 'Handbrake', icons.handbrake)}${pad('brake', 'Brake and reverse', icons.down, 'Brake')}${pad('throttle', 'Drive', icons.up, 'Drive')}</div>
        ${pad('reset', 'Reset the truck', icons.reset)}
      </div>
      <section class="sheet paused" aria-label="Paused" hidden><div>
        <h2></h2>
        <button class="big resume">${icons.play} Carry on</button>
        <button class="big plain restart">${icons.reset} Restart show</button>
        <fieldset class="steering"><legend>Steering</legend>${(['buttons', 'stick'] as const).map(s => `<label><input type="radio" name="steering" value="${s}"><span>${s === 'stick' ? 'Thumbstick' : 'Buttons'}</span></label>`).join('')}</fieldset>
        <button class="link menu">Leave the circus</button>
      </div></section>
      <section class="sheet results" aria-label="Results" hidden><div>
        <h2></h2>
        <ol class="won"></ol>
        <dl></dl>
        <button class="big next"></button>
        <button class="big plain restart">${icons.reset} Put it on again</button>
        <button class="link menu">Leave the circus</button>
      </div></section>`
    parent.append(this.root)
    this.root.querySelectorAll<HTMLElement>('[data-control]').forEach(el => input.bind(el, el.dataset.control as Control))
    input.bindStick(this.$('.stick'))
    const on = (s: string, f: () => void) => this.root.querySelectorAll(s).forEach(el => el.addEventListener('click', f))
    on('.resume', actions.resume); on('.restart', actions.restart); on('.menu', actions.menu); on('.pause', actions.pause); on('.mute', actions.mute)
    this.root.querySelectorAll<HTMLInputElement>('[name=steering]').forEach(el => { el.checked = el.value === this.steering; el.addEventListener('change', () => { this.steering = el.value as Steering; saveSteering(this.steering); this.applySteering() }) })
    this.applySteering()
    const touch = () => document.body.classList.add('touch')
    if (matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).get('touch') === '1') touch()
    addEventListener('touchstart', touch, { once: true, passive: true })
    this.root.addEventListener('contextmenu', e => e.preventDefault())
  }
  private applySteering() { document.body.classList.toggle('sticks', this.steering === 'stick') }

  private screen(name: 'title' | 'playing' | 'paused' | 'results') {
    document.body.dataset.screen = name
    this.$('.paused').hidden = name !== 'paused'; this.$('.results').hidden = name !== 'results'
    this.$('.title').inert = name !== 'title'
  }
  title() {
    this.screen('title')
    const list = this.$('.levels')
    list.innerHTML = SHIFTS.map((s, i) => {
      const best = loadBest(s.id), free = unlocked(i)
      return `<button class="level ${s.id}" ${free ? '' : 'disabled'}><b>${s.name}</b><small>${free ? best ? `best ${clockTime(best.time)}` : `beat ${clockTime(s.par)}` : `Finish ${SHIFTS[i - 1].name} first`}</small>${free ? starRow(best?.stars ?? [false, false, false]) : `<span class="lock">${icons.lock}</span>`}</button>`
    }).join('')
    list.querySelectorAll('button').forEach((el, i) => {
      el.addEventListener('click', () => this.actions.start(i))
      if (!el.disabled) for (const type of ['pointerenter', 'focus']) el.addEventListener(type, () => this.actions.preview(i))
    })
  }
  play(shift: Shift) { this.load = ''; this.$('.pies').replaceChildren(); this.update(shift, null); this.screen('playing'); this.toast(''); if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }
  pause() { this.$('.paused h2').textContent = BREAKS[document.body.dataset.mood ?? ''] ?? 'Tea break'; this.screen('paused'); this.$('.resume').focus({ preventScroll: true }) }
  results(index: number, shift: Shift, stars: boolean[], best: Best, record: boolean, onStar: (i: number) => void) {
    this.screen('results')
    const def = shift.def, next = index + 1 < SHIFTS.length, el = this.$('.results')
    el.querySelector('h2')!.textContent = stars.every(Boolean) && !shift.owed ? 'Standing ovation!' : 'What a show!'
    el.querySelector('.won')!.innerHTML = ['Everybody home', `Under ${clockTime(def.par)}`, 'No falls'].map((t, i) => `<li class="${stars[i] ? 'on' : ''}" style="--i:${i}"><i>${icons.star}</i>${t}</li>`).join('')
    el.querySelector('dl')!.innerHTML = [
      ['Time', `${clockTime(shift.time)}${record ? ' <mark>New best</mark>' : ''}`], ...(record || best.time === shift.time ? [] : [['Best', clockTime(best.time)]]), ['Fell off the truck', shift.lost], ['Custard pies', shift.pies],
      ...(Object.keys(BILLS) as Bill[]).filter(b => shift.hits[b]).map(b => [BILLS[b].why, `${shift.hits[b]} hit${shift.hits[b] > 1 ? 's' : ''} · ${pounds(shift.hits[b] * BILLS[b].cost)}`]),
    ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')
    const button = el.querySelector<HTMLButtonElement>('.next')!
    button.hidden = !next
    button.innerHTML = next ? `${icons.play} ${SHIFTS[index + 1].name}` : ''
    button.onclick = () => this.actions.start(index + 1)
    stars.forEach((s, i) => { if (s) setTimeout(() => { if (document.body.dataset.screen === 'results') onStar(i) }, 350 + i * 260) })
    el.querySelector<HTMLElement>(next ? '.next' : '.restart')!.focus({ preventScroll: true })
  }
  muted(on: boolean) { const b = this.$('.mute'); b.innerHTML = on ? icons.muted : icons.sound; b.setAttribute('aria-label', on ? 'Unmute' : 'Mute') }
  toast(text: string, warn = false) {
    const el = this.$('.toast')
    clearTimeout(this.toastTimer)
    el.className = 'toast'; void el.offsetWidth
    el.textContent = text; if (!text) return
    el.classList.add('show'); el.classList.toggle('warn', warn)
    this.toastTimer = window.setTimeout(() => el.classList.remove('show'), 2600)
  }
  /** A custard pie in the windscreen, which slides off after a while. */
  splat() {
    const el = document.createElement('i'), blob = (x: number, y: number, r: number) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(0)}"/>`
    const drops = Array.from({ length: 11 }, (_, i) => { const a = i / 11 * Math.PI * 2 + Math.random() * 0.4, d = 30 + Math.random() * 14; return blob(50 + Math.cos(a) * d, 50 + Math.sin(a) * d, 4 + Math.random() * 7) + blob(50 + Math.cos(a) * 20, 50 + Math.sin(a) * 20, 15) }).join('')
    el.innerHTML = `<svg viewBox="0 0 100 100"><g fill="#f0b75a" transform="translate(1 2)">${drops}</g><g fill="#fff6dc">${drops}${blob(50, 50, 24)}</g><circle cx="57" cy="44" r="6" fill="#e8281c"/></svg>`
    el.style.left = `${18 + Math.random() * 64}%`; el.style.top = `${22 + Math.random() * 46}%`
    el.addEventListener('animationend', () => el.remove()); setTimeout(() => el.remove(), 5000) // in case animations are off
    const pies = this.$('.pies'); pies.append(el); if (pies.childElementCount > 3) pies.firstElementChild!.remove()
  }
  /** Called every frame; only touches the page when something has changed. */
  update(shift: Shift, label: { x: number; y: number; metres: number } | null) {
    const time = clockTime(shift.time)
    if (time !== this.clock) this.$('.time b').textContent = this.clock = time
    // Everyone who has got out: home, being looked for, or not missed yet.
    const { def, animals, aboard, home } = shift, load = `${def.id}${home}${animals.length}${!!aboard}`
    if (load !== this.load) {
      this.load = load
      this.$('.slots').innerHTML = def.animals.map((kind, i) => `<i class="${i < home ? 'on' : i === animals.length - 1 ? aboard ? 'on next' : 'next' : ''}">${icons[kind]}</i>`).join('')
      this.$('.slots').setAttribute('aria-label', `${home} of ${def.animals.length} home`)
    }
    const neck = this.$('.neck'), tall = aboard?.kind === 'giraffe', wobble = tall ? shift.neck.wobble : 0
    neck.classList.toggle('show', tall); neck.classList.toggle('danger', wobble > 0.75)
    neck.querySelector('i')!.style.scale = `${wobble.toFixed(2)} 1`; neck.setAttribute('aria-valuenow', String(Math.round(wobble * 20) * 5))
    const bill = [shift.lost && `${shift.lost} fell off`, shift.owed && `−${pounds(shift.owed)}`].filter(Boolean).join(' · ')
    if (this.$('.bill').textContent !== bill) this.$('.bill').textContent = bill
    const d = this.$('.distance')
    d.style.opacity = label ? '1' : '0'
    if (label) { d.style.translate = `calc(${label.x}px - 50%) calc(${label.y}px - 50%)`; const m = `${label.metres} m`; if (d.textContent !== m) d.textContent = m }
  }
}
