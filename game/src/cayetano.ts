import type { Batch } from './chunk'
import { plain, type Front, type Win } from './fronts'
import type { P2 } from './granvia'
import { bowl, gable, turned, type House } from './parts'
import { L } from './textures'

/**
 * The chapel of San Cayetano in Monteagudo, in the middle of the visitor centre: cream walls with white corners and a dome of red tiles.
 * Outline from the land registry, look from photographs of its northern side. Its southern front was not seen on a photograph: a guess.
 */
const RING: P2[] = [[2614.6, -3959.4], [2614, -3962], [2615.8, -3962.4], [2614.4, -3968.3], [2612.9, -3968], [2612.5, -3970], [2611.8, -3969.8], [2611.1, -3973.2], [2606.6, -3972], [2607.4, -3968.7], [2606.6, -3968.6], [2607.1, -3966.5], [2605.5, -3966.2], [2606.9, -3960.3], [2608.9, -3960.7], [2609.6, -3958.1], [2609.9, -3958.2], [2610.7, -3954.9], [2615, -3956], [2614.2, -3959.3]]
const CREAM = plain('#ecd9a6'), WHITE = '#efece2', H = 6.6, DOME: P2 = [2610.7, -3964.2]
const wall = (kind: 'plain' | 'arm' | 'door') => (g: Front) => {
  const E = g.long, m = E / 2, list: Win[] = kind === 'door' ? [{ m, w: 1.7, y: 0.02, h: 3, arch: 0.85, set: 0.35, door: '#6b4630', trim: WHITE, wide: 0.22, deep: 0.1 }, { m, w: 0.9, y: 4.5, h: 0.9, arch: 0.45, set: 0.3, frame: '#4a4642', clear: true, trim: WHITE }] : kind === 'arm' ? [{ m, w: 0.8, y: 4, h: 1.2, set: 0.3, frame: '#4a4642', clear: true, trim: WHITE }] : []
  g.storey(0, E, 0, H, CREAM, list); g.box(0, E, 0, 0.55, -0.02, 0.07, '#c9bfa8', g.body, L.stone); g.box(0, E, H - 0.2, H, -0.02, 0.2, WHITE); if (E > 2) for (const s of [0.18, E - 0.18]) g.box(s - 0.18, s + 0.18, 0.55, H - 0.2, 0, 0.04, WHITE, g.body)
}
export const CAYETANO: House = {
  name: 'chapel of San Cayetano', s: -1, at: [2610.7, -3964.4], far: 6, h: () => H, side: '#e3d09e', bare: true,
  fronts: RING.map((p, i): House['fronts'][number] => [[p, RING[(i + 1) % RING.length]], wall(i === 17 ? 'door' : i === 2 || i === 12 ? 'arm' : 'plain')]),
  roof: (t: Batch) => {
    const CLAY = '#a8664a'; gable(t, [[2606.2, -3972.3], [2610.4, -3954.5], [2615.5, -3955.7], [2611.4, -3973.6]], H, 1.75, CLAY, 0, '#ecd9a6'); gable(t, [[2605.1, -3966.5], [2614.6, -3968.7], [2616.2, -3962.1], [2606.6, -3960]], H - 0.02, 1.7, CLAY, 0, '#ecd9a6')
    turned(t, ...DOME, [[3.05, H], [3.05, 9], [3.3, 9.05], [3.3, 9.3], [3.05, 9.35]], '#efe2bd', 16); turned(t, ...DOME, bowl(3.15, 2.5, 9.3, 7, 0.95), '#a3492f', 16, 0, L.tiles); turned(t, ...DOME, [[0.5, 11.6], [0.36, 11.8], [0.36, 12.35], [0.5, 12.4], [0.14, 12.75], [0.16, 12.95], [0.04, 13.05], [0.03, 14.2]], '#d9cba6', 8)
  },
}
