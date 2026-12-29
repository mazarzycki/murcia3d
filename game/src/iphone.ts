/**
 * On an iPhone 15 the page was closed while the city was loading, most likely because it needs too much memory. So iPhones ask before they
 * load anything. An iPhone that played for a minute is not asked again. Can go when the game needs less memory, see step 1 in ROADMAP.md.
 */
import { count } from './count'
import { language, setLanguage, tr } from './i18n'

export const isIPhone = (agent: string) => /\b(iPhone|iPod)\b/.test(agent)
/** What this phone did last time: nothing yet, it began and never finished, or it played for a minute. */
export type Past = null | 'trying' | 'works'
export const words = (past: Past) => past === 'trying'
  ? { note: 'It looks like the page closed while the city was loading. Sorry! We are working on it. Until then, please open the game on an Android phone or a computer.', button: 'Try again' }
  : { note: 'On iPhones the city can still be too big, and the page may close while it loads. We are working on it. On an Android phone or a computer the game works.', button: 'Try anyway' }

const $ = (id: string) => document.getElementById(id) as HTMLButtonElement

export class IPhone {
  readonly here = isIPhone(navigator.userAgent)
  constructor(private key: string) {}
  private get past(): Past { try { const v = localStorage.getItem(this.key); return v === 'trying' || v === 'works' ? v : null } catch { return null } }
  private set past(v: Past) { try { localStorage.setItem(this.key, v ?? '') } catch { /* asks again next time */ } }

  /** Waits for the tap on "Try anyway". Everybody else goes straight on. */
  async ask() {
    if (!this.here) return
    if (this.past !== 'works') {
      const menu = $('menu'), play = $('play'), send = $('send'), w = words(this.past), loading = [$('note').textContent, play.textContent]
      menu.classList.add('ask')
      $('note').textContent = tr(w.note)
      play.textContent = tr(w.button)
      play.disabled = false
      send.hidden = false
      send.onclick = () => {
        const url = location.origin + location.pathname
        if (navigator.share) void navigator.share({ title: 'Murcia Open World', url }).catch(() => { /* closed without sharing */ })
        else void navigator.clipboard?.writeText(url).then(() => { send.textContent = tr('Link copied') }).catch(() => { /* not allowed */ })
      }
      $('language').textContent = language === 'es' ? 'English' : 'Español'
      $('language').onclick = () => setLanguage(language === 'es' ? 'en' : 'es')
      await new Promise<void>(go => { play.onclick = () => go() })
      menu.classList.remove('ask')
      play.onclick = null
      play.disabled = true
      send.hidden = true
      ;[$('note').textContent, play.textContent] = loading
    }
    this.past = 'trying'
    count('iPhone tried', true)
  }
  /** The game has begun. After a minute we believe that it works here. */
  began() { if (this.here && this.past === 'trying') setTimeout(() => { this.past = 'works'; count('iPhone played a minute', true) }, 60_000) }
}
