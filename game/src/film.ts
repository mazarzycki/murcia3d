import * as THREE from 'three'

/**
 * Colours like in a film: more contrast, cooler shadows and warmer light, a little different at each time of day.
 * It is the last step in every material, so it works on all settings and costs almost nothing.
 * The way to turn the contrast round middle grey and to colour shadows and lights apart follows mrdoob's slop-newyork (MIT).
 */
const FILM = `
vec3 CustomToneMapping(vec3 c) {
  // One number carries the time of day: whole hundredths for the low sun, the rest for the night.
  float low_ = floor(toneMappingExposure) / 100.0, dark_ = fract(toneMappingExposure) / 0.99;
  c = max(c, 0.0) * mix(mix(1.06, 1.16, low_), 1.14, dark_);
  float l = max(dot(c, vec3(0.2126, 0.7152, 0.0722)), 0.0005);
  vec3 shade_ = mix(mix(vec3(0.97, 1.0, 1.01), vec3(0.95, 1.0, 0.99), low_), vec3(0.88, 0.98, 1.09), dark_);
  vec3 light_ = mix(mix(vec3(1.015, 1.0, 0.98), vec3(1.06, 1.0, 0.9), low_), vec3(1.1, 1.0, 0.86), dark_);
  c *= mix(shade_, light_, smoothstep(0.04, 0.5, l)) * pow(l / 0.22, mix(0.13, 0.1, dark_));
  float grey = dot(c, vec3(0.2126, 0.7152, 0.0722)), most = max(c.r, max(c.g, c.b)), least = min(c.r, min(c.g, c.b));
  c = max(mix(vec3(grey), c, 1.0 + 0.16 * least / max(most, 0.0001)), 0.0); // pale colours gain more than strong ones
  least = min(c.r, min(c.g, c.b));
  c -= least < 0.08 ? least - 6.25 * least * least : 0.04; // deep blacks
  // Bright places run out softly instead of turning white at once.
  most = max(c.r, max(c.g, c.b));
  if (most > 0.7) { float soft = 1.0 - 0.09 / (most - 0.4); c = mix(c * soft / most, vec3(soft), 1.0 - 1.0 / (0.15 * (most - soft) + 1.0)); }
  return c;
}`
const PLAIN = 'vec3 CustomToneMapping( vec3 color ) { return color; }'

export function filmColours(r: THREE.WebGLRenderer) {
  const chunk = THREE.ShaderChunk as Record<string, string>
  chunk.tonemapping_pars_fragment = chunk.tonemapping_pars_fragment.replace(PLAIN, FILM)
  r.toneMapping = THREE.CustomToneMapping
  filmTime(r, 0, 0)
}
/** low: how low the sun stands, night: how dark it is, both 0 to 1. */
export function filmTime(r: THREE.WebGLRenderer, low: number, night: number) { r.toneMappingExposure = Math.round(Math.max(0, Math.min(1, low)) * 100) + Math.max(0, Math.min(1, night)) * 0.99 }
