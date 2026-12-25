/**
 * Anonymous counting with GoatCounter: how often something happens, never who did it. No cookies.
 * Works without it too: when the counter is blocked, nothing is sent and the game does not notice.
 */
interface Counter { count?: (o: { path: string; title: string; event: true }) => void }
const waiting: string[] = [], sent = new Set<string>()

function flush() {
  const g = (window as { goatcounter?: Counter }).goatcounter
  if (!g?.count) return false
  for (const name of waiting.splice(0)) g.count({ path: name.toLowerCase().replaceAll(' ', '-'), title: name, event: true })
  return true
}
/** Counts an event. once: only the first time in this visit. */
export function count(name: string, once = false) {
  if (location.pathname.includes('/next/')) return // the test version does not count
  if (once && sent.has(name)) return
  sent.add(name)
  if (waiting.length < 20) waiting.push(name)
  if (!flush()) setTimeout(flush, 5000) // the counter loads after the game
}
