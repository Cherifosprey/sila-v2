import type { Etat } from '@/lib/sila-data'

/**
 * Cadre prévisionnel SILA avant GPS (document « SILA_Trafic_Conakry_Aller_Retour »).
 * Les profils horaires sont des hypothèses de départ dérivées du type d'axe :
 * aucune série GPS historique n'a servi à les construire.
 */

export type Niveau = 'fluide' | 'ralenti' | 'sature'
export type Sens = 'aller' | 'retour'
export type JourType = 'ouvre' | 'vendredi' | 'weekend'
export type Facteur = 'central' | 'commercial' | 'meteo' | 'alerte' | 'sansGps'
export type Confiance = 'faible' | 'faible-moderee'

export const NIVEAU_LABEL: Record<Niveau, string> = { fluide: 'Fluide', ralenti: 'Ralenti', sature: 'Saturé' }
export const NIVEAU_ETAT: Record<Niveau, Etat> = { fluide: 'fluide', ralenti: 'modere', sature: 'dense' }
export const JOUR_LABEL: Record<JourType, string> = { ouvre: 'Jours ouvrés', vendredi: 'Vendredi', weekend: 'Week-end' }
export const CONFIANCE_LABEL: Record<Confiance, string> = { faible: 'Faible', 'faible-moderee': 'Faible à modérée' }

export const FACTEUR_LABEL: Record<Facteur, string> = {
  central: 'Corridor vers/près des secteurs centraux : pointe pendulaire plausible, intensité horaire non mesurée.',
  commercial: "Présence/accès à des pôles commerciaux ou d'activité : ralentissements locaux possibles, à mesurer.",
  meteo: 'Risque météo/inondation documenté à proximité de certains points du corridor ; effet très dépendant des pluies.',
  alerte: 'Secteurs cités dans des alertes de perturbations/inondations à Conakry ; vérifier le tronçon exact.',
  sansGps: 'Aucune observation GPS historique publique vérifiée pour ce tronçon précis.',
}

export const FACTEUR_COURT: Record<Facteur, string> = {
  central: 'Pointe pendulaire',
  commercial: 'Pôle commercial',
  meteo: 'Risque inondation',
  alerte: 'Alertes perturbations',
  sansGps: 'Sans données GPS',
}

export const CRENEAUX = [
  { id: '06-08', start: 6, end: 8 },
  { id: '08-10', start: 8, end: 10 },
  { id: '10-13', start: 10, end: 13 },
  { id: '13-15', start: 13, end: 15 },
  { id: '15-16', start: 15, end: 16 },
  { id: '16-20', start: 16, end: 20 },
  { id: '20-22', start: 20, end: 22 },
] as const

export type CreneauId = (typeof CRENEAUX)[number]['id']

export const AVERTISSEMENT =
  "À recalibrer avec des données GPS/terrain. La pluie ou un incident confirmé peut faire passer un segment de fluide à saturé ou impraticable indépendamment de l'horaire."

export const NOTE_CONFIANCE =
  "Confiance des hypothèses horaires : faible à modérée tant qu'aucune série GPS locale n'a été vérifiée. Les phénomènes généraux de pointe sont plausibles, mais les couleurs exactes ne sont pas mesurées."

export const OBJECTIF =
  'Objectif de calibration : 65–75 % de bonnes catégories (fluide, ralenti, saturé) après validation terrain. Ce n’est pas une précision déjà mesurée.'

type AxeSource = { n: number; depart: string; arrivee: string; via?: string; facteurs: Facteur[] }

const SOURCE: AxeSource[] = [
  { n: 5, depart: 'Kagbelen', arrivee: 'Lansanayah Barrage', facteurs: ['sansGps'] },
  { n: 6, depart: 'Lansanayah Barrage', arrivee: 'Dabompa', facteurs: ['sansGps'] },
  { n: 7, depart: 'Dabompa', arrivee: 'Enta Marché', facteurs: ['alerte'] },
  { n: 8, depart: 'Enta Marché', arrivee: 'Matoto Centre', facteurs: ['commercial', 'alerte'] },
  { n: 9, depart: 'Yimbaya', arrivee: 'Gbessia', via: 'Rond-point Aéroport', facteurs: ['commercial', 'alerte'] },
  { n: 10, depart: 'Gbessia Aéroport', arrivee: 'Bonfi / Matam', facteurs: ['commercial', 'alerte'] },
  { n: 11, depart: 'Bonfi / Matam', arrivee: 'Madina', via: 'Carrefour Constantino', facteurs: ['commercial', 'central'] },
  { n: 12, depart: 'Madina Constantino', arrivee: 'Coléah / Moussodougou', facteurs: ['commercial', 'central'] },
  { n: 13, depart: 'Kobaya', arrivee: 'Lambanyi Centre', facteurs: ['meteo'] },
  { n: 14, depart: 'Lambanyi Centre', arrivee: 'Kaporo Rails', facteurs: ['meteo'] },
  { n: 15, depart: 'Kaporo Rails', arrivee: 'Kipé Plaza Diamond', facteurs: ['meteo'] },
  { n: 16, depart: 'Kipé Plaza', arrivee: 'Kipé Centre Émetteur', facteurs: ['commercial'] },
  { n: 17, depart: 'Kipé Émetteur', arrivee: 'Taouyah Marché', facteurs: ['commercial'] },
  { n: 18, depart: 'Taouyah Marché', arrivee: 'Minière / Camp Boiro', facteurs: ['commercial'] },
  { n: 19, depart: 'Minière', arrivee: 'Donka / Camayenne', facteurs: ['commercial', 'central'] },
  { n: 20, depart: 'Minière', arrivee: 'Dixinn Bora', via: 'Bellevue · T1', facteurs: ['central'] },
  { n: 21, depart: 'Kipé Émetteur', arrivee: 'Bambéto', via: 'T2', facteurs: ['central'] },
  { n: 22, depart: 'Nongo / TAF Météo', arrivee: 'Cosa', via: 'T3', facteurs: ['commercial'] },
  { n: 23, depart: 'Lambanyi', arrivee: 'Enco 5', via: 'T4', facteurs: ['commercial', 'alerte', 'meteo'] },
  { n: 24, depart: 'Wanindara', arrivee: 'Kissosso', via: 'T5', facteurs: ['meteo'] },
  { n: 25, depart: 'Kobaya Sangoyah', arrivee: 'T6', facteurs: ['alerte'] },
  { n: 26, depart: 'Moussodougou / Coléah', arrivee: 'Pont du 8 Novembre', facteurs: ['central', 'alerte', 'meteo'] },
  { n: 27, depart: 'Bellevue / Dixinn', arrivee: 'Pont du 8 Novembre', facteurs: ['central'] },
  { n: 28, depart: 'Pont du 8 Novembre', arrivee: 'Tombo / Coronthie', facteurs: ['central'] },
  { n: 29, depart: 'Tombo', arrivee: 'Zone portuaire', via: 'Boulevard Maritime', facteurs: ['central'] },
  { n: 30, depart: 'Cosa', arrivee: 'Bambéto', facteurs: ['central'] },
  { n: 31, depart: 'Bambéto', arrivee: 'Bellevue', facteurs: ['commercial', 'alerte'] },
  { n: 32, depart: 'Matoto', arrivee: 'Secteur Yimbaya', facteurs: ['commercial', 'alerte'] },
  { n: 33, depart: 'Secteur Sonfonia Gare', arrivee: 'Secteur Kobaya', facteurs: ['commercial', 'alerte'] },
  { n: 34, depart: 'Secteur Camayenne', arrivee: 'Secteur Landréah', facteurs: ['meteo'] },
  { n: 35, depart: 'Constantin', arrivee: 'Samory Touré', via: 'Route du Niger', facteurs: ['central'] },
  { n: 36, depart: 'Route du Niger', arrivee: 'Samory Touré', via: 'Corniche Sud', facteurs: ['central'] },
  { n: 37, depart: 'Colonel Binta Diallo', arrivee: 'Intersection Av. de la République', facteurs: ['central'] },
  { n: 38, depart: 'Nongo', arrivee: 'Kaporo', via: 'Pont Kipé Plaza', facteurs: ['central'] },
]

export type Profil = Record<JourType, Record<CreneauId, Niveau>>

export type AxePrevision = {
  id: string
  numero: number
  depart: string
  arrivee: string
  via?: string
  facteurs: Facteur[]
  confiance: Confiance
  profils: Record<Sens, Profil>
}

const ORDER: Niveau[] = ['fluide', 'ralenti', 'sature']
const up = (n: Niveau) => ORDER[Math.min(2, ORDER.indexOf(n) + 1)]
const down = (n: Niveau) => ORDER[Math.max(0, ORDER.indexOf(n) - 1)]
const max = (a: Niveau, b: Niveau) => (ORDER.indexOf(a) >= ORDER.indexOf(b) ? a : b)

function buildProfil(facteurs: Facteur[], sens: Sens): Profil {
  const central = facteurs.includes('central')
  const commercial = facteurs.includes('commercial')
  const morning = sens === 'aller'

  const ouvre = Object.fromEntries(CRENEAUX.map((c) => [c.id, 'fluide' as Niveau])) as Record<CreneauId, Niveau>
  if (morning) {
    ouvre['06-08'] = 'ralenti'
    ouvre['08-10'] = central ? 'sature' : 'ralenti'
    ouvre['16-20'] = central ? 'ralenti' : 'fluide'
  } else {
    ouvre['08-10'] = central ? 'ralenti' : 'fluide'
    ouvre['15-16'] = central ? 'ralenti' : 'fluide'
    ouvre['16-20'] = central ? 'sature' : 'ralenti'
  }
  if (commercial) {
    ouvre['10-13'] = max(ouvre['10-13'], 'ralenti')
    ouvre['13-15'] = max(ouvre['13-15'], 'ralenti')
    ouvre['16-20'] = up(ouvre['16-20'])
  }

  const vendredi = { ...ouvre }
  if (central || commercial) vendredi['13-15'] = up(vendredi['13-15'])

  const weekend = Object.fromEntries(
    CRENEAUX.map((c) => {
      const midday = c.id === '10-13' || c.id === '13-15'
      return [c.id, commercial && midday ? ouvre[c.id] : down(ouvre[c.id])]
    }),
  ) as Record<CreneauId, Niveau>

  return { ouvre, vendredi, weekend }
}

export const PREVISIONS: AxePrevision[] = SOURCE.map((s) => ({
  id: String(s.n).padStart(2, '0'),
  numero: s.n,
  depart: s.depart,
  arrivee: s.arrivee,
  via: s.via,
  facteurs: s.facteurs,
  confiance: s.facteurs.includes('sansGps') ? 'faible' : 'faible-moderee',
  profils: { aller: buildProfil(s.facteurs, 'aller'), retour: buildProfil(s.facteurs, 'retour') },
}))

export const AXES_ATTENDUS = 38
export const AXES_MANQUANTS = Array.from({ length: AXES_ATTENDUS }, (_, i) => i + 1).filter(
  (n) => !PREVISIONS.some((p) => p.numero === n),
)

export const getPrevision = (id: string) => PREVISIONS.find((p) => p.id === id || String(p.numero) === id)

export function jourTypeOf(date: Date): JourType {
  const d = date.getDay()
  if (d === 0 || d === 6) return 'weekend'
  return d === 5 ? 'vendredi' : 'ouvre'
}

export function creneauOf(date: Date): CreneauId | null {
  const h = date.getHours()
  return CRENEAUX.find((c) => h >= c.start && h < c.end)?.id ?? null
}

export function libelleSens(p: AxePrevision, sens: Sens) {
  return sens === 'aller' ? { de: p.depart, a: p.arrivee } : { de: p.arrivee, a: p.depart }
}
