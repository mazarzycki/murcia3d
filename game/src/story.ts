import type { Collision, Vec } from './collision'
import type { Navigation } from './navigation'
import { Person } from './pedestrians'
import type { Look } from './people'
import { steerTo } from './traffic'
import { Vehicle } from './vehicle'
import type { Wallet } from './wallet'

export type Line = [who: string, text: string]
type At = [x: number, z: number]
interface Step {
  /** go: be there. find: solve a riddle. follow: stay behind the van. lose: shake off the police. */
  do: 'go' | 'find' | 'follow' | 'lose'
  task: string
  at?: At
  to?: At // where the van goes
  who?: string // who waits there
  name?: string // on the map
  talk?: Line[] // said on arrival
  limit?: boolean // against the clock
  foot?: boolean // only on foot
  carry?: string // loaded from here until the end of the mission
  fragile?: boolean
}
export interface Mission { title: string; prize: number; intro: Line[]; steps: Step[]; outro: Line[] }

const LOLA: At = [-361, -53], WAREHOUSE: At = [207, 201], CATHEDRAL: At = [-120, 5]
export const MISSIONS: Mission[] = [
  { title: 'Lemons for Lola', prize: 30,
    intro: [['Lola', '“You can drive? Perfect! I am opening my grandmother’s bar again, and I have no lemons and no car.”'], ['Lola', '“Find any car and fetch a crate from Paco, at the Saavedra Fajardo market.”']],
    steps: [
      { do: 'go', at: [122, -341], who: 'Paco', name: 'Paco', task: 'Fetch the lemons from Paco', talk: [['Paco', '“For Lola? Only the best of the huerta! Hurry, she wants to cook at noon.”']] },
      { do: 'go', at: LOLA, name: 'Lola', task: 'Bring the lemons to Lola', limit: true, carry: 'Lemons' },
    ],
    outro: [['Lola', '“Smell that! We use the leaves too: for paparajotes, my grandmother’s speciality. Stay close, I will need you.”']] },
  { title: 'Handle with care', prize: 45,
    intro: [['Lola', '“Now I need eggs, a lot of them. Carmen keeps hens and is waiting by the river, on Avenida Teniente Flomesta.”'], ['Lola', '“Drive gently on the way back. I ordered eggs, not an omelette.”']],
    steps: [
      { do: 'go', at: [60, 180], who: 'Carmen', name: 'Carmen', task: 'Fetch the eggs from Carmen', talk: [['Carmen', '“Three hundred, laid this morning. Every bump breaks a few, so be careful!”']] },
      { do: 'go', at: LOLA, name: 'Lola', task: 'Bring the eggs to Lola in one piece', carry: 'Eggs', fragile: true },
    ],
    outro: [['Lola', '“Well done, the eggs are fine. But look at my kitchen!”'], ['Lola', '“Grandmother’s recipe book is gone! The neighbour saw a white van in front of the door.”']] },
  { title: 'Three secrets', prize: 40,
    intro: [['Lola', '“Without the book I need her three friends. Grandmother told each of them one secret, and left me a riddle for each.”'], ['Lola', '“Every riddle you solve without help is worth €20 to me.”']],
    steps: [
      { do: 'find', at: [-394, 35], who: 'Anselmo', task: 'The city once kept its grain here. Now pictures hang between the columns.', talk: [['Anselmo', '“The first secret: let the batter rest for an hour. Lola’s grandmother made me swear it.”']] },
      { do: 'find', at: [-269, 95], who: 'Fina', task: 'The oldest bridge, where a Virgin looks after everyone who crosses.', talk: [['Fina', '“The second secret: only tender leaves, picked in the shade.”']] },
      { do: 'find', at: [309, -136], who: 'Ginés', task: 'A piece of the old city wall, close to the church of Santa Eulalia.', talk: [['Ginés', '“The third secret: sugar and cinnamon at the very end, while they are hot.”'], ['Ginés', '“Funny. A man in a white van asked me the same this morning. Gaspar, the caterer.”']] },
    ],
    outro: [['Lola, on the phone', '“Gaspar! He wants to win the contest at the Cathedral with our recipe. Come back, we need a plan.”']] },
  { title: 'The white van', prize: 60,
    intro: [['Lola', '“Gaspar’s van is parked by the Mercado de Verónicas. Follow it and find out where he keeps my book.”'], ['Lola', '“Not too close, or he will notice. Not too far, or you will lose him.”']],
    steps: [
      { do: 'go', at: [-424, 2], name: 'Mercado de Verónicas', task: 'Drive to the Mercado de Verónicas' },
      { do: 'follow', at: [-424, 2], to: WAREHOUSE, task: 'Follow the white van' },
    ],
    outro: [['You, on the phone', '“He went into a warehouse by Plaza de la Cruz Roja. There is a book on the table by the window.”'], ['Lola, on the phone', '“That is it! Come and see me, but do nothing stupid without me.”']] },
  { title: 'Back where it belongs', prize: 80,
    intro: [['Lola', '“The book is ours, so we take it back. Park near the warehouse and walk in as if you work there.”'], ['Lola', '“Gaspar will surely call the police, so have your car ready.”']],
    steps: [
      { do: 'go', at: WAREHOUSE, who: 'Gaspar', name: 'Warehouse', foot: true, task: 'Walk to the warehouse and take the book', talk: [['Gaspar', '“Hey! Put that down! Police! Police!”']] },
      { do: 'lose', task: 'Lose the police', carry: 'Book' },
      { do: 'go', at: LOLA, name: 'Lola', task: 'Bring the book to Lola' },
    ],
    outro: [['Lola', '“Every page is still here, even the stains. I showed the police her name on the first page, so that is settled.”'], ['Lola', '“Tomorrow is the contest. Rest a little.”']] },
  { title: 'The contest', prize: 250,
    intro: [['Lola', '“The paparajotes are in your car and the jury is waiting near the Cathedral. They must arrive hot and whole!”'], ['Lola', '“But I am out of cinnamon. Ginés has some, he is waiting near the Teatro Circo. Go!”']],
    steps: [
      { do: 'go', at: [23, -478], who: 'Ginés', name: 'Ginés', task: 'Get the cinnamon from Ginés', limit: true, carry: 'Paparajotes', fragile: true, talk: [['Ginés', '“Cinnamon at the very end, remember? Now run!”']] },
      { do: 'go', at: CATHEDRAL, who: 'Judge', name: 'The jury', task: 'Bring the paparajotes to the jury', limit: true },
    ],
    outro: [['Judge', '“Crisp, hot, and the cinnamon at the very end. The first prize goes to Lola!”'], ['Gaspar', '“Next year…”'], ['Lola', '“Grandmother would be proud of you. From today you eat for free in every bar on the map.”']] },
  { title: 'Kick-off', prize: 120,
    intro: [['Lola', '“Old players of the club meet for a friendly at La Condomina, the ground where Real Murcia played until 2006.”'], ['Lola', '“The real matches are at Nueva Condomina now, but tonight everyone is coming to the old one. And they are hungry!”'], ['Lola', '“Take these paparajotes to Toñín at the gate, hot and whole, before the kick-off.”']],
    steps: [{ do: 'go', at: [624, -195.6], who: 'Toñín', name: 'La Condomina', task: 'Take the paparajotes to La Condomina', limit: true, carry: 'Paparajotes', fragile: true }],
    outro: [['Toñín', '“Just in time! I have opened this gate for forty years, and nobody ever brought me paparajotes.”'], ['Toñín', '“Go in and watch the match. When it is over the pitch is free, so try to beat our keeper from the penalty spot!”']] },
]
const LOOKS: Record<string, Look> = {
  Lola: { shirt: 0xc8372d, trousers: 0x24262b, skin: 0xe0ac84, hair: 0x1d1512, long: true, size: 0.96, woman: true, own: true, model: 5 },
  Paco: { shirt: 0x3f7a5a, trousers: 0x5b5f66, skin: 0xc98d64, hair: 0x8d8a86, long: false, size: 1, beard: true, model: 18 },
  Carmen: { shirt: 0xe2a63b, trousers: 0x2f4a66, skin: 0xe0ac84, hair: 0x8d8a86, long: true, size: 0.94, woman: true, style: 'bun', model: 6 },
  Anselmo: { shirt: 0x2f5d8a, trousers: 0x24262b, skin: 0xf0c8a4, hair: 0xb8b5b0, long: false, size: 0.97, model: 23 },
  Fina: { shirt: 0x7a4f79, trousers: 0x24262b, skin: 0xf0c8a4, hair: 0xb8b5b0, long: true, size: 0.92, woman: true, style: 'curls', model: 13 },
  Ginés: { shirt: 0xf3efe4, trousers: 0x8a7458, skin: 0xc98d64, hair: 0x3a2618, long: false, size: 1.04, own: true, model: 15 },
  Gaspar: { shirt: 0x2b2d33, trousers: 0x2b2d33, skin: 0xe0ac84, hair: 0x1d1512, long: false, size: 1.06, beard: true, model: 27 },
  Toñín: { shirt: 0xa3242b, trousers: 0x2b2d33, skin: 0xd9a077, hair: 0xb8b5b0, long: false, size: 0.98, own: true, model: 24 },
  Judge: { shirt: 0x1f2f5a, trousers: 0x24262b, skin: 0xe0ac84, hair: 0x8d8a86, long: false, size: 1, model: 16 },
}
type Target = Vec & { name: string }

export class Story {
  mission: Mission | null = null
  at = 0
  /** Seconds left, or null without a clock. */
  left: number | null = null
  carry = ''
  whole = 1 // how much of a fragile load survives
  target: Target | null = null
  van: Vehicle | null = null
  folk: Person[] = []
  home: Vec & { person: Person; road: Vec }
  private fragile = false
  private spot: (Vec & { person: Person | null; road: Vec }) | null = null
  private solved = 0
  private path: Vec[] = []
  private i = 0
  private close = 0
  private far = 0
  private stuck = 0
  private back = 0
  private wait = 0 // before the van leaves
  private paused = false // while people talk
  onTalk = (_: Line[], then: () => void) => then()
  onTarget = (_: Target | null) => {}
  onTask = (_: string, __: boolean) => {}
  onFail = (_: string, __: Mission) => {}
  onWin = (_: Mission, __: number) => {}
  onAlarm = () => {}
  say = (_: string) => {}

  constructor(private net: Navigation, private world: Collision, private cars: Vehicle[], private wallet: Wallet) {
    const h = this.place(LOLA, 'Lola')
    this.home = { ...h, person: h.person! }
    this.folk.push(this.home.person)
  }
  get done() { return this.wallet.p.story }
  get finished() { return this.done >= MISSIONS.length }
  /** Lola's reward after the contest: free food. */
  get freeFood() { return this.done >= 6 }
  get nextUp() { return MISSIONS[this.done] ?? null }
  get now() { return this.mission?.steps[this.at] ?? null }
  get riddle() { return this.now?.do === 'find' && !this.target }

  /** The kerb next to a spot, where a car can stop and a person can stand. */
  private place([x, z]: At, who?: string) {
    const s = this.net.spot({ x, z }, true)
    let at = { x: s.x, z: s.z }
    search: for (const more of [1.3, 0.8, 0.4, 0, -0.5]) for (const side of [-1, 1]) {
      const o = (s.w / 2 + more) * side, p = { x: s.x + Math.cos(s.heading) * o, z: s.z - Math.sin(s.heading) * o }
      if (this.world.isFree(p.x, p.z, 0.4) && this.world.clear(s, p, 0.5) === 1) { at = p; break search } // free, and not behind a wall
    }
    let person: Person | null = null
    if (who) {
      person = new Person(LOOKS[who])
      Object.assign(person, at, { heading: Math.atan2(s.x - at.x, s.z - at.z) })
    }
    return { ...at, person, road: { x: s.x, z: s.z } }
  }

  begin(me: Vec, skipIntro = false) {
    const m = this.nextUp
    if (!m || this.mission) return
    this.mission = m
    this.at = this.solved = 0
    this.spot = null
    this.whole = 1
    this.carry = ''
    this.fragile = false
    this.paused = true
    const go = () => { this.paused = false; this.enter(0, me) }
    if (skipIntro) go()
    else this.onTalk(m.intro, go)
  }
  private aim(t: Target | null) { this.target = t; this.onTarget(t) }

  private enter(i: number, me: Vec) {
    this.at = i
    const s = this.now!
    this.left = null
    this.spot = null
    this.close = this.far = this.stuck = this.back = 0
    if (s.carry) { this.carry = s.carry; this.fragile = !!s.fragile }
    if (s.do === 'follow') {
      const from = this.net.spot({ x: s.at![0], z: s.at![1] }, true), r = this.net.route(from, this.net.spot({ x: s.to![0], z: s.to![1] }, true), true)!
      this.path = r.points
      let k = 1, run = 0 // the van stands a little further down the road
      while (k < this.path.length - 1 && (run += Math.hypot(this.path[k].x - this.path[k - 1].x, this.path[k].z - this.path[k - 1].z)) < 30) k++
      const a = this.path[k - 1], b = this.path[k]
      this.i = k
      this.wait = 8
      this.van = new Vehicle(b.x, b.z, Math.atan2(b.x - a.x, b.z - a.z), 0xf6f6f2, 3)
      this.van.lit = true
      this.cars.push(this.van)
      this.aim({ x: b.x, z: b.z, name: 'White van' })
    } else if (s.do === 'lose') {
      this.aim(null)
      this.onAlarm()
    } else {
      const own = s.at === LOLA
      this.spot = own ? this.home : this.place(s.at!, s.who)
      if (!own && this.spot.person) this.folk.push(this.spot.person)
      if (s.do === 'find') this.aim(null)
      else {
        this.aim({ ...(s.foot ? { x: this.spot.x, z: this.spot.z } : this.spot.road), name: s.name! })
        if (s.limit) this.left = Math.round(28 + (this.net.route(me, this.spot.road, true)?.metres ?? 600) / 6.4)
      }
    }
    this.onTask(s.task, s.do === 'find')
  }
  /** Shows the way to the answer of a riddle. */
  help() {
    if (!this.riddle || !this.spot) return
    this.solved--
    this.aim({ ...this.spot.road, name: this.now!.who! })
  }
  shake(much: number) {
    if (!this.mission || !this.fragile) return
    this.whole = Math.max(0, this.whole - much)
    this.say(`Careful! ${Math.round(this.whole * 100)}% still whole`)
    if (this.whole <= 0.3) this.fail('Too much is broken')
  }
  stop() {
    this.mission = null
    this.left = null
    this.paused = false
    this.aim(null)
  }
  fail(why: string) {
    const m = this.mission
    if (!m) return
    this.stop()
    this.onFail(why, m)
  }
  private next(me: Vec) {
    const m = this.mission!, s = this.now!, last = this.at === m.steps.length - 1, talk = [...(s.talk ?? []), ...(last ? m.outro : [])]
    if (s.do === 'find') this.solved++
    this.left = null
    const go = () => {
      this.paused = false
      if (this.mission !== m) return
      if (!last) return this.enter(this.at + 1, me)
      const prize = m.prize + Math.max(0, this.solved) * 20
      this.stop()
      this.wallet.p.story++
      this.wallet.earn(prize)
      this.onWin(m, prize)
    }
    if (!talk.length) return go()
    this.paused = true
    this.onTalk(talk, go)
  }

  step(dt: number, car: Vehicle | null, me: Vec & { y: number }, stars: number, hidden: (x: number, z: number) => boolean) {
    for (const p of this.folk) {
      const d = Math.hypot(me.x - p.x, me.z - p.z)
      if (d < 25) p.heading = Math.atan2(me.x - p.x, me.z - p.z)
      const waits = p === this.home.person ? (!this.mission && !this.finished) || this.spot === this.home : p === this.spot?.person
      p.wave = waits && d > 5 && d < 40 ? 1 : 0
    }
    if (this.van && this.now?.do !== 'follow' && hidden(this.van.x, this.van.z) && this.van !== car) {
      this.cars.splice(this.cars.indexOf(this.van), 1)
      this.van = null
    }
    const s = this.now
    this.folk = this.folk.filter(p => p === this.home.person || (this.mission && p === this.spot?.person) || Math.hypot(me.x - p.x, me.z - p.z) < 70)
    if (!s || this.paused) return
    if (this.left !== null && (this.left -= dt) <= 0) return this.fail('Too late')
    if (s.do === 'lose') { if (!stars) this.next(me); return }
    if (s.do === 'follow') return this.chase(dt, car, me)
    const p = this.spot!, slow = !car || Math.abs(car.speed) < 1.2
    if (car) {
      if (Math.hypot(p.road.x - car.x, p.road.z - car.z) > 10 || !slow) return
      if (s.foot) { if ((this.close -= dt) < 0) { this.close = 6; this.say('Get out and walk') } return }
      this.next(me)
    } else if (me.y === 0 && Math.hypot(p.x - me.x, p.z - me.z) < 3.2) {
      if (s.do === 'go' && !s.who && s.name !== 'Lola') { if ((this.close -= dt) < 0) { this.close = 8; this.say('You need a car for this') } return }
      this.next(me)
    }
  }

  /** The van drives its route and waits a little when you fall behind. */
  private chase(dt: number, car: Vehicle | null, me: Vec) {
    const v = this.van!, end = this.path[this.path.length - 1], gap = Math.hypot(me.x - v.x, me.z - v.z)
    Object.assign(this.target!, { x: v.x, z: v.z })
    if (Math.hypot(end.x - v.x, end.z - v.z) < 12) { v.vx = v.vz = 0; return this.next(me) }
    if ((this.wait -= dt) > 0) return // time to turn the car around
    if (gap < 9 && v.speed > 2) { if (this.close === 0) this.say('Too close! He will notice you'); if ((this.close += dt) > 6) return this.fail('Gaspar noticed you') } else this.close = Math.max(0, this.close - dt * 0.4)
    if (gap > 95) { if (this.far === 0) this.say('You are losing him!'); if ((this.far += dt) > 10) return this.fail('You lost the van') } else this.far = 0
    while (this.i < this.path.length - 1 && Math.hypot(this.path[this.i].x - v.x, this.path[this.i].z - v.z) < 4 + v.speed * 0.25) this.i++
    if (this.back > 0) { this.back -= dt; v.step(dt, { throttle: -1, steer: this.i % 2 ? 0.7 : -0.7, handbrake: false }, this.world); return }
    const t = this.path[this.i], n = this.path[this.i + 1], left = Math.hypot(t.x - v.x, t.z - v.z)
    let goal = gap > 70 ? 2.5 : gap > 45 ? 7.5 : gap < 16 ? 12 : 10
    if (n) {
      const a = Math.atan2(t.x - v.x, t.z - v.z), b = Math.atan2(n.x - t.x, n.z - t.z), turn = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)))
      goal = Math.min(goal, Math.sqrt((9 - Math.min(5.5, turn * 5)) ** 2 + 13 * Math.max(0, left - 4)))
    }
    if (this.stuck < 7) for (const c of this.cars) { // queue behind others, but not forever
      if (c === v || c === car) continue
      const dx = c.x - v.x, dz = c.z - v.z, ahead = dx * Math.sin(v.heading) + dz * Math.cos(v.heading), side = Math.abs(dx * Math.cos(v.heading) - dz * Math.sin(v.heading))
      if (ahead > 0 && ahead < 6 + v.speed && side < 1.7) goal = Math.min(goal, ahead < 6 ? 0 : Math.max(1.5, c.speed))
    }
    steerTo(v, t, goal, dt, this.world, 2.6)
    this.stuck = v.speed < 0.6 ? this.stuck + dt : this.stuck > 7 && v.speed < 3 ? this.stuck : 0
    if (this.stuck > 9) { this.back = 1.1; this.stuck = 5.5 }
  }
}
