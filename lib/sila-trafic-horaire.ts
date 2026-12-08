import type { Etat } from '@/lib/sila-data'
import { COEFF_CENTIEMES, TRONCONS_ESTIMES } from '@/lib/sila-trafic-data'

/*
 * Trafic horaire par tronçon (coefficient du temps de parcours, 1,0 = fluide).
 * Profils estimés par des experts (classeur SILA du 03/12/2026), pas des mesures : la précision réelle
 * reste à établir avec des trajets GPS. La Guinée est à UTC+0 toute l'année (pas d'heure d'été).
 */

export const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'] as const

/** Coefficient utilisé pour une liaison de quartier qui n'est pas un tronçon structurant. */
export const COEFF_LIAISON = 1.3

function creneau(quand: Date) {
  return ((quand.getUTCDay() + 6) % 7) * 24 + quand.getUTCHours()
}

export function coefficient(code: string, quand: Date = new Date()): number {
  const t = COEFF_CENTIEMES[code]
  return t ? t[creneau(quand)] / 100 : COEFF_LIAISON
}

export function etatDeCoefficient(c: number): Etat {
  if (c < 1.2) return 'fluide'
  if (c < 1.8) return 'modere'
  return 'dense'
}

export type StatutTrafic = 'Fluide' | 'Ralentissement' | 'Ralentissement fort' | 'Saturation'

export function statutDeCoefficient(c: number): StatutTrafic {
  if (c < 1.2) return 'Fluide'
  if (c < 1.8) return 'Ralentissement'
  if (c < 2.6) return 'Ralentissement fort'
  return 'Saturation'
}

/** Vrai quand le profil du tronçon n'est pas dans le classeur source et provient d'une moyenne des transversales. */
export function profilEstime(code: string) {
  return TRONCONS_ESTIMES.includes(code)
}

export const NB_PROFILS = Object.keys(COEFF_CENTIEMES).length
