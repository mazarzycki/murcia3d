import { Person } from './pedestrians'
import { headingOf, PITCH, toWorld } from './stadium'

export const SHOTS = 5, SPOT = -PITCH.x + 11
/** Five shots at the north goal. One tap fixes the side, the next one the height, and the ball flies. */
export class Penalties {
  on = false
  shot = 0
  goals = 0
  stage: 'side' | 'height' | 'fly' | 'rest' = 'side'
  aim = { y: 1, z: 0 }
  ball = { x: SPOT, y: 0, z: 0 }
  keeper = new Person({ shirt: 0xe0a526, trousers: 0x2b2d33, skin: 0xd9a077, hair: 0x9a9894, long: false, size: 1.04 }, true)
  /** Where the shooter stands. */
  shooter = { x: SPOT + 1.6, z: 0.35 }
  onResult = (_: 'goal' | 'saved' | 'missed') => {}
  onDone = (_: number) => {}
  private t = 0
  private dive = 0
  private result: 'goal' | 'saved' | 'missed' = 'missed'
  constructor(private rnd: () => number) { this.place(0, 0) }

  start() { this.on = true; this.shot = 1; this.goals = 0; this.ready() }
  stop() { this.on = false; this.place(0, 0) }
  private ready() {
    this.stage = 'side'
    this.t = this.rnd() * 3
    this.ball = { x: SPOT, y: 0, z: 0 }
    this.shooter = { x: SPOT + 1.6, z: 0.35 }
    this.place(0, 0)
  }
  /** Side of the goal the keeper is on, and how far he has thrown himself over. */
  private place(z: number, down: number) {
    const side = Math.sign(z) || 1
    Object.assign(this.keeper, toWorld(-PITCH.x + 0.5, z - side * down * 1.1), { heading: down > 0.05 ? headingOf(0, -side) : headingOf(1, 0), down: down * 0.85, y: Math.sin(Math.min(1, down) * Math.PI) * 0.35, pace: 0 })
  }
  tap() {
    if (this.stage === 'side') { this.stage = 'height'; this.t = 0 } else if (this.stage === 'height') {
      const { y, z } = this.aim
      this.stage = 'fly'
      this.t = 0
      // The keeper reads the shot now and then, otherwise he guesses.
      this.dive = this.rnd() < 0.26 ? z + (this.rnd() - 0.5) * 1.8 : (this.rnd() * 2 - 1) * 3.1
      this.result = Math.abs(z) > 3.55 || y > 2.36 ? 'missed' : Math.abs(z - this.dive) < (y > 1.75 ? 0.55 : 0.85) ? 'saved' : 'goal'
    }
  }
  step(dt: number) {
    if (!this.on) return
    this.t += dt
    if (this.stage === 'side') this.aim = { y: 1.1, z: Math.sin(this.t * 2.3) * 4 }
    else if (this.stage === 'height') this.aim = { y: 0.2 + 2.6 * (0.5 - 0.5 * Math.cos(this.t * 3)), z: this.aim.z }
    else if (this.stage === 'fly') {
      const k = Math.min(1, this.t / 0.5), past = this.result === 'goal' ? 1.4 : this.result === 'missed' ? 3 : 0.4
      this.shooter.x = SPOT + 1.6 - Math.min(1.1, this.t * 6)
      this.ball = { x: SPOT + (-PITCH.x - past * (this.result === 'saved' ? -1 : 1) - SPOT) * k, y: Math.max(0, (this.aim.y - 0.15) * k), z: this.aim.z * k }
      this.place(this.dive * Math.min(1, this.t / 0.45), Math.abs(this.dive) > 0.8 ? Math.min(1, this.t / 0.42) : 0)
      if (k >= 1) { this.stage = 'rest'; this.t = 0; if (this.result === 'goal') this.goals++; this.onResult(this.result) }
    } else {
      this.ball.y = Math.max(0, this.ball.y - dt * 4)
      if (this.t < 1.7) return
      if (this.shot < SHOTS) { this.shot++; this.ready() } else { const n = this.goals; this.stop(); this.onDone(n) }
    }
  }
}
