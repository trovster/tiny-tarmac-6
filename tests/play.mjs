// Lets the bot play whole shifts and prints how it got on: node tests/play.mjs
import { modules } from './harness.mjs'
const { server, result: [{ Shift, SHIFTS }, { Bot }] } = await modules(['game/Shift', 'game/Bot'])
const DT = 1 / 120
for (const base of SHIFTS) for (const def of [base, { ...base, traffic: 0 }]) {
  const shift = new Shift(def), bot = new Bot(shift), n = {}, homes = []
  let lean = 0, wobble = 0, wait = 0
  while (!shift.done && shift.time < 900) {
    shift.step(DT, bot.input(DT)); lean = Math.max(lean, Math.abs(shift.vehicle.lean)); if (shift.aboard?.kind === 'giraffe') wobble = Math.max(wobble, shift.neck.wobble)
    for (const e of shift.events.splice(0)) { n[e.type] = (n[e.type] ?? 0) + 1; if (e.type === 'aboard' || e.type === 'caged') homes.push(`${e.type === 'aboard' ? e.animal.kind : 'home'} ${shift.time.toFixed(0)}`); if (e.type === 'knock') homes.push(`LOST (${e.why})`); if (e.type === 'bill') homes.push(`£ ${e.bill} ${e.at.x.toFixed(0)},${e.at.z.toFixed(0)}`) }
    wait = Math.max(wait, ...shift.traffic.movers.map(m => m.blocked))
  }
  console.log(def.name.padEnd(11), `traffic ${def.traffic}`, shift.done ? 'done' : 'STUCK', `${shift.time.toFixed(1)}s`, `(${homes.join(', ')})`, `lost ${shift.lost}`, `owed £${shift.owed}`, `lean ${(lean * 57.3).toFixed(0)}°`, `wobble ${wobble.toFixed(2)}`, `longest traffic wait ${wait.toFixed(0)}s`, JSON.stringify(n))
}
await server.close()
