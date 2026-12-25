import type { Vec } from './collision'
import { Person } from './pedestrians'
import { asMan, randomLook, type Look } from './people'

/** Half the length and width of the pitch. Local frame: x along the pitch, z across it. */
export const FIELD = { x: 52.5, z: 34 }
/** Real seconds per half, the break, and before and after the match. */
export const HALF = 150, BREAK = 14, WARM = 9, AFTER = 16
export type Phase = 'warm' | 'first' | 'break' | 'second' | 'end'
/** What is needed to go on with a match later. */
export interface Kept { place: number; score: [number, number]; second: boolean; time: number }
export type Event = 'goal' | 'shot' | 'save' | 'corner' | 'foul' | 'whistle' | 'over' | 'kick' | 'post'
export interface Club { name: string; short: string; shirt: number; shorts: number; keeper: number; strong: number }
export const HOME: Club = { name: 'Real Murcia', short: 'MUR', shirt: 0xc01522, shorts: 0xf4f1ea, keeper: 0xd8c22a, strong: 1.05 }
/** All of them are invented. */
export const GUESTS: Club[] = [
  { name: 'Atlético Miralba', short: 'MIR', shirt: 0x2456a6, shorts: 0x1a2c55, keeper: 0x2b2d33, strong: 0.98 },
  { name: 'UD Costa Serena', short: 'COS', shirt: 0xf2efe6, shorts: 0x20252c, keeper: 0x3f9b4f, strong: 1 },
  { name: 'CD Villarroca', short: 'VIL', shirt: 0xe2a01f, shorts: 0x1c3a7a, keeper: 0x6b3fa0, strong: 0.95 },
  { name: 'Racing Olmares', short: 'OLM', shirt: 0x2f8a54, shorts: 0xf4f1ea, keeper: 0x2b2d33, strong: 1.02 },
  { name: 'Deportivo Almenar', short: 'ALM', shirt: 0x6a2f7a, shorts: 0x2a1735, keeper: 0xe06a1f, strong: 1.04 },
  { name: 'Unión Peñalar', short: 'PEÑ', shirt: 0x7fb6dc, shorts: 0xf4f1ea, keeper: 0x2b2d33, strong: 0.97 },
]
interface Man extends Vec { p: Person; team: 0 | 1; gk: boolean; hx: number; hz: number; vx: number; vz: number; think: number; busy: number; hold: number }
// For a team that attacks towards +x. Keeper first.
const SHAPE = [
  [[-50, 0], [-33, -22], [-37, -7.5], [-37, 7.5], [-33, 22], [-11, -23], [-16, -7], [-16, 8], [-11, 23], [8, -7], [9, 8]],
  [[-50, 0], [-33, -22], [-37, -7.5], [-37, 7.5], [-33, 22], [-17, 0], [-11, -12], [-11, 12], [9, -21], [12, 0], [9, 21]],
]
const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const GOAL = { half: 3.66, high: 2.44 }, ROLL = 0.5, DRAG = 1

/** A league match of Real Murcia against an invented club. The ball follows simple physics, the players decide for themselves. */
export class League {
  phase: Phase = 'warm'
  time = 0
  score: [number, number] = [0, 0]
  shots: [number, number] = [0, 0]
  goals: { team: 0 | 1; minute: number }[] = []
  ball = { x: 0, y: 0.11, z: 0, vx: 0, vy: 0, vz: 0 }
  men: Man[] = []
  officials: Person[] = []
  /** How loud the home fans are, 0 to 1. It helps their team a little. */
  noise = 0.3
  /** How close the match is to something happening, 0 to 1. */
  heat = 0
  cheer = 0
  groan = 0
  onEvent = (_: Event, __: 0 | 1) => {}
  private owner = -1
  private last = 0 // who touched the ball last
  private free = 0 // seconds since that
  private dead: { kind: 'kickoff' | 'throw' | 'goalkick' | 'corner' | 'free'; x: number; z: number; team: 0 | 1; t: number; by: number } | null = null
  private party = 0
  private hero = -1
  private saved = false
  private threat = false

  constructor(readonly guest: Club, private rnd: () => number, private place: (x: number, z: number) => Vec, private turn: (dx: number, dz: number) => number) {
    const kit = (c: Club, gk: boolean): Look => ({ ...asMan(randomLook(rnd)), plain: true, shirt: gk ? c.keeper : c.shirt, trousers: c.shorts, size: 0.99 + rnd() * 0.08 })
    for (const team of [0, 1] as const) SHAPE[team].forEach(([hx, hz], i) => {
      const s = team ? -1 : 1
      this.men.push({ p: new Person(kit(team ? guest : HOME, i === 0), true), team, gk: i === 0, hx, hz, x: s * (i * 2 - 11), z: -7 - team * 3, vx: 0, vz: 0, think: rnd() * 0.2, busy: 0, hold: 0 })
    })
    for (let i = 0; i < 3; i++) this.officials.push(new Person({ ...asMan(randomLook(rnd)), plain: true, shirt: 0x22252b, trousers: 0x22252b, size: 1 }, true))
    // Before the match both teams stand in a row in front of Tribuna Preferente.
    this.men.forEach((m, i) => { m.x = (m.team ? 1 : -1) * (2 + (i % 11) * 1.15); m.z = -FIELD.z + 7 })
    this.show(0)
  }
  remember(place: number): Kept { const late = this.phase === 'break' || this.phase === 'second'; return { place, score: [this.score[0], this.score[1]], second: late, time: this.running ? this.time : 0 } }
  /** Goes on with a kick-off at the same score and minute. */
  resume(k: Kept) {
    const whole = (n: number) => Math.max(0, Math.min(20, Math.floor(Number(n) || 0)))
    this.score = [whole(k.score?.[0]), whole(k.score?.[1])]
    if (!k.second && !k.time) return // it had not begun
    this.phase = k.second ? 'second' : 'first'
    this.time = Math.max(0, Math.min(HALF - 1, Number(k.time) || 0))
    this.men.forEach(m => Object.assign(m, this.start(m)))
    this.kickoff(this.rnd() < 0.5 ? 0 : 1)
    this.show(0)
  }
  /** Direction in which a team attacks. They change ends after the break. */
  way(team: number) { return (team ? -1 : 1) * (this.phase === 'second' || this.phase === 'end' ? -1 : 1) }
  get minute() { return this.phase === 'first' ? Math.min(45, Math.floor((this.time / HALF) * 45) + 1) : this.phase === 'second' ? Math.min(90, 46 + Math.floor((this.time / HALF) * 45)) : this.phase === 'break' ? 45 : this.phase === 'end' ? 90 : 0 }
  get people() { return [...this.men.map(m => m.p), ...this.officials] }
  get over() { return this.phase === 'end' && this.time > AFTER }
  get running() { return this.phase === 'first' || this.phase === 'second' }

  step(dt: number) {
    this.time += dt
    this.cheer = Math.max(0, this.cheer - dt * 0.17)
    this.groan = Math.max(0, this.groan - dt * 0.6)
    this.noise = Math.max(0.15, this.noise - dt * 0.035)
    if (this.phase === 'warm') {
      if (this.time > WARM) { this.phase = 'first'; this.time = 0; this.kickoff(this.rnd() < 0.5 ? 0 : 1); this.onEvent('whistle', 0) } else if (this.time > WARM - 6) this.toShape(dt)
    } else if (this.phase === 'break') {
      if (this.time > BREAK) { this.phase = 'second'; this.time = 0; this.kickoff(this.goals.length % 2 ? 0 : 1); this.onEvent('whistle', 0) }
      else for (const m of this.men) this.time < BREAK * 0.55 ? this.run(m, { x: (m.team ? 2 : -2) + m.hz * 0.05, z: -FIELD.z - 3 }, 3.4, dt) : this.run(m, { x: m.hx * -(m.team ? -1 : 1), z: m.hz }, 5, dt)
    } else if (this.phase === 'end') for (const m of this.men) this.run(m, this.time < 7 && m.team === 0 ? { x: m.hz * 0.6, z: -FIELD.z + 9 + (m.gk ? 0 : Math.abs(m.hx) * 0.05) } : { x: m.team ? 6 : -4, z: -FIELD.z - 3 }, 2.6, dt)
    else {
      this.game(dt)
      if (this.time > HALF && !this.party && Math.abs(this.ball.x) < 34) {
        this.phase = this.phase === 'first' ? 'break' : 'end'
        this.time = 0
        this.owner = -1
        this.dead = null
        this.onEvent('over', 0)
      }
    }
    if (!this.running) { this.roll(dt); this.heat = Math.max(0, this.heat - dt) }
    this.show(dt)
  }

  // ---- movement
  private run(m: Man, to: Vec, fast: number, dt: number) {
    const dx = to.x - m.x, dz = to.z - m.z, d = Math.hypot(dx, dz), v = d < 0.25 ? 0 : Math.min(fast * (m.team ? 1 : 1 + this.noise * 0.05), d * 2.2), k = Math.min(1, dt * 5.5)
    m.vx += ((d ? dx / d : 0) * v - m.vx) * k
    m.vz += ((d ? dz / d : 0) * v - m.vz) * k
    m.x += m.vx * dt
    m.z += m.vz * dt
  }
  private toShape(dt: number) { for (const m of this.men) this.run(m, this.start(m), 6.5, dt) }
  /** Place at a kick-off: everyone in his own half. */
  private start(m: Man): Vec { const w = this.way(m.team); return { x: Math.min(-1.5, m.hx * 0.92 - 1.5) * w, z: m.hz * 0.92 * w } }
  private roll(dt: number) {
    const b = this.ball
    if (b.y > 0.12 || b.vy > 0.4) {
      b.vy -= 9.81 * dt
      const k = Math.exp(-0.12 * dt)
      b.vx *= k; b.vz *= k
    } else { // rolling
      const v = Math.hypot(b.vx, b.vz), w = Math.max(0, v - (DRAG + ROLL * v) * dt)
      if (v) { b.vx *= w / v; b.vz *= w / v }
    }
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt
    if (b.y < 0.11) { b.y = 0.11; if (b.vy < -1.2) { b.vy *= -0.52; b.vx *= 0.8; b.vz *= 0.8 } else b.vy = 0 }
  }
  private kick(to: Vec, speed: number, up: number, by: number) {
    const b = this.ball, d = Math.hypot(to.x - b.x, to.z - b.z) || 1
    b.vx = ((to.x - b.x) / d) * speed; b.vz = ((to.z - b.z) / d) * speed; b.vy = up
    if (up > 0) b.y = Math.max(b.y, 0.2)
    this.owner = -1
    this.last = by
    this.free = 0
    this.saved = false
    this.threat = false
    this.men[by].busy = 0.4
    this.onEvent('kick', this.men[by].team)
  }
  /** Along the ground, so that it arrives at a comfortable speed. */
  private pass(to: Vec, by: number, arrive = 6) { const d = dist(this.ball, to); this.kick(to, Math.min(25, arrive + ROLL * d + (DRAG * d) / (arrive + (ROLL * d) / 2)), 0, by) }
  private lob(to: Vec, by: number) { const d = dist(this.ball, to), t = 0.7 + d * 0.032; this.kick(to, (d / t) * 1.06, (9.81 * t) / 2, by) }

  // ---- the match
  private kickoff(team: 0 | 1) {
    this.ball = { x: 0, y: 0.11, z: 0, vx: 0, vy: 0, vz: 0 }
    this.owner = -1
    this.dead = { kind: 'kickoff', x: 0, z: 0, team, t: 0, by: this.men.findIndex(m => m.team === team && m.hx === Math.max(...this.men.filter(q => q.team === team).map(q => q.hx))) }
  }
  private restart(kind: 'throw' | 'goalkick' | 'corner' | 'free', x: number, z: number, team: 0 | 1) {
    let by = -1, best = Infinity
    this.men.forEach((m, i) => { if (m.team !== team || (m.gk !== (kind === 'goalkick'))) return; const d = Math.hypot(m.x - x, m.z - z); if (d < best) { best = d; by = i } })
    this.owner = -1
    this.dead = { kind, x, z, team, t: 0, by }
    this.last = by
    if (kind === 'corner') this.onEvent('corner', team)
    if (kind === 'free') this.onEvent('foul', team)
  }
  private nearest(team: number, to: Vec, keepers = false, but = -1) {
    let best = -1, d = Infinity
    this.men.forEach((m, i) => { if (m.team !== team || i === but || (m.gk && !keepers)) return; const e = Math.hypot(m.x - to.x, m.z - to.z); if (e < d) { d = e; best = i } })
    return best
  }
  private score_(team: 0 | 1) {
    this.score[team]++
    this.goals.push({ team, minute: this.minute })
    this.party = 7
    this.hero = this.men[this.last].team === team ? this.last : this.nearest(team, this.ball)
    this.owner = -1
    if (team === 0) { this.cheer = 1; this.noise = 1 } else { this.groan = 1; this.noise *= 0.5 }
    this.onEvent('goal', team)
  }

  private game(dt: number) {
    const b = this.ball, r = this.rnd
    if (this.party > 0) return this.celebrate(dt)
    if (this.dead) return this.still(dt)
    this.free += dt
    const o = this.men[this.owner]
    if (o) {
      const v = Math.hypot(o.vx, o.vz) || 1, w = this.way(o.team), fx = v > 0.6 ? o.vx / v : w, fz = v > 0.6 ? o.vz / v : 0, k = Math.min(1, dt * 12)
      b.x += (o.x + fx * 0.65 - b.x) * k; b.z += (o.z + fz * 0.65 - b.z) * k; b.y = 0.11
      b.vx = o.vx; b.vz = o.vz; b.vy = 0
      o.hold += dt
    } else { this.roll(dt); this.touch() }
    if (this.dead || this.party) return
    if (this.outside()) return

    // Who goes for the ball? One of each team, and a second one covers.
    const at = o ? { x: o.x + o.vx * 0.3, z: o.z + o.vz * 0.3 } : this.meeting()
    const first = [this.nearest(0, at), this.nearest(1, at)], second = [this.nearest(0, at, false, first[0]), this.nearest(1, at, false, first[1])], has = o ? o.team : this.men[this.last].team
    const back = [0, 1].map(t => { const w = this.way(t); const l = this.men.filter(m => m.team === t && !m.gk).map(m => m.x * w).sort((p, q) => p - q); return l[0] }) // last line, seen by its own team
    this.men.forEach((m, i) => {
      const w = this.way(m.team), bx = b.x * w, mine = has === m.team
      m.busy = Math.max(0, m.busy - dt)
      if (m.gk) return this.keep(m, i, dt)
      if (i === this.owner) {
        const goal = { x: w * FIELD.x, z: 0 }
        let tx = goal.x - m.x, tz = (goal.z - m.z) * (Math.abs(m.x * w) > 30 ? 0.9 : 0.25)
        const l = Math.hypot(tx, tz) || 1
        tx /= l; tz /= l
        for (const q of this.men) if (q.team !== m.team) { const dx = m.x - q.x, dz = m.z - q.z, d = Math.hypot(dx, dz); if (d < 5) { tx += (dx / d) * (5 - d) * 0.22; tz += (dz / d) * (5 - d) * 0.32 } }
        this.run(m, { x: m.x + tx * 6, z: clamp(m.z + tz * 6, -32, 32) }, 5.6, dt)
        if ((m.think -= dt) < 0) { m.think = 0.2; this.decide(m, i) }
        return
      }
      if (i === first[m.team] && !(o && mine)) { // go to the ball, or challenge the man who has it
        this.run(m, o ? { x: at.x - w * 0.35, z: at.z } : at, 7.3, dt)
        if (o && dist(m, o) < 1.25 && (m.think -= dt) < 0) {
          m.think = 0.25
          const q = r()
          if (q < 0.022) this.restart('free', b.x, b.z, o.team)
          else if (q < 0.15 * (this.club(m).strong / this.club(o).strong) ** 3 && o.busy <= 0) { this.owner = -1; b.vx = (r() - 0.5) * 5 + m.vx * 0.6; b.vz = (r() - 0.5) * 5 + m.vz * 0.6; o.busy = 0.8; this.last = i; this.free = 0 }
        }
        return
      }
      let tx = mine ? m.hx + 13 + bx * 0.58 : m.hx * 0.92 - 3 + bx * 0.52, tz = m.hz * w * (mine ? 1 : 0.7) + b.z * (mine ? 0.2 : 0.34)
      if (!mine && i === second[m.team]) { tx = bx - 5; tz = b.z * 0.85 }
      if (mine && m.hx > 0) tx = Math.min(Math.max(tx, bx + 6 + Math.sin(this.time * 0.6 + i * 2) * 7), -back[1 - m.team] - 0.4) // forwards stay onside
      if (mine) tz += Math.sin(this.time * 0.45 + i * 1.7) * 5
      this.run(m, { x: clamp(tx, -45, 48) * w, z: clamp(tz, -32, 32) }, mine ? 5.6 : 5.9, dt)
    })
    const danger = Math.max(0, (Math.abs(b.x) - 22) / 30)
    this.heat += (danger * (0.6 + 0.4 * Math.max(0, 1 - Math.abs(b.z) / 34)) - this.heat) * Math.min(1, dt * 2)
    if (b.x * this.way(0) > 25) this.noise = Math.min(1, this.noise + dt * 0.05)
  }
  private club(m: Man) { return m.team ? this.guest : HOME }

  /** Where the fastest player can meet a loose ball. */
  private meeting(): Vec {
    const b = this.ball
    for (let t = 0.1; t < 2.6; t += 0.15) {
      const k = b.y > 0.3 ? 1 : (1 - Math.exp(-ROLL * t)) / (ROLL * t), x = b.x + b.vx * t * k, z = b.z + b.vz * t * k, y = b.y + b.vy * t - 4.9 * t * t
      if (y < 1.6 && this.men.some(m => !m.gk && m.busy < t && Math.hypot(m.x - x, m.z - z) < 7 * t + 0.6)) return { x: clamp(x, -52, 52), z: clamp(z, -33.6, 33.6) }
    }
    return { x: clamp(b.x + b.vx, -52, 52), z: clamp(b.z + b.vz, -33.6, 33.6) }
  }
  /** Someone reaches a loose ball. */
  private touch() {
    const b = this.ball, r = this.rnd, fast = Math.hypot(b.vx, b.vz)
    this.men.forEach((m, i) => {
      if (this.owner >= 0 || m.busy > 0 || (i === this.last && this.free < 0.45)) return
      const d = dist(m, b)
      if (m.gk && Math.abs(m.x) > FIELD.x - 16 && this.threat) return // saves have their own rules
      if (b.y > 1.35 && b.y < 2.5 && d < 0.95 && this.free > 0.25) { // a header
        const w = this.way(m.team), near = m.x * w > 36
        this.last = i
        m.busy = 0.8
        if (near) this.shoot(m, i, true)
        else { b.vx = w * (9 + r() * 7); b.vz = (r() - 0.5) * 12; b.vy = 3 + r() * 3; this.free = 0; this.saved = this.threat = false }
        return
      }
      if (b.y > 1.35 || d > (m.gk ? 1.4 : 0.95)) return
      if (fast < 12 || r() < 0.6 * (this.club(m).strong ** 2)) { this.owner = i; this.last = i; m.hold = 0; m.think = 0.12 + r() * 0.25; this.threat = false; return }
      m.busy = 0.35
      this.last = i
      this.free = 0
      const k = 0.25 + r() * 0.3 // it bounces off him
      b.vx = b.vx * k + (r() - 0.5) * 5; b.vz = b.vz * k + (r() - 0.5) * 5
      this.threat = false
    })
  }
  private decide(m: Man, i: number) {
    const r = this.rnd, w = this.way(m.team), gx = FIELD.x - m.x * w, d = Math.hypot(gx, m.z), foes = this.men.filter(q => q.team !== m.team), press = Math.min(...foes.map(q => dist(q, m)))
    const view = Math.abs(Math.atan2(3.66, d)) * (gx / (d || 1)) // how much of the goal he sees
    const crowd = foes.filter(q => { const a = (q.x - m.x) * w; return a > 0 && a < gx && Math.abs(q.z - m.z * (1 - a / (gx || 1))) < 1.3 && !q.gk }).length
    if (r() < clamp((view - 0.085) * 2.9 * this.club(m).strong ** 3, 0, 0.8) * (crowd ? 0.5 : 1) * (d < 32 ? 1 : 0)) return this.shoot(m, i, false)
    if (Math.abs(m.z) > 17 && gx < 17 && r() < 0.4) { const to = { x: w * (FIELD.x - 5.5 - r() * 6), z: -Math.sign(m.z) * (r() * 8 - 2) }; return this.lob(to, i) }
    if ((press > 2.4 && m.hold < 1.3 + ((i * 7) % 5) * 0.45) || m.hold < 0.35) return
    let best = -Infinity, to: Vec | null = null, high = false
    this.men.forEach((q, j) => {
      if (q.team !== m.team || j === i) return
      const far = dist(q, m)
      if (far < 5 || far > 42 || (q.gk && press > 3)) return
      const t = far / 15, aim = { x: clamp(q.x + q.vx * t * 0.8 + w * (q.hx > 0 ? 2.5 : 0.8), -50, 50), z: clamp(q.z + q.vz * t * 0.8, -32, 32) }, lx = aim.x - m.x, lz = aim.z - m.z, l2 = lx * lx + lz * lz
      let lane = 9
      for (const f of foes) { const k = ((f.x - m.x) * lx + (f.z - m.z) * lz) / l2; if (k > 0.06 && k < 1.02) lane = Math.min(lane, Math.hypot(f.x - m.x - lx * k, f.z - m.z - lz * k) - k * far * 0.05) }
      const open = Math.min(8, ...foes.map(f => dist(f, aim))), up = lane < 1.4 && far > 17
      const v = (aim.x - m.x) * w * 0.62 + open * 1.5 - far * 0.18 - (lane < 1.4 ? (up ? 6 : 16) : 0) + r() * 7 - (q.gk ? 12 : 0)
      if (v > best) { best = v; to = aim; high = up }
    })
    if (!to || (best < -2 && press > 1.6)) return
    const e = (press < 2 ? 1.6 : 0.8) * (r() - 0.5) * 2, target: Vec = { x: (to as Vec).x + e, z: (to as Vec).z + e }
    if (high) this.lob(target, i)
    else this.pass(target, i)
  }
  private shoot(m: Man, i: number, head: boolean) {
    const r = this.rnd, w = this.way(m.team), d = Math.hypot(FIELD.x - m.x * w, m.z), wide = (0.7 + d * 0.06) * (head ? 1.5 : 1), side = r() < 0.5 ? -1 : 1
    const speed = head ? 12 + r() * 4 : 21 + r() * 8, t = d / speed, z = side * (1.7 + r() * 1.6) + (r() + r() - 1) * wide, y = 0.35 + r() * 1.5 + (r() + r() - 1) * wide * 0.6
    this.kick({ x: w * FIELD.x, z }, speed, Math.max(0, (y - this.ball.y + 4.9 * t * t) / t), i)
    this.shots[m.team]++
    this.threat = true
    this.heat = 1
    this.onEvent('shot', m.team)
  }
  /** Goalkeepers stand between the ball and the goal, and dive for shots. */
  private keep(m: Man, i: number, dt: number) {
    const b = this.ball, w = this.way(m.team), line = -w * FIELD.x, r = this.rnd
    if (i === this.owner) {
      this.run(m, { x: m.x, z: m.z }, 1, dt)
      if (m.hold > 1.6) { const free = this.men.map((q, j) => ({ q, j })).filter(o => o.q.team === m.team && !o.q.gk && Math.min(...this.men.filter(f => f.team !== m.team).map(f => dist(f, o.q))) > 6 && dist(o.q, m) < 30); if (free.length && r() < 0.65) this.pass(free[Math.floor(r() * free.length)].q, i, 5); else this.lob({ x: m.x + w * (42 + r() * 12), z: (r() - 0.5) * 40 }, i) }
      return
    }
    const toward = b.vx * w < -3 && this.owner < 0
    if (toward && this.threat) {
      const t = (m.x - b.x) / b.vx, z = b.z + b.vz * t, y = b.y + b.vy * t - 4.9 * t * t
      if (t > 0 && Math.abs(z) < 6) this.run(m, { x: m.x, z: clamp(z, -3.4, 3.4) }, 4.6, dt)
      if (t < 0.28 && t > -0.1) { m.p.down += ((Math.abs(z - m.z) > 0.8 ? 0.85 : 0) - m.p.down) * Math.min(1, dt * 14) }
      if (t <= 0.02 && t > -0.2 && !this.saved) {
        this.saved = true
        const reach = 0.75 + Math.min(1, this.free * 1.5) * 1.55, off = Math.hypot(z - m.z, Math.max(0, y - 1.7) * 0.9)
        if (off < reach && Math.abs(z) < 4.4 && r() < 0.88 - (off / reach) * 0.34) {
          this.last = i
          this.threat = false
          this.free = 0
          this.onEvent('save', m.team)
          if (off < 0.8 && r() < 0.6) { this.owner = i; m.hold = 0; b.vx = b.vz = b.vy = 0 } else { const s = Math.sign(z - m.z) || 1; b.vx = w * (r() * 7 - 5.5); b.vz = s * (6 + r() * 7); b.vy = 1 + r() * 3 }
          m.busy = 0.5
        }
      }
      return
    }
    m.p.down *= Math.exp(-3 * dt)
    const out = Math.abs(b.x - line), rush = out < 15 && this.owner < 0 && this.nearest(m.team, b, true) === i && this.nearest(1 - m.team, b) >= 0 && dist(m, b) < dist(this.men[this.nearest(1 - m.team, b)], b)
    if (rush) return this.run(m, this.meeting(), 6, dt)
    const from = Math.min(out > 40 ? 9 : 3.2, out * 0.4)
    this.run(m, { x: line + w * from, z: clamp(b.z * (from / (out + 1)) * 1.4, -3, 3) }, 4, dt)
  }
  /** Goals, corners, goal kicks and throw-ins. */
  private outside() {
    const b = this.ball
    if (Math.abs(b.x) > FIELD.x + 0.1) {
      const side = Math.sign(b.x), team = (this.way(0) === side ? 0 : 1) as 0 | 1 // who attacks this goal
      const back = b.vx ? (b.x - side * FIELD.x) / b.vx : 0, z = b.z - b.vz * back, y = b.y - b.vy * back
      if (Math.abs(z) < GOAL.half - 0.1 && y < GOAL.high - 0.08 && this.owner < 0) { this.score_(team); return true }
      if (Math.abs(Math.abs(z) - GOAL.half) < 0.18 && y < GOAL.high || (Math.abs(z) < GOAL.half && Math.abs(y - GOAL.high) < 0.2)) { // off the post
        if (this.threat) { b.x = side * (FIELD.x - 0.1); b.vx *= -0.45; b.vz += (this.rnd() - 0.5) * 6; this.threat = false; this.free = 0; this.onEvent('post', team); return true }
      }
      if (this.threat && Math.abs(z) < 7) this.groan = Math.max(this.groan, team ? 0.2 : 0.8)
      const s = Math.sign(z) || 1
      if (this.men[this.last].team === team) this.restart('goalkick', side * (FIELD.x - 5.5), s * 5, (1 - team) as 0 | 1)
      else this.restart('corner', side * (FIELD.x - 0.3), s * (FIELD.z - 0.3), team)
      return true
    }
    if (Math.abs(b.z) > FIELD.z + 0.1) { this.restart('throw', clamp(b.x, -51, 51), Math.sign(b.z) * FIELD.z, (1 - this.men[this.last].team) as 0 | 1); return true }
    return false
  }
  /** The ball lies still, and someone gets ready to bring it back into play. */
  private still(dt: number) {
    const s = this.dead!, b = this.ball, r = this.rnd, w = this.way(s.team), by = this.men[s.by]
    s.t += dt
    if (s.t < 0.9) this.roll(dt)
    else { const k = Math.min(1, dt * 6); b.x += (s.x - b.x) * k; b.z += (s.z - b.z) * k; b.y += ((s.kind === 'throw' ? 1.9 : 0.11) - b.y) * k; b.vx = b.vy = b.vz = 0 }
    this.men.forEach((m, i) => {
      const own = m.team === s.team, mw = this.way(m.team)
      if (i === s.by) return this.run(m, { x: s.x - (s.kind === 'throw' ? 0 : w * 0.8), z: s.z + (s.kind === 'throw' ? Math.sign(s.z) * 0.4 : s.kind === 'corner' ? Math.sign(s.z) * 0.5 : 0) }, 7, dt)
      if (s.kind === 'kickoff') return this.run(m, this.start(m), 6.5, dt)
      if (m.gk) return this.run(m, { x: -mw * (FIELD.x - 2), z: 0 }, 5, dt)
      if (s.kind === 'corner') {
        const n = i % 11, box = own ? n >= 5 || n === 2 || n === 3 : n < 9
        return this.run(m, box ? { x: w * (FIELD.x - 5 - ((n * 3.1) % 8)), z: ((n * 5.3) % 13) - 6.5 } : { x: w * 18, z: m.hz * 0.6 }, 6, dt)
      }
      const shift = clamp(s.x * mw, -40, 40)
      const to = { x: (s.kind === 'goalkick' ? m.hx * 0.6 : m.hx + (own ? 8 : 0) + shift * 0.5) * mw, z: m.hz * mw * 0.85 + s.z * 0.22 }
      if (s.kind === 'throw' && own && [this.nearest(s.team, s, false, s.by)].includes(i)) { to.x = s.x + w * 5; to.z = s.z * 0.78 }
      this.run(m, { x: clamp(to.x, -48, 48), z: clamp(to.z, -32, 32) }, 5.6, dt)
    })
    this.heat += ((s.kind === 'corner' ? 0.75 : 0.15) - this.heat) * Math.min(1, dt)
    const ready = dist(by, s) < 1.6
    if (s.t < (s.kind === 'kickoff' ? 2.2 : s.kind === 'corner' ? 3.6 : 1.8) || (!ready && s.t < 7)) return
    by.x = s.x; by.z = s.z
    Object.assign(b, { x: s.x, z: s.z, y: s.kind === 'throw' ? 1.9 : 0.11 })
    this.dead = null
    const mates = this.men.map((m, i) => ({ m, i, d: dist(m, s) })).filter(o => o.m.team === s.team && o.i !== s.by && !o.m.gk).sort((p, q) => p.d - q.d)
    if (s.kind === 'corner') this.lob({ x: w * (FIELD.x - 5 - r() * 5), z: (r() - 0.5) * 8 }, s.by)
    else if (s.kind === 'goalkick') { if (r() < 0.45) this.pass(mates[Math.floor(r() * 2)].m, s.by); else this.lob({ x: s.x + w * (45 + r() * 14), z: (r() - 0.5) * 40 }, s.by) }
    else if (s.kind === 'free' && s.x * w > 25 && Math.abs(s.z) < 20) this.shoot(by, s.by, false)
    else if (s.kind === 'throw') { const m = mates[Math.floor(r() * 2)].m; this.kick(m, 4 + dist(m, s) * 0.55, 1.5, s.by) }
    else this.pass(mates[s.kind === 'kickoff' ? 0 : Math.floor(r() * 3)].m, s.by, 5)
  }
  private celebrate(dt: number) {
    this.party -= dt
    this.roll(dt)
    const h = this.men[this.hero], b = this.ball
    if (Math.abs(b.x) > FIELD.x + 1.5) { b.x = Math.sign(b.x) * (FIELD.x + 1.5); b.vx *= -0.1; b.vz *= 0.3 }
    const corner = { x: Math.sign(b.x) * (FIELD.x - 5), z: Math.sign(h.z || 1) * (FIELD.z - 3) }
    this.men.forEach((m, i) => {
      m.p.wave = m.team === h.team && this.party > 2.2 ? 1 : 0
      if (this.party < 2.6 || m.team !== h.team || m.gk) this.run(m, this.start(m), 7, dt)
      else this.run(m, i === this.hero ? corner : { x: h.x + Math.cos(i * 1.3) * 1.5, z: h.z + Math.sin(i * 1.3) * 1.5 }, i === this.hero ? 6.8 : 7.2, dt)
    })
    if (this.party <= 0) { this.party = 0; this.men.forEach(m => { m.p.wave = 0 }); this.kickoff((1 - this.goals[this.goals.length - 1].team) as 0 | 1) }
  }

  /** Puts everyone where he is into the world, facing the way he runs, or the ball. */
  private show(dt: number) {
    const b = this.ball
    for (let i = 0; i < this.men.length; i++) for (let j = i + 1; j < this.men.length; j++) { // nobody runs through anyone
      const p = this.men[i], q = this.men[j], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz)
      if (d < 0.62 && d > 1e-4) { const k = (0.62 - d) / d / 2; p.x -= dx * k; p.z -= dz * k; q.x += dx * k; q.z += dz * k }
    }
    const put = (p: Person, x: number, z: number, vx: number, vz: number, stiff = false) => {
      const v = Math.hypot(vx, vz), face = v > 0.9 ? this.turn(vx, vz) : stiff ? this.turn(0, 1) : this.turn(b.x - x, b.z - z), t = Math.atan2(Math.sin(face - p.heading), Math.cos(face - p.heading))
      p.heading += t * (dt ? Math.min(1, dt * 9) : 1)
      p.pace = v
      p.stride += v * dt * 2.2
      Object.assign(p, this.place(x, z))
    }
    const lined = this.phase === 'warm' && this.time < WARM - 6
    for (const m of this.men) { if (!m.gk && m.p.down) m.p.down = 0; put(m.p, m.x, m.z, m.vx, m.vz, lined) }
    const [a, c, d] = this.officials, lane = (o: Person, tx: number, tz: number, fast: number) => {
      const s = o as Person & { lx?: number; lz?: number }
      s.lx ??= tx; s.lz ??= tz
      const dx = tx - s.lx, dz = tz - s.lz, l = Math.hypot(dx, dz), v = l < 0.6 ? 0 : Math.min(fast, l)
      s.lx += (l ? dx / l : 0) * v * dt; s.lz += (l ? dz / l : 0) * v * dt
      put(o, s.lx, s.lz, (l ? dx / l : 0) * v, (l ? dz / l : 0) * v, lined)
    }
    if (lined) { lane(a, 0, -FIELD.z + 7, 5); lane(c, 0.9, -FIELD.z + 7, 5); lane(d, -0.9, -FIELD.z + 7, 5); return }
    lane(a, clamp(b.x * 0.85 - Math.sign(b.x) * 6, -40, 40), b.z * 0.6 + 7, 6.5)
    lane(c, clamp(Math.max(3, b.x), 3, 50), FIELD.z + 1.2, 6.5)
    lane(d, clamp(Math.min(-3, b.x), -50, -3), -FIELD.z - 1.2, 6.5)
  }
}
