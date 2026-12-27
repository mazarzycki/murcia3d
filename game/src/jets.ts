import * as THREE from 'three'
import { seeded } from './city'
import { dark } from './textures'

/** Moving water for fountains: streams that fly in an arch, and small pools with ripples. */
export const NOISE = `
  float dot_(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dot_(i), dot_(i + vec2(1, 0)), f.x), mix(dot_(i + vec2(0, 1)), dot_(i + vec2(1, 1)), f.x), f.y); }`
/** Where a stream starts, its speed in metres a second, the height where it ends, its width there and how much wider it gets each second. */
export interface Stream { x: number; y: number; z: number; vx: number; vy: number; vz: number; end: number; wide: number; more: number }
const G = 9.81

export class Jets {
  private u = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), time: { value: 0 }, night: dark.night }
  streams(list: Stream[], steps = 10) {
    const start: number[] = [], speed: number[] = [], info: number[] = [], shape: number[] = [], idx: number[] = [], r = seeded(31)
    for (const j of list) {
      const seed = r() * 50, n = start.length / 3, last = (j.vy + Math.sqrt(j.vy * j.vy + 2 * G * (j.y - j.end))) / G
      for (let i = 0; i <= steps; i++) for (const side of [-1, 1]) { start.push(j.x, j.y, j.z); speed.push(j.vx, j.vy, j.vz); info.push((i / steps) * last, side, seed, i / steps); shape.push(j.wide, j.more) }
      for (let i = 0; i < steps; i++) { const q = n + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(start, 3)); g.setAttribute('speed', new THREE.Float32BufferAttribute(speed, 3)); g.setAttribute('info', new THREE.Float32BufferAttribute(info, 4)); g.setAttribute('shape', new THREE.Float32BufferAttribute(shape, 2)); g.setIndex(idx)
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 speed; attribute vec4 info; attribute vec2 shape; uniform float time; varying vec4 vDrop;
        #include <fog_pars_vertex>
        void main(){
          float t = info.x; vec3 p = position + speed * t; p.y -= ${G / 2} * t * t;
          vec3 way = speed; way.y -= ${G} * t;
          vec3 side = normalize(cross(way, p - cameraPosition));
          p += side * info.y * (shape.x + shape.y * t);
          vDrop = vec4(time - t, info.y, info.w, info.z);
          vec4 mvPosition = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform float night; varying vec4 vDrop;
        #include <common>
        #include <fog_pars_fragment>
        ${NOISE}
        void main(){
          float x = vDrop.y, age = vDrop.z, seed = vDrop.w;
          float n = noise(vec2(vDrop.x * 24.0 + seed * 31.0, x * 1.6 + seed)) * 0.5 + noise(vec2(vDrop.x * 80.0 + seed * 13.0, x * 5.0 + seed * 3.0)) * 0.55;
          float a = (1.0 - smoothstep(0.25, 1.0, abs(x))) * mix(0.9, smoothstep(0.34, 0.72, n) * 0.9, smoothstep(0.05, 0.4, age)) * (1.0 - 0.3 * age);
          if (a < 0.02) discard;
          vec3 c = mix(pow(fogColor, vec3(2.2)), vec3(1.0), 0.72) * (0.84 + 0.2 * n), lit = vec3(0.8, 0.88, 1.0) * (0.75 + 0.3 * n);
          gl_FragColor = vec4(mix(c, lit, night * 0.85), a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    }))
    m.frustumCulled = false; m.renderOrder = 1; m.matrixAutoUpdate = false
    return m
  }
  /** The surface of a basin. tint: colour of the water over its floor, lit: how strongly lamps in it shine at night. */
  pool(shape: THREE.BufferGeometry, tint = '#5d9a8d', lit = 1) {
    const m = new THREE.Mesh(shape, new THREE.ShaderMaterial({
      uniforms: { ...this.u, tint: { value: new THREE.Color(tint) }, lit: { value: lit } }, fog: true,
      vertexShader: 'varying vec3 vAt;\n#include <fog_pars_vertex>\nvoid main(){ vAt = position; vec4 mvPosition = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: `uniform float time, night, lit; uniform vec3 tint; varying vec3 vAt;
        #include <common>
        #include <fog_pars_fragment>
        ${NOISE}
        void main(){
          vec2 p = vAt.xz;
          float w = noise(p * 3.1 + time * vec2(0.9, 1.1)) * 0.5 + noise(p * 8.3 - time * vec2(1.7, 1.2)) * 0.3 + noise(p * 19.0 + time * vec2(-2.2, 2.9)) * 0.2;
          vec3 look = normalize(vAt - cameraPosition), air = pow(fogColor, vec3(2.2));
          float mirror = clamp(0.05 + 0.6 * pow(1.0 - abs(look.y), 3.0) + (w - 0.5) * 0.75, 0.0, 1.0);
          vec3 c = mix(tint * (0.75 + 0.5 * w) * (1.0 - night * 0.75), air * 0.95, mirror);
          c = mix(c, vec3(0.88, 0.92, 0.92) * (1.0 - night * 0.45), smoothstep(0.66, 0.9, noise(p * 6.0 + time * vec2(1.1, -0.9)) * 0.55 + noise(p * 14.0 - time * 1.8) * 0.45) * 0.5);
          c += vec3(0.55, 0.75, 0.85) * night * lit * (0.12 + 0.4 * w);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    }))
    m.matrixAutoUpdate = false
    return m
  }
  step(seconds: number) { this.u.time.value = seconds % 600 }
}
