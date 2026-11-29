// Demo data source for the admin space.
// To plug PostgreSQL later, keep these function signatures and replace each
// body with a SQL query (e.g. `SELECT ... FROM users`), executed server-side.

export type OffreId = 'standard' | 'ultime' | 'pro' | 'data'

export const OFFRE_LABEL: Record<OffreId, string> = {
  standard: 'Standard',
  ultime: 'Ultime',
  pro: 'Flotte Pro',
  data: 'Sila Data',
}

export const OFFRE_PRIX_GNF: Record<OffreId, number> = {
  standard: 0,
  ultime: 50_000,
  pro: 1_000_000,
  data: 0,
}

export type Utilisateur = {
  id: string
  nom: string
  telephone: string
  commune: string
  offre: OffreId
  inscritLe: string
  derniereConnexion: string
  actif: boolean
}

export type Connexion = {
  id: string
  utilisateur: string
  telephone: string
  appareil: string
  date: string
  statut: 'reussie' | 'code-invalide'
}

export type Evenement = {
  id: string
  utilisateur: string
  action: string
  detail: string
  date: string
}

export type AdminStats = {
  inscrits: number
  actifsAujourdhui: number
  connexions24h: number
  abonnesPayants: number
  revenuMensuelGnf: number
  parOffre: { offre: OffreId; total: number }[]
  inscriptions7j: { jour: string; total: number }[]
}

const PRENOMS = ['Mamadou', 'Fatoumata', 'Ibrahima', 'Aïssatou', 'Alpha', 'Mariama', 'Ousmane', 'Kadiatou', 'Sékou', 'Hawa', 'Abdoulaye', 'Djénabou', 'Thierno', 'Nènè', 'Moussa', 'Aminata']
const NOMS = ['Diallo', 'Camara', 'Bah', 'Sylla', 'Barry', 'Soumah', 'Condé', 'Keïta', 'Touré', 'Kouyaté', 'Sow', 'Bangoura']
const COMMUNES = ['Kaloum', 'Dixinn', 'Matam', 'Ratoma', 'Matoto', 'Kipé', 'Lambanyi', 'Sonfonia']
const APPAREILS = ['iPhone', 'Android', 'Android', 'Android', 'Navigateur web']
const OFFRES_POIDS: OffreId[] = ['standard', 'standard', 'standard', 'standard', 'standard', 'ultime', 'ultime', 'ultime', 'pro', 'data']

const NOW = new Date('2026-11-28T09:30:00Z').getTime()
const MIN = 60_000

function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

function pick<T>(rand: () => number, list: T[]): T {
  return list[Math.floor(rand() * list.length)]
}

function phone(rand: () => number) {
  const n = () => Math.floor(rand() * 90 + 10)
  return `+224 6${Math.floor(rand() * 9) + 1}${Math.floor(rand() * 10)} ${n()} ${n()} ${n()}`
}

const UTILISATEURS: Utilisateur[] = (() => {
  const rand = seeded(42)
  return Array.from({ length: 64 }, (_, i) => {
    const inscritMin = Math.floor(rand() * 60 * 24 * 90)
    const lastMin = Math.floor(rand() * Math.min(inscritMin, 60 * 24 * 10))
    return {
      id: `u${i + 1}`,
      nom: `${pick(rand, PRENOMS)} ${pick(rand, NOMS)}`,
      telephone: phone(rand),
      commune: pick(rand, COMMUNES),
      offre: pick(rand, OFFRES_POIDS),
      inscritLe: new Date(NOW - inscritMin * MIN).toISOString(),
      derniereConnexion: new Date(NOW - lastMin * MIN).toISOString(),
      actif: lastMin < 60 * 24,
    }
  }).sort((a, b) => b.inscritLe.localeCompare(a.inscritLe))
})()

const CONNEXIONS: Connexion[] = (() => {
  const rand = seeded(7)
  return Array.from({ length: 40 }, (_, i) => {
    const u = pick(rand, UTILISATEURS)
    return {
      id: `c${i + 1}`,
      utilisateur: u.nom,
      telephone: u.telephone,
      appareil: pick(rand, APPAREILS),
      date: new Date(NOW - Math.floor(rand() * 60 * 24) * MIN).toISOString(),
      statut: rand() < 0.08 ? ('code-invalide' as const) : ('reussie' as const),
    }
  }).sort((a, b) => b.date.localeCompare(a.date))
})()

const ACTIONS: { action: string; detail: (r: () => number) => string }[] = [
  { action: 'Inscription', detail: () => 'Nouveau compte créé' },
  { action: 'Abonnement', detail: (r) => `Passage à ${OFFRE_LABEL[pick(r, ['ultime', 'pro'] as OffreId[])]}` },
  { action: 'Itinéraire', detail: (r) => `${pick(r, COMMUNES)} → ${pick(r, COMMUNES)}` },
  { action: 'Je bouge', detail: () => 'Partage de position activé' },
  { action: 'Demande Sila Data', detail: () => 'Formulaire de contact envoyé' },
  { action: 'Véhicule ajouté', detail: (r) => pick(r, ['Toyota Corolla', 'Hyundai Tucson', 'Kia Picanto', 'Toyota Hilux']) },
]

const EVENEMENTS: Evenement[] = (() => {
  const rand = seeded(99)
  return Array.from({ length: 36 }, (_, i) => {
    const a = pick(rand, ACTIONS)
    return {
      id: `e${i + 1}`,
      utilisateur: pick(rand, UTILISATEURS).nom,
      action: a.action,
      detail: a.detail(rand),
      date: new Date(NOW - Math.floor(rand() * 60 * 48) * MIN).toISOString(),
    }
  }).sort((a, b) => b.date.localeCompare(a.date))
})()

export type StatutAbonnement = 'actif' | 'en-attente' | 'refuse'

export type Abonnement = {
  id: string
  utilisateur: string
  telephone: string
  offre: OffreId
  montantGnf: number
  statut: StatutAbonnement
  date: string
}

const ABONNEMENTS: Abonnement[] = (() => {
  const rand = seeded(23)
  const payants = UTILISATEURS.filter((u) => u.offre !== 'standard')
  return payants.map((u, i) => {
    const r = rand()
    return {
      id: `a${i + 1}`,
      utilisateur: u.nom,
      telephone: u.telephone,
      offre: u.offre,
      montantGnf: OFFRE_PRIX_GNF[u.offre],
      statut: (r < 0.7 ? 'actif' : r < 0.9 ? 'en-attente' : 'refuse') as StatutAbonnement,
      date: new Date(NOW - Math.floor(rand() * 60 * 24 * 30) * MIN).toISOString(),
    }
  }).sort((a, b) => b.date.localeCompare(a.date))
})()

export async function getAbonnements(): Promise<Abonnement[]> {
  return ABONNEMENTS
}

export async function getAdminStats(): Promise<AdminStats> {
  const parOffre = (Object.keys(OFFRE_LABEL) as OffreId[]).map((offre) => ({
    offre,
    total: UTILISATEURS.filter((u) => u.offre === offre).length,
  }))
  const payants = UTILISATEURS.filter((u) => OFFRE_PRIX_GNF[u.offre] > 0)
  const jours = ['Ven', 'Sam', 'Dim', 'Lun', 'Mar', 'Mer', 'Jeu']
  return {
    inscrits: UTILISATEURS.length,
    actifsAujourdhui: UTILISATEURS.filter((u) => u.actif).length,
    connexions24h: CONNEXIONS.length,
    abonnesPayants: payants.length,
    revenuMensuelGnf: payants.reduce((sum, u) => sum + OFFRE_PRIX_GNF[u.offre], 0),
    parOffre,
    inscriptions7j: jours.map((jour, i) => ({ jour, total: [3, 5, 2, 6, 4, 8, 7][i] })),
  }
}

export async function getUtilisateurs(): Promise<Utilisateur[]> {
  return UTILISATEURS
}

export async function getConnexions(): Promise<Connexion[]> {
  return CONNEXIONS
}

export async function getEvenements(): Promise<Evenement[]> {
  return EVENEMENTS
}
