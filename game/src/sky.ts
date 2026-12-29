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
  // Clouds: layers of smooth noise, so they get ragged edges and thick middles.
  const W = 1024, H = 512, sheet = new Float32Array(W * H)
  for (let o = 0, cell = 128, power = 0.5; o < 6; o++, cell /= 2, power *= 0.52) {
    const nx = W / cell, ny = H / cell + 2, dots = new Float32Array(nx * ny).map(() => r())
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const fx = x / cell, fy = (y * 2.2) / cell % (ny - 1), ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
      const p = dots[iy * nx + ix], q = dots[iy * nx + ((ix + 1) % nx)], s = dots[(iy + 1) * nx + ix], t = dots[(iy + 1) * nx + ((ix + 1) % nx)]
      sheet[y * W + x] += power * (p + (q - p) * a + (s + (t - s) * a - p - (q - p) * a) * b)
    }
  }
  const small = document.createElement('canvas'), s = small.getContext('2d')!, img = new ImageData(W, H)
  small.width = W; small.height = H
  for (let y = 0; y < H; y++) {
    const up = 1 - y / 256, band = Math.max(0, Math.min(1, up * 9)) * Math.max(0, Math.min(1, (0.82 - up) * 3))
    for (let x = 0; x < W; x++) {
      const k = Math.max(0, Math.min(1, (sheet[y * W + x] - 0.535) / 0.2)), i = (y * W + x) * 4
      img.data[i] = k * k * (3 - 2 * k) * band * 255
      img.data[i + 3] = 255
    }
  }
  s.putImageData(img, 0, 0)
  g.drawImage(small, 0, 0)
  g.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 520; i++) { g.fillStyle = `rgba(0,255,0,${0.25 + r() * 0.75})`; g.fillRect(Math.round(r() * 2048) / 2, Math.round(r() * 470) / 2, 0.5, 0.5) }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping
  return t
}

export function sky(renderer: THREE.WebGLRenderer) {
  const u = { map: { value: cloudsAndStars() }, top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, earth: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, dir: { value: new THREE.Vector3() }, moon: { value: new THREE.Vector3() }, night: { value: 0 }, streetFog: { value: 640 } }
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vDir, vRay; void main(){ vDir = position; vRay = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform vec3 top, low, earth, sun, dir, moon; uniform float night, streetFog; varying vec3 vDir, vRay;
      float hash_(vec2 p){ p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float noise_(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash_(i), hash_(i + vec2(1.0, 0.0)), f.x), mix(hash_(i + vec2(0.0, 1.0)), hash_(i + 1.0), f.x), f.y); }
      void main(){
        vec3 d = normalize(vDir);
        vec3 c = mix(low, top, pow(clamp(d.y * 1.55, 0.0, 1.0), 0.62));
        c = mix(earth, c, smoothstep(-0.03, 0.005, d.y));
        // From high places: the plain of the huerta beyond the last streets, until the haze.
        if (cameraPosition.y > 4.0 && vRay.y < 0.0) {
          float far_ = cameraPosition.y / -vRay.y * length(vRay.xz);
          vec2 at_ = cameraPosition.xz + vRay.xz * (cameraPosition.y / -vRay.y), row_ = mat2(0.88, 0.47, -0.47, 0.88) * at_;
          float soft_ = 1.0 - smoothstep(1500.0, 5000.0, far_), plot_ = mix(0.5, hash_(floor(row_ / vec2(62.0, 118.0))), soft_), wide_ = noise_(at_ / 700.0);
          vec3 plain_ = mix(vec3(0.20, 0.235, 0.13), vec3(0.43, 0.36, 0.245), smoothstep(0.35, 0.8, plot_ * 0.6 + wide_ * 0.5)) * (dot(low, vec3(0.8)) + 0.12);
          plain_ = mix(plain_, vec3(0.62, 0.52, 0.43) * dot(low, vec3(0.6)), step(0.8, hash_(floor(row_ / 23.0) + 7.0)) * soft_ * smoothstep(0.3, 0.6, noise_(at_ / 420.0 + 5.0)) * 0.7);
          plain_ = mix(plain_, low, 0.16 + 0.84 * (1.0 - exp(-far_ / 4200.0)));
          float mist_ = clamp((far_ - 170.0) / (streetFog - 170.0), 0.0, 1.0) * (1.0 - 0.78 * smoothstep(streetFog - 20.0, streetFog + 310.0, far_));
          c = mix(c, mix(plain_, earth, mist_), smoothstep(4.0, 12.0, cameraPosition.y));
        }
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
  const set = (d: Daylight, fog = 640) => {
    u.streetFog.value = fog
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
