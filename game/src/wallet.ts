import { language } from './i18n'
import type { Look } from './people'
import type { Tune } from './vehicle'

/** Matches of Real Murcia you have watched to the end. */
export interface Season { won: number; drawn: number; lost: number; goals: number; against: number }
export interface OwnCar { kind: number; colour: number; tune: Tune; damage: number }
/** Everything that lasts between games, apart from where you stand. */
export interface Progress { v: 1; money: number; cars: OwnCar[]; cards: string[]; dishes: string[]; rides: number; best: number; done: boolean; deliveries: number; races: Record<string, number>; story: number; penalties: number; rooms: string[]; home: boolean; look: Partial<Look>; season: Season; /** Guided walks that are finished, and the one you are on. */ stamps: string[]; walk: { id: string; n: number } | null }
/** Euros on the first day. */
export const FIRST_MONEY = 20
const fresh = (): Progress => ({ v: 1, money: FIRST_MONEY, cars: [], cards: [], dishes: [], rides: 0, best: 0, done: false, deliveries: 0, races: {}, story: 0, penalties: 0, rooms: [], home: false, look: {}, season: { won: 0, drawn: 0, lost: 0, goals: 0, against: 0 }, stamps: [], walk: null })

export class Wallet {
  p: Progress = fresh()
  constructor(private key: string) {
    try {
      const s = JSON.parse(localStorage.getItem(key) ?? 'null')
      if (s?.v === 1 && Number.isFinite(s.money)) this.p = { ...fresh(), ...s }
    } catch { /* start with a new wallet */ }
  }
  /** Everything back to the first day. */
  erase() { this.p = fresh(); this.save() }
  save() { try { localStorage.setItem(this.key, JSON.stringify(this.p)) } catch { /* play without saving */ } }
  earn(n: number) { this.p.money = Math.max(0, Math.round((this.p.money + n) * 100) / 100); this.save() }
  pay(n: number) {
    if (this.p.money < n) return false
    this.earn(-n)
    return true
  }
}
export const euro = (n: number) => (language === 'es' ? `${n.toFixed(n % 1 ? 2 : 0).replace('.', ',')} €` : `€${n.toFixed(n % 1 ? 2 : 0)}`)
