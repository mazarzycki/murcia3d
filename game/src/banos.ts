import * as THREE from 'three'
import type { Collision } from './collision'
import { box, join } from './shapes'

/**
 * A sign for the lost Arab baths of Gran Vía: they stood about here, at the crossing with Calle Madre de Dios. There is no building, only this
 * sign and a stop of the walk "Islamic Murcia". The sign is invented, its arches are our own drawing. Place and date: see FACTS.md.
 */
/** At the kerb of Calle Madre de Dios, opposite a shop window and away from the doors. Its front looks at the people on the pavement. */
export const BATHS = { x: -281.1, z: -47.95, a: Math.PI }
export const WIDE = 1.7
const HIGH = 2, LOW = 0.38, W = 870, H = 1024

function picture(g: CanvasRenderingContext2D) {
  const line = (t: string, y: number, font: string, c: string) => { g.font = font; g.fillStyle = c; g.fillText(t, W / 2, y, W - 60) }
  g.fillStyle = '#17494b'; g.fillRect(0, 0, W, H); g.fillStyle = '#e9dcbd'; g.fillRect(0, 92, W, 9); g.textAlign = 'center'; g.textBaseline = 'alphabetic'
  line('MURCIA ISLÁMICA', 64, '600 50px Rubik, sans-serif', '#e9dcbd')
  // Three horseshoe arches on thin columns
  g.fillStyle = '#e9dcbd'; g.fillRect(160, 124, 550, 250); g.fillStyle = '#17494b'
  for (const x of [255, 435, 615]) { g.beginPath(); g.arc(x, 228, 72, Math.PI * 0.86, Math.PI * 2.14); g.lineTo(x + 64, 374); g.lineTo(x - 64, 374); g.closePath(); g.fill() }
  g.fillStyle = '#c9b88f'; for (const x of [160, 328, 508, 692]) g.fillRect(x, 260, 18, 9); g.fillRect(130, 374, 610, 13)
  line('Baños árabes', 510, '126px "Yeseva One", Georgia, serif', '#ffffff')
  line('Siglos XI–XII', 592, '600 64px Rubik, sans-serif', '#ffd98a')
  line('Derribados el 7 de febrero', 690, '600 58px Rubik, sans-serif', '#ffffff')
  line('de 1953 para abrir la Gran Vía', 762, '600 58px Rubik, sans-serif', '#ffffff')
  g.fillStyle = '#e9dcbd'; g.fillRect(335, 808, 200, 4)
  line('Arab baths, 11th to 12th century,', 884, '400 46px Rubik, sans-serif', '#d5e6e4')
  line('pulled down for this street in 1953', 948, '400 46px Rubik, sans-serif', '#d5e6e4')
}

export class BathSign {
  readonly group = new THREE.Group()
  constructor(world: Collision) {
    const { x, z, a } = BATHS, c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number) => [x + c * u + s * v, z - s * u + c * v]
    world.addThing([...at(-WIDE / 2 - 0.05, -0.08), ...at(WIDE / 2 + 0.05, -0.08), ...at(WIDE / 2 + 0.05, 0.08), ...at(-WIDE / 2 - 0.05, 0.08)], true) // a thing and not a wall, or the pavement behind it would be lost for people on foot
    const steel = '#3b4447', y = LOW + HIGH / 2, frame = new THREE.Mesh(join([box(0.07, LOW + HIGH + 0.06, 0.09, -WIDE / 2 - 0.02, (LOW + HIGH + 0.06) / 2, 0, steel), box(0.07, LOW + HIGH + 0.06, 0.09, WIDE / 2 + 0.02, (LOW + HIGH + 0.06) / 2, 0, steel), box(WIDE, HIGH, 0.05, 0, y, 0, steel), box(WIDE, 0.05, 0.09, 0, LOW + HIGH + 0.035, 0, steel)]), new THREE.MeshLambertMaterial({ vertexColors: true }))
    frame.castShadow = frame.receiveShadow = true; this.group.add(frame)
    if (typeof document !== 'undefined') {
      const paper = document.createElement('canvas'); paper.width = W; paper.height = H; const g = paper.getContext('2d')!; picture(g)
      const map = new THREE.CanvasTexture(paper); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
      void Promise.all(['126px "Yeseva One"', '600 58px Rubik', '400 46px Rubik'].map(f => document.fonts?.load(f))).then(() => { picture(g); map.needsUpdate = true }).catch(() => { /* other letters */ })
      const m = new THREE.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.4 }) // it can be read in the evening too
      for (const k of [0, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(WIDE - 0.04, HIGH - 0.03), m); o.position.set(0, y, k ? -0.028 : 0.028); o.rotation.y = k * Math.PI; this.group.add(o) }
    }
    this.group.position.set(x, 0, z); this.group.rotation.y = a; this.group.updateMatrixWorld(true)
  }
  draw(eye: THREE.Vector3) { this.group.visible = Math.hypot(eye.x - BATHS.x, eye.z - BATHS.z) < 160 }
}
