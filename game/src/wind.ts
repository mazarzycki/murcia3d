/** One breeze for the whole city, so grass and trees move together. */
export const wind = { time: { value: 0 }, force: { value: 1 } }
/** gust: how far the wind pushes at a place on the map, about -0.4 to 1.4. Waves of it travel over the city. */
export const WIND_CODE = `
  uniform float windTime, windForce;
  vec2 gust(vec2 p) {
    float wave = sin(windTime * 0.9 - p.x * 0.055 - p.y * 0.035) * 0.5 + 0.5;
    wave = wave * wave * (0.75 + 0.25 * sin(windTime * 0.23 + p.y * 0.011));
    return vec2(0.86, 0.5) * windForce * (wave + 0.32 * sin(windTime * 2.6 - p.x * 0.7 - p.y * 0.9) + 0.12);
  }`
export const blow = (s: { uniforms: Record<string, unknown> }) => { s.uniforms.windTime = wind.time; s.uniforms.windForce = wind.force }
