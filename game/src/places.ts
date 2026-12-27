/**
 * Squares that have their own furniture: generic benches, lamps, pots and scooters keep away from them. Corners as x (east) and z (south).
 */
type P2 = [number, number]
const FLORES: P2[] = [[-431, -96], [-427, -105], [-413, -109.5], [-403, -111.5], [-394, -107], [-394.5, -97], [-388.5, -77], [-392, -70], [-414, -61], [-424, -57], [-427, -62.5], [-417, -68], [-424.5, -80]]
const CATALINA: P2[] = [[-403, -136], [-388.6, -141.6], [-380, -145], [-366, -147.5], [-358.5, -146], [-353.5, -127.3], [-347, -128], [-345, -119.6], [-348.6, -112], [-368.6, -110], [-391, -109.8], [-404, -112.2]]
const CLARA: P2[] = [[-155, -442], [-155.6, -455.2], [-143, -470], [-133.6, -463.6], [-130, -443.6], [-139, -443]]
const EULALIA: P2[] = [[270, -156], [291, -175.2], [299.8, -184.2], [309, -178], [342, -144], [331.4, -133.2], [315.4, -123.6], [299.5, -111.5], [283, -137.4], [262, -140]]
const MONTEAGUDO: P2[] = [[2586, -3994], [2614, -3994], [2627, -3967], [2614, -3947], [2591, -3947], [2590, -3965], [2587.6, -3968]]
const inside = (a: P2[], x: number, z: number) => { let on = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) if (a[i][1] > z !== a[j][1] > z && x < ((a[j][0] - a[i][0]) * (z - a[i][1])) / (a[j][1] - a[i][1]) + a[i][0]) on = !on; return on }
/** On Plaza de las Flores. */
export const onFlores = (x: number, z: number) => inside(FLORES, x, z)
export const onCatalina = (x: number, z: number) => inside(CATALINA, x, z)
/** On any of these squares. */
export const furnished = (x: number, z: number) => [FLORES, CATALINA, CLARA, EULALIA, MONTEAGUDO].some(a => inside(a, x, z))
