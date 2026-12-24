import * as THREE from 'three'
import { seeded } from './city'
import type { Daylight } from './daylight'

/** Red holds the clouds, green the stars. */
function cloudsAndStars() {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 1024
  const g = c.getContext('2d')!, r = seeded(4)
  g.scale(2, 2)
  g.fillStyle = '#000'
  g.fillRect(0, 0, 1024, 512)
  g.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 16; i++) {
    const x = r() * 1024, y = 120 + r() * 95, w = 40 + r() * 80
    for (let k = 0; k < 26; k++) {
      const px = x + (r() - 0.5) * w * 2, py = y + (r() - 0.7) * 16, rad = 6 + r() * 15, f = g.createRadialGradient(px, py, 0, px, py, rad)
      f.addColorStop(0, 'rgba(255,0,0,.16)'); f.addColorStop(1, 'rgba(255,0,0,0)')
      g.fillStyle = f
      g.fillRect(px - rad, py - rad, rad * 2, rad * 2)
    }
  }
  for (let i = 0; i < 520; i++) { g.fillStyle = `rgba(0,255,0,${0.25 + r() * 0.75})`; g.fillRect(Math.round(r() * 2048) / 2, Math.round(r() * 470) / 2, 0.5, 0.5) }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping
  return t
}

export function sky(renderer: THREE.WebGLRenderer) {
  const u = { map: { value: cloudsAndStars() }, top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, earth: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, dir: { value: new THREE.Vector3() }, moon: { value: new THREE.Vector3() }, night: { value: 0 } }
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform vec3 top, low, earth, sun, dir, moon; uniform float night; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        vec3 c = mix(low, top, pow(clamp(d.y * 1.55, 0.0, 1.0), 0.62));
        c = mix(earth, c, smoothstep(-0.03, 0.005, d.y));
        float s = max(dot(d, dir), 0.0), up = smoothstep(-0.12, 0.05, dir.y);
        c += sun * up * (pow(s, 7.0) * 0.16 + pow(s, 60.0) * 0.35 + smoothstep(0.9992, 0.9996, s) * 3.0);
        vec2 uv = vec2(atan(d.z, d.x) / 6.2831853 + 0.5, 0.5 + asin(clamp(d.y, -1.0, 1.0)) / 3.14159265);
        vec4 t = textureGrad(map, uv, vec2(dFdx(d.x), dFdx(d.y)) * 0.2, vec2(dFdy(d.x), dFdy(d.y)) * 0.2);
        c = mix(c, mix(vec3(1.0, 0.98, 0.94), low * 0.5 + 0.03, clamp(night * 1.15, 0.0, 1.0)), t.r * mix(0.95, 0.35, night));
        c += vec3(0.8, 0.88, 1.0) * t.g * night * night * (1.0 - t.r) * 1.5;
        float m = max(dot(d, moon), 0.0);
        c += vec3(0.85, 0.9, 1.0) * night * (smoothstep(0.99955, 0.9997, m) * 0.95 + pow(m, 250.0) * 0.16);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  })
  const dome = new THREE.Mesh(new THREE.SphereGeometry(660, 40, 24), mat)
  dome.renderOrder = -1
  dome.frustumCulled = false
  const set = (d: Daylight) => {
    u.top.value.copy(d.top); u.low.value.copy(d.low); u.earth.value.copy(d.fog); u.sun.value.copy(d.sun)
    u.dir.value.copy(d.disc); u.moon.value.set(0.35, 0.42, 0.62).normalize(); u.night.value = d.night
  }
  /** A picture of the sky for shiny surfaces, taken once on a clear day. */
  const reflect = (d: Daylight) => {
    set(d)
    const make = new THREE.PMREMGenerator(renderer), room = new THREE.Scene()
    room.add(new THREE.Mesh(dome.geometry, mat))
    const map = make.fromScene(room, 0, 0.1, 900).texture
    make.dispose()
    return map
  }
  return { dome, set, reflect }
}
