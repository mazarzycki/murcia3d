/** The Play button fills up while the game loads. The browser moves the bar by itself, so it also grows while the city is being built. */
export class LoadingBar {
  private done = 0
  constructor(private button: HTMLElement) {}
  /** Up to this share, in about so many seconds. It never goes back. */
  to(share: number, seconds = 0.3, text = '') {
    this.done = Math.max(this.done, Math.min(1, share))
    this.button.style.setProperty('--done', this.done.toFixed(3))
    this.button.style.setProperty('--pace', `${seconds}s`)
    if (text) this.button.textContent = text
  }
  /** Lets the browser draw once. It does not draw in a hidden tab, so never wait long. */
  breathe() { return new Promise<void>(done => { const t = setTimeout(done, 120); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); done() })) }) }
}

/** Reads a file and tells how much of it is here. The server sends it packed, so its real size comes from the build. */
export async function download(res: Response, size: number, progress: (share: number) => void): Promise<Uint8Array> {
  if (!res.body) return new Uint8Array(await res.arrayBuffer())
  const parts: Uint8Array[] = [], reader = res.body.getReader()
  let n = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    parts.push(value)
    n += value.length
    progress(Math.min(1, n / size))
  }
  const all = new Uint8Array(n)
  let at = 0
  for (const p of parts) { all.set(p, at); at += p.length }
  return all
}
