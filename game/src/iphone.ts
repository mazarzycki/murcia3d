/**
 * The city needs much memory, and in December 2026 an iPhone 15 closed the page while it was loading. Since then the game needs less, and iPhones
 * start like every other phone. Only if the page closed last time, they are asked before anything big is loaded. See step 1 in ROADMAP.md.
 */
import { count } from './count'
import { language, setLanguage, tr } from './i18n'

export const isIPhone = (agent: string) => /\b(iPhone|iPod)\b/.test(agent)
/** What this phone did last time: nothing yet or closed by the player, it began and never finished, or it played for a minute. */
export type Past = null | 'trying' | 'works'
export const AGAIN = { note: 'It looks like the page closed while the city was loading. Sorry! Close other tabs and apps, then try again. If it does not help, the game works on a computer too.', button: 'Try again' }

const $ = (id: string) => document.getElementById(id) as HTMLButtonElement

export class IPhone {
  readonly here = isIPhone(navigator.userAgent)
  constructor(private key: string) {}
  private get past(): Past { try { const v = localStorage.getItem(this.key); return v === 'trying' || v === 'works' ? v : null } catch { return null } }
  private set past(v: Past) { try { localStorage.setItem(this.key, v ?? '') } catch { /* asks again next time */ } }

  /** Waits for the tap on "Try again" if the page closed last time. Everybody else goes straight on. */
  async ask() {
    if (!this.here) return
    if (this.past === 'trying') {
      const menu = $('menu'), play = $('play'), send = $('send'), loading = [$('note').textContent, play.textContent]
      menu.classList.add('ask')
      $('note').textContent = tr(AGAIN.note)
      play.textContent = tr(AGAIN.button)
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
    if (this.past !== 'works') {
      this.past = 'trying'
      // Leaving the page is no crash: a crash gives no notice.
      const leave = () => { if (this.past === 'trying') this.past = null }
      addEventListener('pagehide', leave)
      document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); else if (this.past === null) this.past = 'trying' })
    }
    count('iPhone tried', true)
  }
  /** The game has begun. After a minute we believe that it works here. */
  began() { if (this.here && this.past !== 'works') setTimeout(() => { this.past = 'works'; count('iPhone played a minute', true) }, 60_000) }
}
