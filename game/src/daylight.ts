import * as THREE from 'three'

/** Hours pass quickly: one game minute per second by day, a little faster at night. */
export function advance(hour: number, dt: number) { return (hour + (dt / 60) * (hour > 21 || hour < 6 ? 1.7 : 1)) % 24 }
export const clock = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 6) * 10).padStart(2, '0')}`
export const isNight = (h: number) => h >= 21 || h < 6

interface Mood { h: number; top: string; low: string; fog: string; sun: string; power: number; sky: string; earth: string; fill: number; night: number }
const NIGHT = { top: '#070d20', low: '#1b2542', fog: '#19213a', sun: '#8fa8e0', power: 0.5, sky: '#8d9cc6', earth: '#8a7466', fill: 1.45, night: 1 }
const DAY = { top: '#2f78bd', low: '#d9e2de', fog: '#d3dcd8', sun: '#ffe6bd', power: 3.4, sky: '#cfe0f5', earth: '#c9a883', fill: 2.3, night: 0 }
const MOODS: Mood[] = [
  { h: 0, ...NIGHT }, { h: 5.4, ...NIGHT },
  { h: 6.5, top: '#3b5688', low: '#f2b48c', fog: '#c9a9a0', sun: '#ffb98a', power: 0.9, sky: '#b9bfe0', earth: '#a58a86', fill: 1.7, night: 0.45 },
  { h: 8, ...DAY, sun: '#ffcf98', power: 3 }, { h: 10, ...DAY }, { h: 15.5, ...DAY },
  { h: 17.3, ...DAY, top: '#3274b4', low: '#ecdcc0', fog: '#ded3bf', sun: '#ffd49a', power: 3.4, fill: 2.2 },
  { h: 19, top: '#3a6ea8', low: '#ffd39a', fog: '#e3c6a4', sun: '#ffab5e', power: 2.9, sky: '#d6cfd8', earth: '#c49a72', fill: 1.9, night: 0 },
  { h: 20, top: '#33457c', low: '#ff9a63', fog: '#c08f80', sun: '#ff8f55', power: 1.2, sky: '#b7a5c4', earth: '#94707a', fill: 1.55, night: 0.55 },
  { h: 21, ...NIGHT, top: '#101a3a', low: '#4a4468', fog: '#2c2f4d' }, { h: 21.8, ...NIGHT }, { h: 24, ...NIGHT },
]

export class Daylight {
  night = 0
  sun = new THREE.Color()
  power = 0
  sky = new THREE.Color()
  earth = new THREE.Color()
  fill = 0
  top = new THREE.Color()
  low = new THREE.Color()
  fog = new THREE.Color()
  /** Direction of the brightest light: the sun, or the moon at night. */
  dir = new THREE.Vector3(0, 1, 0)
  /** Where the sun itself is, also below the horizon. */
  disc = new THREE.Vector3(0, 1, 0)

  set(hour: number) {
    const i = Math.max(1, MOODS.findIndex(m => m.h >= hour)), a = MOODS[i - 1], b = MOODS[i], t = (hour - a.h) / (b.h - a.h || 1)
    const mix = (c: THREE.Color, k: 'sun' | 'sky' | 'earth' | 'top' | 'low' | 'fog') => c.set(a[k]).lerp(new THREE.Color(b[k]), t)
    mix(this.sun, 'sun'); mix(this.sky, 'sky'); mix(this.earth, 'earth'); mix(this.top, 'top'); mix(this.low, 'low'); mix(this.fog, 'fog')
    this.power = a.power + (b.power - a.power) * t
    this.fill = a.fill + (b.fill - a.fill) * t
    this.night = a.night + (b.night - a.night) * t
    // Shadows move in small steps, otherwise their edges would crawl all the time.
    const h = Math.round(hour * 40) / 40
    this.arc(this.disc, (h - 6.2) / 14.2)
    if (h > 6.5 && h < 20.1) this.dir.copy(this.disc)
    else this.arc(this.dir, (((h - 20) + 24) % 24) / 10.6)
    this.dir.y = Math.max(this.dir.y, 0.2) // no endless shadows
    this.dir.normalize()
  }
  /** East at 0, high in the south at 0.5, west at 1. */
  private arc(v: THREE.Vector3, d: number) { v.set(Math.cos(Math.PI * d), Math.sin(Math.PI * d) * 1.05, 0.62).normalize() }
}
