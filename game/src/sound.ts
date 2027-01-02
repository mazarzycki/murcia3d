import type { City } from './city'
import type { Vec } from './collision'
import { HITS, LOOPS } from './soundList'

export type Surface = 'hard' | 'grass' | 'water'
type Ride = 'scooter' | 'motorcycle' | 'kick'
type Loop = keyof typeof LOOPS
type Hit = keyof typeof HITS
/** Everything the ear needs to know about this moment. */
export interface Scene {
  x: number; z: number; yaw: number
  car: { speed: number; throttle: number; slip: number; kind?: Ride | null } | null
  /** Moving cars nearby, with something that stays the same per car. */
  traffic: { id: object; x: number; z: number; speed: number; high?: boolean }[]
  people: number // within earshot
  guests?: number // of them, sitting at tables
  river: number // metres to the water
  green: number // 0 to 1, trees around
  hall?: boolean // in a big stone room, like the Cathedral
  siren?: Vec | null
  /** 0 to 1: everybody is silent here. */
  hush?: number
  night?: number
}
const GEARS = [0, 7, 14, 22, 30, 60], VOICES = 6, SOUND_SPEED = 343
/** The recordings of each engine, from slow to fast. */
const ENGINES: Record<'car' | 'scooter' | 'motorcycle', { loops: Loop[]; between: [number, number][] }> = {
  car: { loops: ['carIdle', 'carLow', 'carHigh'], between: [[34, 62], [98, 145]] },
  motorcycle: { loops: ['motoIdle', 'motoHigh'], between: [[48, 85]] },
  scooter: { loops: ['scooterIdle', 'scooterHigh'], between: [[48, 72]] },
}
const mix = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** How loud each recording of an engine is at this many explosions per second. */
export function layers(kind: keyof typeof ENGINES, f: number): number[] {
  const { loops, between } = ENGINES[kind]
  return loops.map((_, i) => {
    const up = i ? mix(...between[i - 1], f) : 1, down = i < between.length ? 1 - mix(...between[i], f) : 1
    return Math.sqrt(up * down)
  })
}
interface Tape { src: AudioBufferSourceNode; gain: GainNode; base: number }
interface Voice { id: object | null; kind: 'car' | 'scooter'; tapes: Tape[]; tyres: Tape | null; tone: BiquadFilterNode; gain: GainNode; pan: StereoPannerNode; turn: number; d: number; drift: number }

/** Plays recordings (see sounds/SOURCES.md). Only a few things nobody recorded are made from tones and noise. */
export class Sound {
  private out: GainNode
  private wet: GainNode; private hall: GainNode
  private noise: AudioBuffer
  private loops: AudioBuffer | null = null; private hits: AudioBuffer | null = null
  private zero = { loops: 0, hits: 0 }
  /** True when the recordings have arrived. Until then the game is silent. */
  get ready() { return !!this.loops && !!this.hits }
  private voices: Voice[] = []
  private beds: Partial<Record<Loop, { tape: Tape; tone: BiquadFilterNode }>> = {}
  private engine: { kind: 'car' | 'scooter' | 'motorcycle'; tapes: Tape[]; tone: BiquadFilterNode; gain: GainNode; age: number } | null = null
  private whine: { a: OscillatorNode; b: OscillatorNode; gain: GainNode }
  private air: GainNode; private squeal: [GainNode, GainNode]
  private siren: { gain: GainNode; pan: StereoPannerNode; tone: BiquadFilterNode }
  private rpm = 26; private pull = 0; private shift = 0; private gear = 0
  private bird = 2; private bell = 14; private chat = 3
  private last: Partial<Record<Hit, number>> = {}
  private lastCrash = { time: -9, strength: 0 }
  private at = { x: 0, z: 0, yaw: 0 }
  private tower: Vec | null; private inside = false

  constructor(private ctx: BaseAudioContext, city: City, private rnd = Math.random) {
    const t = city.landmarks.find(l => l.k === 'cathedral')
    this.tower = t ? { x: t.tower[0], z: t.tower[1] } : null
    const limit = ctx.createDynamicsCompressor()
    limit.threshold.value = -10; limit.knee.value = 8; limit.ratio.value = 6; limit.attack.value = 0.004; limit.release.value = 0.2
    this.out = ctx.createGain()
    this.out.gain.value = 0
    this.out.connect(limit).connect(ctx.destination)
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const d = this.noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1
    // House fronts throw the sound back a little, a church for a long time.
    this.wet = this.room(0.55, 2600, 0.16); this.hall = this.room(3.4, 1900, 0)
    this.air = this.hiss('highpass', 1100, 0.4)
    this.squeal = [this.hiss('bandpass', 930, 22), this.hiss('bandpass', 1390, 26)]
    const a = ctx.createOscillator(), b = ctx.createOscillator(), low = ctx.createBiquadFilter(), gain = ctx.createGain()
    a.type = b.type = 'triangle'; low.type = 'lowpass'; low.frequency.value = 1500; gain.gain.value = 0
    a.connect(low); b.connect(low); low.connect(gain).connect(this.out); a.start(); b.start()
    this.whine = { a, b, gain }
    const sg = ctx.createGain(), sp = ctx.createStereoPanner(), st = ctx.createBiquadFilter()
    sg.gain.value = 0; st.type = 'lowpass'; st.frequency.value = 3000
    st.connect(sg).connect(sp).connect(this.out)
    this.siren = { gain: sg, pan: sp, tone: st }
  }
  /** Fetches the recordings. */
  async load(from = './sounds/') {
    const get = async (name: string) => this.ctx.decodeAudioData(await (await fetch(`${from}${name}.mp3`)).arrayBuffer())
    const [loops, hits] = await Promise.all([get('loops'), get('hits')])
    this.begin(loops, hits)
  }
  begin(loops: AudioBuffer, hits: AudioBuffer) {
    this.zero = { loops: this.click(loops), hits: this.click(hits) }
    this.loops = loops; this.hits = hits
    for (const n of ['traffic', 'terrace', 'river', 'crickets', 'tyres'] as const) this.bed(n)
    const s = this.tape('siren')
    s.gain.gain.value = 1; s.gain.connect(this.siren.tone)
    for (let i = 0; i < VOICES; i++) this.voices.push(this.voice(i))
  }
  /** Unpacking adds a few thousandths of a second at the start. The click in the file shows how many. */
  private click(b: AudioBuffer) {
    const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * 0.19)
    for (let i = 0; i < n; i++) if (Math.abs(d[i]) > 0.3) return i / b.sampleRate
    return 0.1
  }

  volume(v: number) { this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.06) }

  // ---- building blocks
  /** An echo: noise that dies away and gets duller. */
  private room(length: number, bright: number, level: number) {
    const c = this.ctx, n = Math.floor(length * c.sampleRate), b = c.createBuffer(2, n, c.sampleRate), g = c.createGain(), r = c.createConvolver()
    for (const ch of [0, 1]) {
      const d = b.getChannelData(ch)
      let low = 0
      for (let i = 0; i < n; i++) { const t = i / n, k = Math.min(1, (bright * (1 - 0.7 * t) * 6.28) / c.sampleRate); low += ((this.rnd() * 2 - 1) * Math.exp(-6 * t) - low) * k; d[i] = i < c.sampleRate * 0.012 ? 0 : low }
    }
    r.buffer = b; g.gain.value = level
    r.connect(g).connect(this.out)
    const send = c.createGain()
    send.connect(r)
    this.sends.push(send)
    return g
  }
  private sends: GainNode[] = []
  private hiss(type: BiquadFilterType, freq: number, q: number) {
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain()
    s.buffer = this.noise; s.loop = true
    f.type = type; f.frequency.value = freq; f.Q.value = q
    g.gain.value = 0
    s.connect(f).connect(g).connect(this.out)
    s.start(0, this.rnd() * 2.5)
    return g
  }
  /** An endless recording, silent until its gain is raised. */
  private tape(name: Loop): Tape {
    const l = LOOPS[name], src = this.ctx.createBufferSource(), gain = this.ctx.createGain(), at = this.zero.loops + l.at
    src.buffer = this.loops; src.loop = true; src.loopStart = at; src.loopEnd = at + l.long
    gain.gain.value = 0
    src.connect(gain)
    src.start(0, at + this.rnd() * l.long)
    return { src, gain, base: 'base' in l ? l.base : 1 }
  }
  private bed(name: Loop) {
    const tape = this.tape(name), tone = this.ctx.createBiquadFilter()
    tone.type = 'lowpass'; tone.frequency.value = 9000
    tape.gain.connect(tone).connect(this.out)
    return (this.beds[name] = { tape, tone })
  }
  private level(name: Loop, v: number, time = 0.4, bright?: number) {
    if (!this.loops) return
    const b = this.beds[name] ?? this.bed(name), now = this.ctx.currentTime
    b.tape.gain.gain.setTargetAtTime(v, now, time)
    if (bright) b.tone.frequency.setTargetAtTime(bright, now, time)
  }
  private voice(i: number): Voice {
    const c = this.ctx, tone = c.createBiquadFilter(), gain = c.createGain(), pan = c.createStereoPanner(), tyres = this.tape('tyres')
    tone.type = 'lowpass'; tone.frequency.value = 2000; gain.gain.value = 0
    tone.connect(gain).connect(pan).connect(this.out); gain.connect(this.sends[0])
    tyres.gain.connect(tone)
    const v: Voice = { id: null, kind: 'car', tapes: [], tyres, tone, gain, pan, turn: 0.86 + i * 0.055, d: 0, drift: 0 }
    this.tune(v, 'car')
    return v
  }
  private tune(v: Voice, kind: 'car' | 'scooter') {
    for (const t of v.tapes) { t.src.stop(this.ctx.currentTime + 0.05); }
    v.kind = kind
    v.tapes = ENGINES[kind].loops.map(l => { const t = this.tape(l); t.gain.connect(v.tone); return t })
  }

  /** Loudness and direction of something in the world. */
  private place(p: Vec, reach: number) {
    const dx = p.x - this.at.x, dz = p.z - this.at.z, d = Math.hypot(dx, dz), side = (-dx * Math.cos(this.at.yaw) + dz * Math.sin(this.at.yaw)) / (d + 4)
    return { gain: Math.max(0, 1 - d / reach) ** 2, pan: Math.max(-0.85, Math.min(0.85, side)), d }
  }
  /** Plays one of the versions of a sound, never the same twice in a row. Far away it is quieter and duller. */
  private hit(name: Hit, p: Vec | null, reach: number, level: number, o: { wait?: number; speed?: number; pick?: number; echo?: number; cut?: number } = {}) {
    if (!this.hits) return
    const list = HITS[name] as readonly (readonly [number, number])[], c = this.ctx, s = p && this.place(p, reach), k = level * (s?.gain ?? 1)
    if (k < 0.004) return
    let i = o.pick ?? Math.floor(this.rnd() * list.length)
    if (o.pick === undefined && list.length > 1 && i === this.last[name]) i = (i + 1) % list.length
    this.last[name] = i
    const [at, long] = list[i], src = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), pan = c.createStereoPanner(), t = c.currentTime + (o.wait ?? 0)
    src.buffer = this.hits; src.playbackRate.value = o.speed ?? 1
    f.type = 'lowpass'; f.frequency.value = s ? Math.max(700, 16000 * Math.exp(-s.d / 45)) : 18000
    pan.pan.value = s?.pan ?? 0; g.gain.value = k
    if (o.cut) { g.gain.setValueAtTime(k, t + o.cut); g.gain.linearRampToValueAtTime(0, t + o.cut + 0.05) }
    src.connect(f).connect(g).connect(pan).connect(this.out)
    if (this.sends[0]) { const e = c.createGain(); e.gain.value = (o.echo ?? 1) * (s ? 0.6 + s.d / 40 : 0.5); g.connect(e); e.connect(this.sends[this.inside ? 1 : 0]) }
    src.start(t, this.zero.hits + at, long)
  }
  private vary(by = 0.06) { return 1 - by + this.rnd() * by * 2 }
  /** A soft wooden tone, for signs of the game that are not sounds of the city. */
  private mallet(f: number, level: number, wait = 0, long = 0.7) {
    const c = this.ctx, t = c.currentTime + wait
    for (const [m, v, l] of [[1, 1, 1], [3.93, 0.28, 0.35], [9.2, 0.07, 0.12]]) {
      const o = c.createOscillator(), g = c.createGain()
      o.frequency.value = f * m
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + long * l)
      o.connect(g).connect(this.out); if (this.sends[0]) g.connect(this.sends[0])
      o.start(t); o.stop(t + long * l + 0.02)
    }
  }

  // ---- single sounds
  step(on: Surface, pace: number) {
    const v = 0.42 + Math.min(1, pace / 7) * 0.5
    this.hit(on === 'water' ? 'stepWater' : on === 'grass' ? 'stepGrass' : 'stepHard', null, 0, on === 'hard' ? v * 1.25 : v, { speed: this.vary(0.09) * (pace > 5 ? 1.06 : 0.96) })
  }
  door() { this.hit('door', null, 0, 0.75, { speed: this.vary(0.04) }) }
  /** The starter turns, then the engine runs. */
  start(kind?: Ride | null) {
    if (kind !== 'kick') this.hit('start', null, 0, 0.5, { speed: kind === 'scooter' ? 1.5 : kind === 'motorcycle' ? 1.2 : 1, wait: kind ? 0.1 : 0.4 })
  }
  crash(p: Vec, strength: number) {
    const now = this.ctx.currentTime
    if (now - this.lastCrash.time < 0.35 && strength < this.lastCrash.strength * 1.4) return // scraping is one long crash
    this.lastCrash = { time: now, strength }
    const v = Math.min(1, strength / 14) ** 0.6
    if (v < 0.2) return
    if (v > 0.72) { this.hit('crashBig', p, 110, v * 1.1, { speed: this.vary() }); if (v > 0.85) this.hit('glass', p, 80, 0.5 * v, { wait: 0.06, speed: this.vary() }) }
    else this.hit('crash', p, 90, v, { speed: this.vary(0.12) })
    this.hit('thud', p, 70, v * 0.9, { speed: 0.7 * this.vary() })
  }
  thud(p: Vec) { this.hit('thud', p, 60, 0.8, { speed: this.vary(0.1) }) }
  splash(p: Vec, size: number) { this.hit(size > 1.3 ? 'splashBig' : 'splash', p, 90, Math.min(1.2, 0.8 * size), { speed: size > 1.3 ? 0.8 : this.vary() }) }
  /** A small dog barks high and fast, a big one low. */
  bark(p: Vec, size: number) { this.hit(size < 0.8 ? 'dogSmall' : size < 1.02 ? 'dogMid' : 'dogBig', p, 60, 0.9, { speed: this.vary(0.07), echo: 1.3 }) }
  /** A bicycle bell. */
  ring(p: Vec) { this.hit('bicycle', p, 45, 0.6, { speed: this.vary(0.05) }) }
  horn(p: Vec | null, length = 0.42, pitch = 1) {
    if (p) return this.hit('honk', p, 110, 1, { speed: 0.94 + (pitch - 0.86) * 0.35, pick: Math.floor(pitch * 1000) % HITS.honk.length, cut: length + 0.35, echo: 1.4 })
    if (!this.loops) return
    const t = this.ctx.currentTime, h = this.tape('horn'), two = this.engine?.kind !== 'car' && this.engine
    h.src.playbackRate.value = two ? 1.32 : 1
    h.gain.gain.setValueAtTime(0, t); h.gain.gain.linearRampToValueAtTime(two ? 0.5 : 0.8, t + 0.012); h.gain.gain.setValueAtTime(two ? 0.5 : 0.8, t + length); h.gain.gain.linearRampToValueAtTime(0, t + length + 0.04)
    h.gain.connect(this.out); h.gain.connect(this.sends[0])
    h.src.stop(t + length + 0.1)
  }
  /** A stadium full of people: a goal, or only a sigh. */
  crowd(p: Vec, goal: boolean) { this.hit(goal ? 'goal' : 'chance', p, 330, goal ? 1 : 0.5) }
  /** You sit in the middle of it: thousands of voices at once. */
  roar(kind: 'goal' | 'chance' | 'sad' | 'sing') {
    if (kind === 'goal') this.hit('goal', null, 0, 1.25)
    if (kind === 'chance') this.hit('chance', null, 0, 0.8, { speed: this.vary(0.04) })
    if (kind === 'sad') this.hit('sad', null, 0, 0.7)
    if (kind === 'sing') for (const t of [0, 0.42, 0.84, 1.05, 1.26]) this.hit('clap', null, 0, 0.75, { wait: t, speed: this.vary(0.04) })
  }
  /** The steady noise in the stadium, with a drum when the fans are loud. null: not in the stadium. */
  stands(level: number | null, dt: number) {
    if (level === null && !this.beds.stands) return
    this.level('stands', level === null ? 0 : 0.35 + level * 0.3, 0.5); this.level('roar', level === null ? 0 : level * level * 0.9, 0.5)
    if (level === null || level < 0.3 || (this.drum -= dt) > 0) return
    this.drum = 3.2
    for (const t of [0, 0.4, 0.8, 1, 1.2, 1.6, 2, 2.2, 2.4]) { this.hit('thud', null, 0, 0.25 + level * 0.5, { wait: t, speed: 0.62, pick: 1 }); if (t > 1.5) this.hit('clap', null, 0, level * 0.5, { wait: t, speed: this.vary(0.03) }) }
  }
  private drum = 1
  whistle(p: Vec, long: boolean) { for (let i = 0; i < (long ? 3 : 1); i++) this.hit('whistle', p, 260, 0.6, { wait: i * 0.42, cut: i === 2 ? 0.85 : 0.26 }) }
  kick(p: Vec) { this.hit('kick', p, 90, 1, { speed: this.vary() }) }
  /** Countdown and checkpoints: higher = go. */
  beep(high: boolean) { this.mallet(high ? 880 : 440, 0.34, 0, high ? 1 : 0.5) }
  /** A drum under a black cloth: low and dull, and the whole street hears it. */
  muffled(p: Vec, strong: boolean) {
    const s = this.place(p, 120), c = this.ctx, t = c.currentTime, k = s.gain * (strong ? 1 : 0.6)
    if (k < 0.004) return
    const o = c.createOscillator(), g = c.createGain(), n = c.createBufferSource(), f = c.createBiquadFilter(), ng = c.createGain(), pan = c.createStereoPanner()
    o.frequency.setValueAtTime(96, t); o.frequency.exponentialRampToValueAtTime(62, t + 0.12)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9 * k, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5)
    n.buffer = this.noise; f.type = 'lowpass'; f.frequency.value = 420
    ng.gain.setValueAtTime(0.5 * k, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.13)
    pan.pan.value = s.pan * 0.8
    o.connect(g).connect(pan); n.connect(f).connect(ng).connect(pan); pan.connect(this.out)
    if (this.sends[0]) { const e = c.createGain(); e.gain.value = 1.5; pan.connect(e); e.connect(this.sends[0]) }
    o.start(t); o.stop(t + 0.55); n.start(t, this.rnd() * 2, 0.2)
  }
  /** One stroke on a small bell of silver, for those who carry the float. */
  stroke(p: Vec) {
    const k = this.place(p, 90).gain
    if (k > 0.01) for (const [f, v, l] of [[1180, 0.2, 2.4], [1770, 0.09, 1.6], [2980, 0.06, 0.9]]) this.mallet(f, v * k, 0, l)
  }
  coins() { this.hit('coins', null, 0, 0.8, { speed: this.vary() }) }
  no() { this.mallet(196, 0.3, 0, 0.35); this.mallet(165, 0.3, 0.12, 0.5) }
  /** Two strokes on the bell of a tram. */
  tram(p: Vec) { for (const t of [0, 0.3]) this.hit('tram', p, 90, 0.9, { wait: t, pick: 0 }) }
  /** Coffee from the moka pot. */
  pour() { this.hit('pour', null, 0, 0.8) }
  /** Warm water on a tiled floor. */
  shower(on: boolean) { this.level('tap', on ? 0.55 : 0, on ? 0.12 : 0.25, 6500) }
  flush() { this.hit('flush', null, 0, 0.8) }
  arrive() { [523, 659, 784].forEach((f, i) => this.mallet(f, 0.24, i * 0.13, 0.9)) }
  private bells() {
    if (!this.tower) return
    // Two bells in turn. In the narrow streets you hear them long before you see the tower.
    for (let k = 0; k < 5; k++) this.hit('church', this.tower, 620, this.inside ? 0.28 : 0.6, { wait: k * 1.75, pick: k % 2, echo: this.inside ? 0.5 : 1.6 })
  }

  // ---- continuous sounds, called every frame
  update(s: Scene, dt: number) {
    this.at = s; this.inside = !!s.hall
    if (!this.ready) return
    const now = this.ctx.currentTime, to = (p: AudioParam, v: number, time = 0.07) => p.setTargetAtTime(v, now, time)
    this.drive(s.car, dt)

    // The nearest moving cars get a voice each and keep it while they are close.
    const near = s.traffic.map(c => ({ c, d: Math.hypot(c.x - s.x, c.z - s.z) })).filter(o => o.d < 80).sort((a, b) => a.d - b.d).slice(0, VOICES)
    for (const v of this.voices) if (v.id && !near.some(o => o.c.id === v.id)) { v.id = null; to(v.gain.gain, 0, 0.15) }
    for (const { c, d } of near) {
      let v = this.voices.find(o => o.id === c.id)
      if (!v) {
        v = this.voices.find(o => !o.id)
        if (!v) continue
        v.id = c.id; v.d = d; v.drift = 0
        if (v.kind !== (c.high ? 'scooter' : 'car')) this.tune(v, c.high ? 'scooter' : 'car')
      }
      // Coming closer it sounds higher, driving away lower.
      v.drift += (Math.max(-30, Math.min(30, (d - v.d) / Math.max(dt, 0.004))) - v.drift) * Math.min(1, dt * 6); v.d = d
      const p = this.place(c, 80), speed = Math.abs(c.speed), pitch = (SOUND_SPEED / (SOUND_SPEED + v.drift)) * v.turn
      const f = c.high ? 44 + Math.min(1, speed / 5) * 34 + speed * 2.6 : 27 + (speed % 6.5) * 4.6 + speed * 2.2, w = layers(v.kind, f)
      v.tapes.forEach((t, i) => { to(t.src.playbackRate, Math.min(2.6, f / t.base) * pitch, 0.12); to(t.gain.gain, w[i] * (c.high ? 0.8 : 0.62), 0.12) })
      to(v.tyres!.src.playbackRate, (0.7 + speed * 0.028) * pitch, 0.12); to(v.tyres!.gain.gain, Math.min(1.3, speed * speed * 0.0085), 0.12)
      to(v.tone.frequency, Math.max(500, 7000 * Math.exp(-d / 28)))
      to(v.gain.gain, (p.gain * (s.car && !s.car.kind ? 0.75 : 1.25)) / (1 + d / 12)) // passing by is loud, the end of the street is not
      to(v.pan.pan, p.pan)
    }

    const far = s.siren ? this.place(s.siren, 190) : null
    to(this.siren.gain.gain, far ? 0.03 + far.gain * 0.5 : 0, 0.15)
    if (far) { to(this.siren.pan.pan, far.pan); to(this.siren.tone.frequency, Math.max(900, 5200 * Math.exp(-far.d / 80))) }

    const inside = (s.car && !s.car.kind ? 0.5 : 1) * (1 - 0.8 * (s.hush ?? 0)), night = s.night ?? 0, guests = s.guests ?? 0 // the car body keeps street noise out
    to(this.hall.gain, s.hall ? 0.9 : 0, 0.3); to(this.wet.gain, s.hall ? 0 : 0.16, 0.3)
    this.level('traffic', (0.5 - night * 0.2) * (1 - s.green * 0.45) * inside * (s.hall ? 0.15 : 1), 0.5, 2600 - s.green * 1200)
    this.level('terrace', (Math.min(1, guests / 9) * 0.42 + Math.min(1, s.people / 14) * 0.15) * inside, 0.4)
    this.level('river', Math.max(0, 1 - s.river / 34) ** 2 * 0.5 * inside, 0.3, 1500 + 7000 * Math.max(0, 1 - s.river / 26))
    this.level('crickets', s.car ? 0 : s.green * night ** 2 * 0.22, 0.6)
    if ((this.chat -= dt) < 0) { // glasses and laughter at the tables
      this.chat = 1.4 + this.rnd() * 5
      if (guests > 2 && !s.car && !s.hush) { const p = { x: s.x + (this.rnd() - 0.5) * 22, z: s.z + (this.rnd() - 0.5) * 22 }; this.hit(this.rnd() < 0.72 ? 'clink' : 'laugh', p, 34, 0.3 + this.rnd() * 0.3, { speed: this.vary(0.08) }) }
    }
    if ((this.bird -= dt) < 0) {
      this.bird = 0.9 + this.rnd() * 5 * (1.6 - s.green)
      if (this.rnd() < s.green * (1 - night) && !s.car && !s.hall) { const a = this.rnd() * 6.28, d = 10 + this.rnd() * 26; this.hit('bird', { x: s.x + Math.sin(a) * d, z: s.z + Math.cos(a) * d }, 80, 0.8, { speed: this.vary(0.06) }) }
    }
    if ((this.bell -= dt) < 0) { this.bell = 210; this.bells() }
  }
  /** The vehicle under you. */
  private drive(car: Scene['car'], dt: number) {
    const now = this.ctx.currentTime, to = (p: AudioParam, v: number, time = 0.07) => p.setTargetAtTime(v, now, time)
    const kind = !car || car.kind === 'kick' ? null : car.kind ?? 'car'
    if (this.engine && this.engine.kind !== kind) { const e = this.engine; to(e.gain.gain, 0, 0.12); for (const t of e.tapes) t.src.stop(now + 0.8); this.engine = null }
    if (kind && !this.engine) {
      const tone = this.ctx.createBiquadFilter(), gain = this.ctx.createGain()
      tone.type = 'lowpass'; tone.frequency.value = 900; gain.gain.value = 0
      tone.connect(gain).connect(this.out); gain.connect(this.sends[0])
      this.engine = { kind, tapes: ENGINES[kind].loops.map(l => { const t = this.tape(l); t.gain.connect(tone); return t }), tone, gain, age: 0 }
      this.rpm = 26
    }
    const v = Math.abs(car?.speed ?? 0)
    this.level('tyres', car ? Math.min(0.85, v * v * 0.0011) * (car.kind === 'kick' ? 9 : 1) : 0, 0.1, 1200 + v * 160)
    if (car && this.beds.tyres) to(this.beds.tyres.tape.src.playbackRate, 0.7 + v * 0.02)
    to(this.air.gain, car ? Math.min(car.kind ? 0.1 : 0.05, v * v * (car.kind ? 0.00014 : 0.00005)) : 0, 0.1)
    const skid = car && v > 3 ? Math.min(1, Math.max(0, car.slip - 1.4) * 0.24) : 0
    this.squeal.forEach((g, i) => to(g.gain, skid * (0.9 - i * 0.3) * (0.75 + 0.25 * Math.sin(now * (23 + i * 9))), 0.03))
    const hum = car?.kind === 'kick' ? v : 0
    to(this.whine.a.frequency, 180 + hum * 60); to(this.whine.b.frequency, 363 + hum * 121); to(this.whine.gain.gain, hum > 0.3 ? 0.003 + hum * 0.0009 : 0, 0.1)
    const e = this.engine
    if (!e || !car) return
    e.age += dt
    this.pull += ((car.throttle > 0 ? 1 : 0) - this.pull) * Math.min(1, dt * 7)
    const g = GEARS.findIndex((_, i) => v < GEARS[i + 1]), part = (v - GEARS[g]) / (GEARS[g + 1] - GEARS[g])
    if (g !== this.gear) { if (g > this.gear) this.shift = 0.16; this.gear = g }
    this.shift = Math.max(0, this.shift - dt)
    // Explosions per second. A scooter has no gears, a motorcycle turns much faster.
    const goal = e.kind === 'scooter' ? 40 + mix(0, 5, v) * 22 + v * 3.2 + this.pull * 18 : ((v < 0.4 ? 26 : 34) + (g ? 46 : 0) + part * (g ? 76 : 96) + this.pull * 9) * (e.kind === 'motorcycle' ? 1.55 : 1)
    this.rpm += (goal - this.rpm) * Math.min(1, dt * (this.shift ? 14 : 7))
    const w = layers(e.kind, this.rpm), shake = 1 + Math.sin(now * 7.3) * 0.004
    e.tapes.forEach((t, i) => { to(t.src.playbackRate, Math.max(0.4, Math.min(2.8, this.rpm / t.base)) * shake, 0.035); to(t.gain.gain, w[i], 0.06) })
    // Foot down: open and loud. Foot off: dull and quiet.
    to(e.tone.frequency, 700 + this.rpm * 14 + this.pull * 3600)
    const on = Math.min(1, Math.max(0, e.age - 0.5) * 2.5)
    to(e.gain.gain, on * (0.34 + this.pull * 0.4 + v * 0.004) * (this.shift ? 0.45 : 1) * (e.kind === 'scooter' ? 0.8 : 1), 0.05)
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
