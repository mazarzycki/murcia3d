import * as THREE from 'three'

/** Hours pass quickly: one game minute per second by day, a little faster at night. */
export function advance(hour: number, dt: number) { return (hour + (dt / 60) * (hour > 21 || hour < 6 ? 1.7 : 1)) % 24 }
export const clock = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 6) * 10).padStart(2, '0')}`
export const isNight = (h: number) => h >= 21 || h < 6

interface Mood { h: number; top: string; low: string; fog: string; sun: string; power: number; sky: string; earth: string; fill: number; night: number }
const NIGHT = { top: '#0a1230', low: '#24305a', fog: '#1d2745', sun: '#a9bff0', power: 0.85, sky: '#93a6da', earth: '#a5806a', fill: 2.05, night: 1 }
const DAY = { top: '#2f78bd', low: '#d9e2de', fog: '#d3dcd8', sun: '#ffdca6', power: 4.1, sky: '#bdd2f7', earth: '#c79a72', fill: 2.02, night: 0 }
const MOODS: Mood[] = [
  { h: 0, ...NIGHT }, { h: 5.4, ...NIGHT },
  { h: 6.5, top: '#3b5688', low: '#f2b48c', fog: '#c9a9a0', sun: '#ffb98a', power: 0.9, sky: '#b9bfe0', earth: '#a58a86', fill: 1.7, night: 0.45 },
  { h: 8, ...DAY, sun: '#ffc88a', power: 3.6 }, { h: 10, ...DAY }, { h: 15.5, ...DAY },
  { h: 17.3, ...DAY, top: '#3274b4', low: '#ecdcc0', fog: '#ded3bf', sun: '#ffc985', power: 4, fill: 1.9 },
  { h: 19, top: '#3a6ea8', low: '#ffd39a', fog: '#e3c6a4', sun: '#ffa352', power: 3.5, sky: '#bcbfe6', earth: '#c98f66', fill: 1.75, night: 0 },
  { h: 20, top: '#33457c', low: '#ff9a63', fog: '#c08f80', sun: '#ff8f55', power: 1.2, sky: '#a99fd4', earth: '#a8767a', fill: 1.75, night: 0.55 },
  { h: 21, ...NIGHT, top: '#131f46', low: '#574e7c', fog: '#30345a' }, { h: 21.8, ...NIGHT }, { h: 24, ...NIGHT },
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
