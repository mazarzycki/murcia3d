// Fixed pose and clock. Read the canvas in the draw call's task, before WebGL discards its buffer.
// This also works on older releases which only have the original ?manual controls.
export async function picture(g, [x, y, z, tx, ty, tz]) {
  const yaw = Math.atan2(tx-x,tz-z), pitch = Math.atan2(y-ty,Math.hypot(tx-x,tz-z))
  Object.assign(g.player,{ x:x-3*Math.sin(yaw), y:0, z:z-3*Math.cos(yaw) })
  g.hour = 12.5
  g.now = 1234
  const start = performance.now()
  do {
    g.scenery.update(x,z,true)
    if (g.scenery.ready(x,z) === 1) break
    if (performance.now()-start > 60000) throw Error('Tiles did not load at '+x+', '+z)
    await new Promise(resolve=>setTimeout(resolve,10))
  } while (true)
  // camAt normally paints the previous view's objects. Draw only after updating visibility.
  const render = g.renderer.render
  g.renderer.render = () => {}
  try { g.camAt(x,y,z,yaw,pitch) } finally { g.renderer.render = render }
  g.draw(0)
  return g.renderer.domElement.toDataURL('image/png').split(',')[1]
}
