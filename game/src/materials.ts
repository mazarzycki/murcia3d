import * as THREE from 'three'

/** Photographed surfaces from Poly Haven (CC0), stacked in two pictures: colour detail and relief. See public/materials/README.md. */
const SIZE = 512, COUNT = 8
/** Index of each material, and how many metres one picture covers. */
export const M = { plaster: 0, brick: 1, asphalt: 2, slabs: 3, terrace: 4, stone: 5, clay: 6, grass: 7 }
const METRES = [2.2, 3, 4, 1.8, 2, 3, 2.5, 2.4]

const stack = (data: Uint8Array<ArrayBuffer>, side: number) => {
  const t = new THREE.DataArrayTexture(data, side, side, COUNT)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 8
  t.needsUpdate = true
  return t
}
/** Neutral surfaces until the pictures have arrived, and if they never do. */
const plain = (r: number, g: number, b: number) => stack(new Uint8Array(4 * COUNT).map((_, i) => [r, g, b, 255][i % 4]), 1)
export const photos = { colours: { value: plain(150, 150, 150) }, bumps: { value: plain(128, 128, 255) } }

export async function loadMaterials() {
  const read = async (name: string) => {
    const res = await fetch(`./materials/${name}.jpg`)
    if (!res.ok) throw new Error(`${name}: ${res.status}`)
    const img = await createImageBitmap(await res.blob()), c = document.createElement('canvas')
    c.width = SIZE; c.height = SIZE * COUNT
    const g = c.getContext('2d', { willReadFrequently: true })!
    g.drawImage(img, 0, 0)
    return stack(new Uint8Array(g.getImageData(0, 0, SIZE, SIZE * COUNT).data), SIZE)
  }
  try {
    const [a, b] = await Promise.all([read('colour'), read('relief')])
    photos.colours.value = a
    photos.bumps.value = b
  } catch { /* the city stays playable with plain surfaces */ }
}

/** Shader parts. photoOf gives the colour detail (1 = unchanged), bumpOf a bent normal in world directions. */
export const PHOTO_CODE = `
  uniform sampler2DArray colours, bumps;
  const float metres_[${COUNT}] = float[${COUNT}](${METRES.map(m => m.toFixed(2)).join(', ')});
  vec2 onSurface(vec3 p, vec3 n) { // metres along the surface: walls by length and height, floors by the map
    if (abs(n.y) > 0.8) return vec2(p.x, -p.z);
    vec3 t = normalize(vec3(n.z, 0.0, -n.x)), b = cross(n, t);
    return vec2(dot(p, t), dot(p, b));
  }
  vec3 photoOf(int i, vec2 at) {
    vec3 c = texture(colours, vec3(at / metres_[i], float(i))).rgb / 0.588;
    return c * sqrt(max(c, 0.0));
  }
  vec3 bumpOf(int i, vec2 at, vec3 n, float strength) {
    vec3 t = abs(n.y) > 0.8 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(n.z, 0.0, -n.x)), b = cross(n, t), d = texture(bumps, vec3(at / metres_[i], float(i))).xyz * 2.0 - 1.0;
    return normalize(t * d.x * strength + b * d.y * strength + n * max(d.z, 0.2));
  }`
