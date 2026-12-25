import type { City } from './city'
import type { Vec } from './collision'

export type Surface = 'hard' | 'grass' | 'water'
/** Everything the ear needs to know about this moment. */
export interface Scene {
  x: number; z: number; yaw: number
  car: { speed: number; throttle: number; slip: number; /** Two wheels sound higher, and an electric scooter only hums. */ kind?: 'scooter' | 'motorcycle' | 'kick' | null } | null
  /** Moving cars nearby, with something that stays the same per car. */
  traffic: { id: object; x: number; z: number; speed: number; high?: boolean }[]
  people: number // walking within earshot
  river: number // metres to the water
  green: number // 0 to 1, trees around
  siren?: Vec | null
  night?: number
}
interface Voice { id: object | null; osc: OscillatorNode; sub: OscillatorNode; tone: BiquadFilterNode; hiss: GainNode; gain: GainNode; pan: StereoPannerNode; turn: number }
const GEARS = [0, 7, 14, 22, 30, 60], VOICES = 5

/** All sounds are made here from tones and noise, there are no audio files. */
export class Sound {
  private out: GainNode
  private noise: AudioBuffer
  private engine: { a: OscillatorNode; b: OscillatorNode; tone: BiquadFilterNode; gain: GainNode; air: GainNode }
  private skid: GainNode
  private cricket: GainNode
  private siren: { gain: GainNode; pan: StereoPannerNode }
  private wind: GainNode
  private hum: GainNode
  private murmur: GainNode
  private water: GainNode
  private voices: Voice[] = []
  private rpm = 900
  private bird = 2
  private bell = 14
  private lastCrash = { time: -9, strength: 0 }
  private at = { x: 0, z: 0, yaw: 0 }
  private tower: Vec | null

  constructor(private ctx: BaseAudioContext, city: City, private rnd = Math.random) {
    const t = city.landmarks.find(l => l.k === 'cathedral')
    this.tower = t ? { x: t.tower[0], z: t.tower[1] } : null
    const limit = ctx.createDynamicsCompressor()
    limit.threshold.value = -14; limit.ratio.value = 8; limit.attack.value = 0.004; limit.release.value = 0.2
    this.out = ctx.createGain()
    this.out.gain.value = 0
    this.out.connect(limit).connect(ctx.destination)
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const d = this.noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1

    const tone = ctx.createBiquadFilter(), gain = ctx.createGain(), a = ctx.createOscillator(), b = ctx.createOscillator(), low = ctx.createGain()
    tone.type = 'lowpass'; tone.Q.value = 1.2; gain.gain.value = 0; low.gain.value = 0.8
    // A rough wave: a real engine is a row of uneven explosions, not a clean tone.
    a.setPeriodicWave(ctx.createPeriodicWave(new Float32Array([0, 1, 0.75, 0.3, 0.5, 0.16, 0.24, 0.1, 0.13]), new Float32Array([0, 0.2, 0.4, 0.5, 0.1, 0.3, 0.1, 0.1, 0.05])))
    b.type = 'triangle'
    a.connect(tone); b.connect(low).connect(tone); tone.connect(gain).connect(this.out)
    a.start(); b.start()
    this.engine = { a, b, tone, gain, air: this.loop('bandpass', 420, 0.8) }
    const wail = ctx.createOscillator(), swap = ctx.createOscillator(), deep = ctx.createGain(), sg = ctx.createGain(), sp = ctx.createStereoPanner(), sf = ctx.createBiquadFilter()
    wail.type = 'square'; wail.frequency.value = 505; swap.type = 'square'; swap.frequency.value = 0.9; deep.gain.value = 72; sg.gain.value = 0; sf.type = 'lowpass'; sf.frequency.value = 1500
    swap.connect(deep).connect(wail.frequency); wail.connect(sf).connect(sg).connect(sp).connect(this.out) // two tones, as in most of Europe
    wail.start(); swap.start()
    this.siren = { gain: sg, pan: sp }
    this.skid = this.loop('bandpass', 1150, 2.2)
    this.wind = this.loop('highpass', 1400, 0.5)
    this.hum = this.loop('lowpass', 210, 0.4)
    this.murmur = this.loop('bandpass', 520, 1.4)
    this.water = this.loop('bandpass', 760, 0.7)
    const c = ctx.createOscillator(), trill = ctx.createOscillator(), depth = ctx.createGain(), gate = ctx.createGain()
    c.frequency.value = 4300; trill.type = 'square'; trill.frequency.value = 17; depth.gain.value = 0.5; gate.gain.value = 0.5
    this.cricket = ctx.createGain(); this.cricket.gain.value = 0
    trill.connect(depth).connect(gate.gain); c.connect(gate).connect(this.cricket); c.start(); trill.start()
    this.wobble(this.cricket, 0.8, 0.5)
    this.wobble(this.murmur, 2.3, 0.4)
    this.wobble(this.water, 0.35, 0.45)
    for (let i = 0; i < VOICES; i++) this.voices.push(this.voice(i))
  }

  volume(v: number) { this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.06) }

  /** Endless filtered noise, silent until its gain is raised. */
  private loop(type: BiquadFilterType, freq: number, q: number, to: AudioNode = this.out) {
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain()
    s.buffer = this.noise; s.loop = true
    f.type = type; f.frequency.value = freq; f.Q.value = q
    g.gain.value = 0
    s.connect(f).connect(g).connect(to)
    s.start(0, this.rnd() * 2.5)
    return g
  }
  /** Slow swelling, as a second stage behind a loop. */
  private wobble(g: GainNode, speed: number, depth: number) {
    const stage = this.ctx.createGain(), lfo = this.ctx.createOscillator(), d = this.ctx.createGain()
    g.disconnect()
    stage.gain.value = 1 - depth
    lfo.frequency.value = speed
    d.gain.value = depth
    lfo.connect(d).connect(stage.gain)
    g.connect(stage).connect(this.out)
    lfo.start()
  }
  private voice(i: number): Voice {
    const c = this.ctx, osc = c.createOscillator(), sub = c.createOscillator(), tone = c.createBiquadFilter(), gain = c.createGain(), pan = c.createStereoPanner()
    osc.type = 'sawtooth'; sub.type = 'triangle'; tone.type = 'lowpass'; tone.frequency.value = 300; gain.gain.value = 0
    osc.connect(tone); sub.connect(tone); tone.connect(gain).connect(pan).connect(this.out)
    const hiss = this.loop('bandpass', 700, 0.6, gain)
    osc.start(); sub.start()
    return { id: null, osc, sub, tone, hiss, gain, pan, turn: 0.92 + i * 0.05 }
  }

  /** Loudness and direction of something in the world. */
  private place(p: Vec, reach: number) {
    const dx = p.x - this.at.x, dz = p.z - this.at.z, d = Math.hypot(dx, dz), side = (-dx * Math.cos(this.at.yaw) + dz * Math.sin(this.at.yaw)) / (d + 4)
    return { gain: Math.max(0, 1 - d / reach) ** 2, pan: Math.max(-0.85, Math.min(0.85, side)), d }
  }
  private exit(p: Vec | null, reach: number, level: number): AudioNode | null {
    const g = this.ctx.createGain()
    if (!p) { g.gain.value = level; g.connect(this.out); return g }
    const s = this.place(p, reach)
    if (s.gain < 0.004) return null
    const pan = this.ctx.createStereoPanner()
    pan.pan.value = s.pan
    g.gain.value = level * s.gain
    g.connect(pan).connect(this.out)
    return g
  }
  private burst(to: AudioNode, type: BiquadFilterType, freq: number, q: number, level: number, length: number, wait = 0, end = freq) {
    const t = this.ctx.currentTime + wait, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain()
    s.buffer = this.noise
    f.type = type; f.Q.value = q
    f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(end, t + length)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + Math.min(0.008, length / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + length)
    s.connect(f).connect(g).connect(to)
    s.start(t, this.rnd() * 2, length + 0.05)
  }
  private tone(to: AudioNode, type: OscillatorType, from: number, end: number, level: number, length: number, wait = 0, attack = 0.005) {
    const t = this.ctx.currentTime + wait, o = this.ctx.createOscillator(), g = this.ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(end, t + length)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + length)
    o.connect(g).connect(to)
    o.start(t); o.stop(t + length + 0.02)
  }

  // ---- single sounds
  step(on: Surface, pace: number) {
    const v = 0.1 + Math.min(1, pace / 7) * 0.16, out = this.exit(null, 0, 1)!, r = 0.88 + this.rnd() * 0.24
    if (on === 'water') return this.burst(out, 'bandpass', 700 * r, 0.8, v * 1.5, 0.34, 0, 1500 * r)
    if (on === 'grass') { this.burst(out, 'bandpass', 1900 * r, 0.6, v * 0.75, 0.13); this.burst(out, 'lowpass', 170 * r, 0.7, v * 1.6, 0.08); return }
    this.burst(out, 'bandpass', 1500 * r, 1.1, v * 1.15, 0.055)
    this.tone(out, 'sine', 140 * r, 62, v * 1.2, 0.07)
    this.burst(out, 'highpass', 3600, 0.7, v * 0.3, 0.05, 0.045)
  }
  door() {
    const out = this.exit(null, 0, 1)!
    this.burst(out, 'bandpass', 2300, 3, 0.12, 0.04)
    this.tone(out, 'sine', 125, 48, 0.42, 0.16, 0.1)
    this.burst(out, 'lowpass', 620, 0.8, 0.4, 0.1, 0.1)
  }
  crash(p: Vec, strength: number) {
    const now = this.ctx.currentTime
    if (now - this.lastCrash.time < 0.35 && strength < this.lastCrash.strength * 1.4) return // scraping is one long crash
    this.lastCrash = { time: now, strength }
    const v = Math.min(1, strength / 14) ** 0.6, out = this.exit(p, 90, 1)
    if (!out || v < 0.2) return
    this.tone(out, 'sine', 110, 34, 0.75 * v, 0.28)
    this.burst(out, 'lowpass', 1500 + v * 2600, 0.7, 0.8 * v, 0.16 + v * 0.22, 0, 300)
    for (const f of [410, 667, 1130, 1810]) this.tone(out, 'triangle', f * (0.93 + this.rnd() * 0.14), f * 0.9, 0.11 * v, 0.14 + v * 0.3)
    if (v > 0.5) for (let i = 0; i < 9; i++) this.tone(out, 'sine', 2600 + this.rnd() * 3800, 2400 + this.rnd() * 2600, 0.05 * v, 0.07 + this.rnd() * 0.1, 0.05 + this.rnd() * 0.4) // glass
  }
  thud(p: Vec) {
    const out = this.exit(p, 60, 1)
    if (!out) return
    this.tone(out, 'sine', 120, 45, 0.4, 0.14)
    this.burst(out, 'lowpass', 480, 0.7, 0.3, 0.12)
  }
  splash(p: Vec, size: number) {
    const out = this.exit(p, 90, Math.min(2, 1.3 * size))
    if (!out) return
    this.burst(out, 'lowpass', 900, 0.6, 0.9, 0.5, 0, 260)
    this.burst(out, 'bandpass', 1300, 0.5, 0.65, 1.1, 0.05, 3200)
    for (let i = 0; i < 9; i++) { const f = 320 + this.rnd() * 650; this.tone(out, 'sine', f, f * 1.7, 0.07, 0.07, 0.35 + this.rnd() * 1.1) }
  }
  /** A small dog barks high and fast, a big one low. */
  bark(p: Vec, size: number) {
    const out = this.exit(p, 55, 1)
    if (!out) return
    const f = 470 / size
    for (let i = 0, t = 0; i < (size < 0.9 ? 3 : 2); i++, t += 0.17 + size * 0.1 + this.rnd() * 0.05) { this.tone(out, 'sawtooth', f * 1.25, f * 0.62, 0.13, 0.11, t, 0.008); this.burst(out, 'bandpass', f * 2.6, 1.4, 0.34, 0.1, t, f * 1.4) }
  }
  /** A bicycle bell. */
  ring(p: Vec) { const out = this.exit(p, 45, 1); if (out) for (const t of [0, 0.13]) { this.tone(out, 'sine', 2350, 2340, 0.12, 0.5, t, 0.003); this.tone(out, 'sine', 3890, 3870, 0.05, 0.3, t, 0.003) } }
  horn(p: Vec | null, length = 0.42, pitch = 1) {
    const out = this.exit(p, 110, p ? 1.1 : 0.85)
    if (!out) return
    const t = this.ctx.currentTime, f = this.ctx.createBiquadFilter(), g = this.ctx.createGain()
    f.type = 'lowpass'; f.frequency.value = 2100
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + 0.02); g.gain.setValueAtTime(0.3, t + length); g.gain.linearRampToValueAtTime(0, t + length + 0.05)
    f.connect(g).connect(out)
    for (const h of [415, 523]) {
      const o = this.ctx.createOscillator()
      o.type = 'sawtooth'; o.frequency.value = h * pitch
      o.connect(f); o.start(t); o.stop(t + length + 0.08)
    }
  }
  /** A stadium full of people: a goal, or only a sigh. */
  crowd(p: Vec, goal: boolean) {
    const out = this.exit(p, 330, goal ? 1 : 0.5)
    if (!out) return
    this.burst(out, 'bandpass', goal ? 620 : 520, 0.7, 0.8, goal ? 3.4 : 1.3, 0, goal ? 900 : 330)
    this.burst(out, 'bandpass', goal ? 1100 : 800, 1.1, 0.45, goal ? 2.8 : 1, 0.08, goal ? 1350 : 500)
  }
  /** You sit in the middle of it: thousands of voices at once. */
  roar(kind: 'goal' | 'chance' | 'sad' | 'sing') {
    const out = this.exit(null, 0, 1)!
    if (kind === 'goal') { this.burst(out, 'bandpass', 560, 0.6, 1, 5.5, 0, 820); this.burst(out, 'bandpass', 1150, 0.9, 0.6, 5, 0.05, 1400); this.burst(out, 'lowpass', 260, 0.7, 0.8, 4, 0.1) }
    if (kind === 'chance') { this.burst(out, 'bandpass', 480, 0.8, 0.55, 1.5, 0, 760); this.burst(out, 'bandpass', 700, 0.9, 0.4, 1.6, 0.9, 330) }
    if (kind === 'sad') this.burst(out, 'bandpass', 520, 0.8, 0.45, 2.2, 0, 230)
    if (kind === 'sing') for (let i = 0; i < 5; i++) { this.burst(out, 'bandpass', 430 + i * 60, 2.2, 0.16, 0.42, 0, 470); this.burst(out, 'bandpass', 1500, 0.8, 0.24, 0.07, i * 0.012) }
  }
  /** The steady noise in the stadium, with a drum when the fans are loud. null: not in the stadium. */
  stands(level: number | null, dt: number) {
    this.din ??= [this.loop('bandpass', 430, 0.7), this.loop('bandpass', 980, 0.9)]
    const now = this.ctx.currentTime
    this.din[0].gain.setTargetAtTime(level === null ? 0 : 0.1 + level * 0.34, now, 0.4); this.din[1].gain.setTargetAtTime(level === null ? 0 : 0.02 + level * 0.14, now, 0.4)
    if (level === null || level < 0.3 || (this.drum -= dt) > 0) return
    this.drum = 3.2
    const out = this.exit(null, 0, 1)!
    for (const t of [0, 0.4, 0.8, 1, 1.2, 1.6, 2, 2.2, 2.4]) { this.tone(out, 'sine', 118, 52, 0.12 + level * 0.3, 0.2, t); if (t > 1.5) this.burst(out, 'bandpass', 1300, 0.7, level * 0.22, 0.06, t) }
  }
  private din?: GainNode[]
  private drum = 1
  whistle(p: Vec, long: boolean) { const out = this.exit(p, 260, 0.5); if (out) for (let i = 0; i < (long ? 3 : 1); i++) this.tone(out, 'triangle', 2350, 2420, 0.35, i === 2 ? 0.8 : 0.28, i * 0.4) }
  kick(p: Vec) { const out = this.exit(p, 90, 1); if (out) this.tone(out, 'sine', 150, 55, 0.6, 0.12) }
  /** Countdown and checkpoints: higher = go. */
  beep(high: boolean) { const out = this.exit(null, 0, 1)!; this.tone(out, 'triangle', high ? 880 : 440, high ? 880 : 440, 0.24, high ? 0.45 : 0.16) }
  coins() { const out = this.exit(null, 0, 1)!; [1320, 1760, 2210].forEach((f, i) => this.tone(out, 'sine', f, f, 0.13, 0.28, i * 0.07)) }
  no() { const out = this.exit(null, 0, 1)!; this.tone(out, 'triangle', 230, 170, 0.2, 0.22) }
  /** Two strokes on the bell of a tram. */
  tram(p: Vec) { const out = this.exit(p, 90, 1); if (out) for (const t of [0, 0.28]) { this.tone(out, 'sine', 1180, 1170, 0.2, 0.9, t, 0.004); this.tone(out, 'sine', 2790, 2770, 0.07, 0.5, t, 0.004) } }
  /** Coffee from the moka pot. */
  pour() { const out = this.exit(null, 0, 1)!; for (let i = 0; i < 6; i++) this.burst(out, 'bandpass', 700 + i * 90, 5, 0.16, 0.09, i * 0.13) }
  /** Warm water on a tiled floor. */
  shower(on: boolean) {
    this.spray ??= [this.loop('bandpass', 2600, 0.5), this.loop('bandpass', 820, 0.8)]
    this.spray.forEach((g, i) => g.gain.setTargetAtTime(on ? [0.2, 0.13][i] : 0, this.ctx.currentTime, on ? 0.12 : 0.25))
    const out = this.exit(null, 0, 1)!
    for (const t of [0, 0.09]) this.burst(out, 'bandpass', on ? 1900 : 1500, 6, 0.12, 0.03, t) // the tap
  }
  private spray?: GainNode[]
  flush() { const out = this.exit(null, 0, 1)!; this.burst(out, 'bandpass', 1900, 5, 0.18, 0.04); this.burst(out, 'bandpass', 900, 0.6, 0.7, 2.4, 0.12, 330); this.burst(out, 'bandpass', 2300, 0.6, 0.3, 1.8, 0.15, 900); for (let i = 0; i < 7; i++) this.tone(out, 'sine', 260 + this.rnd() * 160, 160, 0.07, 0.1, 1.5 + i * 0.13) }
  arrive() { const out = this.exit(null, 0, 1)!; [523, 659, 784].forEach((f, i) => this.tone(out, 'triangle', f, f, 0.16, 0.5, i * 0.13, 0.01)) }
  private chirp() {
    const out = this.ctx.createStereoPanner()
    out.pan.value = this.rnd() * 1.6 - 0.8
    out.connect(this.out)
    const base = 2700 + this.rnd() * 1700, n = 2 + Math.floor(this.rnd() * 5), up = this.rnd() < 0.5
    for (let i = 0; i < n; i++) this.tone(out, 'sine', base * (up ? 0.86 : 1.18), base * (0.96 + this.rnd() * 0.12), 0.022 + this.rnd() * 0.02, 0.09, i * (0.11 + this.rnd() * 0.04), 0.02)
  }
  private bells() {
    if (!this.tower) return
    const p = this.place(this.tower, 620)
    if (p.gain < 0.01) return
    const out = this.ctx.createGain(), pan = this.ctx.createStereoPanner(), far = this.ctx.createBiquadFilter()
    far.type = 'lowpass'; far.frequency.value = 900 + 3600 * p.gain; pan.pan.value = p.pan * 0.6; out.gain.value = 0.2 * p.gain
    out.connect(far).connect(pan).connect(this.out)
    for (let k = 0; k < 4; k++) { // two bells in turn, each a stack of partials that are not quite in tune
      const f = k % 2 ? 247 : 196
      for (const [m, v, len] of [[0.5, 0.55, 5], [1, 0.8, 3.6], [1.19, 0.5, 3], [1.5, 0.35, 2.4], [2, 0.5, 2.2], [2.74, 0.25, 1.4], [3.76, 0.16, 0.9]]) this.tone(out, 'sine', f * m, f * m, v, len, k * 1.7, 0.006)
    }
  }

  // ---- continuous sounds, called every frame
  update(s: Scene, dt: number) {
    const now = this.ctx.currentTime, to = (p: AudioParam, v: number, time = 0.07) => p.setTargetAtTime(v, now, time)
    this.at = s
    const e = this.engine
    if (s.car) {
      const v = Math.abs(s.car.speed), g = GEARS.findIndex((_, i) => v < GEARS[i + 1]), part = (v - GEARS[g]) / (GEARS[g + 1] - GEARS[g])
      const goal = 850 + (g ? 1500 : 200) + part * (g ? 2100 : 3300) + (s.car.throttle > 0 ? 260 : 0) - (v < 0.4 ? 200 : 0)
      this.rpm += (goal - this.rpm) * Math.min(1, dt * 7)
      const two = s.car.kind, hum = two === 'kick', load = s.car.throttle > 0 ? 1 : 0.35, f = hum ? 150 + v * 62 : (this.rpm / 30) * (two === 'scooter' ? 1.75 : two === 'motorcycle' ? 1.3 : 1)
      to(e.a.frequency, f, 0.03); to(e.b.frequency, f / 2, 0.03)
      to(e.tone.frequency, 260 + this.rpm * 0.12 + load * 520)
      to(e.gain.gain, hum ? Math.min(0.035, v * 0.008) : (0.13 + load * 0.11 + v * 0.0012) * (two === 'scooter' ? 0.75 : 1))
      to(e.air.gain, (0.02 + v * 0.0045 + load * 0.015) * (hum ? 0.4 : 1))
      to(this.skid.gain, v > 3 ? Math.min(0.75, Math.max(0, s.car.slip - 1.4) * 0.17) : 0, 0.04)
      to(this.wind.gain, Math.min(two ? 0.12 : 0.06, v * v * (two ? 0.00016 : 0.00005)))
    } else {
      this.rpm = 850
      for (const g of [e.gain, e.air, this.skid, this.wind]) to(g.gain, 0, 0.12)
    }

    // The nearest moving cars get a voice each and keep it while they are close.
    const near = s.traffic.map(c => ({ c, d: Math.hypot(c.x - s.x, c.z - s.z) })).filter(o => o.d < 70).sort((a, b) => a.d - b.d).slice(0, VOICES)
    for (const v of this.voices) if (v.id && !near.some(o => o.c.id === v.id)) { v.id = null; to(v.gain.gain, 0, 0.15) }
    for (const { c } of near) {
      const v = this.voices.find(o => o.id === c.id) ?? this.voices.find(o => !o.id)
      if (!v) continue
      const p = this.place(c, 70), speed = Math.abs(c.speed), f = (31 + (speed % 6.5) * 5.5 + speed * 1.5) * v.turn * (c.high ? 1.7 : 1)
      v.id = c.id
      to(v.osc.frequency, f, 0.12); to(v.sub.frequency, f / 2, 0.12)
      to(v.tone.frequency, 170 + speed * 34)
      to(v.hiss.gain, 0.1 + speed * 0.07)
      to(v.gain.gain, p.gain * (0.1 + speed * 0.008) * (s.car ? 0.7 : 1))
      to(v.pan.pan, p.pan)
    }

    const far = s.siren ? this.place(s.siren, 170) : null
    to(this.siren.gain.gain, far ? 0.015 + far.gain * 0.13 : 0, 0.15)
    if (far) to(this.siren.pan.pan, far.pan)

    const inside = s.car && !s.car.kind ? 0.55 : 1 // the car body keeps street noise out
    to(this.hum.gain, 0.16 * inside, 0.5)
    to(this.murmur.gain, Math.min(1, s.people / 14) * 0.18 * inside, 0.4)
    to(this.water.gain, Math.max(0, 1 - s.river / 32) ** 2 * 0.19 * inside, 0.3)
    if ((this.bird -= dt) < 0) { this.bird = 0.8 + this.rnd() * 5 * (1.6 - s.green); if (this.rnd() < s.green * (1 - (s.night ?? 0)) && !s.car) this.chirp() }
    to(this.cricket.gain, s.car ? 0 : s.green * (s.night ?? 0) ** 2 * 0.02, 0.6)
    if ((this.bell -= dt) < 0) { this.bell = 210; this.bells() }
  }
}

/** What someone at this spot walks on. */
export function surfaceAt(city: City, x: number, z: number): Surface {
  for (const s of city.surfaces) {
    if (s.k !== 'park') continue
    const r = s.r[0]
    let inside = false
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
      if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside
    if (inside) return 'grass'
  }
  return 'hard'
}
/** Metres to the river bank, and how green the surroundings are. */
export function surroundings(city: City, x: number, z: number) {
  let river = 999, trees = 0
  for (const r of city.river) for (let i = 0; i < r.length; i += 2) {
    const j = (i + 2) % r.length, dx = r[j] - r[i], dz = r[j + 1] - r[i + 1]
    const t = Math.max(0, Math.min(1, ((x - r[i]) * dx + (z - r[i + 1]) * dz) / (dx * dx + dz * dz || 1)))
    river = Math.min(river, Math.hypot(x - r[i] - dx * t, z - r[i + 1] - dz * t))
  }
  for (let i = 0; i < city.trees.length; i += 2) if (Math.abs(city.trees[i] - x) < 35 && Math.abs(city.trees[i + 1] - z) < 35) trees++
  return { river, green: Math.min(1, trees / 16) }
}
