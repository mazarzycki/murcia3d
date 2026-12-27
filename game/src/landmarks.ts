import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { M, PHOTO_CODE, photos } from './materials'
import { dark } from './textures'

const STONE = '#e0cba4', DARK = '#4a3b2f', ROOF = '#bd8064', DOME = '#7f8f9c'

/** Collects simple shapes and joins them into one mesh. */
export class Kit {
  parts: THREE.BufferGeometry[] = []
  frame = new THREE.Matrix4()
  add(g: THREE.BufferGeometry, colour: string, x: number, y: number, z: number, turn = 0) {
    const geo = g.index ? g.toNonIndexed() : g
    geo.deleteAttribute('uv')
    geo.rotateY(turn).translate(x, y, z).applyMatrix4(this.frame)
    const c = new THREE.Color(colour), n = geo.getAttribute('position').count, a = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3)
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3))
    this.parts.push(geo)
  }
  /** Box standing on height y. */
  box(w: number, h: number, d: number, x: number, y: number, z: number, colour = STONE) {
    this.add(new THREE.BoxGeometry(w, h, d), colour, x, y + h / 2, z)
  }
  round(r1: number, r0: number, h: number, sides: number, x: number, y: number, z: number, colour = STONE, turn = 0) {
    this.add(new THREE.CylinderGeometry(r1, r0, h, sides), colour, x, y + h / 2, z, turn)
  }
  dome(r: number, tall: number, sides: number, x: number, y: number, z: number, colour = DOME, turn = 0) {
    this.add(new THREE.SphereGeometry(r, sides, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, tall, 1), colour, x, y, z, turn)
  }
  roof(w: number, h: number, len: number, x: number, y: number, z: number) {
    const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)])
    this.add(new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-len / 2, 0, 0), ROOF, x, y, z)
  }
  /** Flat panel with a round top, facing -x (the west front). */
  arch(w: number, h: number, x: number, y: number, z: number, colour = DARK, deep = 0.3) {
    const s = new THREE.Shape()
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2)
    s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false)
    s.lineTo(-w / 2, 0)
    this.add(new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 8 }).rotateY(-Math.PI / 2), colour, x, y, z)
  }
  /** glow: how strong the floodlights are. */
  mesh(glow = 1) {
    const g = mergeGeometries(this.parts)!
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
    mat.onBeforeCompile = s => { // floodlights from below after dark
      Object.assign(s.uniforms, { glow: { value: glow }, night: dark.night, relief: dark.relief, colours: photos.colours, bumps: photos.bumps })
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;\nvarying vec3 vSpot, vWorldUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHigh = position.y;\nvSpot = position; vWorldUp = normal;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;\nuniform float night, relief, glow;\nvarying float vHigh;\nvarying vec3 vSpot, vWorldUp;\n' + PHOTO_CODE)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 wn = normalize(vWorldUp);
          vec2 spot_ = onSurface(vSpot, wn);
          float worn = smoothstep(1.12, 1.4, diffuseColor.r / max(diffuseColor.b, 0.01)); // only the sandstone, not the blue tiles
          diffuseColor.rgb *= mix(vec3(1.0), photoOf(${M.stone}, spot_), worn);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          if (relief > 0.5) normal = normalize(mix(normal, normalize(mat3(viewMatrix) * bumpOf(${M.stone}, spot_, wn, 1.0) * faceDirection), worn));`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.72, 0.4) * night * glow * (0.34 + 0.5 * exp(-max(vHigh, 0.0) * 0.03)) * (0.8 + 0.2 * sin(vHigh * 0.55));')
    }
    const m = new THREE.Mesh(g, mat)
    m.matrixAutoUpdate = false
    m.castShadow = m.receiveShadow = true
    return m
  }
}
