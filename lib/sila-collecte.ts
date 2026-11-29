import { TRONCONS } from '@/lib/sila-network'
import type { LatLng } from '@/lib/sila-data'

export type Fix = { lat: number; lng: number; t: number; precision: number; vitesse: number | null }

export type PointRattache = Fix & { axe: string | null; segment: number | null; distanceAxe: number | null }

export type TrajetLocal = {
  id: string
  debut: number
  fin: number
  distanceKm: number
  vitesseMoyenne: number
  points: PointRattache[]
  synchronise: boolean
}

export type SegmentMesure = {
  id: string
  axe: string
  segment: number
  debut: number
  fin: number
  vitesseKmh: number
  synchronise: boolean
}

export const PRECISION_MAX_M = 60
export const VITESSE_MAX_KMH = 140
export const SAUT_MAX_M = 400
export const RATTACHEMENT_MAX_M = 45
export const INTERVALLE_MIN_MS = 2000

const R = 6371000
const rad = (d: number) => (d * Math.PI) / 180

export function distanceM(a: LatLng, b: LatLng) {
  const dLat = rad(b[0] - a[0])
  const dLng = rad(b[1] - a[1])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Distance d'un point à un segment, en projection locale (suffisant à l'échelle d'une ville). */
function distanceSegmentM(p: LatLng, a: LatLng, b: LatLng) {
  const k = Math.cos(rad(p[0]))
  const px = p[1] * k, py = p[0]
  const ax = a[1] * k, ay = a[0]
  const bx = b[1] * k, by = b[0]
  const dx = bx - ax, dy = by - ay
  const len2 = dx * dx + dy * dy
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2))
  const cx = ax + t * dx, cy = ay + t * dy
  return distanceM(p, [cy, cx / k])
}

export type Rejet = 'precision' | 'zone' | 'trop-rapproche' | 'saut' | 'vitesse'

export function filtrerFix(fix: Fix, precedent: Fix | null): Rejet | null {
  if (!Number.isFinite(fix.lat) || !Number.isFinite(fix.lng)) return 'zone'
  if (fix.lat < 9.4 || fix.lat > 9.85 || fix.lng < -13.9 || fix.lng > -13.4) return 'zone'
  if (fix.precision > PRECISION_MAX_M) return 'precision'
  if (!precedent) return null
  const dt = (fix.t - precedent.t) / 1000
  if (dt * 1000 < INTERVALLE_MIN_MS) return 'trop-rapproche'
  const d = distanceM([precedent.lat, precedent.lng], [fix.lat, fix.lng])
  if (d > SAUT_MAX_M && dt < 30) return 'saut'
  if ((d / dt) * 3.6 > VITESSE_MAX_KMH) return 'vitesse'
  return null
}

type Candidat = { axe: string; segment: number; distance: number }

const INDEX = TRONCONS.flatMap((axe) =>
  axe.segments.flatMap((seg, i) => {
    const out: { axe: string; segment: number; a: LatLng; b: LatLng }[] = []
    for (let j = 1; j < seg.trace.length; j++) out.push({ axe: axe.code, segment: i, a: seg.trace[j - 1], b: seg.trace[j] })
    return out
  }),
)

export function rattacher(fix: Fix, dernier: { axe: string; segment: number } | null): Candidat | null {
  const p: LatLng = [fix.lat, fix.lng]
  let meilleur: Candidat | null = null
  let meilleurScore = Infinity
  for (const s of INDEX) {
    const d = distanceSegmentM(p, s.a, s.b)
    if (d > RATTACHEMENT_MAX_M) continue
    // Léger avantage à l'axe déjà suivi, pour éviter de sauter d'un axe à l'autre aux carrefours.
    const score = d - (dernier && dernier.axe === s.axe ? 8 : 0)
    if (score < meilleurScore) {
      meilleurScore = score
      meilleur = { axe: s.axe, segment: s.segment, distance: Math.round(d) }
    }
  }
  return meilleur
}

export function calculerTrajet(points: PointRattache[], id: string): TrajetLocal {
  let distance = 0
  for (let i = 1; i < points.length; i++) {
    distance += distanceM([points[i - 1].lat, points[i - 1].lng], [points[i].lat, points[i].lng])
  }
  const debut = points[0]?.t ?? Date.now()
  const fin = points.at(-1)?.t ?? debut
  const heures = Math.max((fin - debut) / 3_600_000, 1 / 3600)
  return {
    id,
    debut,
    fin,
    distanceKm: Math.round((distance / 1000) * 100) / 100,
    vitesseMoyenne: Math.round(distance / 1000 / heures),
    points,
    synchronise: false,
  }
}

/** Découpe un trajet en mesures par segment d'axe, une mesure par passage continu. */
export function decouperEnSegments(trajet: TrajetLocal): SegmentMesure[] {
  const mesures: SegmentMesure[] = []
  let courant: PointRattache[] = []
  const vider = () => {
    if (courant.length >= 2) {
      let d = 0
      for (let i = 1; i < courant.length; i++) d += distanceM([courant[i - 1].lat, courant[i - 1].lng], [courant[i].lat, courant[i].lng])
      const dt = (courant.at(-1)!.t - courant[0].t) / 3_600_000
      if (dt > 0 && d >= 30) {
        mesures.push({
          id: `${trajet.id}-${mesures.length}`,
          axe: courant[0].axe!,
          segment: courant[0].segment!,
          debut: courant[0].t,
          fin: courant.at(-1)!.t,
          vitesseKmh: Math.round(d / 1000 / dt),
          synchronise: false,
        })
      }
    }
    courant = []
  }
  for (const p of points(trajet)) {
    if (p.axe === null || p.segment === null) {
      vider()
      continue
    }
    if (courant.length && (courant[0].axe !== p.axe || courant[0].segment !== p.segment)) vider()
    courant.push(p)
  }
  vider()
  return mesures
}

const points = (t: TrajetLocal) => t.points

// ——— Stockage local ———

const CLE_TRAJETS = 'sila-collecte-trajets'
const CLE_MESURES = 'sila-collecte-mesures'
const CLE_CONSENTEMENTS = 'sila-consentements'
const TRAJETS_MAX = 50
const MESURES_MAX = 500

function lire<T>(cle: string, defaut: T): T {
  try {
    const brut = localStorage.getItem(cle)
    return brut ? (JSON.parse(brut) as T) : defaut
  } catch {
    return defaut
  }
}

function ecrire(cle: string, valeur: unknown) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur))
  } catch {
    // Stockage plein ou désactivé : la collecte continue en mémoire, sans conservation.
  }
}

export const lireTrajets = () => lire<TrajetLocal[]>(CLE_TRAJETS, [])
export const lireMesures = () => lire<SegmentMesure[]>(CLE_MESURES, [])

export function enregistrerTrajet(trajet: TrajetLocal) {
  if (trajet.points.length < 3 || trajet.distanceKm < 0.05) return null
  const mesures = decouperEnSegments(trajet)
  ecrire(CLE_TRAJETS, [trajet, ...lireTrajets()].slice(0, TRAJETS_MAX))
  ecrire(CLE_MESURES, [...mesures, ...lireMesures()].slice(0, MESURES_MAX))
  return { trajet, mesures }
}

export function fileAttente() {
  return {
    trajets: lireTrajets().filter((t) => !t.synchronise).length,
    mesures: lireMesures().filter((m) => !m.synchronise).length,
  }
}

/** Retourne les mesures à envoyer. À brancher sur une base de données le moment venu. */
export function mesuresASynchroniser() {
  return lireMesures().filter((m) => !m.synchronise)
}

export function supprimerCollecte() {
  try {
    localStorage.removeItem(CLE_TRAJETS)
    localStorage.removeItem(CLE_MESURES)
  } catch {}
}

export function exporterDonneesLocales() {
  const brut: Record<string, unknown> = {}
  try {
    for (const cle of [CLE_TRAJETS, CLE_MESURES, CLE_CONSENTEMENTS, 'sila-comptes']) {
      const v = localStorage.getItem(cle)
      if (v) brut[cle] = JSON.parse(v)
    }
  } catch {}
  return { exporteLe: new Date().toISOString(), donnees: brut }
}

export function supprimerToutesLesDonneesLocales() {
  try {
    for (const cle of Object.keys(localStorage).filter((c) => c.startsWith('sila-'))) localStorage.removeItem(cle)
    for (const cle of Object.keys(sessionStorage).filter((c) => c.startsWith('sila-'))) sessionStorage.removeItem(cle)
  } catch {}
}

// ——— Historique du consentement ———

export type Consentement = { id: string; type: 'collecte-position'; accorde: boolean; date: string }

export const lireConsentements = () => lire<Consentement[]>(CLE_CONSENTEMENTS, [])

export function journaliserConsentement(accorde: boolean) {
  const entree: Consentement = { id: `c-${Date.now()}`, type: 'collecte-position', accorde, date: new Date().toISOString() }
  ecrire(CLE_CONSENTEMENTS, [entree, ...lireConsentements()].slice(0, 100))
}
