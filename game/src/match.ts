import type { Collision, Vec } from './collision'
import type { Navigation } from './navigation'
import { Person } from './pedestrians'
import { randomLook } from './people'
import { gate, headingOf, OUTER, PITCH, toWorld } from './stadium'

export type Phase = 'before' | 'play' | 'after'
const LONG: Record<Phase, number> = { before: 110, play: 270, after: 90 }
interface Player { p: Person; team: 0 | 1; hx: number; hz: number; x: number; z: number }
// Keeper first, then lines of defence, midfield and attack, for the team that attacks towards +x.
const PLACES = [[-47, 0], [-32, -20], [-35, -7], [-35, 7], [-32, 20], [-14, -21], [-18, -7], [-18, 7], [-14, 21], [2, -9], [2, 9]]

/** A friendly between club veterans at the old ground, again and again: people arrive, they play, everyone goes home. */
export class Match {
  phase: Phase = 'before'
  time = 0
  score = [0, 0]
  cheer = 0
  ball = { x: 0, y: 0, z: 0 }
  players: Player[] = []
  fans: { p: Person; path: Vec[]; i: number }[] = []
  onGoal = () => {}
  onWhistle = (_: boolean) => {}
  private owner = -1
  private keep = 0
  private fly: { from: Vec; to: Vec; t: number; long: number; high: number; goal: boolean; to_: number } | null = null
  private pause = 0
  private spawn = 0

  constructor(private net: Navigation, private world: Collision, private rnd: () => number) {
    for (const team of [0, 1] as const) PLACES.forEach(([x, z], i) => {
      const look = { ...randomLook(rnd), long: false, shirt: i === 0 ? (team ? 0x2b2d33 : 0xe0a526) : team ? 0xf1efe8 : 0xa3242b, trousers: team ? 0x2f4a66 : 0xe9e4da, hair: rnd() < 0.6 ? 0x9a9894 : 0x3a2618 } // veterans
      const s = team ? -1 : 1
      this.players.push({ p: new Person(look), team, hx: x * s, hz: z * s, x: x * s, z: z * s })
    })
  }
  /** Seats taken. */
  get full() { return this.phase === 'play' ? 1 : this.phase === 'before' ? Math.min(1, this.time / LONG.before) ** 1.4 : Math.max(0, 1 - this.time / 45) }
  get minute() { return Math.min(90, Math.floor((this.time / LONG.play) * 90) + 1) }
  get board(): string[] {
    return ['VETERANOS, PARTIDO AMISTOSO', this.phase === 'before' ? 'HOY' : `${this.score[0]} - ${this.score[1]}`, this.phase === 'play' ? `Minuto ${Math.ceil(this.minute / 5) * 5}` : this.phase === 'before' ? 'Bienvenidos' : 'Final']
  }
  get people(): Person[] { return [...(this.phase === 'play' ? this.players.map(q => q.p) : []), ...this.fans.map(f => f.p)] }

  /** near: is the player close enough to see anything? hold: the pitch is in use, so wait. */
  step(dt: number, me: Vec, near: boolean, hold: boolean, hidden: (x: number, z: number) => boolean) {
    this.cheer = Math.max(0, this.cheer - dt * 0.28)
    if (!hold) this.time += dt
    if (this.time > LONG[this.phase]) {
      this.time = 0
      this.phase = this.phase === 'before' ? 'play' : this.phase === 'play' ? 'after' : 'before'
      if (this.phase === 'play') { this.score = [0, 0]; this.kickoff() }
      if (this.phase !== 'before' && near) this.onWhistle(this.phase === 'after')
    }
    this.walk(dt, me, near, hidden)
    if (this.phase !== 'play') return
    if (near) this.game(dt)
    else if (this.rnd() < dt / 95) this.score[this.rnd() < 0.55 ? 0 : 1]++
  }
  private kickoff() {
    for (const q of this.players) { q.x = Math.abs(q.hx) < 5 ? Math.sign(q.hx || 1) * (q.team ? 3 : -3) : q.hx; q.z = q.hz }
    this.ball = { x: 0, y: 0, z: 0 }
    this.fly = null
    this.owner = this.rnd() < 0.5 ? 9 : 20
    this.keep = 1
    this.pause = 1.5
  }
  private closest(team: number, to: Vec, but = -1) {
    let best = -1, d = Infinity
    this.players.forEach((q, i) => { const e = Math.hypot(q.x - to.x, q.z - to.z); if (q.team === team && i !== but && e < d) { d = e; best = i } })
    return best
  }
  private kick(to: Vec, high: number, goal: boolean, to_: number) {
    this.fly = { from: { x: this.ball.x, z: this.ball.z }, to, t: 0, long: Math.max(0.35, Math.hypot(to.x - this.ball.x, to.z - this.ball.z) / (goal || to_ < 0 ? 24 : 15)), high, goal, to_ }
    this.owner = -1
  }
  private game(dt: number) {
    const r = this.rnd, b = this.ball, o = this.players[this.owner]
    if (this.pause > 0) this.pause -= dt
    else if (this.fly) {
      const f = this.fly, k = Math.min(1, (f.t += dt) / f.long)
      b.x = f.from.x + (f.to.x - f.from.x) * k; b.z = f.from.z + (f.to.z - f.from.z) * k; b.y = Math.sin(k * Math.PI) * f.high
      if (k >= 1) {
        this.fly = null
        if (f.goal) {
          this.score[f.to.x > 0 ? 0 : 1]++
          this.cheer = 1
          this.onGoal()
          const [s0, s1] = this.score
          this.kickoff()
          this.score = [s0, s1]
          this.pause = 3.5
        } else if (f.to_ < 0) { this.owner = f.to.x > 0 ? 11 : 0; this.keep = 1.6 } // the keeper has it
        else { const steal = r() < 0.24; this.owner = steal ? this.closest(1 - this.players[f.to_].team, b) : this.closest(this.players[f.to_].team, b); this.keep = 0.6 + r() * 1.5 }
      }
    } else if (o) {
      const way = o.team ? -1 : 1, left = PITCH.x - o.x * way
      b.x += (o.x + way * 0.7 - b.x) * Math.min(1, dt * 9); b.z += (o.z - b.z) * Math.min(1, dt * 9); b.y = 0
      if ((this.keep -= dt) < 0) {
        if (left < 24 && r() < 0.6) { // a shot, sometimes a good one
          const goal = r() < 0.34
          if (!goal) this.cheer = Math.max(this.cheer, 0.45)
          this.kick({ x: way * (PITCH.x + (goal ? 0.9 : -0.8)), z: goal ? (r() < 0.5 ? -1 : 1) * (1.4 + r() * 1.8) : (r() - 0.5) * 4 }, goal ? 1.6 : 1, goal, -1)
        } else {
          const mates = this.players.map((q, i) => ({ q, i, d: Math.hypot(q.x - o.x, q.z - o.z) })).filter(m => m.q.team === o.team && m.i !== this.owner && m.d > 6 && m.d < 32 && m.i % 11 !== 0)
          const m = mates.sort((p, q) => (q.q.x - p.q.x) * way + (r() - 0.5) * 34)[0]
          if (m) this.kick({ x: m.q.x + way * 3, z: m.q.z }, m.d > 20 ? 3.2 : 0.25, false, m.i)
          else this.keep = 1
        }
      }
    } else this.owner = this.closest(0, b)
    const chase = [this.closest(0, b), this.closest(1, b)]
    this.players.forEach((q, i) => {
      const way = q.team ? -1 : 1, keeper = i % 11 === 0
      let tx = keeper ? q.hx + b.x * 0.05 : Math.max(-46, Math.min(46, q.hx + b.x * 0.62 + way * 6)), tz = keeper ? Math.max(-3, Math.min(3, b.z * 0.15)) : q.hz * 0.85 + b.z * 0.3
      if (i === this.owner) { tx = q.x + way * 8; tz = q.z * 0.94 } else if (chase.includes(i) && !keeper) { tx = b.x - way * 0.5; tz = b.z }
      if (this.pause > 0) { tx = q.hx; tz = q.hz }
      const dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz), want = d < 0.6 ? 0 : Math.min(i === this.owner ? 4.4 : chase.includes(i) ? 5.6 : 4, d * 0.9)
      q.p.pace += (want - q.p.pace) * Math.min(1, dt * 4)
      if (d > 0.3) { q.x += (dx / d) * q.p.pace * dt; q.z += (dz / d) * q.p.pace * dt }
      const face = want > 0.8 ? headingOf(dx, dz) : headingOf(b.x - q.x, b.z - q.z), turn = Math.atan2(Math.sin(face - q.p.heading), Math.cos(face - q.p.heading))
      q.p.heading += turn * Math.min(1, dt * 8)
      q.p.stride += q.p.pace * dt * 2.4
      Object.assign(q.p, toWorld(q.x, q.z))
    })
  }

  /** Fans walk to the gate before the match and home after it. */
  private walk(dt: number, me: Vec, near: boolean, hidden: (x: number, z: number) => boolean) {
    if (!near) { this.fans = []; return }
    const inside = toWorld(OUTER.x - 6, 0), home = this.phase === 'after'
    if ((this.spawn -= dt) < 0 && this.fans.length < 18 && (this.phase !== 'play' || this.time < 25) && !(home && this.time > 45)) {
      this.spawn = 0.8
      const a = this.rnd() * 6.3, d = 70 + this.rnd() * 90, far = this.net.spot({ x: gate.x + Math.cos(a) * d, z: gate.z + Math.sin(a) * d }, false)
      const way = this.net.route(far, gate, false)
      if (way && way.metres < 260 && (home || hidden(far.x, far.z) || Math.hypot(far.x - me.x, far.z - me.z) > 90)) {
        const o = (this.rnd() - 0.5) * 2.4, path = [...way.points.map((p, i, l) => {
          const n = l[Math.min(l.length - 1, i + 1)], q = l[Math.max(0, i - 1)], len = Math.hypot(n.x - q.x, n.z - q.z) || 1
          return { x: p.x - ((n.z - q.z) / len) * o, z: p.z + ((n.x - q.x) / len) * o }
        }), gate, inside]
        if (home) path.reverse()
        const p = new Person({ ...randomLook(this.rnd), shirt: this.rnd() < 0.8 ? 0xb3262b : 0xf1ece2 })
        Object.assign(p, path[0], { wish: 1.35 + this.rnd() * 0.5 })
        this.fans.push({ p, path, i: 1 })
      }
    }
    this.fans = this.fans.filter(f => {
      const t = f.path[f.i], p = f.p
      if (!t) return false
      const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz)
      if (d < 0.9) { f.i++; return true }
      const turn = Math.atan2(dx, dz) - p.heading
      p.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 5)
      p.pace = p.wish
      p.x += (dx / d) * p.pace * dt; p.z += (dz / d) * p.pace * dt
      p.stride += p.pace * dt * 2.5
      this.world.push(p, 0.25)
      p.stuck = Math.abs(d - p.off) < 0.004 ? p.stuck + dt : 0 // off: distance one step ago
      p.off = d
      return p.stuck < 3
    })
  }
}
