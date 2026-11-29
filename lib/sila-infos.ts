// SILA INFOS : fil d'informations communautaires anonymes.
// Ce fichier ne contient que des types et des règles pures, partagés par le client et le serveur.
// Aucune information sur l'auteur n'existe dans les types publics.

export const MAX_CARACTERES = 180
export const MIN_CARACTERES = 8
export const AUTEUR_PUBLIC = 'Communauté SILA'

export const CATEGORIES = [
  { id: 'circulation', label: 'Circulation', court: 'Circulation', dureeDefaut: '1h', dureeMax: '6h' },
  { id: 'route-bloquee', label: 'Route bloquée', court: 'Bloquée', dureeDefaut: '3h', dureeMax: '24h' },
  { id: 'accident', label: 'Accident', court: 'Accident', dureeDefaut: '1h', dureeMax: '6h' },
  { id: 'travaux', label: 'Travaux', court: 'Travaux', dureeDefaut: '24h', dureeMax: '7j' },
  { id: 'evenement', label: 'Événement', court: 'Événement', dureeDefaut: '24h', dureeMax: '7j' },
  { id: 'alerte', label: 'Alerte', court: 'Alerte', dureeDefaut: '6h', dureeMax: '24h' },
  { id: 'local', label: 'Info locale', court: 'Local', dureeDefaut: '24h', dureeMax: '7j' },
] as const

export type CategorieId = (typeof CATEGORIES)[number]['id']

export const DUREES = [
  { id: '1h', label: '1 h', minutes: 60 },
  { id: '3h', label: '3 h', minutes: 180 },
  { id: '6h', label: '6 h', minutes: 360 },
  { id: '24h', label: '24 h', minutes: 1440 },
  { id: '3j', label: '3 jours', minutes: 4320 },
  { id: '7j', label: '7 jours', minutes: 10080 },
] as const

export type DureeId = (typeof DUREES)[number]['id']

export const categorie = (id: string) => CATEGORIES.find((c) => c.id === id)
export const duree = (id: string) => DUREES.find((d) => d.id === id)

export function dureesAutorisees(cat: CategorieId) {
  const max = duree(categorie(cat)!.dureeMax)!.minutes
  return DUREES.filter((d) => d.minutes <= max)
}

// Une information est masquée automatiquement à partir de ce nombre de signalements distincts.
export const SEUIL_MASQUAGE = 3
// Une information est « confirmée » à partir de ce nombre de confirmations distinctes.
export const SEUIL_CONFIRMEE = 3
// Chaque confirmation prolonge la validité de 15 minutes, jusqu'au double de la durée choisie.
export const PROLONGATION_MINUTES = 15
export const PUBLICATIONS_PAR_HEURE = 5

export type InfoPublique = {
  id: string
  categorie: CategorieId
  texte: string
  lieu: string
  creeLe: string
  expireLe: string
  confirmations: number
  confirmeParMoi: boolean
  signaleParMoi: boolean
  estMienne: boolean
}

export type NouvelleInfo = {
  categorie: CategorieId
  texte: string
  lieu: string
  duree: DureeId
}

const SANS_ACCENT = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const MOTS_INTERDITS = [
  'connard', 'connasse', 'salope', 'putain', 'merde', 'encule', 'nique', 'pute', 'batard', 'ordure',
  'imbecile', 'idiot', 'debile', 'sale noir', 'sale blanc', 'tuer', 'creve',
]
const PLATEFORMES = ['whatsapp', 'telegram', 'facebook', 'instagram', 'tiktok', 'snapchat', 'youtube', 'appelez', 'contactez', 'mon numero', 'mon tel']

export const normaliserTexte = (texte: string) => texte.replace(/\s+/g, ' ').trim()

export function empreinte(texte: string, lieu: string) {
  return `${SANS_ACCENT(texte).replace(/[^a-z0-9]/g, '')}|${SANS_ACCENT(lieu)}`
}

export type Verdict = { ok: true; texte: string } | { ok: false; raison: string }

// Filtrage automatique : une publication conforme est visible immédiatement, sans validation manuelle.
export function filtrerPublication(brut: string): Verdict {
  const texte = normaliserTexte(brut)
  if (texte.length < MIN_CARACTERES) return { ok: false, raison: 'Décrivez la situation en quelques mots de plus.' }
  if (texte.length > MAX_CARACTERES) return { ok: false, raison: `Le texte est limité à ${MAX_CARACTERES} caractères.` }
  if (texte.split(' ').length < 2) return { ok: false, raison: 'Écrivez une phrase courte et claire.' }

  const sansAccent = SANS_ACCENT(texte)
  const chiffres = sansAccent.replace(/[\s.\-()]/g, '')
  if (/\d{7,}/.test(chiffres) || /\+\d/.test(chiffres)) {
    return { ok: false, raison: 'Les numéros de téléphone ne sont pas acceptés. Les publications sont anonymes.' }
  }
  if (/https?:\/\/|www\.|[^\s@]+@[^\s@]+|@\w+|\.(com|net|org|gn|fr)\b/.test(sansAccent)) {
    return { ok: false, raison: 'Les liens, adresses e-mail et identifiants ne sont pas acceptés.' }
  }
  if (PLATEFORMES.some((p) => sansAccent.includes(p))) {
    return { ok: false, raison: 'Ne partagez pas de contact personnel : SILA INFOS est un fil anonyme.' }
  }
  if (MOTS_INTERDITS.some((m) => new RegExp(`\\b${m}`).test(sansAccent))) {
    return { ok: false, raison: 'Ce message contient des termes non autorisés. Reformulez de façon factuelle.' }
  }
  if (/(.)\1{4,}/.test(sansAccent)) return { ok: false, raison: 'Le message semble contenir des répétitions inutiles.' }
  const lettres = texte.replace(/[^\p{L}]/gu, '')
  const majuscules = texte.replace(/[^\p{Lu}]/gu, '')
  if (lettres.length >= 20 && majuscules.length / lettres.length > 0.7) {
    return { ok: false, raison: 'Évitez les messages entièrement en majuscules.' }
  }
  return { ok: true, texte }
}

export function tempsRelatif(iso: string, maintenant = Date.now()) {
  const minutes = Math.max(0, Math.round((maintenant - new Date(iso).getTime()) / 60000))
  if (minutes < 1) return 'à l’instant'
  if (minutes < 60) return `il y a ${minutes} min`
  const heures = Math.floor(minutes / 60)
  if (heures < 24) return `il y a ${heures} h`
  return `il y a ${Math.floor(heures / 24)} j`
}

export function validiteRestante(iso: string, maintenant = Date.now()) {
  const minutes = Math.max(0, Math.round((new Date(iso).getTime() - maintenant) / 60000))
  if (minutes < 1) return 'Expire à l’instant'
  if (minutes < 60) return `Valide encore ${minutes} min`
  const heures = Math.floor(minutes / 60)
  if (heures < 24) return `Valide encore ${heures} h`
  return `Valide encore ${Math.floor(heures / 24)} j`
}
