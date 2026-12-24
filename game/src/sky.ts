import * as THREE from 'three'
import { seeded } from './city'

export const SUN = new THREE.Vector3(-0.62, 0.72, 0.5).normalize()

/** Sky picture with a warm horizon, a glow around the sun and a few clouds. */
export function sky(renderer: THREE.WebGLRenderer) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 512
  const g = c.getContext('2d')!, v = g.createLinearGradient(0, 0, 0, 512)
  v.addColorStop(0, '#2f78bd'); v.addColorStop(0.28, '#5fa3d6'); v.addColorStop(0.44, '#a9d0e6'); v.addColorStop(0.5, '#f0dfc2')
  v.addColorStop(0.505, '#b9a888'); v.addColorStop(1, '#8d7b62')
  g.fillStyle = v
  g.fillRect(0, 0, 1024, 512)
  // The same direction as the light, in sphere coordinates.
  const sx = ((Math.atan2(SUN.z, -SUN.x) / (Math.PI * 2) + 1) % 1) * 1024, sy = (Math.acos(SUN.y) / Math.PI) * 512
  for (const x of [sx - 1024, sx, sx + 1024]) {
    const s = g.createRadialGradient(x, sy, 2, x, sy, 190)
    s.addColorStop(0, 'rgba(255,253,240,1)'); s.addColorStop(0.05, 'rgba(255,246,214,.95)'); s.addColorStop(0.13, 'rgba(255,236,190,.4)'); s.addColorStop(1, 'rgba(255,236,190,0)')
    g.fillStyle = s
    g.fillRect(x - 200, 0, 400, 256)
  }
  const r = seeded(4)
  for (let i = 0; i < 16; i++) {
    const x = r() * 1024, y = 120 + r() * 95, w = 40 + r() * 80
    for (let k = 0; k < 26; k++) {
      const px = x + (r() - 0.5) * w * 2, py = y + (r() - 0.7) * 16, rad = 6 + r() * 15
      const f = g.createRadialGradient(px, py, 0, px, py, rad)
      f.addColorStop(0, 'rgba(255,252,246,.2)'); f.addColorStop(1, 'rgba(255,252,246,0)')
      g.fillStyle = f
      g.fillRect(px - rad, py - rad, rad * 2, rad * 2)
    }
  }
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.mapping = THREE.EquirectangularReflectionMapping
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(660, 32, 20),
    new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }))
  dome.renderOrder = -1
  dome.frustumCulled = false
  const make = new THREE.PMREMGenerator(renderer), reflections = make.fromEquirectangular(map).texture
  make.dispose()
  return { dome, reflections }
}
