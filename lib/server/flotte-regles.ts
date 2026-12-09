import 'server-only'
import { CATEGORIES_MARCHANDISE, ZONES_FLOTTE, type ActionClient, type ActionPro, type StatutDemande } from '@/lib/flotte-types'

export class ErreurFlotte extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message)
  }
}

const OUVERTS: StatutDemande[] = ['en-attente', 'recue', 'en-traitement', 'offre-proposee']

/** Statut cible d'une action pro, ou erreur si la transition est interdite. */
export function statutApresActionPro(statut: StatutDemande, a: ActionPro, estRetenu: boolean): StatutDemande | 'refus-individuel' {
  switch (a.action) {
    case 'recue':
      if (statut !== 'en-attente') return statut
      return 'recue'
    case 'traitement':
      if (!['en-attente', 'recue'].includes(statut)) throw new ErreurFlotte('Cette demande est déjà au-delà de ce stade.')
      return 'en-traitement'
    case 'offre':
      if (!OUVERTS.includes(statut)) throw new ErreurFlotte('Impossible de proposer un tarif à ce stade.')
      if (!Number.isInteger(a.tarifGnf) || a.tarifGnf < 1_000 || a.tarifGnf > 10_000_000_000)
        throw new ErreurFlotte('Tarif invalide (en GNF, nombre entier).')
      return 'offre-proposee'
    case 'accepter':
      if (!OUVERTS.includes(statut)) throw new ErreurFlotte('Cette demande ne peut plus être acceptée.')
      return 'acceptee'
    case 'refuser':
      if (!OUVERTS.includes(statut) && !(statut === 'acceptee' && estRetenu))
        throw new ErreurFlotte('Cette demande ne peut plus être refusée.')
      return estRetenu ? 'refusee' : 'refus-individuel'
    case 'terminer':
      if (statut !== 'acceptee' || !estRetenu) throw new ErreurFlotte('Seule une demande acceptée peut être terminée.')
      return 'terminee'
    default:
      throw new ErreurFlotte('Action inconnue.')
  }
}

export function statutApresActionClient(statut: StatutDemande, a: ActionClient): StatutDemande {
  if (statut !== 'offre-proposee') throw new ErreurFlotte('Aucune offre en attente de réponse.')
  if (a.action === 'accepter-offre') return 'acceptee'
  if (a.action === 'refuser-offre') return 'refusee'
  throw new ErreurFlotte('Action inconnue.')
}

export function messageClient(statut: StatutDemande, tarif?: number | null) {
  switch (statut) {
    case 'recue':
      return 'Un transporteur a reçu votre demande.'
    case 'en-traitement':
      return 'Votre demande est en cours de traitement.'
    case 'offre-proposee':
      return `Un tarif vous a été proposé${tarif ? ` : ${new Intl.NumberFormat('fr-FR').format(tarif)} GNF` : ''}.`
    case 'acceptee':
      return 'Votre demande a été acceptée.'
    case 'refusee':
      return 'Votre demande a été refusée.'
    case 'terminee':
      return 'Le transport est terminé.'
    default:
      return 'Mise à jour de votre demande.'
  }
}

const txt = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export type NouvelleDemande = {
  nom: string
  telephone: string
  description: string
  categorieMarchandise: string
  typeVehicule: string
  quantite: string
  poidsKg: number | null
  depart: string
  destination: string
  zone: string
  dateSouhaitee: string
  infos: string
  entrepriseCible: string | null
}

export function validerDemande(body: Record<string, unknown>, categories: string[]): NouvelleDemande {
  const d: NouvelleDemande = {
    nom: txt(body.nom, 120),
    telephone: txt(body.telephone, 30),
    description: txt(body.description, 1000),
    categorieMarchandise: txt(body.categorieMarchandise, 60),
    typeVehicule: txt(body.typeVehicule, 60),
    quantite: txt(body.quantite, 80),
    poidsKg: body.poidsKg === '' || body.poidsKg == null ? null : Number(body.poidsKg),
    depart: txt(body.depart, 120),
    destination: txt(body.destination, 120),
    zone: txt(body.zone, 60),
    dateSouhaitee: txt(body.dateSouhaitee, 10),
    infos: [txt(body.dimensions, 100) ? 'Dimensions : ' + txt(body.dimensions, 100) : '', txt(body.infos, 880)].filter(Boolean).join(' · '),
    entrepriseCible: txt(body.entrepriseId, 64) || null,
  }
  if (d.entrepriseCible && !/^[0-9a-f-]{8,64}$/i.test(d.entrepriseCible)) throw new ErreurFlotte('Entreprise invalide.')
  if (d.nom.length < 2) throw new ErreurFlotte('Indiquez votre nom et prénom.')
  if (d.telephone.replace(/\D/g, '').length < 8) throw new ErreurFlotte('Numéro de téléphone invalide.')
  if (d.description.length < 3) throw new ErreurFlotte('Décrivez la marchandise.')
  if (!CATEGORIES_MARCHANDISE.includes(d.categorieMarchandise)) throw new ErreurFlotte('Catégorie de marchandise invalide.')
  if (!categories.includes(d.typeVehicule)) throw new ErreurFlotte('Type de véhicule invalide.')
  if (!d.quantite) throw new ErreurFlotte('Indiquez la quantité ou le nombre de colis.')
  if (d.poidsKg !== null && (!Number.isFinite(d.poidsKg) || d.poidsKg < 0 || d.poidsKg > 1_000_000))
    throw new ErreurFlotte('Poids invalide.')
  if (d.poidsKg !== null) d.poidsKg = Math.round(d.poidsKg)
  if (d.depart.length < 2 || d.destination.length < 2) throw new ErreurFlotte('Indiquez le départ et la destination.')
  if (!ZONES_FLOTTE.includes(d.zone)) throw new ErreurFlotte('Zone invalide.')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.dateSouhaitee) || Number.isNaN(Date.parse(d.dateSouhaitee)))
    throw new ErreurFlotte('Date souhaitée invalide.')
  const aujourdhui = new Date().toISOString().slice(0, 10)
  if (d.dateSouhaitee < aujourdhui) throw new ErreurFlotte('La date souhaitée est déjà passée.')
  return d
}

export type EntrepriseSaisie = {
  nom: string
  nomCommercial: string
  telephone: string
  email: string
  ville: string
  description: string
  zones: string[]
  marchandises: string[]
  categories: string[]
  secteur: string
  adresse: string
  pays: string
  lat: number | null
  lng: number | null
  whatsapp: string
  siteWeb: string
  responsableNom: string
  responsableFonction: string
  responsableEmail: string
  rccm: string
  nif: string
  formeJuridique: string
  capacite: string
  nombreVehicules: number | null
  disponibilites: string
}

const liste = (v: unknown, autorises: string[]) =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && autorises.includes(x)))] : []

const coordonnee = (v: unknown, min: number, max: number, champ: string) => {
  if (v === '' || v == null) return null
  const n = Number(v)
  if (!Number.isFinite(n) || n < min || n > max) throw new ErreurFlotte(`${champ} invalide.`)
  return n
}

export function validerEntreprise(body: Record<string, unknown>, categories: string[]): EntrepriseSaisie {
  const e: EntrepriseSaisie = {
    nom: txt(body.nom, 120),
    nomCommercial: txt(body.nomCommercial, 120),
    telephone: txt(body.telephone, 30),
    email: txt(body.email, 120),
    ville: txt(body.ville, 80),
    description: txt(body.description, 600),
    zones: liste(body.zones, ZONES_FLOTTE),
    marchandises: liste(body.marchandises, CATEGORIES_MARCHANDISE),
    categories: liste(body.categories, categories),
    secteur: txt(body.secteur, 80),
    adresse: txt(body.adresse, 200),
    pays: txt(body.pays, 80) || 'Guinée',
    lat: coordonnee(body.lat, -90, 90, 'Latitude'),
    lng: coordonnee(body.lng, -180, 180, 'Longitude'),
    whatsapp: txt(body.whatsapp, 30),
    siteWeb: txt(body.siteWeb, 200),
    responsableNom: txt(body.responsableNom, 120),
    responsableFonction: txt(body.responsableFonction, 80),
    responsableEmail: txt(body.responsableEmail, 120),
    rccm: txt(body.rccm, 60),
    nif: txt(body.nif, 60),
    formeJuridique: txt(body.formeJuridique, 80),
    capacite: txt(body.capacite, 120),
    nombreVehicules: entier(body.nombreVehicules, 0, 10_000, 'Nombre de véhicules'),
    disponibilites: txt(body.disponibilites, 300),
  }
  if (e.nom.length < 2) throw new ErreurFlotte('Raison sociale requise.')
  if (e.telephone.replace(/\D/g, '').length < 8) throw new ErreurFlotte('Téléphone de l’entreprise invalide.')
  if (e.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.email)) throw new ErreurFlotte('E-mail invalide.')
  if (e.responsableEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.responsableEmail)) throw new ErreurFlotte('E-mail du responsable invalide.')
  if (e.siteWeb && !/^https?:\/\/[^\s]+$/i.test(e.siteWeb)) throw new ErreurFlotte('Adresse du site web invalide.')
  return e
}

export type VehiculeSaisie = {
  marqueId: number
  modeleId: number
  annee: number | null
  categorie: string
  immatriculation: string
  capaciteKg: number | null
  places: number | null
  photoUrl: string | null
  disponible: boolean
  infos: string
}

const entier = (v: unknown, min: number, max: number, champ: string) => {
  if (v === '' || v == null) return null
  const n = Number(v)
  if (!Number.isInteger(n) || n < min || n > max) throw new ErreurFlotte(`${champ} invalide.`)
  return n
}

export function validerVehicule(body: Record<string, unknown>, categories: string[]): VehiculeSaisie {
  const photo = typeof body.photoUrl === 'string' ? body.photoUrl : null
  if (photo && !/^data:image\/(webp|jpeg|png);base64,/.test(photo)) throw new ErreurFlotte('Format de photo invalide.')
  if (photo && photo.length > 400_000) throw new ErreurFlotte('Photo trop lourde.')
  const v: VehiculeSaisie = {
    marqueId: Number(body.marqueId),
    modeleId: Number(body.modeleId),
    annee: entier(body.annee, 1950, new Date().getFullYear() + 1, 'Année'),
    categorie: txt(body.categorie, 60),
    immatriculation: txt(body.immatriculation, 20).toUpperCase(),
    capaciteKg: entier(body.capaciteKg, 0, 200_000, 'Capacité'),
    places: entier(body.places, 0, 120, 'Nombre de places'),
    photoUrl: photo,
    disponible: body.disponible !== false,
    infos: txt(body.infos, 600),
  }
  if (!Number.isInteger(v.marqueId) || !Number.isInteger(v.modeleId)) throw new ErreurFlotte('Choisissez une marque et un modèle.')
  if (!categories.includes(v.categorie)) throw new ErreurFlotte('Type de véhicule invalide.')
  if (v.immatriculation.length < 3) throw new ErreurFlotte('Immatriculation requise.')
  return v
}
