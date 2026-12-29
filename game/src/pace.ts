export type Quality = 'low' | 'high' | 'ultra'
/** Some phones, including iPhones, do not report RAM. Don't assume they have 8 GB. */
export function initialQuality(saved: string | null, memory: number | undefined, mobile: boolean): Quality {
  if (saved === 'low' || saved === 'high' || saved === 'ultra') return saved
  const light = memory === undefined ? mobile : memory < 6
  return light ? 'low' : 'high'
}

/** What to change: a lighter setting, fewer pixels, or the first number of pixels again. */
export type Change = 'high' | 'low' | 'less' | 'back' | null

/**
 * Keeps the game smooth on slower phones. Every few seconds it looks at how long one picture takes, and may take one step:
 * from Ultra to High, then fewer pixels, then Low. It never leaves a setting that the player chose, except Ultra.
 */
export class Pace {
  private slow = 0
  private last = 0
  private useless = 0
  private steady = false
  /** `ms`: average time of one picture. `ratio`: pixels per point of the screen now, `most`: at the start of this setting. */
  next(ms: number, quality: Quality, ratio: number, most: number, chosen: boolean): Change {
    if (ms <= 25) { this.slow = this.useless = this.last = 0; return null }
    if (this.steady && ms < 36) return null
    this.slow++
    if (quality === 'ultra' && ratio < 1.7) return this.took('high')
    const free = quality === 'high' && !chosen
    if (free && ms > 50 && this.slow >= 2) return this.took('low')
    // Some phones save battery by showing exactly 30 pictures a second. Fewer pixels change nothing there, so give them back.
    if (ms < 36 && this.last && ms > this.last * 0.93) { if (++this.useless >= 2) { this.steady = true; return ratio < most ? 'back' : null } } else this.useless = 0
    this.last = ms
    if (free && ms >= 36 && ratio <= 1.3 && this.slow >= 2) return this.took('low')
    return ratio > (quality === 'low' ? 0.8 : 1) ? 'less' : null
  }
  private took(q: 'high' | 'low'): Change { this.slow = this.useless = this.last = 0; this.steady = false; return q }
  /** The player chose another setting. */
  reset() { this.took('high') }
}
