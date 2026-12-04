export type Etablissement = {
  id: string
  nom: string
  categorie: string
  description: string | null
  adresse: string | null
  quartier: string | null
  commune: string | null
  lat: number
  lng: number
  telephone: string | null
  whatsapp: string | null
  siteWeb: string | null
  horaires: string | null
  services: string[]
  photoUrl: string | null
  photoCredit: string | null
  source: string
  sourceUrl: string | null
  verifieLe: string | null
  statut: 'reference' | 'partenaire'
}

export const CATEGORIES_ETABLISSEMENTS = [
  'Hôtels',
  'Restaurants',
  'Stations-service',
  'Pharmacies',
  'Garages',
  'Pièces détachées',
  'Sites touristiques',
  'Entreprises de transport',
] as const

export type CategorieEtablissement = (typeof CATEGORIES_ETABLISSEMENTS)[number]

export const CATEGORIE_DESCRIPTION: Record<CategorieEtablissement, string> = {
  'Hôtels': 'Séjours et réceptions à Conakry',
  Restaurants: 'Manger à Conakry et dans le Grand Conakry',
  'Stations-service': 'Carburant et services sur votre route',
  Pharmacies: 'Pharmacies de proximité',
  Garages: 'Réparation et entretien automobile',
  'Pièces détachées': 'Vente de pièces automobiles',
  'Sites touristiques': 'Plages, culture et nature',
  'Entreprises de transport': 'Transport et logistique en Guinée',
}

export function lienTelephone(tel: string) {
  return `tel:${tel.replace(/[^\d+]/g, '')}`
}

export function lienWhatsApp(tel: string) {
  return `https://wa.me/${tel.replace(/[^\d]/g, '')}`
}
