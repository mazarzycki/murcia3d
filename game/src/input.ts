/** One set of controls, filled by touch, mouse or keyboard. */
export class Input {
  moveX = 0
  moveY = 0
  gas = false
  brake = false
  run = false
  handbrake = false
  lookX = 0
  lookY = 0
  onUse = () => {}
  onPause = () => {}
  onMap = () => {}
  onHorn = () => {}
  onAct = () => {}
  onRead = () => {}
  private keys = new Set<string>()
  private stickId = -1
  private lookId = -1
  private stick = { x: 0, y: 0 }
  private last = { x: 0, y: 0 }
  private held: Record<'gas' | 'brake' | 'run', boolean> = { gas: false, brake: false, run: false }

  constructor(view: HTMLElement, stick: HTMLElement, buttons: Record<'gas' | 'brake' | 'run' | 'use' | 'horn', HTMLElement>) {
    const knob = stick.firstElementChild as HTMLElement
    const centre = { x: 0, y: 0 }
    const place = (e: PointerEvent) => {
      const dx = e.clientX - centre.x, dy = e.clientY - centre.y
      const k = Math.min(1, 50 / (Math.hypot(dx, dy) || 1))
      this.stick = { x: (dx * k) / 50, y: (-dy * k) / 50 }
      knob.style.transform = `translate(${dx * k}px,${dy * k}px)`
    }
    view.addEventListener('pointerdown', e => {
      view.setPointerCapture(e.pointerId)
      if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.45 && this.stickId < 0) {
        this.stickId = e.pointerId
        const r = stick.getBoundingClientRect()
        centre.x = r.x + r.width / 2
        centre.y = r.y + r.height / 2
        place(e)
      } else if (this.lookId < 0) {
        this.lookId = e.pointerId
        this.last = { x: e.clientX, y: e.clientY }
      }
    })
    view.addEventListener('pointermove', e => {
      if (e.pointerId === this.stickId) place(e)
      else if (e.pointerId === this.lookId) {
        this.lookX += e.clientX - this.last.x
        this.lookY += e.clientY - this.last.y
        this.last = { x: e.clientX, y: e.clientY }
      }
    })
    const end = (e: PointerEvent) => {
      if (e.pointerId === this.stickId) {
        this.stickId = -1
        this.stick = { x: 0, y: 0 }
        knob.style.transform = ''
      }
      if (e.pointerId === this.lookId) this.lookId = -1
    }
    view.addEventListener('pointerup', end)
    view.addEventListener('pointercancel', end)
    for (const name of ['gas', 'brake', 'run'] as const) {
      const b = buttons[name]
      const set = (on: boolean) => { this.held[name] = on; b.classList.toggle('on', on) }
      b.addEventListener('pointerdown', () => set(true))
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) b.addEventListener(t, () => set(false))
    }
    buttons.use.addEventListener('click', () => this.onUse())
    buttons.horn.addEventListener('pointerdown', () => this.onHorn())
    addEventListener('contextmenu', e => e.preventDefault())
    addEventListener('keydown', e => {
      if (e.repeat) return
      if (e.code === 'KeyE') this.onUse()
      if (e.code === 'KeyF') this.onAct()
      if (e.code === 'Enter') this.onRead()
      if (e.code === 'KeyH') this.onHorn()
      if (e.code === 'KeyM') this.onMap()
      if (e.code === 'Escape') this.onPause()
      this.keys.add(e.code)
    })
    addEventListener('keyup', e => this.keys.delete(e.code))
    addEventListener('blur', () => this.keys.clear())
  }

  get looking() { return this.lookId >= 0 }

  read() {
    const k = (...codes: string[]) => (codes.some(c => this.keys.has(c)) ? 1 : 0)
    const clamp = (v: number) => Math.max(-1, Math.min(1, v))
    const up = k('KeyW', 'ArrowUp'), down = k('KeyS', 'ArrowDown')
    this.moveX = clamp(this.stick.x + k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'))
    this.moveY = clamp(this.stick.y + up - down)
    this.gas = this.held.gas || !!up
    this.brake = this.held.brake || !!down
    this.run = this.held.run || !!k('ShiftLeft', 'ShiftRight')
    this.handbrake = !!k('Space')
  }
}
