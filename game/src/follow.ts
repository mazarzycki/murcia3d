const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/**
 * Turns the camera behind someone on foot. Small turns are followed softly and sideways walking gives a steady curve.
 * Walking straight towards the camera does not swing it around, so you can still step back.
 */
export function follow(yaw: number, heading: number, pace: number, dt: number) {
  const off = wrap(heading - yaw), size = Math.abs(off)
  const facing = 1 - Math.min(1, Math.max(0, (size - 2.1) / 0.7)) // fades out between 120 and 160 degrees
  const speed = Math.min(2.3, size * 2.4) * facing * Math.min(1, pace / 2.2) * (pace > 5 ? 1.15 : 1)
  return yaw + Math.sign(off) * Math.min(size, speed * dt)
}
