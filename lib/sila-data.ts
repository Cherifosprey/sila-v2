export type Etat = 'fluide' | 'modere' | 'dense'
export type LatLng = [number, number]

export const ETAT_LABEL: Record<Etat, string> = {
  fluide: 'Fluide',
  modere: 'Modéré',
  dense: 'Dense',
}

export const PLACES: Record<string, LatLng> = {
  Kaloum: [9.5092, -13.7122],
  Dixinn: [9.548, -13.68],
  Madina: [9.556, -13.66],
  Hamdallaye: [9.567, -13.645],
  'Bambéto': [9.585, -13.629],
  Cosa: [9.6, -13.615],
  'Kipé': [9.595, -13.653],
  Nongo: [9.628, -13.64],
  Sonfonia: [9.665, -13.59],
  Kagbelen: [9.701, -13.534],
  Matoto: [9.59, -13.595],
  Ratoma: [9.61, -13.648],
}

export const CONAKRY_CENTER: LatLng = [9.6, -13.64]
export const USER_POSITION: LatLng = PLACES['Kipé']

import { TRONCONS, getTroncon } from '@/lib/sila-network'
import { OSM_HOTELS, OSM_PHARMACIES, OSM_STATIONS_TOTAL } from '@/lib/sila-osm'

export type { Axe, Segment } from '@/lib/sila-network'

export const AXES = TRONCONS

export function getAxe(id: string) {
  return getTroncon(id)
}

export const TRAFFIC_SUMMARY = (() => {
  const total = AXES.length
  const count = (e: Etat) => AXES.filter((a) => a.etat === e).length
  return {
    total,
    fluide: Math.round((count('fluide') / total) * 100),
    modere: Math.round((count('modere') / total) * 100),
    dense: Math.round((count('dense') / total) * 100),
  }
})()

export type Station = {
  id: string
  name: string
  enseigne: string
  adresse: string
  quartier: string
  distance: number
  horaires: string
  position: LatLng
  services: string[]
  carburants: string[]
  surTrajet: boolean
  telephone: string
  disponibilite: { essence: boolean; gasoil: boolean; majLe: string }
}

function demoDisponibilite(id: string): Station['disponibilite'] {
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const minutes = 7 * 60 + (h % (11 * 60))
  return {
    essence: h % 5 !== 0,
    gasoil: h % 7 !== 0,
    majLe: `${String(Math.floor(minutes / 60)).padStart(2, '0')} h ${String(minutes % 60).padStart(2, '0')}`,
  }
}

export function distanceKm(a: LatLng, b: LatLng) {
  const rad = Math.PI / 180
  const dLat = (b[0] - a[0]) * rad
  const dLng = (b[1] - a[1]) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

const roundKm = (n: number) => Math.round(n * 10) / 10

function distanceToSegmentKm(p: LatLng, a: LatLng, b: LatLng) {
  const dx = b[1] - a[1]
  const dy = b[0] - a[0]
  const t = Math.max(0, Math.min(1, ((p[1] - a[1]) * dx + (p[0] - a[0]) * dy) / (dx * dx + dy * dy || 1)))
  return distanceKm(p, [a[0] + t * dy, a[1] + t * dx])
}

export const STATIONS: Station[] = OSM_STATIONS_TOTAL.map((s) => ({
  ...s,
  enseigne: 'TotalEnergies',
  distance: roundKm(distanceKm(USER_POSITION, s.position)),
  horaires: s.horaires || 'Horaires à confirmer',
  telephone: s.telephone || 'Non communiqué',
  services: s.carburants,
  surTrajet: distanceToSegmentKm(s.position, PLACES['Kipé'], PLACES.Kaloum) < 0.8,
  disponibilite: demoDisponibilite(s.id),
})).sort((x, y) => x.distance - y.distance)

export type Hotel = {
  id: string
  name: string
  quartier: string
  distance: number
  categories: string[]
  image: string
  gallery: string[]
  equipements: string[]
  description: string
  position: LatLng
}

export const HOTEL_CATEGORIES = [
  'Hôtels de luxe',
  'Hôtels économiques',
  'Avec piscine',
  'Avec restaurant',
    'Résidences et appartements',
]

const HOTEL_IMAGES = ['/images/hotel-pool.webp', '/images/hotel-business.webp', '/images/hotel-room.webp']

function hotelCategories(type: string, etoiles: number) {
  const cats: string[] = []
  if (etoiles >= 4) cats.push('Hôtels de luxe')
  if (type === 'apartment') cats.push('Résidences et appartements')
  else if (type !== 'hotel' || (etoiles > 0 && etoiles <= 2)) cats.push('Hôtels économiques')
  return cats
}

export const HOTELS: Hotel[] = OSM_HOTELS.map((h, i) => {
  const image = HOTEL_IMAGES[i % HOTEL_IMAGES.length]
  return {
    id: h.id,
    name: h.name,
    quartier: h.quartier,
    distance: roundKm(distanceKm(USER_POSITION, h.position)),
    categories: hotelCategories(h.type, h.etoiles),
    image,
    gallery: [image, ...HOTEL_IMAGES.filter((x) => x !== image)],
    equipements: [],
    description: `${h.etoiles ? `Établissement ${h.etoiles} étoile${h.etoiles > 1 ? 's' : ''}` : 'Établissement'} situé à ${h.adresse}. Photos d’illustration, équipements et tarifs à confirmer auprès de l’établissement.`,
    position: h.position,
  }
}).sort((x, y) => x.distance - y.distance)

export function getHotel(id: string) {
  return HOTELS.find((h) => h.id === id)
}

export type Pharmacie = {
  id: string
  name: string
  adresse: string
  quartier: string
  distance: number
  horaires: string
  statut: 'non-verifie'
  position: LatLng
}

export const PHARMACIES: Pharmacie[] = OSM_PHARMACIES.map((p) => ({
  id: p.id,
  name: p.name,
  adresse: p.adresse,
  quartier: p.quartier,
  distance: roundKm(distanceKm(USER_POSITION, p.position)),
  horaires: p.horaires || 'Horaires à confirmer',
  statut: 'non-verifie' as const,
  position: p.position,
})).sort((x, y) => x.distance - y.distance)

export type Lieu = {
  id: string
  name: string
  categorie: string
  image: string
  description: string
  adresse: string
  infos: string
  position: LatLng
}

export const LIEUX: Lieu[] = [
  {
    id: 'iles-de-los',
    name: 'Îles de Loos',
    categorie: 'Plages',
    image: '/images/tourisme-plage.webp',
    description: 'Archipel au large de Conakry, plages de sable doré et eaux turquoise, accessible en bateau.',
    adresse: 'Départ depuis le port de Kaloum',
    infos: 'Traversée en bateau. Informations pratiques à vérifier auprès des opérateurs.',
    position: [9.495, -13.79],
  },
  {
    id: 'grande-mosquee',
    name: 'Grande Mosquée',
    categorie: 'Monuments',
    image: '/images/tourisme-culture.webp',
    description: 'L’un des plus grands édifices religieux d’Afrique de l’Ouest, au cœur de Dixinn.',
    adresse: 'Dixinn, Conakry',
    infos: 'Tenue correcte exigée. Horaires de visite à vérifier.',
    position: [9.548, -13.672],
  },
  {
    id: 'voile-mariee',
    name: 'Chutes de la région de Kindia',
    categorie: 'Espaces naturels',
    image: '/images/tourisme-nature.webp',
    description: 'Cascades et forêts luxuriantes à quelques heures de route de Conakry.',
    adresse: 'Préfecture de Kindia',
    infos: 'Itinéraire routier recommandé de jour.',
    position: [10.05, -12.86],
  },
]

export const TOURISME_CATEGORIES = ['Plages', 'Sites touristiques', 'Monuments', 'Espaces naturels', 'Restaurants', 'Lieux culturels', 'Activités et loisirs']

export function getLieu(id: string) {
  return LIEUX.find((l) => l.id === id)
}

export type PlanId = 'standard' | 'ultime'

export const VALEUR_MINUTE_GNF = 1_000

export const PLANS: {
  id: PlanId
  name: string
  price: string
  tagline: string
  features: string[]
}[] = [
  {
    id: 'standard',
    name: 'Sila Standard',
    price: 'Gratuit',
    tagline: 'L’essentiel pour circuler sereinement',
    features: ['Traffic en temps réel', 'Liste des axes et leur état', 'Services à proximité', 'Gestion de vos véhicules'],
  },
  {
    id: 'ultime',
    name: 'Sila Ultime',
    price: '50 000 GNF',
    tagline: 'Pour les conducteurs réguliers',
    features: [
      'Tout Sila Standard',
      'Fonction « Je bouge »',
      'Itinéraires alternatifs',
      'Statistiques et analyses carburant en GNF',
      'Temps et argent économisés grâce aux itinéraires',
      'Alertes sur vos axes fréquents',
    ],
  },
]

export type BusinessOfferId = 'pro' | 'data'

export const PRO_OFFERS: {
  id: BusinessOfferId
  name: string
  price: string
  perMonth: boolean
  detail: string
  features: string[]
}[] = [
  {
    id: 'pro',
    name: 'Flotte Pro',
    price: '1 000 000 GNF',
    perMonth: true,
    detail: 'Pour les transporteurs : recevez des demandes de transport',
    features: [
      'Profil transporteur visible par les clients Sila',
      'Réception des demandes de transport',
      'Proposition de tarifs et messagerie client',
      'Tableau de bord et suivi des livraisons',
    ],
  },
  {
    id: 'data',
    name: 'Sila Data',
    price: 'Sur demande',
    perMonth: false,
    detail: 'Données de mobilité pour les études et les décideurs',
    features: ['Historique du trafic par axe', 'Rapports personnalisés', 'Accès aux données agrégées', 'Accompagnement par notre équipe'],
  },
]

export const SILA_CONTACT_EMAIL = 'corporationsila@gmail.com'

export type Vehicule = {
  id: string
  categorie: string
  marque: string
  modele: string
  annee: number
  couleur?: string
  immatriculation?: string
  usage: string
  image?: string
}

export const DEMO_VEHICULES: Vehicule[] = [
  { id: 'v1', categorie: 'Automobile', marque: 'Toyota', modele: 'Corolla', annee: 2018, couleur: 'Blanc', immatriculation: 'RC-XXXX-A', usage: 'Personnelle', image: '/images/vehicule-corolla.webp' },
  { id: 'v2', categorie: 'Moto', marque: 'Yamaha', modele: 'Crypton', annee: 2021, couleur: 'Noir', usage: 'Personnelle' },
]

export const MARQUES: Record<string, string[]> = {
  Toyota: ['Corolla', 'Yaris', 'Camry', 'RAV4', 'Hilux', 'Land Cruiser'],
  'Mercedes-Benz': ['Classe A', 'Classe C', 'Classe E', 'GLC', 'GLE', 'G63'],
  BMW: ['Série 1', 'Série 3', 'Série 5', 'X3', 'X5'],
  Hyundai: ['i10', 'Tucson', 'Santa Fe', 'Elantra'],
  Kia: ['Picanto', 'Sportage', 'Sorento'],
  Nissan: ['Patrol', 'X-Trail', 'Navara'],
  Renault: ['Logan', 'Duster', 'Clio'],
  Peugeot: ['208', '308', '3008', '508'],
  Honda: ['Civic', 'CR-V', 'Accord'],
  Yamaha: ['Crypton', 'YBR 125', 'NMAX'],
}

export const PAYS = [
  { id: 'gn', name: 'Guinée', indicatif: '+224', devise: 'GNF', villes: ['Conakry'], disponible: true },
  { id: 'cd', name: 'République démocratique du Congo', indicatif: '+243', devise: 'CDF', villes: ['Kinshasa'], disponible: false },
  { id: 'ci', name: 'Côte d’Ivoire', indicatif: '+225', devise: 'XOF', villes: ['Abidjan'], disponible: false },
  { id: 'sn', name: 'Sénégal', indicatif: '+221', devise: 'XOF', villes: ['Dakar'], disponible: false },
]

export type Notif = {
  id: string
  categorie: 'Traffic' | 'Axes' | 'Compte' | 'Abonnement' | 'Flottes' | 'Services' | 'Promotion'
  titre: string
  message: string
  temps: string
  lu: boolean
}

export const NOTIFICATIONS: Notif[] = [
  { id: 'n1', categorie: 'Traffic', titre: 'Trafic dense à Bambéto', message: 'Votre trajet Kagbelen → Kaloum est rallongé d’environ 8 minutes.', temps: 'il y a 5 min', lu: false },
  { id: 'n2', categorie: 'Axes', titre: 'Autoroute Fidel Castro fluide', message: 'L’axe Sonfonia – Kaloum est dégagé, bon moment pour partir.', temps: 'il y a 18 min', lu: false },
  { id: 'n3', categorie: 'Abonnement', titre: 'Votre abonnement Ultime est actif', message: 'Valide jusqu’au 12 mars 2027.', temps: 'Hier', lu: true },
  { id: 'n4', categorie: 'Services', titre: 'Stations TotalEnergies', message: 'Découvrez les stations TotalEnergies autour de Kipé.', temps: 'Il y a 2 jours', lu: true },
  { id: 'n5', categorie: 'Compte', titre: 'Nouvel appareil connecté', message: 'Connexion depuis un iPhone à Conakry.', temps: 'Il y a 3 jours', lu: true },
]

export const STATS_WEEK = [
  { jour: 'Lun', km: 24, minutes: 58, gainMin: 6 },
  { jour: 'Mar', km: 31, minutes: 72, gainMin: 9 },
  { jour: 'Mer', km: 18, minutes: 41, gainMin: 4 },
  { jour: 'Jeu', km: 27, minutes: 66, gainMin: 7 },
  { jour: 'Ven', km: 35, minutes: 89, gainMin: 14 },
  { jour: 'Sam', km: 12, minutes: 25, gainMin: 2 },
  { jour: 'Dim', km: 8, minutes: 17, gainMin: 1 },
]

export const STATS_YEAR = [
  { mois: 'Jan', km: 520 },
  { mois: 'Fév', km: 480 },
  { mois: 'Mar', km: 610 },
  { mois: 'Avr', km: 560 },
  { mois: 'Mai', km: 640 },
  { mois: 'Juin', km: 590 },
  { mois: 'Juil', km: 470 },
  { mois: 'Août', km: 430 },
  { mois: 'Sep', km: 620 },
  { mois: 'Oct', km: 680 },
  { mois: 'Nov', km: 655 },
]

export const TRAJETS = [
  { id: 't1', de: 'Kipé', a: 'Kaloum', date: 'Aujourd’hui · 07:42', duree: 34, distance: 11.2, etat: 'modere' as Etat },
  { id: 't2', de: 'Kaloum', a: 'Kipé', date: 'Hier · 18:15', duree: 48, distance: 11.4, etat: 'dense' as Etat },
  { id: 't3', de: 'Kipé', a: 'Sonfonia', date: 'Hier · 12:03', duree: 22, distance: 9.1, etat: 'fluide' as Etat },
]

export function distanceToPathKm(p: LatLng, path: LatLng[]) {
  if (path.length === 1) return distanceKm(p, path[0])
  let best = Infinity
  for (let i = 0; i < path.length - 1; i++) {
    const [a, b] = [path[i], path[i + 1]]
    for (let t = 0; t <= 1; t += 0.05) best = Math.min(best, distanceKm(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]))
  }
  return best
}

export function nearestStationToPath(path: LatLng[]) {
  let best: { station: Station; d: number } | null = null
  for (const station of STATIONS) {
    const d = distanceToPathKm(station.position, path)
    if (!best || d < best.d) best = { station, d }
  }
  return best
}
