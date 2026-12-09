import type { Vehicule } from './sila-data'
// Hypothèses de départ par classe de véhicule, non données constructeur.
export type Carburant = 'essence' | 'diesel' | 'hybride' | 'electrique' | 'inconnu'
export function profilConsommation(v?: Vehicule) {
  if (!v) return null
  const modele = v.modele.toLowerCase()
  const classe = v.categorie.toLowerCase()
  const compact = /yaris|picanto|i10|clio|208|fit|march/.test(modele)
  const suv = /land cruiser|patrol|hilux|navara|rav4|tucson|santa fe|sorento|x-trail|duster|cr-v|gle|g63/.test(modele)
  const base = classe === 'moto' ? 3 : classe === 'camion' ? 25 : suv ? 11 : compact ? 6 : 8
  const age = Math.max(0, new Date().getFullYear() - v.annee)
  return Math.round(base * (1 + Math.min(0.20, Math.max(0, age - 5) * 0.01)) * 10) / 10
}
export function estimerLitres(km: number, minutes: number, l100: number) {
  if (!(km > 0) || !(l100 > 0)) return 0
  const vitesse = minutes > 0 ? km * 60 / minutes : 40
  return km * l100 / 100 * (vitesse < 15 ? 1.25 : vitesse < 25 ? 1.12 : 1)
}
