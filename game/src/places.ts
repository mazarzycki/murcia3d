/**
 * Squares that have their own furniture: generic benches, lamps, pots and scooters keep away from them. Corners as x (east) and z (south).
 */
type P2 = [number, number]
const FLORES: P2[] = [[-431, -96], [-427, -105], [-413, -109.5], [-403, -111.5], [-394, -107], [-394.5, -97], [-388.5, -77], [-392, -70], [-414, -61], [-424, -57], [-427, -62.5], [-417, -68], [-424.5, -80]]
const CATALINA: P2[] = [[-403, -136], [-388.6, -141.6], [-380, -145], [-366, -147.5], [-358.5, -146], [-353.5, -127.3], [-347, -128], [-345, -119.6], [-348.6, -112], [-368.6, -110], [-391, -109.8], [-404, -112.2]]
const CLARA: P2[] = [[-155, -442], [-155.6, -455.2], [-143, -470], [-133.6, -463.6], [-130, -443.6], [-139, -443]]
const EULALIA: P2[] = [[270, -156], [291, -175.2], [299.8, -184.2], [309, -178], [342, -144], [331.4, -133.2], [315.4, -123.6], [299.5, -111.5], [283, -137.4], [262, -140]]
const MONTEAGUDO: P2[] = [[2586, -3994], [2614, -3994], [2627, -3967], [2614, -3947], [2591, -3947], [2590, -3965], [2587.6, -3968]]
/** In front of San Juan de Dios. */
const JUAN: P2[] = [[9.6, 47.2], [12.2, 48.8], [25.8, 43.6], [45, 32.8], [51, 31.4], [52.4, 38], [54, 45], [45.4, 50], [48.8, 57.7], [52.9, 66.2], [53, 79.2], [42, 82.3], [20.4, 75.4], [18.7, 63.2]]
/** The excavation of San Esteban, the same as DIG in mapbuilder/four_places.py, and the depth of its floor. */
export const DIG: P2[] = [[-524, -551], [-470, -565.5], [-428.5, -575], [-422, -569], [-396.5, -546], [-394, -518], [-393.5, -469], [-415.5, -471.5], [-424, -478], [-453, -478], [-457.8, -509], [-466.5, -515], [-507, -507.5], [-524, -503.5]], DEEP = -2.2
/** Height of the lawns on Plaza Circular. */
export const LAWN = 0.34
/** Height of the promenade of the Malecón, and of the terrace in front of it. */
export const RAISED = 1.5
/** The Malecón: promenade, slate square and garden, and the small park above the car park beside the market. */
export const MALECON: P2[] = [[-868, 249], [-868, 204], [-861.3, 193.7], [-850.2, 180.3], [-837.4, 168.7], [-821.3, 157.2], [-798.1, 142], [-784.2, 135.5], [-761.7, 126], [-732.7, 116.4], [-676.3, 101.3], [-633.1, 92], [-570.2, 81.3], [-560.3, 82.5], [-540.8, 80], [-540.1, 77.5], [-499.3, 74.6], [-468.2, 74.6], [-459.5, 77], [-450, 77.5], [-441, 84], [-436, 92], [-436, 106], [-438, 116], [-442, 124], [-452.3, 127], [-467.6, 130.2], [-517.4, 147.8], [-543, 156.9], [-557.8, 162.6], [-669.2, 205.7], [-732.7, 226.8], [-749.2, 230.6], [-754.9, 231.4]]
export const ABOVE: P2[] = [[-512.1, 52.9], [-533.9, 53.1], [-557, 55.3], [-560.6, 53], [-564.8, 43.8], [-568.3, 33.5], [-561.2, 29.4], [-557.3, 20.3], [-551.5, 17.7], [-544.5, 16.9], [-533.3, 22.1], [-502.9, 36.2], [-497.3, 41], [-498.8, 45.5], [-502.7, 47.9], [-512.4, 48.5]]
/** The Jardín de la Seda, the same edge as in mapbuilder/seda.py. */
export const SEDA: P2[] = [[-917.1, -544.1], [-935.9, -566.1], [-938.1, -564.4], [-941.5, -568.4], [-939.6, -569.9], [-953.3, -585.8], [-956.5, -588.8], [-960, -588.9], [-963.3, -588.4], [-1100.2, -530.8], [-1162.4, -504.6], [-1167.6, -503.9], [-1176.4, -504], [-1180.5, -505.6], [-1188.8, -518.2], [-1192.2, -519.3], [-1195.4, -518.1], [-1235.1, -495.3], [-1216.4, -437], [-1201, -389], [-1198, -387], [-1193, -386], [-1077, -440], [-995, -475], [-914, -510], [-906, -515]]
/** Around the excavation, the palace and the church. */
const ESTEBAN: P2[] = [[-526, -555], [-428, -579], [-393, -549], [-391, -462], [-417, -455], [-419, -434], [-455, -430.4], [-490, -424], [-507, -446], [-513, -497], [-526, -500]]
const MUSEUM: P2[] = [[370, -354], [380.6, -347.2], [405.8, -357.3], [414.6, -346], [425, -350.6], [421, -361], [416, -371.6], [392, -380], [406.75, -366], [384.3, -356.4], [374.9, -352.4]]
/** The square of the old barracks, and the ground beside the leaning walls of the science museum. */
const BARRACKS: P2[] = [[-527, 536], [-470, 590], [-535, 652], [-590, 622], [-603, 594], [-583, 575]], TANKS: P2[] = [[-418.5, 336.5], [-463.5, 382.5], [-430.5, 414.5], [-386.5, 368]]
/** Puente del Hospital with its ends. */
const HOSPITAL: P2[] = [[577.1, 224.3], [627.1, 213.3], [638.9, 267.0], [588.9, 278.0]]
/** The cloister of La Merced, with the way in from the street. */
const CLOISTER: P2[] = [[106.4, -426.6], [105.5, -432.6], [109.6, -433.2], [111.9, -458.0], [144.1, -462.7], [149.1, -429.1], [116.8, -424.3], [110.4, -427.2]]
/** The old prison: metres along its front (u) and to the north (v). */
export const jail = (u: number, v: number): P2 => [-354.3 + u * 0.9645 - v * 0.264, -908.2 - u * 0.264 - v * 0.9645]
const JAIL: P2[] = [jail(-21, -4.6), jail(53.4, -4.6), jail(53.4, 114), jail(-16.5, 114), jail(-16.5, 37), jail(-21, 37)]
export const inside = (a: P2[], x: number, z: number) => { let on = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) if (a[i][1] > z !== a[j][1] > z && x < ((a[j][0] - a[i][0]) * (z - a[i][1])) / (a[j][1] - a[i][1]) + a[i][0]) on = !on; return on }
/** On Plaza de las Flores. */
export const onFlores = (x: number, z: number) => inside(FLORES, x, z)
export const onCatalina = (x: number, z: number) => inside(CATALINA, x, z)
/** The pavement in front of San Andrés, the church of Jesús and the Museo Salzillo: nothing hides their doors. */
const SAINTS: P2[] = [[-846, -261.8], [-841.5, -262.7], [-856.5, -326], [-861.5, -325]]
export const onDoorstep = (x: number, z: number) => inside(SAINTS, x, z)
/** On any of these squares. */
export const furnished = (x: number, z: number) => [FLORES, CATALINA, CLARA, EULALIA, MONTEAGUDO, JUAN, ESTEBAN, MUSEUM, JAIL, MALECON, ABOVE, SEDA, CLOISTER, BARRACKS, TANKS, HOSPITAL].some(a => inside(a, x, z)) || Math.hypot(x + 198.2, z + 937.6) < 68.5 // the last one is Plaza Circular
/** Rails and flower beds between the path and the traffic on Plaza Circular: people cross them only on the footpaths. */
export const alongRedonda = (x: number, z: number) => { const d = Math.hypot(x + 198.2, z + 937.6); return d > 59.2 && d < 71 }
