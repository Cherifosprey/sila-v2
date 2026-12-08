import type { Etat, LatLng } from '@/lib/sila-data'
import { ROAD_STATS, ROAD_TRACES } from '@/lib/sila-roads'
import { coefficient, etatDeCoefficient } from '@/lib/sila-trafic-horaire'

/*
 * Réseau SILA Conakry — fiche tech n°2026-09 et atlas des axes (OSM 09-10-2026).
 * Coordonnées recalées le 07/12/2026 sur le réseau routier OpenStreetMap (point routier le plus proche, ou axe principal
 * à moins de 450 m pour les carrefours initialement hors voirie). Ce ne sont pas des relevés GPS terrain : voir docs/CARTE-COORDINATION.md.
 */

export const NOEUDS_GPS: Record<string, LatLng> = {
  // G1 — Axe Le Prince
  'Sonfonia T8': [9.666845, -13.583003],
  Wanindara: [9.647936, -13.589933],
  'Enco 5': [9.631979, -13.598011],
  Cosa: [9.612053, -13.606715],
  'Koloma Bâtiment': [9.603087, -13.614964],
  Soloprimo: [9.593971, -13.622076],
  'Bambéto': [9.585164, -13.629082],
  Gnariwada: [9.575928, -13.636903],
  'Hamdallaye Pharmacie': [9.566661, -13.645409],
  'Hamdallaye 24': [9.557943, -13.654097],
  'Bellevue / Kenien': [9.541113, -13.671777],
  // G2 — Autoroute Fidel Castro
  'KM 36': [9.722195, -13.503075],
  'Kagbelen Z.I.': [9.704037, -13.522647],
  'Lansanayah Barrage': [9.660079, -13.548741],
  Dabompa: [9.637134, -13.56093],
  'Enta Marché': [9.623142, -13.571198],
  'Matoto Centre': [9.608064, -13.586647],
  'Simbaya Gare': [9.600642, -13.594524],
  'Yimbaya / Tanéné': [9.587422, -13.604883],
  'Gbessia Aéroport': [9.574715, -13.61884],
  'Bonfi / Matam': [9.557881, -13.64994],
  'Madina Constantino': [9.549986, -13.663988],
  'Coleah / Moussodougou': [9.533006, -13.679125],
  // G3 — Corniche Nord & Émetteur
  'Sonfonia Gare': [9.67238, -13.591476],
  Foulamadina: [9.666541, -13.607432],
  Kobaya: [9.64942, -13.615956],
  'Lambanyi Centre': [9.63313, -13.628707],
  'Kaporo Rails': [9.619592, -13.643518],
  'Kipé Plaza Diamond': [9.605152, -13.651908],
  'Kipé Émetteur': [9.594426, -13.655348],
  'Taouyah Marché': [9.578782, -13.661864],
  'Minière / Camp Boiro': [9.565566, -13.665422],
  'Donka / Camayenne': [9.545985, -13.679614],
  'Moustik / Landréah': [9.537102, -13.68788],
  // G4 — Transversales
  'Dixinn Bora': [9.553338, -13.673847],
  'Nongo / TAF Météo': [9.625192, -13.635224],
  Kissosso: [9.652056, -13.567025],
  Sangoyah: [9.668996, -13.565993],
  Tombolia: [9.598141, -13.62021],
  // Route du Niger (OSM way 374726147)
  Bonfi: [9.554885, -13.646486],
  Matam: [9.560796, -13.640291],
  // G5 — Kaloum
  'Pont du 8 Novembre': [9.523774, -13.689699],
  'Tombo / Coronthie': [9.515962, -13.701007],
  'Zone Portuaire': [9.511005, -13.711025],
  'Boulbinet / Almamya': [9.506953, -13.71672],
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

const DEMO_SIGNALEMENTS: Record<string, { type: string; detail: string; temps: string }[]> = {
  '106': [{ type: 'Embouteillage', detail: 'Grand Échangeur Bambéto', temps: 'il y a 6 min' }],
  '104': [{ type: 'Travaux', detail: 'Voie de droite réduite après Cosa', temps: 'il y a 32 min' }],
  '210': [{ type: 'Accident', detail: 'Véhicule immobilisé à Constantino', temps: 'il y a 12 min' }],
  '407': [{ type: 'Événement', detail: 'Forte affluence au marché de Madina', temps: 'il y a 20 min' }],
  '501': [{ type: 'Embouteillage', detail: 'Accès au Pont du 8 Novembre', temps: 'il y a 4 min' }],
}

const FREQUENTS = new Set(['106', '107', '104', '210', '306', '402', '501'])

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

export type Segment = { name: string; etat: Etat; duree: number; distance: number; trace: LatLng[] }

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
  const path = d.points.map((p) => NOEUDS_GPS[p])
  // L'état et les durées suivent le profil horaire du tronçon (jour × heure, Guinée UTC+0) au moment de la lecture.
  const segments: Segment[] = path.slice(1).map((pt, i) => {
    const cle = `${d.points[i]}|${d.points[i + 1]}`
    const [distance, libre] = ROAD_STATS[cle] ?? [round1(km(path[i], pt)), Math.round((km(path[i], pt) / 30) * 60)]
    return {
      name: `${d.points[i]} → ${d.points[i + 1]}`,
      trace: ROAD_TRACES[cle] ?? [path[i], pt],
      distance,
      get etat() {
        return etatDeCoefficient(coefficient(d.code))
      },
      get duree() {
        return Math.max(1, Math.round(libre * coefficient(d.code)))
      },
    }
  })
  const distance = round1(segments.reduce((s, x) => s + x.distance, 0))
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
    get etat() {
      return etatDeCoefficient(coefficient(d.code))
    },
    get duree() {
      return segments.reduce((s, x) => s + x.duree, 0)
    },
    distance,
    get info() {
      return INFO[etatDeCoefficient(coefficient(d.code))]
    },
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
  noeuds: Object.keys(NOEUDS_GPS).length,
  echangeurs: 3,
  rondsPoints: 4,
  carrefours: 19,
  gps: 4,
}
