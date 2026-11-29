import type { Etat, LatLng } from '@/lib/sila-data'
import { ROAD_TRACES } from '@/lib/sila-roads'

/*
 * Réseau SILA Conakry — fiche tech n°2026-09 et atlas des axes (OSM 09-10-2026).
 * Coordonnées indicatives : les points de départ/arrivée ne sont pas des relevés GPS.
 */

export const NOEUDS_GPS: Record<string, LatLng> = {
  // G1 — Axe Le Prince
  'Sonfonia T8': [9.667, -13.583],
  Wanindara: [9.648, -13.59],
  'Enco 5': [9.632, -13.598],
  Cosa: [9.612, -13.607],
  'Koloma Bâtiment': [9.603, -13.615],
  Soloprimo: [9.594, -13.622],
  'Bambéto': [9.585, -13.629],
  Gnariwada: [9.576, -13.637],
  'Hamdallaye Pharmacie': [9.567, -13.645],
  'Hamdallaye 24': [9.558, -13.654],
  'Bellevue / Kenien': [9.541, -13.672],
  // G2 — Autoroute Fidel Castro
  'KM 36': [9.722, -13.503],
  'Kagbelen Z.I.': [9.704, -13.522],
  'Lansanayah Barrage': [9.66, -13.549],
  Dabompa: [9.637, -13.561],
  'Enta Marché': [9.623, -13.571],
  'Matoto Centre': [9.607, -13.583],
  'Simbaya Gare': [9.597, -13.594],
  'Yimbaya / Tanéné': [9.586, -13.605],
  'Gbessia Aéroport': [9.575, -13.619],
  'Bonfi / Matam': [9.558, -13.65],
  'Madina Constantino': [9.55, -13.664],
  'Coleah / Moussodougou': [9.533, -13.679],
  // G3 — Corniche Nord & Émetteur
  'Sonfonia Gare': [9.676, -13.592],
  Foulamadina: [9.668, -13.606],
  Kobaya: [9.655, -13.621],
  'Lambanyi Centre': [9.638, -13.633],
  'Kaporo Rails': [9.62, -13.645],
  'Kipé Plaza Diamond': [9.605, -13.652],
  'Kipé Émetteur': [9.594, -13.655],
  'Taouyah Marché': [9.579, -13.662],
  'Minière / Camp Boiro': [9.565, -13.669],
  'Donka / Camayenne': [9.548, -13.683],
  'Moustik / Landréah': [9.537, -13.689],
  // G4 — Transversales
  'Dixinn Bora': [9.553, -13.674],
  'Nongo / TAF Météo': [9.628, -13.638],
  Kissosso: [9.652, -13.567],
  Sangoyah: [9.669, -13.566],
  Tombolia: [9.598, -13.62],
  // Route du Niger (OSM way 374726147)
  Bonfi: [9.5549, -13.6465],
  Matam: [9.5605, -13.64],
  // G5 — Kaloum
  'Pont du 8 Novembre': [9.524, -13.69],
  'Tombo / Coronthie': [9.516, -13.701],
  'Zone Portuaire': [9.511, -13.711],
  'Boulbinet / Almamya': [9.507, -13.717],
}

export type GroupeId = 'G1' | 'G2' | 'G3' | 'G4' | 'G5'

export type Groupe = {
  id: GroupeId
  name: string
  short: string
  description: string
  type: string
}

export const GROUPES: Groupe[] = [
  { id: 'G1', name: 'Axe Le Prince', short: 'Le Prince', description: 'Épine dorsale nord-sud intérieure', type: 'Route principale' },
  { id: 'G2', name: 'Autoroute Fidel Castro', short: 'Fidel Castro', description: 'Corridor N1, du KM 36 au centre', type: 'Autoroute' },
  { id: 'G3', name: 'Corniche Nord & Émetteur', short: 'Corniche Nord', description: 'Liaison littorale nord', type: 'Axe côtier' },
  { id: 'G4', name: 'Transversales Est-Ouest', short: 'Transversales', description: 'Liaisons inter-artères', type: 'Transversale' },
  { id: 'G5', name: 'Kaloum & Péninsule', short: 'Kaloum', description: 'Centre, port et accès', type: 'Hyper-centre' },
]

export function getGroupe(id: GroupeId) {
  return GROUPES.find((g) => g.id === id)!
}

export type Hub = { id: number; name: string; priorite: string; detail: string }

export const HUBS: Hub[] = [
  { id: 1, name: 'Kaloum / Péninsule', priorite: 'P1 · Immédiate', detail: 'Centre administratif, portuaire et accès du Pont du 8 Novembre' },
  { id: 2, name: 'Madina / Autoroute', priorite: 'P2 · Haute', detail: 'Poumon économique de Madina jusqu’au KM 36' },
  { id: 3, name: 'Bambéto / Kipé', priorite: 'P3 · Moyenne', detail: 'Échangeurs majeurs et liaisons' },
  { id: 4, name: 'Lambanyi / Kobaya', priorite: 'P4 · Extension', detail: 'Levé précis des extensions et points GPS spécifiques' },
]

export type NoeudCategorie = 'Échangeur majeur' | 'Rond-point structurant' | 'Pont / porte d’entrée' | 'Carrefour urbain'

export type Noeud = { name: string; categorie: NoeudCategorie; troncons: string[] }

export const NOEUDS: Noeud[] = [
  { name: 'Grand Échangeur Cosa', categorie: 'Échangeur majeur', troncons: ['103', '104', '403'] },
  { name: 'Grand Échangeur Bambéto', categorie: 'Échangeur majeur', troncons: ['106', '107', '402'] },
  { name: 'Échangeur Kagbelen Z.I.', categorie: 'Échangeur majeur', troncons: ['201', '202'] },
  { name: 'Rond-point Enco 5', categorie: 'Rond-point structurant', troncons: ['102', '103', '404'] },
  { name: 'Rond-point Gbessia Aéroport', categorie: 'Rond-point structurant', troncons: ['208', '209'] },
  { name: 'Rond-point Kipé Émetteur', categorie: 'Rond-point structurant', troncons: ['306', '307', '402'] },
  { name: 'Pont du 8 Novembre', categorie: 'Pont / porte d’entrée', troncons: ['501', '502', '503'] },
  { name: 'Carrefour Sonfonia T8', categorie: 'Carrefour urbain', troncons: ['101', '301'] },
  { name: 'Carrefour Wanindara', categorie: 'Carrefour urbain', troncons: ['101', '102', '405'] },
  { name: 'Carrefour Koloma Bâtiment', categorie: 'Carrefour urbain', troncons: ['104', '105'] },
  { name: 'Carrefour Hamdallaye Pharmacie', categorie: 'Carrefour urbain', troncons: ['108', '109'] },
  { name: 'Carrefour Hamdallaye 24', categorie: 'Carrefour urbain', troncons: ['109', '110'] },
  { name: 'Carrefour Bellevue / Kenien', categorie: 'Carrefour urbain', troncons: ['110', '501', '502'] },
  { name: 'Carrefour Lansanayah Barrage', categorie: 'Carrefour urbain', troncons: ['202', '203'] },
  { name: 'Carrefour Matoto Centre', categorie: 'Carrefour urbain', troncons: ['205', '206'] },
  { name: 'Carrefour Simbaya Gare', categorie: 'Carrefour urbain', troncons: ['206', '207'] },
  { name: 'Carrefour Bonfi / Matam', categorie: 'Carrefour urbain', troncons: ['209', '210', '407'] },
  { name: 'Carrefour Madina Constantino', categorie: 'Carrefour urbain', troncons: ['210', '211'] },
  { name: 'Carrefour Moussodougou / Coleah', categorie: 'Carrefour urbain', troncons: ['211', '501'] },
  { name: 'Carrefour Kobaya (Corniche)', categorie: 'Carrefour urbain', troncons: ['302', '303', '406'] },
  { name: 'Carrefour Lambanyi Centre', categorie: 'Carrefour urbain', troncons: ['303', '304', '404'] },
  { name: 'Carrefour Kaporo Rails / Nongo', categorie: 'Carrefour urbain', troncons: ['304', '305', '403'] },
  { name: 'Carrefour Taouyah Marché', categorie: 'Carrefour urbain', troncons: ['307', '308'] },
  { name: 'Carrefour Minière / Camp Boiro', categorie: 'Carrefour urbain', troncons: ['308', '309', '401'] },
  { name: 'Carrefour Tombo / Coronthie', categorie: 'Carrefour urbain', troncons: ['503', '504'] },
  { name: 'Zone portuaire / Boulevard Maritime', categorie: 'Carrefour urbain', troncons: ['504', '505'] },
  { name: 'Carrefour Boulbinet / Almamya', categorie: 'Carrefour urbain', troncons: ['504', '505'] },
]

type TronconDef = { code: string; groupe: GroupeId; points: string[]; label?: string }

const DEFS: TronconDef[] = [
  { code: '101', groupe: 'G1', points: ['Sonfonia T8', 'Wanindara'] },
  { code: '102', groupe: 'G1', points: ['Wanindara', 'Enco 5'] },
  { code: '103', groupe: 'G1', points: ['Enco 5', 'Cosa'] },
  { code: '104', groupe: 'G1', points: ['Cosa', 'Koloma Bâtiment'] },
  { code: '105', groupe: 'G1', points: ['Koloma Bâtiment', 'Soloprimo'] },
  { code: '106', groupe: 'G1', points: ['Soloprimo', 'Bambéto'] },
  { code: '107', groupe: 'G1', points: ['Bambéto', 'Gnariwada'] },
  { code: '108', groupe: 'G1', points: ['Gnariwada', 'Hamdallaye Pharmacie'] },
  { code: '109', groupe: 'G1', points: ['Hamdallaye Pharmacie', 'Hamdallaye 24'] },
  { code: '110', groupe: 'G1', points: ['Hamdallaye 24', 'Bellevue / Kenien'] },

  { code: '201', groupe: 'G2', points: ['KM 36', 'Kagbelen Z.I.'] },
  { code: '202', groupe: 'G2', points: ['Kagbelen Z.I.', 'Lansanayah Barrage'] },
  { code: '203', groupe: 'G2', points: ['Lansanayah Barrage', 'Dabompa'] },
  { code: '204', groupe: 'G2', points: ['Dabompa', 'Enta Marché'] },
  { code: '205', groupe: 'G2', points: ['Enta Marché', 'Matoto Centre'] },
  { code: '206', groupe: 'G2', points: ['Matoto Centre', 'Simbaya Gare'] },
  { code: '207', groupe: 'G2', points: ['Simbaya Gare', 'Yimbaya / Tanéné'] },
  { code: '208', groupe: 'G2', points: ['Yimbaya / Tanéné', 'Gbessia Aéroport'] },
  { code: '209', groupe: 'G2', points: ['Gbessia Aéroport', 'Bonfi / Matam'] },
  { code: '210', groupe: 'G2', points: ['Bonfi / Matam', 'Madina Constantino'] },
  { code: '211', groupe: 'G2', points: ['Madina Constantino', 'Coleah / Moussodougou'] },

  { code: '301', groupe: 'G3', points: ['Sonfonia Gare', 'Foulamadina'] },
  { code: '302', groupe: 'G3', points: ['Foulamadina', 'Kobaya'] },
  { code: '303', groupe: 'G3', points: ['Kobaya', 'Lambanyi Centre'] },
  { code: '304', groupe: 'G3', points: ['Lambanyi Centre', 'Kaporo Rails'] },
  { code: '305', groupe: 'G3', points: ['Kaporo Rails', 'Kipé Plaza Diamond'] },
  { code: '306', groupe: 'G3', points: ['Kipé Plaza Diamond', 'Kipé Émetteur'] },
  { code: '307', groupe: 'G3', points: ['Kipé Émetteur', 'Taouyah Marché'] },
  { code: '308', groupe: 'G3', points: ['Taouyah Marché', 'Minière / Camp Boiro'] },
  { code: '309', groupe: 'G3', points: ['Minière / Camp Boiro', 'Donka / Camayenne'] },
  { code: '310', groupe: 'G3', points: ['Donka / Camayenne', 'Moustik / Landréah'] },

  { code: '401', groupe: 'G4', label: 'T1', points: ['Minière / Camp Boiro', 'Bellevue / Kenien', 'Dixinn Bora'] },
  { code: '402', groupe: 'G4', label: 'T2', points: ['Kipé Émetteur', 'Bambéto'] },
  { code: '403', groupe: 'G4', label: 'T3', points: ['Nongo / TAF Météo', 'Cosa'] },
  { code: '404', groupe: 'G4', label: 'T4', points: ['Lambanyi Centre', 'Enco 5'] },
  { code: '405', groupe: 'G4', label: 'T5', points: ['Wanindara', 'Kissosso'] },
  { code: '406', groupe: 'G4', label: 'T6', points: ['Kobaya', 'Sangoyah'] },
  { code: '407', groupe: 'G4', label: 'T7 · Route du Niger', points: ['Madina Constantino', 'Bonfi', 'Matam'] },
  { code: '408', groupe: 'G4', label: 'T8 · Corniche Sud', points: ['Dabompa', 'Tombolia', 'Coleah / Moussodougou'] },

  { code: '501', groupe: 'G5', points: ['Coleah / Moussodougou', 'Pont du 8 Novembre'] },
  { code: '502', groupe: 'G5', points: ['Bellevue / Kenien', 'Pont du 8 Novembre'] },
  { code: '503', groupe: 'G5', points: ['Pont du 8 Novembre', 'Tombo / Coronthie'] },
  { code: '504', groupe: 'G5', points: ['Tombo / Coronthie', 'Zone Portuaire'] },
  { code: '505', groupe: 'G5', points: ['Zone Portuaire', 'Boulbinet / Almamya'] },
]

// État de démonstration, en attendant le flux temps réel.
const DEMO_ETAT: Record<string, Etat> = {
  '104': 'dense', '105': 'modere', '106': 'dense', '107': 'dense', '108': 'modere', '109': 'modere',
  '103': 'modere', '205': 'modere', '206': 'modere', '208': 'modere', '209': 'dense', '210': 'dense', '211': 'modere',
  '307': 'modere', '308': 'modere', '402': 'dense', '403': 'modere', '407': 'dense', '501': 'dense', '502': 'modere', '503': 'modere',
}

const DEMO_SIGNALEMENTS: Record<string, { type: string; detail: string; temps: string }[]> = {
  '106': [{ type: 'Embouteillage', detail: 'Grand Échangeur Bambéto', temps: 'il y a 6 min' }],
  '104': [{ type: 'Travaux', detail: 'Voie de droite réduite après Cosa', temps: 'il y a 32 min' }],
  '210': [{ type: 'Accident', detail: 'Véhicule immobilisé à Constantino', temps: 'il y a 12 min' }],
  '407': [{ type: 'Événement', detail: 'Forte affluence au marché de Madina', temps: 'il y a 20 min' }],
  '501': [{ type: 'Embouteillage', detail: 'Accès au Pont du 8 Novembre', temps: 'il y a 4 min' }],
}

const FREQUENTS = new Set(['106', '107', '104', '210', '306', '402', '501'])

const SPEED_KMH: Record<Etat, number> = { fluide: 32, modere: 20, dense: 11 }

function km(a: LatLng, b: LatLng) {
  const R = 6371
  const dLat = ((b[0] - a[0]) * Math.PI) / 180
  const dLng = ((b[1] - a[1]) * Math.PI) / 180
  const h = Math.sin(dLat / 2) ** 2 + Math.cos((a[0] * Math.PI) / 180) * Math.cos((b[0] * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
  // ×1.25 : détour moyen de la voirie par rapport au vol d'oiseau
  return 2 * R * Math.asin(Math.sqrt(h)) * 1.25
}

function round1(n: number) {
  return Math.round(n * 10) / 10
}

export type Segment = { name: string; etat: Etat; duree: number; trace: LatLng[] }

export type Axe = {
  id: string
  code: string
  groupe: GroupeId
  name: string
  label?: string
  depart: string
  arrivee: string
  points: string[]
  type: string
  hub: number
  etat: Etat
  duree: number
  distance: number
  info: string
  path: LatLng[]
  segments: Segment[]
  signalements: { type: string; detail: string; temps: string }[]
  frequent?: boolean
}

function hubFor(code: string): number {
  const n = Number(code)
  if (n >= 501) return 1
  if (n >= 201 && n <= 211) return 2
  if ((n >= 101 && n <= 110) || (n >= 306 && n <= 310)) return 3
  return 4
}

const INFO: Record<Etat, string> = {
  fluide: 'Circulation fluide, aucun ralentissement notable.',
  modere: 'Circulation ralentie par moments, prévoyez quelques minutes de plus.',
  dense: 'Trafic chargé, privilégiez un itinéraire alternatif si possible.',
}

export const TRONCONS: Axe[] = DEFS.map((d) => {
  const g = getGroupe(d.groupe)
  const etat = DEMO_ETAT[d.code] ?? 'fluide'
  const path = d.points.map((p) => NOEUDS_GPS[p])
  const segments: Segment[] = path.slice(1).map((pt, i) => {
    const dist = km(path[i], pt)
    return {
      name: `${d.points[i]} → ${d.points[i + 1]}`,
      etat,
      trace: ROAD_TRACES[`${d.points[i]}|${d.points[i + 1]}`] ?? [path[i], pt],
      duree: Math.max(1, Math.round((dist / SPEED_KMH[etat]) * 60)),
    }
  })
  const distance = round1(path.slice(1).reduce((s, pt, i) => s + km(path[i], pt), 0))
  return {
    id: d.code,
    code: d.code,
    groupe: d.groupe,
    name: g.name,
    label: d.label,
    depart: d.points[0],
    arrivee: d.points.at(-1)!,
    points: d.points,
    type: g.type,
    hub: hubFor(d.code),
    etat,
    duree: segments.reduce((s, x) => s + x.duree, 0),
    distance,
    info: INFO[etat],
    path,
    segments,
    signalements: DEMO_SIGNALEMENTS[d.code] ?? [],
    frequent: FREQUENTS.has(d.code),
  }
})

export function getTroncon(code: string) {
  return TRONCONS.find((t) => t.code === code)
}

export function tronconsOf(groupe: GroupeId) {
  return TRONCONS.filter((t) => t.groupe === groupe)
}

export function noeudsOf(code: string) {
  return NOEUDS.filter((n) => n.troncons.includes(code))
}

const ETAT_RANK: Record<Etat, number> = { fluide: 0, modere: 1, dense: 2 }

export function worstEtat(list: { etat: Etat }[]): Etat {
  return list.reduce<Etat>((w, t) => (ETAT_RANK[t.etat] > ETAT_RANK[w] ? t.etat : w), 'fluide')
}

/** Assemble plusieurs tronçons consécutifs en un trajet continu. */
export function corridor(codes: string[], labels?: { depart: string; arrivee: string }) {
  const parts = codes.map((c) => getTroncon(c)!)
  const path: LatLng[] = [parts[0].path[0], ...parts.flatMap((p) => p.path.slice(1))]
  const segments = parts.flatMap((p) => p.segments)
  return {
    depart: labels?.depart ?? parts[0].depart,
    arrivee: labels?.arrivee ?? parts.at(-1)!.arrivee,
    path,
    segments,
    duree: segments.reduce((s, x) => s + x.duree, 0),
    distance: round1(parts.reduce((s, p) => s + p.distance, 0)),
    etat: worstEtat(parts),
  }
}

export const NETWORK_STATS = {
  troncons: TRONCONS.length,
  groupes: GROUPES.length,
  noeuds: 33,
  echangeurs: 3,
  rondsPoints: 4,
  carrefours: 19,
  gps: 4,
}
