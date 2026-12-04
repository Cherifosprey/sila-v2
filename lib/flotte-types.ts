export type StatutDemande =
  | 'en-attente'
  | 'recue'
  | 'en-traitement'
  | 'offre-proposee'
  | 'acceptee'
  | 'refusee'
  | 'terminee'

export const STATUTS_DEMANDE: Record<StatutDemande, { label: string; className: string }> = {
  'en-attente': { label: 'En attente', className: 'bg-muted text-foreground' },
  recue: { label: 'Reçue', className: 'bg-primary text-primary-foreground' },
  'en-traitement': { label: 'En cours de traitement', className: 'bg-accent text-primary' },
  'offre-proposee': { label: 'Offre proposée', className: 'bg-modere/20 text-foreground' },
  acceptee: { label: 'Acceptée', className: 'bg-fluide/15 text-fluide' },
  refusee: { label: 'Refusée', className: 'bg-destructive/10 text-destructive' },
  terminee: { label: 'Terminée', className: 'bg-deep text-deep-foreground' },
}

export const ETAPES_DEMANDE: StatutDemande[] = ['en-attente', 'recue', 'en-traitement', 'offre-proposee', 'acceptee', 'terminee']

export const CATEGORIES_MARCHANDISE = [
  'Produits alimentaires',
  'Produits agricoles',
  'Matériaux de construction',
  'Meubles et déménagement',
  'Électroménager',
  'Colis et divers',
  'Carburant et liquides',
  'Produits frais (froid)',
  'Bétail',
  'Conteneur',
  'Passagers',
  'Autre',
]

export const ZONES_FLOTTE = [
  'Grand Conakry',
  'Basse-Guinée',
  'Moyenne-Guinée',
  'Haute-Guinée',
  'Guinée forestière',
  'Afrique de l’Ouest',
]

export type Demande = {
  id: string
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
  statut: StatutDemande
  tarifGnf: number | null
  entrepriseNom: string | null
  entrepriseTelephone: string | null
  decision?: 'nouvelle' | 'vue' | 'refusee'
  createdAt: string
  updatedAt: string
}

export type HistoriqueEntree = {
  statut: StatutDemande
  auteur: 'client' | 'pro' | 'systeme'
  tarifGnf: number | null
  note: string | null
  createdAt: string
}

export type StatutVerification =
  | 'inscription-incomplete'
  | 'en-attente-paiement'
  | 'en-attente-verification'
  | 'informations-demandees'
  | 'validee'
  | 'refusee'
  | 'suspendue'

export const STATUTS_VERIFICATION: Record<StatutVerification, { label: string; ton: 'gris' | 'orange' | 'bleu' | 'vert' | 'rouge'; aide: string }> = {
  'inscription-incomplete': { label: 'Inscription incomplète', ton: 'gris', aide: 'Complétez votre dossier professionnel.' },
  'en-attente-paiement': { label: 'En attente de paiement', ton: 'orange', aide: 'Réglez l’abonnement Flotte Pro pour transmettre votre dossier.' },
  'en-attente-verification': { label: 'En attente de vérification', ton: 'bleu', aide: 'Votre dossier est transmis à l’administration Sila.' },
  'informations-demandees': { label: 'Informations complémentaires demandées', ton: 'orange', aide: 'L’administration attend des précisions ou des documents.' },
  validee: { label: 'Entreprise validée', ton: 'vert', aide: 'Vous pouvez recevoir les demandes de transport.' },
  refusee: { label: 'Entreprise refusée', ton: 'rouge', aide: 'Contactez le support Sila pour connaître le motif.' },
  suspendue: { label: 'Entreprise suspendue', ton: 'rouge', aide: 'Votre accès est limité jusqu’à réactivation par l’administration.' },
}

export type Entreprise = {
  id: string
  nom: string
  telephone: string
  email: string
  ville: string
  description: string
  zones: string[]
  marchandises: string[]
  categories: string[]
  nomCommercial?: string | null
  secteur?: string | null
  adresse?: string | null
  pays?: string | null
  lat?: number | null
  lng?: number | null
  whatsapp?: string | null
  siteWeb?: string | null
  responsableNom?: string | null
  responsableFonction?: string | null
  responsableEmail?: string | null
  rccm?: string | null
  nif?: string | null
  formeJuridique?: string | null
  capacite?: string | null
  nombreVehicules?: number | null
  disponibilites?: string | null
  statutVerification?: StatutVerification
  motifStatut?: string | null
  verifieLe?: string | null
}

export type EntreprisePublique = Omit<Entreprise, 'email'> & { whatsapp?: string | null; siteWeb?: string | null }

/** Entreprise réellement référencée mais non inscrite : coordonnées seulement. */
export type EntrepriseReferencee = {
  id: string
  nom: string
  ville: string | null
  quartier: string | null
  adresse: string | null
  telephone: string | null
  whatsapp: string | null
  description: string | null
  source: string
  sourceUrl: string | null
  verifieLe: string | null
}

export type Abonnement = { statut: 'actif' | 'expire' | 'annule'; debut: string; fin: string; actif: boolean }

export type Vehicule = {
  id: string
  marqueId: number
  marque: string
  modeleId: number
  modele: string
  annee: number | null
  categorie: string
  immatriculation: string
  capaciteKg: number | null
  places: number | null
  photoUrl: string | null
  disponible: boolean
  infos: string
}

export type NotificationFlotte = { id: string; demandeId: string | null; titre: string; texte: string; lu: boolean; createdAt: string }

export type Marque = { id: number; nom: string; prioritaire: boolean; actif: boolean; modeles: Modele[] }
export type Modele = { id: number; marqueId: number; nom: string; actif: boolean }
export type Categorie = { id: number; nom: string; actif: boolean }
export type Catalogue = { categories: Categorie[]; marques: Marque[] }

export type ActionPro =
  | { action: 'recue' }
  | { action: 'traitement' }
  | { action: 'offre'; tarifGnf: number; note?: string }
  | { action: 'accepter' }
  | { action: 'refuser'; note?: string }
  | { action: 'terminer' }

export type ActionClient = { action: 'accepter-offre' } | { action: 'refuser-offre' }

export function formatGNF(n: number) {
  return `${new Intl.NumberFormat('fr-FR').format(n)} GNF`
}

export function dateFr(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function ilYa(iso: string) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60_000)
  if (min < 1) return 'à l’instant'
  if (min < 60) return `il y a ${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `il y a ${h} h`
  return `il y a ${Math.round(h / 24)} j`
}

export function telephoneWhatsApp(tel: string) {
  return tel.replace(/[^\d]/g, '')
}
