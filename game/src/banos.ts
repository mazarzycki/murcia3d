import * as THREE from 'three'
import type { Collision } from './collision'
import { box, join } from './shapes'

/**
 * A sign for the lost Arab baths of Gran Vía: they stood about here, at the crossing with Calle Madre de Dios. There is no building, only this
 * sign and a stop of the walk "Islamic Murcia". The sign is invented, its arches are our own drawing. Place and date: see FACTS.md.
 */
export const BATHS = { x: -283.6, z: -50.9, a: -Math.PI / 4 }
const WIDE = 1.1, HIGH = 1.55, LOW = 0.5, W = 512, H = 720

function picture(g: CanvasRenderingContext2D) {
  const line = (t: string, y: number, font: string, c: string) => { g.font = font; g.fillStyle = c; g.fillText(t, W / 2, y, W - 60) }
  g.fillStyle = '#17494b'; g.fillRect(0, 0, W, H); g.fillStyle = '#e9dcbd'; g.fillRect(0, 86, W, 8); g.textAlign = 'center'; g.textBaseline = 'alphabetic'
  line('MURCIA ISLÁMICA', 58, '600 32px Rubik, sans-serif', '#e9dcbd')
  // Three horseshoe arches on thin columns
  g.fillStyle = '#e9dcbd'; g.fillRect(56, 122, 400, 218); g.fillStyle = '#17494b'
  for (const x of [124, 256, 388]) { g.beginPath(); g.arc(x, 212, 53, Math.PI * 0.86, Math.PI * 2.14); g.lineTo(x + 47, 340); g.lineTo(x - 47, 340); g.closePath(); g.fill() }
  g.fillStyle = '#c9b88f'; for (const x of [56, 177, 309, 443]) g.fillRect(x, 236, 13, 7); g.fillRect(40, 340, 432, 10)
  line('Baños árabes', 428, '66px "Yeseva One", Georgia, serif', '#ffffff')
  line('Siglos XI–XII', 482, '600 34px Rubik, sans-serif', '#ffd98a')
  line('Derribados el 7 de febrero de 1953', 548, '400 29px Rubik, sans-serif', '#ffffff')
  line('para abrir la Gran Vía', 586, '400 29px Rubik, sans-serif', '#ffffff')
  line('Arab baths, pulled down for', 644, '400 25px Rubik, sans-serif', '#bcd6d3')
  line('this street on 7 February 1953', 676, '400 25px Rubik, sans-serif', '#bcd6d3')
}

export class BathSign {
  readonly group = new THREE.Group()
  constructor(world: Collision) {
    const { x, z, a } = BATHS, c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number) => [x + c * u + s * v, z - s * u + c * v]
    world.addRoom([...at(-WIDE / 2 - 0.05, -0.08), ...at(WIDE / 2 + 0.05, -0.08), ...at(WIDE / 2 + 0.05, 0.08), ...at(-WIDE / 2 - 0.05, 0.08)], LOW + HIGH)
    const steel = '#3b4447', y = LOW + HIGH / 2, frame = new THREE.Mesh(join([box(0.07, LOW + HIGH + 0.06, 0.09, -WIDE / 2 - 0.02, (LOW + HIGH + 0.06) / 2, 0, steel), box(0.07, LOW + HIGH + 0.06, 0.09, WIDE / 2 + 0.02, (LOW + HIGH + 0.06) / 2, 0, steel), box(WIDE, HIGH, 0.05, 0, y, 0, steel), box(WIDE, 0.05, 0.09, 0, LOW + HIGH + 0.035, 0, steel)]), new THREE.MeshLambertMaterial({ vertexColors: true }))
    frame.castShadow = frame.receiveShadow = true; this.group.add(frame)
    if (typeof document !== 'undefined') {
      const paper = document.createElement('canvas'); paper.width = W; paper.height = H; const g = paper.getContext('2d')!; picture(g)
      const map = new THREE.CanvasTexture(paper); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
      void Promise.all(['66px "Yeseva One"', '600 32px Rubik', '400 29px Rubik'].map(f => document.fonts?.load(f))).then(() => { picture(g); map.needsUpdate = true }).catch(() => { /* other letters */ })
      const m = new THREE.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.12 })
      for (const k of [0, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(WIDE - 0.04, HIGH - 0.03), m); o.position.set(0, y, k ? -0.028 : 0.028); o.rotation.y = k * Math.PI; this.group.add(o) }
    }
    this.group.position.set(x, 0, z); this.group.rotation.y = a; this.group.updateMatrixWorld(true)
  }
  draw(eye: THREE.Vector3) { this.group.visible = Math.hypot(eye.x - BATHS.x, eye.z - BATHS.z) < 160 }
}
