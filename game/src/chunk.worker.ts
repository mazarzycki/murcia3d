import { buildChunk, type ChunkData } from './chunk'

onmessage = (e: MessageEvent<ChunkData>) => {
  const c = buildChunk(e.data), buffers: ArrayBuffer[] = [], hand = (...a: (ArrayBufferView | null | undefined)[]) => { for (const v of a) if (v) buffers.push(v.buffer as ArrayBuffer) }
  for (const a of [c.body, c.water, c.lines, c.rails, ...c.fine.map(f => f.a)]) if (a) hand(a.pos, a.nor, a.col, a.sur, a.idx)
  hand(c.shade?.pos, c.shade?.col, c.spill?.pos, c.spill?.sur, c.wear?.pos, c.wear?.spot)
  for (const l of [...c.balconies, ...c.awnings, ...c.tops]) hand(l.m, l.c)
  ;(postMessage as (m: unknown, t: Transferable[]) => void)(c, buffers)
}
