/** Easter Sunday of this year, after the rule of Meeus, Jones and Butcher. */
export function easter(year: number) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114
  return new Date(year, Math.floor(n / 31) - 1, (n % 31) + 1)
}
const plus = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days)
/** The Holy Week that is on or comes next: first day, Maundy Thursday and Easter Sunday. */
export function nextWeek(now: Date) {
  let e = easter(now.getFullYear())
  if (now >= plus(e, 1)) e = easter(now.getFullYear() + 1)
  return { from: plus(e, -9), thursday: plus(e, -3), to: e }
}
/** Holy Week in Murcia begins on the Friday before Palm Sunday and ends on Easter Sunday. */
export function isHolyWeek(d: Date) {
  const e = easter(d.getFullYear()), day = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(e.getFullYear(), e.getMonth(), e.getDate())) / 864e5)
  return day >= -9 && day <= 0
}
