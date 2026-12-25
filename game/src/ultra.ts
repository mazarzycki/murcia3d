import * as THREE from 'three'

/**
 * The finishing touch of the Ultra setting. The city is drawn into a picture first, exactly as on High. From its depth we find corners,
 * the undersides of balconies and the ground below cars, and darken them softly. Then bright lights get a glow.
 */
const QUAD = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }'
const PACK = 'vec2 pack2(float v){ v = clamp(v, 0.0, 0.9999) * 255.0; return vec2(floor(v) / 255.0, fract(v)); } float unpack2(vec2 p){ return p.x + p.y / 255.0; }'
const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false })

export class Ultra {
  private picture: THREE.WebGLRenderTarget
  private corner: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget]
  private glow: THREE.WebGLRenderTarget[] = []
  private scene = new THREE.Scene()
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private quad: THREE.Mesh
  private find: THREE.ShaderMaterial; private smooth: THREE.ShaderMaterial; private bright: THREE.ShaderMaterial; private spread: THREE.ShaderMaterial; private finish: THREE.ShaderMaterial
  private size = new THREE.Vector2()

  constructor(private renderer: THREE.WebGLRenderer) {
    // Marked like the picture of a headset, so all materials give the same colours as on the screen and need no second version.
    this.picture = new THREE.WebGLRenderTarget(4, 4, { samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType), colorSpace: THREE.SRGBColorSpace, internalFormat: 'RGBA8', generateMipmaps: false })
    ;(this.picture as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true
    const small = (filter: THREE.MagnificationTextureFilter) => new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false, minFilter: filter, magFilter: filter })
    this.corner = [small(THREE.NearestFilter), small(THREE.NearestFilter)]
    for (let i = 0; i < 5; i++) this.glow.push(small(THREE.LinearFilter)) // a quarter, an eighth, a sixteenth of the size, and back up again
    const depth = { value: this.picture.depthTexture }, lens = { value: new THREE.Vector4() }, range = { value: new THREE.Vector2() }, texel = () => ({ value: new THREE.Vector2() })
    this.find = pass(`
      uniform sampler2D depth; uniform vec4 lens; uniform vec2 range, texel, full; uniform float reach, tall; varying vec2 vUv;
      ${PACK}
      float far_(vec2 uv){ float d = texture2D(depth, uv).x; return range.x * range.y / (range.y - d * (range.y - range.x)); }
      vec3 at(vec2 uv){ uv = (floor(uv * full + 0.25) + 0.5) / full; float z = far_(uv); // the middle of a point of the full picture, or flat ground gets stripes
        return vec3((uv * 2.0 - 1.0 + lens.zw) * lens.xy * z, -z); }
      void main(){
        vec3 p = at(vUv);
        float z = -p.z;
        if (z > 90.0) { gl_FragColor = vec4(1.0, pack2(1.0), 1.0); return; }
        vec3 l = p - at(vUv - vec2(texel.x, 0.0)), r = at(vUv + vec2(texel.x, 0.0)) - p, d = p - at(vUv - vec2(0.0, texel.y)), u = at(vUv + vec2(0.0, texel.y)) - p;
        vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(u.z) ? d : u));
        float size_ = clamp(reach * tall / z, 3.0, tall * 0.2), turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832, sum = 0.0, r2 = reach * reach;
        for (int i = 0; i < 11; i++) {
          float k = (float(i) + 0.6) / 11.0, a = turn + float(i) * 2.399963;
          vec3 v = at(clamp(vUv + vec2(cos(a), sin(a)) * k * size_ * texel, texel, 1.0 - texel)) - p; // never beyond the edge of the picture
          float vv = dot(v, v), f = max(r2 - vv, 0.0);
          sum += f * f * f * max((dot(v, n) - 0.012 - z * 0.0016) / (vv + 0.012), 0.0);
        }
        float open_ = 0.3 + 0.7 * exp(-sum * 4.2 / (r2 * r2 * r2 * 11.0));
        gl_FragColor = vec4(mix(open_, 1.0, smoothstep(45.0, 88.0, z)), pack2(z / 100.0), 1.0);
      }`, { depth, lens, range, texel: texel(), full: texel(), reach: { value: 1 }, tall: { value: 1 } })
    this.smooth = pass(`
      uniform sampler2D map; uniform vec2 way; varying vec2 vUv;
      ${PACK}
      void main(){
        vec4 c = texture2D(map, vUv);
        float z = unpack2(c.yz), sum = c.x * 0.2, all = 0.2;
        for (int i = 1; i <= 3; i++) for (int s = -1; s <= 1; s += 2) {
          vec4 q = texture2D(map, vUv + way * float(i * s));
          float w = (0.2 - float(i) * 0.045) * max(0.0, 1.0 - abs(unpack2(q.yz) - z) / (z * 0.03 + 0.0006));
          sum += q.x * w; all += w;
        }
        gl_FragColor = vec4(sum / all, c.yz, 1.0);
      }`, { map: { value: null }, way: texel() })
    this.bright = pass(`
      uniform sampler2D map; uniform vec2 texel; uniform float from; varying vec2 vUv;
      void main(){
        vec3 s = vec3(0.0);
        for (int x = -1; x <= 1; x += 2) for (int y = -1; y <= 1; y += 2) { vec3 c = texture2D(map, vUv + texel * vec2(x, y)).rgb; float m = max(c.r, max(c.g, c.b)); s += c * max(0.0, m - from) / max(m, 0.01) * 2.2; }
        gl_FragColor = vec4(s * 0.25, 1.0);
      }`, { map: { value: this.picture.texture }, texel: texel(), from: { value: 0.8 } })
    this.spread = pass(`
      uniform sampler2D map, more; uniform vec2 texel; uniform float add; varying vec2 vUv;
      void main(){
        vec3 s = texture2D(map, vUv).rgb * 4.0;
        for (int x = -1; x <= 1; x += 2) for (int y = -1; y <= 1; y += 2) s += texture2D(map, vUv + texel * vec2(x, y)).rgb * 2.0;
        for (int i = -1; i <= 1; i += 2) s += texture2D(map, vUv + texel * vec2(float(i) * 2.0, 0.0)).rgb + texture2D(map, vUv + texel * vec2(0.0, float(i) * 2.0)).rgb;
        gl_FragColor = vec4(s / 16.0 + texture2D(more, vUv).rgb * add, 1.0);
      }`, { map: { value: null }, more: { value: null }, texel: texel(), add: { value: 0 } })
    this.finish = pass(`
      uniform sampler2D map, corner, glow, depth; uniform vec2 range, half_; uniform float shine, deep; varying vec2 vUv;
      ${PACK}
      void main(){
        vec3 c = texture2D(map, vUv).rgb;
        float d = texture2D(depth, vUv).x, z = range.x * range.y / (range.y - d * (range.y - range.x));
        // Of the four nearest points take those that lie on the same surface, so edges stay clean.
        vec2 g = vUv / half_ - 0.5, b = floor(g), f = g - b;
        float sum = 0.0, all = 0.0;
        for (int i = 0; i < 4; i++) {
          vec2 o = vec2(i & 1, i >> 1), w2 = mix(1.0 - f, f, o);
          vec4 q = texture2D(corner, (b + o + 0.5) * half_);
          float w = w2.x * w2.y / (0.002 + abs(unpack2(q.yz) * 100.0 - z) / max(z, 1.0));
          sum += q.x * w; all += w;
        }
        float open_ = d < 1.0 && z < 88.0 ? sum / max(all, 1e-5) : 1.0, light = max(c.r, max(c.g, c.b)), leaf = smoothstep(1.12, 1.5, c.g / max(max(c.r, c.b), 0.02));
        c *= mix(1.0, open_, mix(0.8, 0.5, smoothstep(0.55, 0.95, light)) * (1.0 - leaf * 0.75) * deep); // leaves have their own shade
        c = mix(c, c * c * (3.0 - 2.0 * c), 0.1); // a touch more contrast
        vec3 bloom = texture2D(glow, vUv).rgb * shine * (1.0 - light * 0.65); // lit names must stay readable
        c = 1.0 - (1.0 - c) * (1.0 - clamp(bloom, 0.0, 1.0));
        vec2 e = vUv - 0.5;
        c *= 1.0 - dot(e, e) * 0.22;
        c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
        gl_FragColor = vec4(c, 1.0);
      }`, { map: { value: this.picture.texture }, corner: { value: this.corner[0].texture }, glow: { value: this.glow[4].texture }, depth, range, half_: texel(), shine: { value: 0.3 }, deep: { value: 1 } })
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.find)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
  }
  private fit() {
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2())
    if (s.equals(this.size)) return
    this.size.copy(s)
    this.picture.setSize(s.x, s.y)
    for (const t of this.corner) t.setSize(Math.ceil(s.x / 2), Math.ceil(s.y / 2))
    this.glow.forEach((t, i) => t.setSize(Math.max(2, Math.ceil(s.x / [4, 8, 16, 8, 4][i])), Math.max(2, Math.ceil(s.y / [4, 8, 16, 8, 4][i]))))
  }
  private run(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) {
    this.quad.material = m
    this.renderer.setRenderTarget(to)
    this.renderer.render(this.scene, this.camera)
  }
  /** night: 0 to 1, for the strength of the glow. deep: the strength of the soft shadows. */
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, night: number, deep = 1) {
    const r = this.renderer, info = { triangles: 0, calls: 0 }
    this.fit()
    r.setRenderTarget(this.picture)
    r.render(scene, camera)
    info.triangles = r.info.render.triangles; info.calls = r.info.render.calls
    const shadows = r.shadowMap.autoUpdate, u = this.find.uniforms, P = camera.projectionMatrix.elements, half = this.corner[0], w = 1 / half.width, h = 1 / half.height
    r.shadowMap.autoUpdate = false
    u.lens.value.set(1 / P[0], 1 / P[5], P[8], P[9]); u.range.value.set(camera.near, camera.far)
    u.texel.value.set(w, h); u.full.value.copy(this.size); u.tall.value = (half.height * P[5]) / 2
    this.run(this.find, this.corner[0])
    this.smooth.uniforms.map.value = this.corner[0].texture; this.smooth.uniforms.way.value.set(w, 0)
    this.run(this.smooth, this.corner[1])
    this.smooth.uniforms.map.value = this.corner[1].texture; this.smooth.uniforms.way.value.set(0, h)
    this.run(this.smooth, this.corner[0])

    const [a, b, c, back, wide] = this.glow, s = this.spread.uniforms, step = (from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, more: THREE.WebGLRenderTarget | null, add: number) => { s.map.value = from.texture; s.more.value = (more ?? from).texture; s.add.value = add; s.texel.value.set(1 / from.width, 1 / from.height); this.run(this.spread, to) }
    this.bright.uniforms.texel.value.set(1 / this.size.x, 1 / this.size.y); this.bright.uniforms.from.value = 0.92 - night * 0.2
    this.run(this.bright, a)
    step(a, b, null, 0); step(b, c, null, 0) // smaller and wider
    step(c, back, b, 0.6); step(back, wide, a, 0.4)
    this.finish.uniforms.half_.value.set(w, h); this.finish.uniforms.shine.value = 0.3 + night * 0.4; this.finish.uniforms.deep.value = deep
    this.run(this.finish, null)
    r.shadowMap.autoUpdate = shadows
    r.info.render.triangles = info.triangles; r.info.render.calls = info.calls // for the tests
  }
  dispose() { for (const t of [this.picture, ...this.corner, ...this.glow]) t.dispose(); this.picture.depthTexture?.dispose() }
}
