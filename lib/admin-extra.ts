// Demo data for the admin modules. Every getter is async and server-side so each
// body can be swapped for a PostgreSQL query without touching the pages.

import { OFFRE_LABEL, OFFRE_PRIX_GNF, getAdminStats, getEvenements, getUtilisateurs, type OffreId, type Utilisateur } from './admin-data'
import { ADMIN_NOW } from './admin-format'
import { TRONCONS } from './sila-network'

const MIN = 60_000
const DAY = 24 * 60 * MIN

function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}
const iso = (offsetMs: number) => new Date(ADMIN_NOW - offsetMs).toISOString()

/* ------------------------------------------------------------------ */
/* Utilisateurs                                                        */
/* ------------------------------------------------------------------ */

export type StatutCompte = 'actif' | 'suspendu' | 'banni'

export type UserAdmin = Utilisateur & {
  pays: string
  ville: string
  statut: StatutCompte
  motif?: string
  trajets: number
  km: number
}

const LIEUX: { pays: string; ville: string }[] = [
  ...Array.from({ length: 16 }, () => ({ pays: 'Guinée', ville: 'Conakry' })),
  { pays: 'Sénégal', ville: 'Dakar' },
  { pays: 'Sénégal', ville: 'Dakar' },
  { pays: 'Côte d’Ivoire', ville: 'Abidjan' },
  { pays: 'RD Congo', ville: 'Kinshasa' },
]

export async function getUsersAdmin(): Promise<UserAdmin[]> {
  const users = await getUtilisateurs()
  const rand = seeded(91)
  return users.map((u, i) => {
    const lieu = LIEUX[Math.floor(rand() * LIEUX.length)]
    const statut: StatutCompte = i % 29 === 7 ? 'banni' : i % 13 === 5 ? 'suspendu' : 'actif'
    const trajets = Math.floor(rand() * 380) + 12
    return {
      ...u,
      ...lieu,
      statut,
      motif: statut === 'banni' ? 'Partage de faux signalements répétés' : statut === 'suspendu' ? 'Vérification du paiement en cours' : undefined,
      actif: statut === 'actif' && u.actif,
      trajets,
      km: Math.round(trajets * (6 + rand() * 8)),
    }
  })
}

/* ------------------------------------------------------------------ */
/* Séries de croissance                                                */
/* ------------------------------------------------------------------ */

export type Plage = 'jour' | 'semaine' | 'mois' | 'annee'

export type PointCroissance = {
  label: string
  utilisateurs: number
  nouveaux: number
  revenus: number
  trajets: number
  actifs: number
}

const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

function curve(n: number, total: number, rand: () => number) {
  const raw = Array.from({ length: n }, (_, k) => Math.pow((k + 1) / n, 1.5) * (0.9 + rand() * 0.2))
  const scale = total / raw[n - 1]
  return raw.map((v) => Math.round(v * scale))
}

function buildSeries(plage: Plage, totalUsers: number, revenuMensuel: number, tripsTotal: number): PointCroissance[] {
  const rand = seeded(plage.length * 17 + 3)
  const config = {
    jour: { n: 14, mois: 1 / 30 },
    semaine: { n: 12, mois: 7 / 30 },
    mois: { n: 12, mois: 1 },
    annee: { n: 3, mois: 12 },
  }[plage]
  const { n } = config
  const labels = Array.from({ length: n }, (_, k) => {
    const back = n - 1 - k
    if (plage === 'jour') {
      const d = new Date(ADMIN_NOW - back * DAY)
      return `${d.getUTCDate()} ${MOIS_COURTS[d.getUTCMonth()]}`
    }
    if (plage === 'semaine') return `S${48 - back}`
    if (plage === 'mois') return MOIS_COURTS[(10 - back + 12) % 12]
    return String(2026 - back)
  })
  const cumul = curve(n, totalUsers, rand)
  const revenus = Array.from({ length: n }, (_, k) => {
    const ramp = 0.3 + 0.7 * Math.pow((k + 1) / n, 1.2)
    const v = revenuMensuel * config.mois * ramp * (0.94 + rand() * 0.12)
    return Math.round(v / 1000) * 1000
  })
  if (plage === 'mois') revenus[n - 1] = revenuMensuel
  const trajets = curve(n, tripsTotal, rand)
  return labels.map((label, k) => ({
    label,
    utilisateurs: cumul[k],
    nouveaux: k === 0 ? cumul[0] : Math.max(0, cumul[k] - cumul[k - 1]),
    revenus: revenus[k],
    trajets: k === 0 ? trajets[0] : Math.max(0, trajets[k] - trajets[k - 1]),
    actifs: Math.max(1, Math.round(cumul[k] * (0.55 + rand() * 0.2))),
  }))
}

export async function getSeries() {
  const [stats, users] = await Promise.all([getAdminStats(), getUsersAdmin()])
  const trips = users.reduce((s, u) => s + u.trajets, 0)
  const plages: Plage[] = ['jour', 'semaine', 'mois', 'annee']
  return Object.fromEntries(plages.map((p) => [p, buildSeries(p, stats.inscrits, stats.revenuMensuelGnf, trips)])) as Record<Plage, PointCroissance[]>
}

/* ------------------------------------------------------------------ */
/* Tableau de bord                                                     */
/* ------------------------------------------------------------------ */

export type KpiData = { id: string; label: string; value: number; format: 'nombre' | 'gnf' | 'km'; delta: number; spark: number[]; icon: string }

export type ServiceStatus = { id: string; nom: string; statut: 'ok' | 'degrade' | 'panne'; latenceMs: number; uptime: number }

export async function getDashboard() {
  const [stats, users, series, events, tickets] = await Promise.all([getAdminStats(), getUsersAdmin(), getSeries(), getEvenements(), getSupport()])
  const mois = series.mois
  const last = mois[mois.length - 1]
  const prev = mois[mois.length - 2]
  const pct = (a: number, b: number) => (b === 0 ? 0 : ((a - b) / b) * 100)
  const rand = seeded(5)
  const sparkOf = (key: keyof PointCroissance) => series.jour.map((p) => p[key] as number)
  const noise = (base: number) => Array.from({ length: 14 }, (_, i) => Math.round(base * (0.6 + (i / 13) * 0.4) * (0.92 + rand() * 0.16)))

  const nouveaux7j = users.filter((u) => ADMIN_NOW - new Date(u.inscritLe).getTime() < 7 * DAY).length
  const enLigne = users.filter((u) => ADMIN_NOW - new Date(u.derniereConnexion).getTime() < 120 * MIN).length
  const payants = users.filter((u) => OFFRE_PRIX_GNF[u.offre] > 0).length
  const trajets = users.reduce((s, u) => s + u.trajets, 0)
  const km = users.reduce((s, u) => s + u.km, 0)
  const revenusTotaux = mois.reduce((s, p) => s + p.revenus, 0)
  const signalements = tickets.filter((t) => t.type === 'Signalement').length

  const kpis: KpiData[] = [
    { id: 'users', label: 'Utilisateurs', value: stats.inscrits, format: 'nombre', delta: pct(last.utilisateurs, prev.utilisateurs), spark: sparkOf('utilisateurs'), icon: 'users' },
    { id: 'actifs', label: 'Utilisateurs actifs', value: users.filter((u) => u.actif).length, format: 'nombre', delta: 4.2, spark: sparkOf('actifs'), icon: 'activity' },
    { id: 'nouveaux', label: 'Nouveaux inscrits (7 j)', value: nouveaux7j, format: 'nombre', delta: 12.5, spark: sparkOf('nouveaux'), icon: 'userplus' },
    { id: 'live', label: 'Connectés en ce moment', value: enLigne, format: 'nombre', delta: 2.1, spark: noise(Math.max(enLigne, 4)), icon: 'radio' },
    { id: 'payants', label: 'Abonnements payants', value: payants, format: 'nombre', delta: 6.8, spark: noise(payants), icon: 'card' },
    { id: 'revtotal', label: 'Revenus totaux', value: revenusTotaux, format: 'gnf', delta: pct(revenusTotaux, revenusTotaux - last.revenus), spark: sparkOf('revenus'), icon: 'wallet' },
    { id: 'revmois', label: 'Revenus du mois', value: last.revenus, format: 'gnf', delta: pct(last.revenus, prev.revenus), spark: mois.map((p) => p.revenus), icon: 'banknote' },
    { id: 'trajets', label: 'Trajets collectés', value: trajets, format: 'nombre', delta: 9.4, spark: sparkOf('trajets'), icon: 'route' },
    { id: 'km', label: 'Kilomètres analysés', value: km, format: 'km', delta: 8.7, spark: noise(km / 14), icon: 'gauge' },
    { id: 'villes', label: 'Villes couvertes', value: 3, format: 'nombre', delta: 50, spark: [1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3], icon: 'globe' },
    { id: 'signalements', label: 'Signalements', value: signalements, format: 'nombre', delta: -8.3, spark: noise(signalements + 3), icon: 'alert' },
  ]

  return { kpis, series, events: events.slice(0, 8), services: await getServices() }
}

/* ------------------------------------------------------------------ */
/* Abonnements                                                         */
/* ------------------------------------------------------------------ */

export type Formule = {
  id: OffreId
  nom: string
  prixGnf: number
  actif: boolean
  abonnes: number
  actifs: number
  expires: number
  renouvellements: number
  resiliations: number
  revenus: number
  fonctions: Record<string, boolean>
}

export const FONCTIONS = [
  'Trafic en direct',
  'Axes et itinéraires',
  'Statistiques et analyses',
  'Analyse carburant en GNF',
  'Rapport WhatsApp, SMS, e-mail',
  'Multi-véhicules',
  'Tableau de bord entreprise',
  'Export des données',
]

const PLAN_FONCTIONS: Record<OffreId, boolean[]> = {
  standard: [true, true, false, false, false, false, false, false],
  ultime: [true, true, true, true, true, false, false, false],
  pro: [true, true, true, true, true, true, true, true],
  data: [true, true, false, false, false, false, false, true],
}

export async function getFormules(): Promise<Formule[]> {
  const users = await getUsersAdmin()
  const rand = seeded(61)
  return (Object.keys(OFFRE_LABEL) as OffreId[]).map((id) => {
    const abonnes = users.filter((u) => u.offre === id).length
    const actifs = Math.round(abonnes * (0.72 + rand() * 0.15))
    const prix = OFFRE_PRIX_GNF[id]
    return {
      id,
      nom: id === 'pro' ? 'Sila Flotte Pro' : `Sila ${OFFRE_LABEL[id]}`,
      prixGnf: prix,
      actif: true,
      abonnes,
      actifs,
      expires: abonnes - actifs,
      renouvellements: Math.round(actifs * 0.8),
      resiliations: Math.round(abonnes * 0.1),
      revenus: actifs * prix,
      fonctions: Object.fromEntries(FONCTIONS.map((f, i) => [f, PLAN_FONCTIONS[id][i]])),
    }
  })
}

/* ------------------------------------------------------------------ */
/* Finances                                                            */
/* ------------------------------------------------------------------ */

export type StatutTransaction = 'reussie' | 'echouee' | 'en-attente' | 'remboursee'
export type ModePaiement = 'Orange Money' | 'MTN MoMo'

export type Transaction = {
  id: string
  utilisateur: string
  offre: OffreId
  montant: number
  mode: ModePaiement
  statut: StatutTransaction
  date: string
}

export async function getTransactions(): Promise<Transaction[]> {
  const users = (await getUsersAdmin()).filter((u) => OFFRE_PRIX_GNF[u.offre] > 0)
  const rand = seeded(77)
  const rows: Transaction[] = []
  users.forEach((u) => {
    const count = 1 + Math.floor(rand() * 3)
    for (let k = 0; k < count; k++) {
      const r = rand()
      rows.push({
        id: `TX-${String(1000 + rows.length)}`,
        utilisateur: u.nom,
        offre: u.offre,
        montant: OFFRE_PRIX_GNF[u.offre],
        mode: rand() < 0.58 ? 'Orange Money' : 'MTN MoMo',
        statut: r < 0.8 ? 'reussie' : r < 0.88 ? 'echouee' : r < 0.95 ? 'en-attente' : 'remboursee',
        date: iso(Math.floor(rand() * 90 * DAY)),
      })
    }
  })
  return rows.sort((a, b) => b.date.localeCompare(a.date))
}

/* ------------------------------------------------------------------ */
/* Trafic                                                              */
/* ------------------------------------------------------------------ */

export type AxeAdmin = {
  code: string
  nom: string
  groupe: string
  etat: 'fluide' | 'modere' | 'dense'
  distance: number
  contributeurs: number
  kmCollectes: number
  derniereCollecte: string
  calibration: number
  instrumente: boolean
}

export async function getAxesAdmin(): Promise<AxeAdmin[]> {
  const rand = seeded(33)
  return TRONCONS.map((t) => ({
    code: t.code,
    nom: t.label ?? `${t.depart} → ${t.arrivee}`,
    groupe: t.name,
    etat: t.etat,
    distance: t.distance,
    contributeurs: Math.floor(rand() * 18) + 2,
    kmCollectes: Math.round(t.distance * (20 + rand() * 120)),
    derniereCollecte: iso(Math.floor(rand() * 600) * MIN),
    calibration: Math.round(62 + rand() * 36),
    instrumente: rand() > 0.22,
  }))
}

export type Anomalie = { id: string; axe: string; type: string; gravite: 'faible' | 'moyenne' | 'elevee'; detail: string; date: string; traitee: boolean }

export async function getTraficStats() {
  const rand = seeded(15)
  const collectes = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(ADMIN_NOW - (13 - i) * DAY)
    return { jour: `${d.getUTCDate()}/${d.getUTCMonth() + 1}`, km: Math.round(900 + i * 55 + rand() * 260), contributeurs: Math.round(14 + i * 1.1 + rand() * 6) }
  })
  const algo = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(ADMIN_NOW - (13 - i) * DAY)
    return { jour: `${d.getUTCDate()}/${d.getUTCMonth() + 1}`, precision: Number((86 + i * 0.4 + rand() * 2.4).toFixed(1)), erreurMin: Number((3.4 - i * 0.06 + rand() * 0.5).toFixed(1)) }
  })
  const anomalies: Anomalie[] = [
    { id: 'an1', axe: 'Axe Le Prince', type: 'Vitesse incohérente', gravite: 'moyenne', detail: 'Trois traces à 140 km/h sur un tronçon limité à 50.', date: iso(35 * MIN), traitee: false },
    { id: 'an2', axe: 'Autoroute Fidel Castro', type: 'Trace en double', gravite: 'faible', detail: 'Un contributeur envoie deux fois la même trace.', date: iso(3 * 60 * MIN), traitee: false },
    { id: 'an3', axe: 'Corniche Nord & Émetteur', type: 'Absence de données', gravite: 'elevee', detail: 'Aucune collecte depuis 4 h sur un axe instrumenté.', date: iso(5 * 60 * MIN), traitee: false },
    { id: 'an4', axe: 'Kaloum & Péninsule', type: 'Position hors axe', gravite: 'faible', detail: 'Des points GPS tombent dans la mer près du port.', date: iso(26 * 60 * MIN), traitee: true },
    { id: 'an5', axe: 'Transversales Est-Ouest', type: 'Écart de calibration', gravite: 'moyenne', detail: 'Durée estimée 22 % plus courte que la durée mesurée.', date: iso(30 * 60 * MIN), traitee: true },
  ]
  return { collectes, algo, anomalies }
}

/* ------------------------------------------------------------------ */
/* Géographie                                                          */
/* ------------------------------------------------------------------ */

export type StatutVille = 'actif' | 'pilote' | 'preparation'
export type Ville = { id: string; nom: string; pays: string; statut: StatutVille; utilisateurs: number; trajets: number; axes: number; revenus: number }
export type Zone = { id: string; nom: string; ville: string; actif: boolean; axes: number }

export async function getGeographie() {
  const users = await getUsersAdmin()
  const meta: { nom: string; pays: string; statut: StatutVille; axes: number }[] = [
    { nom: 'Conakry', pays: 'Guinée', statut: 'actif', axes: TRONCONS.length },
    { nom: 'Dakar', pays: 'Sénégal', statut: 'pilote', axes: 6 },
    { nom: 'Abidjan', pays: 'Côte d’Ivoire', statut: 'pilote', axes: 4 },
    { nom: 'Kinshasa', pays: 'RD Congo', statut: 'preparation', axes: 0 },
  ]
  const villes: Ville[] = meta.map((m) => {
    const list = users.filter((u) => u.ville === m.nom)
    return {
      id: m.nom.toLowerCase(),
      ...m,
      utilisateurs: list.length,
      trajets: list.reduce((s, u) => s + u.trajets, 0),
      revenus: list.reduce((s, u) => s + OFFRE_PRIX_GNF[u.offre], 0),
    }
  })
  const zones: Zone[] = [
    ...['Kaloum', 'Dixinn', 'Matam', 'Ratoma', 'Matoto'].map((n, i) => ({ id: `z-c${i}`, nom: n, ville: 'Conakry', actif: true, axes: 8 + i * 3 })),
    { id: 'z-d1', nom: 'Plateau', ville: 'Dakar', actif: true, axes: 3 },
    { id: 'z-d2', nom: 'Almadies', ville: 'Dakar', actif: false, axes: 3 },
    { id: 'z-a1', nom: 'Cocody', ville: 'Abidjan', actif: true, axes: 4 },
  ]
  return { villes, zones }
}

/* ------------------------------------------------------------------ */
/* Flottes                                                             */
/* ------------------------------------------------------------------ */

export type Entreprise = {
  id: string
  nom: string
  contact: string
  telephone: string
  ville: string
  vehicules: number
  abonnement: 'actif' | 'expire'
  statut: 'active' | 'suspendue'
  inscritLe: string
  demandes: number
  traitees: number
}

export type DemandeTransport = { id: string; entreprise: string; trajet: string; date: string; statut: 'traitee' | 'en-cours' | 'non-traitee' }

export async function getFlottes() {
  const rand = seeded(44)
  const noms = ['Guinée Express Logistique', 'Conakry Taxis Services', 'Kaloum Transport', 'Sahel Fret', 'Fouta Cargo', 'Ratoma Livraisons', 'Nimba Mobilité', 'Atlantique Bus', 'Dabola Trans', 'Matam Express']
  const contacts = ['Alpha Barry', 'Mariama Sow', 'Sékou Camara', 'Hawa Keïta', 'Thierno Diallo', 'Kadiatou Bah', 'Moussa Condé', 'Ousmane Touré', 'Aminata Sylla', 'Ibrahima Soumah']
  const entreprises: Entreprise[] = noms.map((nom, i) => {
    const demandes = Math.floor(rand() * 40) + 6
    return {
      id: `f${i + 1}`,
      nom,
      contact: contacts[i],
      telephone: `+224 62${i} ${10 + i} ${20 + i} ${30 + i}`,
      ville: i % 5 === 4 ? 'Dakar' : 'Conakry',
      vehicules: Math.floor(rand() * 40) + 5,
      abonnement: i === 3 || i === 8 ? 'expire' : 'actif',
      statut: i === 6 ? 'suspendue' : 'active',
      inscritLe: iso(Math.floor(rand() * 200 + 10) * DAY),
      demandes,
      traitees: Math.round(demandes * (0.6 + rand() * 0.35)),
    }
  })
  const trajets = ['Kaloum → Kagbelen', 'Matam → Aéroport', 'Port → Coyah', 'Madina → Dubréka', 'Kipé → Kaloum', 'Matoto → Sonfonia']
  const demandes = Array.from({ length: 12 }, (_, i): DemandeTransport => {
    const r = rand()
    return {
      id: `d${i + 1}`,
      entreprise: entreprises[Math.floor(rand() * entreprises.length)].nom,
      trajet: trajets[Math.floor(rand() * trajets.length)],
      date: iso(Math.floor(rand() * 4 * DAY)),
      statut: r < 0.55 ? 'traitee' : r < 0.8 ? 'en-cours' : 'non-traitee',
    }
  }).sort((a, b) => b.date.localeCompare(a.date))
  return { entreprises, demandes }
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

export type NotificationEnvoyee = {
  id: string
  titre: string
  message: string
  cible: string
  envoyes: number
  ouverts: number
  statut: 'envoyee' | 'programmee'
  date: string
}

export async function getNotifications(): Promise<NotificationEnvoyee[]> {
  return [
    { id: 'n1', titre: 'Trafic dense sur l’axe Le Prince', message: 'Évitez Bambéto jusqu’à 19 h, itinéraire alternatif par la Corniche.', cible: 'Conakry', envoyes: 41, ouverts: 33, statut: 'envoyee', date: iso(3 * 60 * MIN) },
    { id: 'n2', titre: 'Votre rapport hebdomadaire est prêt', message: 'Découvrez le temps et l’argent économisés cette semaine.', cible: 'Sila Ultime', envoyes: 22, ouverts: 19, statut: 'envoyee', date: iso(26 * 60 * MIN) },
    { id: 'n3', titre: 'Bienvenue à Dakar', message: 'Sila arrive à Dakar en version pilote. Partagez vos trajets.', cible: 'Dakar', envoyes: 8, ouverts: 5, statut: 'envoyee', date: iso(4 * DAY) },
    { id: 'n4', titre: 'Maintenance prévue dimanche', message: 'Courte interruption entre 2 h et 3 h du matin.', cible: 'Tous les utilisateurs', envoyes: 0, ouverts: 0, statut: 'programmee', date: new Date(ADMIN_NOW + 2 * DAY).toISOString() },
  ]
}

/* ------------------------------------------------------------------ */
/* Support                                                             */
/* ------------------------------------------------------------------ */

export type TicketType = 'Assistance' | 'Réclamation' | 'Signalement' | 'Paiement'
export type StatutTicket = 'ouvert' | 'en-cours' | 'resolu'
export type Message = { de: 'client' | 'agent'; texte: string; date: string }
export type Ticket = {
  id: string
  sujet: string
  type: TicketType
  utilisateur: string
  priorite: 'basse' | 'normale' | 'haute'
  statut: StatutTicket
  agent: string | null
  date: string
  messages: Message[]
}

export const AGENTS = ['Fanta Camara', 'Boubacar Diallo', 'Aïcha Bah']

export async function getSupport(): Promise<Ticket[]> {
  const users = await getUsersAdmin()
  const rand = seeded(88)
  const modeles: { sujet: string; type: TicketType; texte: string }[] = [
    { sujet: 'Paiement débité sans abonnement activé', type: 'Paiement', texte: 'J’ai payé 50 000 GNF par Orange Money mais mon compte reste en Standard.' },
    { sujet: 'Embouteillage non signalé à Hamdallaye', type: 'Signalement', texte: 'Un accident bloque la route depuis 30 minutes, l’app indique fluide.' },
    { sujet: 'Je ne reçois plus les rapports', type: 'Assistance', texte: 'Le rapport du dimanche n’arrive plus sur WhatsApp.' },
    { sujet: 'Remboursement demandé', type: 'Réclamation', texte: 'J’ai payé deux fois le même mois, merci de rembourser un paiement.' },
    { sujet: 'Itinéraire incohérent', type: 'Signalement', texte: 'L’app me propose de passer par une route fermée à Kipé.' },
    { sujet: 'Changer mon numéro de téléphone', type: 'Assistance', texte: 'J’ai perdu mon téléphone, je veux transférer mon compte.' },
    { sujet: 'Facture entreprise manquante', type: 'Paiement', texte: 'Nous avons besoin d’une facture pour l’abonnement Flotte Pro.' },
  ]
  return Array.from({ length: 14 }, (_, i): Ticket => {
    const m = modeles[i % modeles.length]
    const u = users[Math.floor(rand() * users.length)]
    const r = rand()
    const statut: StatutTicket = r < 0.4 ? 'ouvert' : r < 0.75 ? 'en-cours' : 'resolu'
    const date = iso(Math.floor(rand() * 6 * DAY) + 30 * MIN)
    const messages: Message[] = [{ de: 'client', texte: m.texte, date }]
    if (statut !== 'ouvert') messages.push({ de: 'agent', texte: 'Bonjour, merci pour votre message. Nous vérifions votre dossier.', date: new Date(new Date(date).getTime() + 40 * MIN).toISOString() })
    return {
      id: `TK-${2040 + i}`,
      sujet: m.sujet,
      type: m.type,
      utilisateur: u.nom,
      priorite: r > 0.8 ? 'haute' : r > 0.4 ? 'normale' : 'basse',
      statut,
      agent: statut === 'ouvert' ? null : AGENTS[Math.floor(rand() * AGENTS.length)],
      date,
      messages,
    }
  }).sort((a, b) => b.date.localeCompare(a.date))
}

/* ------------------------------------------------------------------ */
/* Promotions                                                          */
/* ------------------------------------------------------------------ */

export type Promo = {
  id: string
  code: string
  type: 'pourcentage' | 'montant'
  valeur: number
  debut: string
  fin: string
  limite: number
  utilisations: number
  offres: OffreId[]
  actif: boolean
}

export async function getPromos(): Promise<Promo[]> {
  return [
    { id: 'p1', code: 'BIENVENUE20', type: 'pourcentage', valeur: 20, debut: '2026-11-01', fin: '2026-12-31', limite: 200, utilisations: 47, offres: ['ultime'], actif: true },
    { id: 'p2', code: 'FLOTTE100K', type: 'montant', valeur: 100_000, debut: '2026-10-15', fin: '2026-12-15', limite: 30, utilisations: 12, offres: ['pro'], actif: true },
    { id: 'p3', code: 'DAKAR2026', type: 'pourcentage', valeur: 30, debut: '2026-11-10', fin: '2027-01-10', limite: 100, utilisations: 9, offres: ['ultime', 'pro'], actif: true },
    { id: 'p4', code: 'RENTREE15', type: 'pourcentage', valeur: 15, debut: '2026-09-01', fin: '2026-10-15', limite: 150, utilisations: 150, offres: ['ultime'], actif: false },
  ]
}

/* ------------------------------------------------------------------ */
/* Monitoring                                                          */
/* ------------------------------------------------------------------ */

export async function getServices(): Promise<ServiceStatus[]> {
  return [
    { id: 'web', nom: 'Application web', statut: 'ok', latenceMs: 142, uptime: 99.98 },
    { id: 'api', nom: 'API Sila', statut: 'ok', latenceMs: 96, uptime: 99.95 },
    { id: 'db', nom: 'Base de données PostgreSQL', statut: 'ok', latenceMs: 18, uptime: 99.99 },
    { id: 'pay-om', nom: 'Paiements Orange Money', statut: 'degrade', latenceMs: 1840, uptime: 98.7 },
    { id: 'pay-mtn', nom: 'Paiements MTN MoMo', statut: 'ok', latenceMs: 620, uptime: 99.4 },
    { id: 'sms', nom: 'Notifications SMS', statut: 'ok', latenceMs: 410, uptime: 99.8 },
    { id: 'push', nom: 'Notifications push', statut: 'ok', latenceMs: 220, uptime: 99.9 },
    { id: 'algo', nom: 'Moteur de trafic', statut: 'ok', latenceMs: 74, uptime: 99.92 },
  ]
}

export async function getMonitoring() {
  const rand = seeded(12)
  const latence = Array.from({ length: 24 }, (_, h) => ({ heure: `${String(h).padStart(2, '0')} h`, api: Math.round(80 + rand() * 60 + (h > 16 && h < 20 ? 70 : 0)), db: Math.round(12 + rand() * 12) }))
  const erreurs = Array.from({ length: 24 }, (_, h) => ({ heure: `${String(h).padStart(2, '0')} h`, erreurs: Math.round(rand() * 6 + (h === 18 ? 9 : 0)) }))
  const incidents = [
    { id: 'i1', titre: 'Délais de réponse élevés — Orange Money', gravite: 'moyenne', debut: iso(2 * 60 * MIN), duree: 'en cours', resolu: false },
    { id: 'i2', titre: 'Coupure SMS fournisseur', gravite: 'elevee', debut: iso(6 * DAY), duree: '42 min', resolu: true },
    { id: 'i3', titre: 'Ralentissement de l’API après déploiement', gravite: 'faible', debut: iso(12 * DAY), duree: '18 min', resolu: true },
    { id: 'i4', titre: 'Base de données : pic de connexions', gravite: 'moyenne', debut: iso(21 * DAY), duree: '1 h 05', resolu: true },
  ]
  const sauvegardes = [
    { id: 'b1', type: 'Complète', date: iso(5 * 60 * MIN), taille: '412 Mo', ok: true },
    { id: 'b2', type: 'Incrémentale', date: iso(11 * 60 * MIN), taille: '38 Mo', ok: true },
    { id: 'b3', type: 'Incrémentale', date: iso(17 * 60 * MIN), taille: '41 Mo', ok: true },
    { id: 'b4', type: 'Complète', date: iso(29 * 60 * MIN), taille: '409 Mo', ok: true },
  ]
  const versions = [
    { nom: 'Application mobile (PWA)', version: '2.8.0', date: '24 nov. 2026' },
    { nom: 'API Sila', version: '1.14.2', date: '21 nov. 2026' },
    { nom: 'Moteur de trafic', version: '0.9.6', date: '14 nov. 2026' },
    { nom: 'Espace admin', version: '1.0.0', date: '28 nov. 2026' },
  ]
  return { latence, erreurs, incidents, sauvegardes, versions }
}

/* ------------------------------------------------------------------ */
/* Sécurité                                                            */
/* ------------------------------------------------------------------ */

export const ROLES = ['Super Admin', 'Admin financier', 'Admin utilisateurs', 'Admin technique', 'Admin support', 'Admin commercial'] as const
export type Role = (typeof ROLES)[number]

export const MODULES_PERMISSIONS = ['Tableau de bord', 'Utilisateurs', 'Abonnements', 'Finances', 'Trafic et données', 'Géographie', 'Flottes', 'Notifications', 'Support', 'Promotions', 'Monitoring', 'Sécurité']

const ACCES: Record<Role, string[]> = {
  'Super Admin': MODULES_PERMISSIONS,
  'Admin financier': ['Tableau de bord', 'Abonnements', 'Finances', 'Promotions'],
  'Admin utilisateurs': ['Tableau de bord', 'Utilisateurs', 'Flottes', 'Géographie'],
  'Admin technique': ['Tableau de bord', 'Trafic et données', 'Géographie', 'Monitoring'],
  'Admin support': ['Tableau de bord', 'Utilisateurs', 'Notifications', 'Support'],
  'Admin commercial': ['Tableau de bord', 'Abonnements', 'Flottes', 'Notifications', 'Promotions'],
}

export type AdminAccount = { id: string; nom: string; email: string; role: Role; deuxFacteurs: boolean; derniereConnexion: string; actif: boolean }
export type SessionAdmin = { id: string; appareil: string; lieu: string; ip: string; date: string; courante: boolean }
export type JournalLigne = { id: string; admin: string; action: string; cible: string; date: string }
export type ConnexionAdmin = { id: string; admin: string; appareil: string; ip: string; date: string; ok: boolean }

export async function getSecurite() {
  const acces = ACCES
  const comptes: AdminAccount[] = [
    { id: 'a1', nom: 'Mohamed Sylla', email: 'mohamed@sila.app', role: 'Super Admin', deuxFacteurs: true, derniereConnexion: iso(8 * MIN), actif: true },
    { id: 'a2', nom: 'Fanta Camara', email: 'fanta@sila.app', role: 'Admin support', deuxFacteurs: true, derniereConnexion: iso(2 * 60 * MIN), actif: true },
    { id: 'a3', nom: 'Boubacar Diallo', email: 'boubacar@sila.app', role: 'Admin technique', deuxFacteurs: true, derniereConnexion: iso(9 * 60 * MIN), actif: true },
    { id: 'a4', nom: 'Aïcha Bah', email: 'aicha@sila.app', role: 'Admin financier', deuxFacteurs: false, derniereConnexion: iso(2 * DAY), actif: true },
    { id: 'a5', nom: 'Sory Condé', email: 'sory@sila.app', role: 'Admin commercial', deuxFacteurs: false, derniereConnexion: iso(9 * DAY), actif: false },
  ]
  const sessions: SessionAdmin[] = [
    { id: 's1', appareil: 'Chrome sur Windows', lieu: 'Conakry, Guinée', ip: '41.77.•.•', date: iso(8 * MIN), courante: true },
    { id: 's2', appareil: 'Safari sur iPhone', lieu: 'Conakry, Guinée', ip: '41.77.•.•', date: iso(3 * 60 * MIN), courante: false },
    { id: 's3', appareil: 'Firefox sur macOS', lieu: 'Dakar, Sénégal', ip: '196.1.•.•', date: iso(2 * DAY), courante: false },
  ]
  const journal: JournalLigne[] = [
    { id: 'j1', admin: 'Mohamed Sylla', action: 'A modifié le tarif', cible: 'Sila Ultime', date: iso(30 * MIN) },
    { id: 'j2', admin: 'Fanta Camara', action: 'A suspendu le compte', cible: 'Mamadou Diallo', date: iso(4 * 60 * MIN) },
    { id: 'j3', admin: 'Boubacar Diallo', action: 'A désactivé la zone', cible: 'Almadies, Dakar', date: iso(7 * 60 * MIN) },
    { id: 'j4', admin: 'Aïcha Bah', action: 'A remboursé la transaction', cible: 'TX-1034', date: iso(26 * 60 * MIN) },
    { id: 'j5', admin: 'Mohamed Sylla', action: 'A créé le code promo', cible: 'DAKAR2026', date: iso(2 * DAY) },
    { id: 'j6', admin: 'Fanta Camara', action: 'A répondu au ticket', cible: 'TK-2043', date: iso(3 * DAY) },
  ]
  const connexions: ConnexionAdmin[] = [
    { id: 'c1', admin: 'Mohamed Sylla', appareil: 'Chrome sur Windows', ip: '41.77.•.•', date: iso(8 * MIN), ok: true },
    { id: 'c2', admin: 'Fanta Camara', appareil: 'Safari sur iPhone', ip: '41.77.•.•', date: iso(2 * 60 * MIN), ok: true },
    { id: 'c3', admin: 'Inconnu (aicha@sila.app)', appareil: 'Chrome sur Android', ip: '105.2.•.•', date: iso(5 * 60 * MIN), ok: false },
    { id: 'c4', admin: 'Boubacar Diallo', appareil: 'Firefox sur Linux', ip: '41.77.•.•', date: iso(9 * 60 * MIN), ok: true },
  ]
  return { acces, comptes, sessions, journal, connexions }
}

/* ------------------------------------------------------------------ */
/* Analytics avancés                                                   */
/* ------------------------------------------------------------------ */

export async function getAnalytics() {
  const [users, formules, series, geo] = await Promise.all([getUsersAdmin(), getFormules(), getSeries(), getGeographie()])
  const payants = users.filter((u) => OFFRE_PRIX_GNF[u.offre] > 0).length
  const rand = seeded(21)
  const mois = series.mois
  const usageFonctions = [
    { nom: 'Trafic en direct', sessions: 1280 },
    { nom: 'Itinéraires', sessions: 940 },
    { nom: 'Axes', sessions: 760 },
    { nom: 'Statistiques', sessions: 410 },
    { nom: 'Prévisions', sessions: 330 },
    { nom: 'Flotte', sessions: 190 },
  ]
  const activiteQuotidienne = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(ADMIN_NOW - (29 - i) * DAY)
    return { jour: `${d.getUTCDate()}/${d.getUTCMonth() + 1}`, actifs: Math.round(users.length * (0.35 + (i / 29) * 0.2 + rand() * 0.08)) }
  })
  return {
    conversion: (payants / users.length) * 100,
    mrr: mois[mois.length - 1].revenus,
    renouvellement: 81.4,
    resiliation: 6.2,
    usageFonctions,
    activiteQuotidienne,
    parAbonnement: formules.map((f) => ({ nom: f.nom, abonnes: f.abonnes, revenus: f.revenus })),
    parPays: ['Guinée', 'Sénégal', 'Côte d’Ivoire', 'RD Congo'].map((p) => ({ nom: p, utilisateurs: users.filter((u) => u.pays === p).length, revenus: users.filter((u) => u.pays === p).reduce((s, u) => s + OFFRE_PRIX_GNF[u.offre], 0) })),
    parVille: geo.villes.map((v) => ({ nom: v.nom, utilisateurs: v.utilisateurs, revenus: v.revenus })),
  }
}
