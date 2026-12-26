/**
 * Full screen: the game without the bars of the browser and the phone. The choice is remembered, and Play goes back to it, because a page
 * may only ask for it after a tap. iPhones do not allow it for games on web pages, so `can` is false there and nobody sees the button.
 */
export class FullScreen {
  readonly can = typeof document !== 'undefined' && document.fullscreenEnabled === true
  wanted = false
  /** When it ended last, in milliseconds. Some browsers also report the Escape key that ended it. */
  ended = -1e9
  private own = false

  /** `closed` is called when the player leaves with the Back gesture or Escape, not with our button. */
  constructor(private key: string, private changed: () => void, closed: () => void) {
    if (!this.can) return
    try { this.wanted = localStorage.getItem(key) === 'on' } catch { /* not remembered */ }
    document.addEventListener('fullscreenchange', () => {
      // Only here the picture may also use the corners around the front camera. The buttons keep away from it, see env() in style.css.
      const meta = document.querySelector<HTMLMetaElement>('meta[name=viewport]')
      if (meta) meta.content = meta.content.replace(',viewport-fit=cover', '') + (this.on ? ',viewport-fit=cover' : '')
      if (!this.on) { this.ended = performance.now(); if (!this.own) closed() }
      this.own = false
      this.changed()
    })
  }
  get on() { return this.can && !!document.fullscreenElement }
  toggle() {
    this.wanted = !this.on
    try { localStorage.setItem(this.key, this.wanted ? 'on' : 'off') } catch { /* not remembered */ }
    if (this.wanted) this.open()
    else if (this.on) { this.own = true; void document.exitFullscreen().catch(() => { this.own = false }) }
  }
  /** Call this after a tap or a key. Nothing happens if the browser says no. */
  open() { if (this.can && this.wanted && !this.on) void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => this.changed()) }
}
