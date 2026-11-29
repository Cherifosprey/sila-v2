export type Transporteur = {
  id: string
  nom: string
  logo?: string
  description: string
  marchandises: string[]
  zones: string[]
  telephone: string
  email: string
  ville: string
  vehicules: string
}

export type DemandeStatut =
  | 'nouvelle'
  | 'en-traitement'
  | 'tarif-propose'
  | 'attente-client'
  | 'acceptee'
  | 'en-cours'
  | 'livree'
  | 'refusee'

export type Message = {
  id: string
  auteur: 'client' | 'transporteur'
  texte: string
  date: string
}

export type DemandeTransport = {
  id: string
  transporteurId: string
  clientId: string
  client: { nom: string; telephone: string; email?: string }
  nature: string
  description: string
  quantite: string
  poids: string
  photos: string[]
  depart: string
  arrivee: string
  dateSouhaitee: string
  infos: string
  statut: DemandeStatut
  tarif?: number
  messages: Message[]
  nonLusPro: number
  nonLusClient: number
  createdAt: string
}

export const STATUTS: Record<DemandeStatut, { label: string; labelClient: string; className: string }> = {
  nouvelle: { label: 'Nouvelle demande', labelClient: 'Envoyée', className: 'bg-primary text-primary-foreground' },
  'en-traitement': { label: 'En cours de traitement', labelClient: 'En cours d’étude', className: 'bg-accent text-primary' },
  'tarif-propose': { label: 'Tarif proposé', labelClient: 'Tarif reçu', className: 'bg-modere/20 text-foreground' },
  'attente-client': { label: 'En attente du client', labelClient: 'À valider', className: 'bg-modere/20 text-foreground' },
  acceptee: { label: 'Acceptée', labelClient: 'Acceptée', className: 'bg-fluide/15 text-fluide' },
  'en-cours': { label: 'Transport en cours', labelClient: 'Transport en cours', className: 'bg-deep text-deep-foreground' },
  livree: { label: 'Livraison effectuée', labelClient: 'Livrée', className: 'bg-fluide/15 text-fluide' },
  refusee: { label: 'Refusée ou annulée', labelClient: 'Refusée / annulée', className: 'bg-dense/15 text-dense' },
}

export const ETAPES: DemandeStatut[] = ['nouvelle', 'en-traitement', 'attente-client', 'acceptee', 'en-cours', 'livree']

export const MARCHANDISES = [
  'Produits alimentaires',
  'Matériaux de construction',
  'Électroménager',
  'Produits agricoles',
  'Carburant et liquides',
  'Bétail',
  'Meubles et déménagement',
  'Colis et divers',
]

export const LIEUX = [
  'Kaloum, Conakry',
  'Madina, Conakry',
  'Matam, Conakry',
  'Ratoma, Conakry',
  'Matoto, Conakry',
  'Bambéto, Conakry',
  'Port autonome, Conakry',
  'Coyah',
  'Dubréka',
  'Forécariah',
  'Kindia',
  'Mamou',
  'Labé',
  'Boké',
  'Kamsar',
  'Kankan',
  'Siguiri',
  'Faranah',
  'Kissidougou',
  'Guéckédou',
  'N’Zérékoré',
  'Bamako (Mali)',
  'Dakar (Sénégal)',
  'Freetown (Sierra Leone)',
]

export const ZONES = ['Grand Conakry', 'Basse-Guinée', 'Moyenne-Guinée', 'Haute-Guinée', 'Guinée forestière', 'Afrique de l’Ouest']

export const MOI = 'moi'

export const DEMO_TRANSPORTEURS: Transporteur[] = [
  {
    id: 't-kaloum-logistique',
    nom: 'Kaloum Logistique',
    description: 'Transport de marchandises lourdes depuis le port de Conakry vers tout le pays. Chauffeurs expérimentés et camions bâchés.',
    marchandises: ['Produits alimentaires', 'Matériaux de construction', 'Colis et divers'],
    zones: ['Grand Conakry', 'Basse-Guinée', 'Moyenne-Guinée'],
    telephone: '+224 622 14 52 10',
    email: 'contact@kaloumlogistique.gn',
    ville: 'Kaloum, Conakry',
    vehicules: '12 camions · 10 à 30 tonnes',
  },
  {
    id: 't-fouta-transit',
    nom: 'Fouta Transit',
    description: 'Spécialiste des liaisons Conakry – Mamou – Labé. Produits agricoles, sacs de riz et marchandises générales.',
    marchandises: ['Produits agricoles', 'Produits alimentaires', 'Bétail'],
    zones: ['Moyenne-Guinée', 'Basse-Guinée'],
    telephone: '+224 628 33 07 91',
    email: 'foutatransit@gmail.com',
    ville: 'Labé',
    vehicules: '6 camions · 15 tonnes',
  },
  {
    id: 't-sahel-express',
    nom: 'Sahel Express',
    description: 'Transport international vers le Mali et le Sénégal. Suivi de la marchandise et dédouanement accompagné.',
    marchandises: ['Colis et divers', 'Électroménager', 'Carburant et liquides'],
    zones: ['Haute-Guinée', 'Afrique de l’Ouest'],
    telephone: '+224 664 90 12 45',
    email: 'info@sahelexpress.com',
    ville: 'Kankan',
    vehicules: '20 semi-remorques et citernes',
  },
  {
    id: 't-matoto-demenagement',
    nom: 'Matoto Déménagement',
    description: 'Déménagements et petits transports dans le Grand Conakry. Équipe de manutention incluse.',
    marchandises: ['Meubles et déménagement', 'Électroménager', 'Colis et divers'],
    zones: ['Grand Conakry'],
    telephone: '+224 611 48 22 03',
    email: 'matotodem@gmail.com',
    ville: 'Matoto, Conakry',
    vehicules: '4 fourgons · 2 porteurs',
  },
]

const ilYa = (heures: number) => new Date(Date.now() - heures * 3600_000).toISOString()

export const DEMO_DEMANDES_TRANSPORT: DemandeTransport[] = [
  {
    id: 'dt-demo-1',
    transporteurId: 't-fouta-transit',
    clientId: MOI,
    client: { nom: 'Mohamed Camara', telephone: '+224 620 00 00 00' },
    nature: 'Produits alimentaires',
    description: 'Sacs de riz de 50 kg, déjà conditionnés et prêts au chargement.',
    quantite: '500 sacs',
    poids: '25 tonnes',
    photos: [],
    depart: 'Madina, Conakry',
    arrivee: 'Kindia',
    dateSouhaitee: new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10),
    infos: 'Chargement possible dès 7 h au marché de Madina.',
    statut: 'attente-client',
    tarif: 4_500_000,
    messages: [
      { id: 'm1', auteur: 'client', texte: 'Bonjour, est-ce possible pour jeudi matin ?', date: ilYa(20) },
      { id: 'm2', auteur: 'transporteur', texte: 'Oui, nous avons un camion de 30 tonnes disponible jeudi. Je vous envoie notre tarif.', date: ilYa(18) },
    ],
    nonLusPro: 0,
    nonLusClient: 1,
    createdAt: ilYa(22),
  },
]

export function demandesPourTransporteur(demandes: DemandeTransport[], transporteurId: string | null) {
  if (!transporteurId) return []
  return demandes.filter((d) => d.transporteurId === transporteurId)
}

export function formatGNF(n: number) {
  return `${new Intl.NumberFormat('fr-FR').format(n)} GNF`
}

export function initiales(nom: string) {
  return nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m[0]?.toUpperCase())
    .join('')
}

export function depuis(iso: string) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (min < 1) return 'À l’instant'
  if (min < 60) return `Il y a ${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `Il y a ${h} h`
  return `Il y a ${Math.round(h / 24)} j`
}
