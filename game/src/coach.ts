import type { Vec } from './collision'

/** What the guide needs to know about you. `looked`: how far you have turned the camera yourself so far. `lola`: metres to Lola. */
export interface Pupil { at: Vec; looked: number; driving: boolean; map: boolean; lola: number; busy: boolean }
type Step = { name: 'walk' | 'look' | 'car' | 'drive' | 'map' | 'lola'; touch: string; keys: string; light: string }

/** The first minute of a new player. Each step waits until you have done it, in your own time. */
export const STEPS: Step[] = [
  { name: 'walk', touch: 'Move the white circle to walk.', keys: 'Walk with W, A, S and D, or with the arrow keys.', light: 'stick' },
  { name: 'look', touch: 'Slide a finger over the right side to look around.', keys: 'Hold the mouse button and move the mouse to look around.', light: 'swipe' },
  { name: 'car', touch: 'A taxi is waiting for you. Follow the purple line and tap “Get in”.', keys: 'A taxi is waiting for you. Follow the purple line and press E to get in.', light: 'use' },
  { name: 'drive', touch: 'Hold “Gas” to go and “Brake” to stop. Steer with the white circle.', keys: 'W to go, S to brake, A and D to steer.', light: 'gas' },
  { name: 'map', touch: 'Tap the small map. It shows the whole city, and its Taxi button takes you anywhere.', keys: 'Press M for the map. It shows the whole city, and its Taxi button takes you anywhere.', light: 'map' },
  { name: 'lola', touch: 'Now follow the purple line to Lola. She has your first job.', keys: 'Now follow the purple line to Lola. She has your first job.', light: '' },
]

export class Coach {
  /** The step you are at, or -1 when nobody needs help. */
  at = -1
  private moved = 0
  private turned = 0
  private time = 0
  private last: { at: Vec; looked: number } | null = null
  private many = STEPS.length
  onStep = (_: Step) => {}
  onEnd = (_: boolean) => {}
  get on() { return this.at >= 0 }
  get step() { return STEPS[this.at] ?? null }
  /** Without the last step for somebody who already knows Lola. */
  start(lola = true) { this.many = STEPS.length - (lola ? 0 : 1); this.go(0) }
  get count() { return this.many }
  stop(finished = false) { if (this.on) { this.at = -1; this.last = null; this.onEnd(finished) } }
  private go(i: number) {
    this.at = i
    this.moved = this.turned = this.time = 0
    this.last = null
    if (i < this.many) this.onStep(STEPS[i])
    else this.stop(true)
  }
  update(p: Pupil, dt: number) {
    const s = this.step
    if (!s) return
    if (p.busy) return this.stop() // a mission, a race or the police: no time for lessons
    this.time += dt
    if (this.last) {
      const d = Math.hypot(p.at.x - this.last.at.x, p.at.z - this.last.at.z)
      if (d < 3) this.moved += d
      this.turned += p.looked - this.last.looked
    }
    this.last = { at: { x: p.at.x, z: p.at.z }, looked: p.looked }
    const done = s.name === 'walk' ? this.moved > 5 || p.driving
      : s.name === 'look' ? this.turned > 1.1 || p.driving
        : s.name === 'car' ? p.driving
          : s.name === 'drive' ? p.driving && this.moved > 45
            : s.name === 'map' ? p.map
              : p.lola < 28 || this.time > 24
    if (done && (this.time > 0.8 || p.map)) this.go(this.at + 1)
    else if (s.name === 'drive' && !p.driving && this.time > 1) this.go(this.at - 1) // got out again
  }
}
