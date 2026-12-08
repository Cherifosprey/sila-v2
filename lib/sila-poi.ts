import type { LatLng } from '@/lib/sila-data'
import { POI_ROWS, type PoiCategorie } from '@/lib/sila-poi-data'

export type { PoiCategorie }

export type Poi = {
  osmId: number
  categorie: PoiCategorie
  nom: string
  position: LatLng
  telephone: string
  adresse: string
  /** Tronçon SILA le plus proche et distance (m) à son tracé. */
  troncon: string
  distanceTronconM: number
  /** Distance (m) à la route carrossable la plus proche ; -1 si non vérifiée. */
  distanceRouteM: number
}

export const POI_CATEGORIE_LABEL: Record<PoiCategorie, string> = {
  school: 'Écoles',
  pharmacy: 'Pharmacies',
  restaurant: 'Restaurants',
  place_of_worship: 'Lieux de culte',
  hospital_clinic: 'Hôpitaux et cliniques',
  bank_money: 'Banques et transferts',
  fuel: 'Stations-service',
  hotel: 'Hôtels',
  commercial: 'Commerces et marchés',
  police: 'Police',
}

export const POIS: Poi[] = POI_ROWS.map(([osmId, categorie, nom, lat, lng, telephone, adresse, troncon, distanceTronconM, distanceRouteM]) => ({
  osmId,
  categorie,
  nom,
  position: [lat, lng],
  telephone,
  adresse,
  troncon,
  distanceTronconM,
  distanceRouteM,
}))

export function poisOfTroncon(code: string, rayonM = 300) {
  return POIS.filter((p) => p.troncon === code && p.distanceTronconM <= rayonM)
}

export function poisByCategorie(categorie: PoiCategorie) {
  return POIS.filter((p) => p.categorie === categorie)
}

/** Fiches à plus de 250 m de toute route carrossable : position à confirmer sur le terrain. */
export const POIS_A_VERIFIER = POIS.filter((p) => p.distanceRouteM > 250)
