import type { SegmentMesure } from '@/lib/sila-collecte'

export type Fraicheur = 'direct' | 'ancienne' | 'insuffisante'

export const MESURES_MIN = 2
export const DIRECT_MAX_MIN = 15
export const ANCIENNE_MAX_MIN = 24 * 60

export type FraicheurAxe = { statut: Fraicheur; mesures: number; ageMin: number | null; label: string }

export function ageLabel(min: number) {
  if (min < 1) return 'à l’instant'
  if (min < 60) return `il y a ${Math.round(min)} min`
  if (min < 24 * 60) return `il y a ${Math.round(min / 60)} h`
  return `il y a ${Math.round(min / (24 * 60))} j`
}

export function fraicheurAxe(code: string, mesures: SegmentMesure[], maintenant = Date.now()): FraicheurAxe {
  const recentes = mesures.filter((m) => m.axe === code && maintenant - m.fin <= ANCIENNE_MAX_MIN * 60_000)
  if (recentes.length < MESURES_MIN) {
    return { statut: 'insuffisante', mesures: recentes.length, ageMin: null, label: 'Données insuffisantes · estimation' }
  }
  const derniere = Math.max(...recentes.map((m) => m.fin))
  const ageMin = (maintenant - derniere) / 60_000
  if (ageMin > DIRECT_MAX_MIN) {
    return { statut: 'ancienne', mesures: recentes.length, ageMin, label: `Information ancienne · ${ageLabel(ageMin)}` }
  }
  return { statut: 'direct', mesures: recentes.length, ageMin, label: `Mesuré ${ageLabel(ageMin)}` }
}

export function resumeFraicheur(codes: string[], mesures: SegmentMesure[], maintenant = Date.now()) {
  const parAxe = codes.map((c) => fraicheurAxe(c, mesures, maintenant))
  return {
    direct: parAxe.filter((f) => f.statut === 'direct').length,
    ancienne: parAxe.filter((f) => f.statut === 'ancienne').length,
    insuffisante: parAxe.filter((f) => f.statut === 'insuffisante').length,
  }
}
