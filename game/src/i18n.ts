/** English is the original. {} stands for a part that changes, such as a name or an amount. */
const ES: Record<string, string> = {
  // main page
  'Open World': 'Mundo abierto', 'Loading the city…': 'Cargando la ciudad…', 'Play': 'Jugar', 'Continue': 'Continuar', 'Back to start': 'Volver al inicio', 'Album': 'Álbum', 'Settings': 'Ajustes', 'How to play': 'Cómo jugar', 'About': 'Acerca de', 'A project by': 'Un proyecto de', 'Close': 'Cerrar',
  'Drive a taxi, dodge the police and get to know the real streets of Murcia.': 'Conduce un taxi, esquiva a la policía y recorre las calles reales de Murcia.',
  'Test city with invented streets. The real centre of Murcia replaces it when the map data is built.': 'Ciudad de prueba con calles inventadas. El centro real de Murcia la sustituye cuando se generan los datos del mapa.',
  'You have {} and {} of {} postcards.': 'Tienes {} y {} de {} postales.', 'Paused. Your progress is saved.': 'En pausa. Tu partida está guardada.',
  'The game could not start: {}. Reload the page to try again.': 'El juego no se ha podido iniciar: {}. Recarga la página para intentarlo de nuevo.',
  // screen
  'Get in': 'Subir', 'Get out': 'Bajar', 'Climb out': 'Salir del agua', 'Horn': 'Claxon', 'Brake': 'Frenar', 'Gas': 'Acelerar', 'Run': 'Correr', 'Map': 'Mapa', 'late': 'tarde', 'Passenger': 'Pasajero', 'Pause': 'Pausa', 'Minimap': 'Minimapa', 'Open the full map': 'Abrir el mapa completo', 'Zoom in': 'Acercar', 'Zoom out': 'Alejar', 'Map of the city. Tap to choose a destination.': 'Mapa de la ciudad. Toca para elegir un destino.', 'Game view': 'Vista del juego', 'Menu': 'Menú', 'Colour': 'Color',
  'Remove route': 'Quitar ruta', 'Tap a place to get a route': 'Toca un lugar para ver la ruta', 'Chosen point': 'Punto elegido', 'no route found': 'no hay ruta', '{}: {} by car': '{}: {} en coche', '{}: {} on foot': '{}: {} a pie', 'You have arrived: {}': 'Has llegado: {}', 'The map ends here': 'El mapa termina aquí',
  // taxi
  'Start work': 'Empezar turno', 'Stop work': 'Terminar turno', 'Pick up your passenger': 'Recoge a tu pasajero', '“To {}, please!”': '«¡A {}, por favor!»', '“I’m late! No tip for this one.”': '«¡Llego tarde! Hoy no hay propina.»', '“Hey, that was red!”': '«¡Oye, que estaba en rojo!»', '“Careful!”': '«¡Cuidado!»', '“¡Madre mía! Let me out!”': '«¡Madre mía! ¡Déjame bajar!»',
  'Fare {}, tip {}. “Great ride!”': 'Carrera {}, propina {}. «¡Qué buen viaje!»', 'Fare {}, tip {}. “Thank you, bye!”': 'Carrera {}, propina {}. «¡Gracias, adiós!»', 'Fare {}, no tip this time.': 'Carrera {}, esta vez sin propina.',
  'Shift finished': 'Turno terminado', '{} ride, {} earned. Best shift: {}.': '{} carrera, {} ganados. Mejor turno: {}.', '{} rides, {} earned. Best shift: {}.': '{} carreras, {} ganados. Mejor turno: {}.',
  // delivery and races
  'Delivery, Mercado de Verónicas': 'Reparto, Mercado de Verónicas', 'Delivery, Plaza de las Flores': 'Reparto, Plaza de las Flores', 'Delivery, Plaza Mayor': 'Reparto, Plaza Mayor', 'Delivery': 'Reparto',
  'Load {} orders': 'Cargar {} pedidos', '{} orders on board. Keep them warm!': 'Llevas {} pedidos. ¡Que no se enfríen!', 'No orders right now': 'Ahora mismo no hay pedidos', 'Careful, the food!': '¡Cuidado con la comida!', 'Stop delivering': 'Dejar de repartir', '{} order left': 'Queda {} pedido', '{} orders left': 'Quedan {} pedidos',
  'All delivered': 'Todo entregado', 'Delivery ended': 'Reparto terminado', '{} earned. Come back for more orders.': '{} ganados. Vuelve a por más pedidos.', '{} earned.': '{} ganados.', 'Delivery, {}, food {}% warm': 'Reparto, {}, comida al {} %',
  'Gate {} of {}, {} s': 'Punto {} de {}, {} s', 'Race here': 'Correr aquí', 'Race: {}': 'Carrera: {}', 'Riverside': 'Junto al río', 'Old town': 'Casco antiguo', 'Along the Segura, wide and fast': 'Junto al Segura, ancha y rápida', 'Down the main street to the river, with traffic all the way': 'Por la calle principal hasta el río, con tráfico todo el camino', 'Narrow streets, tight corners': 'Calles estrechas y curvas cerradas',
  'Start race': 'Empezar carrera', 'Quit race': 'Dejar la carrera', 'Race stopped': 'Carrera cancelada', 'Go!': '¡Ya!', 'Finish': 'Meta', 'Gold': 'Oro', 'Silver': 'Plata', 'Bronze': 'Bronce', 'Finished': 'Terminada', 'no medal': 'sin medalla', 'Yours': 'Conseguida', 'Prize {}': 'Premio: {}', '{}, your best: {} s': '{}, tu mejor tiempo: {} s',
  'Gold: {} s': 'Oro: {} s', 'Silver: {} s': 'Plata: {} s', 'Bronze: {} s': 'Bronce: {} s', 'Finished: {} s': 'Terminada: {} s', 'Gold: {} s, +{}': 'Oro: {} s, +{}', 'Silver: {} s, +{}': 'Plata: {} s, +{}', 'Bronze: {} s, +{}': 'Bronce: {} s, +{}',
  'New best time!': '¡Nuevo récord!', 'New best time! {} needs {} seconds.': '¡Nuevo récord! {}: {} segundos.', 'Your best is {} seconds.': 'Tu mejor tiempo es {} segundos.', 'Your best is {} seconds. {} needs {} seconds.': 'Tu mejor tiempo es {} segundos. {}: {} segundos.',
  'Races and deliveries': 'Carreras y repartos', '{} orders delivered': '{} pedidos entregados', 'Not raced yet': 'Sin correr todavía', 'no medal, {} s': 'sin medalla, {} s', 'Gold, {} s': 'Oro, {} s', 'Silver, {} s': 'Plata, {} s', 'Bronze, {} s': 'Bronce, {} s', 'Last minute of play: {} frames per second': 'Último minuto de juego: {} imágenes por segundo',
  // police
  'The police saw you run a red light': 'La policía te ha visto saltarte un semáforo', 'The police are looking for you': 'La policía te busca', 'More police are coming': 'Vienen más policías', 'Every patrol is after you': 'Todas las patrullas van a por ti', 'You lost the police': 'Has despistado a la policía', 'The police saw you take that car': 'La policía te ha visto llevarte ese coche',
  'Arrested': 'Detenido', 'You paid a fine of {} and walk out of the police headquarters.': 'Has pagado una multa de {} y sales de la Jefatura de Policía.',
  'Your car is sinking! Swim to the bank.': '¡Tu coche se hunde! Nada hasta la orilla.', 'Swim to a bank to climb out': 'Nada hasta la orilla para salir',
  // garage
  'Open garage': 'Entrar al taller', 'Garage Norte': 'Taller Norte', 'Garage del Carmen': 'Taller del Carmen', 'Repair': 'Reparar', '{}, {}% damaged': '{}, {} % de daños', 'Nothing to repair': 'No hay nada que reparar', 'New paint, {}': 'Pintura nueva, {}', 'The police will not recognise you, unless they are watching.': 'La policía no te reconocerá, si no te está viendo.',
  'Engine, level {} of 3': 'Motor, nivel {} de 3', 'Brakes, level {} of 3': 'Frenos, nivel {} de 3', 'Tyres, level {} of 3': 'Neumáticos, nivel {} de 3', 'Faster acceleration, higher top speed': 'Más aceleración y más velocidad punta', 'Shorter braking distance': 'Frena en menos metros', 'More grip in corners': 'Más agarre en las curvas', 'Full': 'Al máximo',
  'Upgrades': 'Mejoras', 'Only for your own cars.': 'Solo para tus propios coches.', 'Repairs and paint': 'Reparaciones y pintura', 'Drive a car into the light to use them.': 'Entra con un coche en la luz para usarlos.', 'Your {}': 'Tu {}', 'You are driving it': 'Lo estás conduciendo', 'Have it brought here': 'Pide que lo traigan aquí', 'Bring': 'Traer', 'Your car is outside': 'Tu coche está en la puerta',
  'Buy: {}': 'Comprar: {}', 'Passengers tip 20% more in your own taxi': 'En tu propio taxi, un 20 % más de propina', 'The fastest car in Murcia': 'El coche más rápido de Murcia', 'Slow, cheap and charming': 'Lento, barato y con encanto', 'Yours to upgrade': 'Tuyo, para mejorarlo a tu gusto',
  'Hatchback': 'Utilitario', 'Saloon': 'Berlina', 'SUV': 'Todocamino', 'Van': 'Furgoneta', 'Taxi': 'Taxi', 'Police car': 'Coche de policía', 'Sports car': 'Deportivo', 'Small classic': 'Pequeño clásico',
  'hatchback': 'utilitario', 'saloon': 'berlina', 'suv': 'todocamino', 'van': 'furgoneta', 'taxi': 'taxi', 'sports car': 'deportivo', 'small classic': 'pequeño clásico',
  // food and album
  'Eat something': 'Comer algo', 'Tapas, Plaza de las Flores': 'Tapas, Plaza de las Flores', 'Tapas, Plaza Mayor': 'Tapas, Plaza Mayor', 'Bar at Verónicas': 'Bar en Verónicas', 'Terrace by the Cathedral': 'Terraza junto a la Catedral', 'Full of energy: you run faster for two minutes.': 'Con las pilas cargadas: corres más durante dos minutos.',
  'Album complete!': '¡Álbum completo!', 'You know Murcia like a local. Here is {}.': 'Conoces Murcia como un murciano. Toma {}.', '{} of {} postcards, {} of {} dishes': '{} de {} postales, {} de {} platos', '{} taxi rides, best shift {}': '{} carreras de taxi, mejor turno {}', '{} ({} of {}), +{}': '{} ({} de {}), +{}',
  'Not found yet': 'Por encontrar', 'Look for a green light near {}': 'Busca una luz verde cerca de {}', 'a sight': 'un monumento', 'Not tasted yet': 'Por probar', 'Try the bars on the map': 'Prueba en los bares del mapa',
  'Cathedral': 'Catedral',
  'Its bell tower stands 93 metres tall. Among Spanish cathedrals, only the Giralda in Seville is higher.': 'Su torre mide 93 metros. Entre las catedrales españolas, solo la supera la Giralda de Sevilla.',
  'A social club founded in 1847. More than 20,000 sheets of gold leaf decorate its Arab patio.': 'Un club social fundado en 1847. Más de 20 000 láminas de pan de oro decoran su patio árabe.',
  'Opened in 1862 and burned twice, in 1877 and 1899. It is said that one seat is always left empty, to be on the safe side.': 'Abrió en 1862 y ardió dos veces, en 1877 y 1899. Dicen que siempre queda una butaca vacía, por si acaso.',
  'The oldest bridge in the city, finished in 1742. It is also called Puente de los Peligros, after the Virgin in its small shrine.': 'El puente más antiguo de la ciudad, terminado en 1742. También se llama Puente de los Peligros, por la Virgen de su pequeña capilla.',
  'An iron bridge that looks made for trains. It opened in 1903 as the second bridge over the Segura.': 'Un puente de hierro que parece hecho para trenes. Se abrió en 1903 y fue el segundo sobre el Segura.',
  'The covered market from the early 20th century, where the vegetables of the huerta and the fish of the coast meet.': 'La plaza de abastos de principios del siglo XX, donde se juntan las verduras de la huerta y el pescado de la costa.',
  'Once the public grain store of the city. Today its hall of columns holds exhibitions.': 'Fue el almacén público de grano de la ciudad. Hoy su sala de columnas acoge exposiciones.',
  'Butchers worked here from the Middle Ages, then flower sellers. Now it is one of the best squares for tapas.': 'Desde la Edad Media hubo aquí carnicerías, y después puestos de flores. Hoy es una de las mejores plazas para tapear.',
  'One of the first public gardens in Spain. It is named after José Moñino, Count of Floridablanca, born in Murcia.': 'Uno de los primeros jardines públicos de España. Lleva el título de José Moñino, conde de Floridablanca, nacido en Murcia.',
  'Nuns moved in in 1365. Beneath it are the remains of a 13th-century Arab palace, the Alcázar Seguir.': 'Las monjas llegaron en 1365. Debajo están los restos de un palacio árabe del siglo XIII, el Alcázar Seguir.',
  'Old watermills beside Puente Viejo that ground grain with the power of the Segura. Now a museum.': 'Antiguos molinos junto al Puente Viejo que molían grano con la fuerza del Segura. Hoy son un museo.',
  'Dedicated to the painter Ramón Gaya, who was born in Murcia in 1910.': 'Dedicado al pintor Ramón Gaya, nacido en Murcia en 1910.',
  'The bishop’s palace from the 18th century, facing the Cathedral across Plaza del Cardenal Belluga.': 'El palacio del obispo, del siglo XVIII, frente a la Catedral en la plaza del Cardenal Belluga.',
  'A preserved piece of the wall that protected medieval Murcia.': 'Un tramo conservado de la muralla que protegía la Murcia medieval.',
  'Russian salad on a crunchy bread ring, with an anchovy on top. With a boquerón instead it is a marinero.': 'Ensaladilla rusa sobre una rosquilla crujiente, con una anchoa encima. Si lleva boquerón, es un marinero.',
  'Puff pastry filled with meat, egg and spices.': 'Hojaldre relleno de carne, huevo y especias.', 'Scrambled egg with courgette and onion.': 'Revuelto de huevo con calabacín y cebolla.', 'Dried broad beans stewed with chorizo and ham.': 'Habas secas guisadas con chorizo y jamón.', 'A lemon leaf fried in batter with sugar and cinnamon. Do not eat the leaf!': 'Una hoja de limonero rebozada y frita, con azúcar y canela. ¡La hoja no se come!',
  // settings and About
  'Graphics': 'Gráficos', 'High: shadows, balconies, more traffic and people': 'Altos: sombras, balcones, más tráfico y gente', 'Low: for older phones, or to save battery': 'Bajos: para móviles antiguos o para ahorrar batería', 'Use low': 'Usar bajos', 'Use high': 'Usar altos',
  'Time of day': 'Hora del día', 'A day passes in about 20 minutes': 'Un día dura unos 20 minutos', 'Always day': 'Siempre de día', 'Always night': 'Siempre de noche', 'Let it pass': 'Que avance', 'Sound': 'Sonido', 'On': 'Activado', 'Off': 'Desactivado', 'Turn off': 'Desactivar', 'Turn on': 'Activar',
  'Language': 'Idioma', 'English': 'Inglés', 'building parts from the land registry': 'partes de edificios del Catastro', 'named streets and squares': 'calles y plazas con nombre', 'trees': 'árboles', 'to walk and drive around': 'para recorrer a pie y en coche',
}

function pick(): 'en' | 'es' {
  try {
    const k = localStorage.getItem('murcia-open-world-language')
    if (k === 'en' || k === 'es') return k
  } catch { /* go by the browser */ }
  return typeof navigator !== 'undefined' && /^(es|ca|gl|eu)\b/.test(navigator.language ?? '') ? 'es' : 'en'
}
export const language = pick()

const patterns = Object.keys(ES).filter(k => k.includes('{}')).sort((a, b) => b.length - a.length)
  .map(k => ({ find: new RegExp(`^${k.split('{}').map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)')}$`), to: ES[k].split('{}') }))
/** Texts without a translation, for tests. */
export const missing = new Set<string>()
const known = new Map<string, string>()

export function translate(text: string, inner = false): string {
  if (!text) return text
  const exact = ES[text] ?? known.get(text)
  if (exact !== undefined) return exact
  for (const p of patterns) {
    const m = p.find.exec(text)
    if (!m) continue
    const out = p.to.map((s, i) => s + (i < p.to.length - 1 ? translate(m[i + 1], true) : '')).join('')
    if (known.size < 500) known.set(text, out)
    return out
  }
  if (!inner && /[a-z]{2}/.test(text)) missing.add(text)
  return text
}
export const tr = (text: string) => (language === 'es' ? translate(text) : text)

/** Switches the fixed texts of the page. */
export function translatePage() {
  document.documentElement.lang = language
  if (language === 'en') return
  document.title = 'Murcia, mundo abierto'
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const text = n.textContent!.trim(), tag = n.parentElement!.tagName
    if (text && tag !== 'SCRIPT' && !n.parentElement!.closest('.sign, [data-keep]')) n.textContent = n.textContent!.replace(text, translate(text))
  }
  for (const e of document.querySelectorAll('[aria-label]')) e.setAttribute('aria-label', translate(e.getAttribute('aria-label')!))
}
export function setLanguage(l: 'en' | 'es') {
  try { localStorage.setItem('murcia-open-world-language', l) } catch { /* only for this visit */ }
  location.reload()
}
