import 'server-only'
import { OFFRE_LABEL, OFFRE_PRIX_GNF, type OffreId } from '@/lib/admin-data'
import type {
  AdminAccount,
  Anomalie,
  AxeAdmin,
  ConnexionAdmin,
  DemandeTransport,
  Entreprise,
  Formule,
  JournalLigne,
  KpiData,
  ModePaiement,
  NotificationEnvoyee,
  Plage,
  PointCroissance,
  Promo,
  Role,
  ServiceStatus,
  SessionAdmin,
  StatutCompte,
  StatutTransaction,
  Ticket,
  Transaction,
  UserAdmin,
  Ville,
  Zone,
} from '@/lib/admin-extra'
import { TRONCONS } from '@/lib/sila-network'
import { getAdminStats, getEvenements, getUtilisateurs } from './admin-data'
import { pool } from './db'

const JOUR = 24 * 60 * 60 * 1000

/* ------------------------------------------------------------------ */
/* Utilisateurs                                                        */
/* ------------------------------------------------------------------ */

export async function getUsersAdmin(): Promise<UserAdmin[]> {
  const { rows } = await pool.query<{
    id: string
    nom: string
    telephone: string
    commune: string | null
    pays: string
    ville: string
    offre: OffreId
    statut: StatutCompte
    motif: string | null
    inscrit_le: Date
    derniere_connexion: Date | null
    trajets: string
    km: string
  }>(
    `SELECT u.id, u.nom, u.telephone, u.commune, u.pays, u.ville, u.offre, u.statut, u.motif,
            u.inscrit_le, u.derniere_connexion,
            COALESCE(t.nb, 0) AS trajets, COALESCE(t.km, 0) AS km
     FROM utilisateurs u
     LEFT JOIN (
       SELECT utilisateur_id, count(*) AS nb, COALESCE(sum(distance_km), 0) AS km
       FROM trajets GROUP BY utilisateur_id
     ) t ON t.utilisateur_id = u.id
     ORDER BY u.inscrit_le DESC`,
  )
  return rows.map((u) => ({
    id: u.id,
    nom: u.nom || 'Compte sans nom',
    telephone: u.telephone,
    commune: u.commune ?? '—',
    offre: u.offre,
    inscritLe: u.inscrit_le.toISOString(),
    derniereConnexion: (u.derniere_connexion ?? u.inscrit_le).toISOString(),
    actif: Boolean(u.derniere_connexion && Date.now() - u.derniere_connexion.getTime() < JOUR),
    pays: u.pays,
    ville: u.ville,
    statut: u.statut,
    motif: u.motif ?? undefined,
    trajets: Number(u.trajets),
    km: Math.round(Number(u.km)),
  }))
}

/* ------------------------------------------------------------------ */
/* Séries de croissance                                                */
/* ------------------------------------------------------------------ */

const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

type Tranche = { label: string; debut: number; fin: number }

function tranches(plage: Plage): Tranche[] {
  const now = Date.now()
  const out: Tranche[] = []
  if (plage === 'jour') {
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now - i * JOUR)
      const debut = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
      out.push({ label: `${d.getUTCDate()} ${MOIS_COURTS[d.getUTCMonth()]}`, debut, fin: debut + JOUR })
    }
  } else if (plage === 'semaine') {
    for (let i = 11; i >= 0; i--) {
      const fin = now - i * 7 * JOUR
      out.push({ label: `S${Math.ceil((fin - Date.UTC(2025, 11, 29)) / (7 * JOUR))}`, debut: fin - 7 * JOUR, fin })
    }
  } else if (plage === 'mois') {
    const d = new Date()
    for (let i = 11; i >= 0; i--) {
      const debut = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1)
      const fin = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i + 1, 1)
      out.push({ label: MOIS_COURTS[new Date(debut).getUTCMonth()], debut, fin })
    }
  } else {
    const annee = new Date().getUTCFullYear()
    for (let i = 2; i >= 0; i--) {
      out.push({ label: String(annee - i), debut: Date.UTC(annee - i, 0, 1), fin: Date.UTC(annee - i + 1, 0, 1) })
    }
  }
  return out
}

export async function getSeries() {
  const [users, abonnements, trajets, connexions] = await Promise.all([
    pool.query<{ inscrit_le: Date }>(`SELECT inscrit_le FROM utilisateurs`),
    // Les abonnements issus de paiements de test ne sont pas des recettes réelles.
    pool.query<{ debut: Date; montant_gnf: string }>(
      `SELECT a.debut, a.montant_gnf FROM abonnements a
       WHERE a.statut = 'actif'
         AND NOT EXISTS (SELECT 1 FROM paiements p WHERE p.abonnement_id = a.id AND p.environnement = 'test')`,
    ),
    pool.query<{ debut: Date }>(`SELECT debut FROM trajets`),
    pool.query<{ date: Date; utilisateur_id: string | null }>(`SELECT date, utilisateur_id FROM connexions WHERE statut = 'reussie'`),
  ])

  const inscrits = users.rows.map((r) => r.inscrit_le.getTime())
  const paie = abonnements.rows.map((r) => ({ t: r.debut.getTime(), m: Number(r.montant_gnf) }))
  const trajetsTs = trajets.rows.map((r) => r.debut.getTime())

  const construire = (plage: Plage): PointCroissance[] =>
    tranches(plage).map((tr) => {
      const actifs = new Set(
        connexions.rows.filter((c) => {
          const t = c.date.getTime()
          return t >= tr.debut && t < tr.fin && c.utilisateur_id
        }).map((c) => c.utilisateur_id),
      )
      return {
        label: tr.label,
        utilisateurs: inscrits.filter((t) => t < tr.fin).length,
        nouveaux: inscrits.filter((t) => t >= tr.debut && t < tr.fin).length,
        revenus: paie.filter((p) => p.t >= tr.debut && p.t < tr.fin).reduce((s, p) => s + p.m, 0),
        trajets: trajetsTs.filter((t) => t >= tr.debut && t < tr.fin).length,
        actifs: actifs.size,
      }
    })

  const plages: Plage[] = ['jour', 'semaine', 'mois', 'annee']
  return Object.fromEntries(plages.map((p) => [p, construire(p)])) as Record<Plage, PointCroissance[]>
}

/* ------------------------------------------------------------------ */
/* Tableau de bord                                                     */
/* ------------------------------------------------------------------ */

export async function getServices(): Promise<ServiceStatus[]> {
  const debut = Date.now()
  let dbOk = true
  try {
    await pool.query('SELECT 1')
  } catch {
    dbOk = false
  }
  const latenceDb = Date.now() - debut
  return [
    { id: 'web', nom: 'Application web', statut: 'ok', latenceMs: 0, uptime: 100 },
    { id: 'api', nom: 'API Sila', statut: 'ok', latenceMs: 0, uptime: 100 },
    { id: 'db', nom: 'Base de données PostgreSQL', statut: dbOk ? 'ok' : 'panne', latenceMs: latenceDb, uptime: dbOk ? 100 : 0 },
    { id: 'pay-om', nom: 'Paiements Orange Money (simulation)', statut: 'degrade', latenceMs: 0, uptime: 0 },
    { id: 'pay-mtn', nom: 'Paiements MTN MoMo (simulation)', statut: 'degrade', latenceMs: 0, uptime: 0 },
    { id: 'sms', nom: 'Notifications SMS (simulation)', statut: 'degrade', latenceMs: 0, uptime: 0 },
  ]
}

export async function getDashboard() {
  const [stats, users, series, events, services] = await Promise.all([getAdminStats(), getUsersAdmin(), getSeries(), getEvenements(), getServices()])
  const mois = series.mois
  const dernier = mois[mois.length - 1]
  const precedent = mois[mois.length - 2] ?? dernier
  const pct = (a: number, b: number) => (b === 0 ? 0 : Math.round(((a - b) / b) * 1000) / 10)
  const spark = (cle: keyof PointCroissance) => series.jour.map((p) => p[cle] as number)

  const nouveaux7j = users.filter((u) => Date.now() - new Date(u.inscritLe).getTime() < 7 * JOUR).length
  const enLigne = users.filter((u) => Date.now() - new Date(u.derniereConnexion).getTime() < 120 * 60 * 1000).length
  const payants = users.filter((u) => OFFRE_PRIX_GNF[u.offre] > 0).length
  const trajets = users.reduce((s, u) => s + u.trajets, 0)
  const km = users.reduce((s, u) => s + u.km, 0)
  const revenusTotaux = mois.reduce((s, p) => s + p.revenus, 0)

  const kpis: KpiData[] = [
    { id: 'users', label: 'Utilisateurs', value: stats.inscrits, format: 'nombre', delta: pct(dernier.utilisateurs, precedent.utilisateurs), spark: spark('utilisateurs'), icon: 'users' },
    { id: 'actifs', label: 'Utilisateurs actifs', value: users.filter((u) => u.actif).length, format: 'nombre', delta: 0, spark: spark('actifs'), icon: 'activity' },
    { id: 'nouveaux', label: 'Nouveaux inscrits (7 j)', value: nouveaux7j, format: 'nombre', delta: pct(nouveaux7j, Math.max(0, nouveaux7j - dernier.nouveaux)), spark: spark('nouveaux'), icon: 'userplus' },
    { id: 'live', label: 'Connectés en ce moment', value: enLigne, format: 'nombre', delta: 0, spark: spark('actifs'), icon: 'radio' },
    { id: 'payants', label: 'Abonnements payants', value: payants, format: 'nombre', delta: 0, spark: spark('actifs'), icon: 'card' },
    { id: 'revtotal', label: 'Revenus totaux', value: revenusTotaux, format: 'gnf', delta: pct(dernier.revenus, precedent.revenus), spark: spark('revenus'), icon: 'wallet' },
    { id: 'revmois', label: 'Revenus du mois', value: dernier.revenus, format: 'gnf', delta: pct(dernier.revenus, precedent.revenus), spark: mois.map((p) => p.revenus), icon: 'banknote' },
    { id: 'trajets', label: 'Trajets collectés', value: trajets, format: 'nombre', delta: pct(dernier.trajets, precedent.trajets), spark: spark('trajets'), icon: 'route' },
    { id: 'km', label: 'Kilomètres analysés', value: km, format: 'km', delta: 0, spark: spark('trajets'), icon: 'gauge' },
    { id: 'villes', label: 'Villes couvertes', value: new Set(users.map((u) => u.ville)).size, format: 'nombre', delta: 0, spark: spark('utilisateurs'), icon: 'globe' },
    { id: 'signalements', label: 'Signalements', value: 0, format: 'nombre', delta: 0, spark: spark('actifs'), icon: 'alert' },
  ]

  return { kpis, series, events: events.slice(0, 8), services }
}

/* ------------------------------------------------------------------ */
/* Abonnements                                                         */
/* ------------------------------------------------------------------ */

const PLAN_FONCTIONS: Record<OffreId, boolean[]> = {
  standard: [true, true, false, false, false, false, false, false],
  ultime: [true, true, true, true, true, false, false, false],
  pro: [true, true, true, true, true, true, true, true],
  data: [true, true, false, false, false, false, false, true],
}

export async function getFormules(): Promise<Formule[]> {
  const users = await getUsersAdmin()
  const { rows } = await pool.query<{ offre: OffreId; actifs: string; revenus: string }>(
    `SELECT a.offre, count(*) AS actifs, COALESCE(sum(a.montant_gnf), 0) AS revenus
     FROM abonnements a
     WHERE a.statut = 'actif' AND a.fin > now()
       AND NOT EXISTS (SELECT 1 FROM paiements p WHERE p.abonnement_id = a.id AND p.environnement = 'test')
     GROUP BY a.offre`,
  )
  const actifsMap = new Map(rows.map((r) => [r.offre, { actifs: Number(r.actifs), revenus: Number(r.revenus) }]))

  return (Object.keys(OFFRE_LABEL) as OffreId[]).map((id) => {
    const abonnes = users.filter((u) => u.offre === id).length
    const actifs = actifsMap.get(id)?.actifs ?? 0
    return {
      id,
      nom: id === 'pro' ? 'Sila Flotte Pro' : `Sila ${OFFRE_LABEL[id]}`,
      prixGnf: OFFRE_PRIX_GNF[id],
      actif: true,
      abonnes,
      actifs,
      expires: Math.max(0, abonnes - actifs),
      renouvellements: 0,
      resiliations: 0,
      revenus: actifsMap.get(id)?.revenus ?? 0,
      fonctions: Object.fromEntries(FONCTIONS_MAP.map((f, i) => [f, PLAN_FONCTIONS[id][i]])),
    }
  })
}

const FONCTIONS_MAP = [
  'Trafic en direct',
  'Axes et itinéraires',
  'Statistiques et analyses',
  'Analyse carburant en GNF',
  'Rapport WhatsApp, SMS, e-mail',
  'Multi-véhicules',
  'Tableau de bord entreprise',
  'Export des données',
]

/* ------------------------------------------------------------------ */
/* Finances                                                            */
/* ------------------------------------------------------------------ */

const STATUT_PAIEMENT: Record<string, StatutTransaction> = {
  en_attente: 'en-attente',
  en_cours: 'en-attente',
  reussi: 'reussie',
  echoue: 'echouee',
  annule: 'annulee',
  expire: 'expiree',
  erreur: 'erreur',
}

const MOYEN_PAIEMENT: Record<string, ModePaiement> = {
  orange_money: 'Orange Money',
  mtn_momo: 'MTN MoMo',
  paycard: 'PayCard',
  cc: 'Carte bancaire',
  kulu: 'Kulu',
  soutra_money: 'Soutra Money',
  akiba: 'Akiba',
}

/** Transactions Chap Chap Pay réelles (table paiements), jamais simulées. */
export async function getTransactions(): Promise<Transaction[]> {
  const { rows } = await pool.query<{
    id: string
    reference_interne: string
    reference_ccp: string | null
    utilisateur: string
    offre: OffreId
    montant_gnf: string
    moyen_paiement: string | null
    statut: string
    cree_le: Date
  }>(
    `SELECT p.id, p.reference_interne, p.reference_ccp, u.nom AS utilisateur, p.offre,
            p.montant_gnf, p.moyen_paiement, p.statut, p.cree_le
     FROM paiements p JOIN utilisateurs u ON u.id = p.utilisateur_id
     ORDER BY p.cree_le DESC LIMIT 300`,
  )
  return rows.map((r) => ({
    id: r.reference_interne,
    referenceCcp: r.reference_ccp ?? undefined,
    utilisateur: r.utilisateur || 'Compte sans nom',
    offre: r.offre,
    montant: Number(r.montant_gnf),
    mode: (r.moyen_paiement && MOYEN_PAIEMENT[r.moyen_paiement]) || 'Non précisé',
    statut: STATUT_PAIEMENT[r.statut] ?? 'erreur',
    date: r.cree_le.toISOString(),
  }))
}

/* ------------------------------------------------------------------ */
/* Trafic (jeu de données réseau intégré)                              */
/* ------------------------------------------------------------------ */

export async function getAxesAdmin(): Promise<AxeAdmin[]> {
  const { rows } = await pool.query<{ axe: string; contributeurs: string; mesures: string; derniere: Date | null }>(
    `SELECT axe, count(DISTINCT utilisateur_id) AS contributeurs, count(*) AS mesures, max(recu_le) AS derniere
     FROM segments_mesures GROUP BY axe`,
  )
  const parAxe = new Map(rows.map((r) => [r.axe, r]))

  return TRONCONS.map((t) => {
    const stats = parAxe.get(t.code)
    return {
      code: t.code,
      nom: t.label ?? `${t.depart} → ${t.arrivee}`,
      groupe: t.name,
      etat: t.etat,
      distance: t.distance,
      contributeurs: Number(stats?.contributeurs ?? 0),
      kmCollectes: Number(stats?.mesures ?? 0),
      derniereCollecte: (stats?.derniere ?? new Date(0)).toISOString(),
      calibration: 0,
      instrumente: Boolean(stats),
    }
  })
}

export async function getTraficStats() {
  const { rows } = await pool.query<{ jour: Date; mesures: string; contributeurs: string }>(
    `SELECT date_trunc('day', recu_le) AS jour, count(*) AS mesures, count(DISTINCT utilisateur_id) AS contributeurs
     FROM segments_mesures WHERE recu_le > now() - interval '14 days' GROUP BY 1 ORDER BY 1`,
  )
  const parJour = new Map(rows.map((r) => [r.jour.toISOString().slice(0, 10), r]))
  const collectes = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.now() - (13 - i) * JOUR)
    const r = parJour.get(d.toISOString().slice(0, 10))
    return { jour: `${d.getUTCDate()}/${d.getUTCMonth() + 1}`, km: Number(r?.mesures ?? 0), contributeurs: Number(r?.contributeurs ?? 0) }
  })
  const algo = collectes.map((c) => ({ jour: c.jour, precision: c.km > 0 ? 100 : 0, erreurMin: 0 }))
  const anomalies: Anomalie[] = []
  return { collectes, algo, anomalies }
}

/* ------------------------------------------------------------------ */
/* Géographie                                                          */
/* ------------------------------------------------------------------ */

export async function getGeographie() {
  const users = await getUsersAdmin()
  const groupes = new Map<string, { pays: string; utilisateurs: number; revenus: number }>()
  for (const u of users) {
    const cle = u.ville || '—'
    const g = groupes.get(cle) ?? { pays: u.pays, utilisateurs: 0, revenus: 0 }
    g.utilisateurs += 1
    g.revenus += OFFRE_PRIX_GNF[u.offre]
    groupes.set(cle, g)
  }
  const villes: Ville[] = [...groupes.entries()].map(([nom, g]) => ({
    id: nom.toLowerCase(),
    nom,
    pays: g.pays,
    statut: nom === 'Conakry' ? 'actif' : 'pilote',
    utilisateurs: g.utilisateurs,
    trajets: 0,
    axes: nom === 'Conakry' ? TRONCONS.length : 0,
    revenus: g.revenus,
  }))
  const zones: Zone[] = [...new Set(TRONCONS.map((t) => t.name))].map((nom, i) => ({
    id: `z-${i}`,
    nom,
    ville: 'Conakry',
    actif: true,
    axes: TRONCONS.filter((t) => t.name === nom).length,
  }))
  return { villes, zones }
}

/* ------------------------------------------------------------------ */
/* Flottes                                                             */
/* ------------------------------------------------------------------ */

export async function getFlottes() {
  const [entreprises, demandes] = await Promise.all([
    pool.query<{
      id: string
      nom: string
      telephone: string
      ville: string | null
      created_at: Date
      proprietaire: string
      vehicules: string
      demandes: string
      traitees: string
      abonnement: string | null
      statut_verification: string
      motif_statut: string | null
      rccm: string | null
      nif: string | null
      responsable_nom: string | null
      whatsapp: string | null
    }>(
      `SELECT e.id, e.nom, e.telephone, e.ville, e.created_at, u.nom AS proprietaire,
              e.statut_verification, e.motif_statut, e.rccm, e.nif, e.responsable_nom, e.whatsapp,
              (SELECT count(*) FROM flotte_vehicules v WHERE v.entreprise_id = e.id AND v.supprime_le IS NULL) AS vehicules,
              (SELECT count(*) FROM transport_demandes d WHERE d.entreprise_id = e.id) AS demandes,
              (SELECT count(*) FROM transport_demandes d WHERE d.entreprise_id = e.id AND d.statut IN ('acceptee', 'terminee')) AS traitees,
              (SELECT a.statut FROM flotte_abonnements a WHERE a.entreprise_id = e.id AND a.fin > now() ORDER BY a.fin DESC LIMIT 1) AS abonnement
       FROM flotte_entreprises e LEFT JOIN utilisateurs u ON u.id::text = e.proprietaire_id
       ORDER BY e.created_at DESC`,
    ),
    pool.query<{ id: string; entreprise: string | null; depart: string; destination: string; created_at: Date; statut: string }>(
      `SELECT d.id, e.nom AS entreprise, d.depart, d.destination, d.created_at, d.statut
       FROM transport_demandes d LEFT JOIN flotte_entreprises e ON e.id = d.entreprise_id
       ORDER BY d.created_at DESC LIMIT 50`,
    ),
  ])

  const liste: Entreprise[] = entreprises.rows.map((e) => ({
    id: e.id,
    nom: e.nom,
    contact: e.proprietaire || '—',
    telephone: e.telephone,
    ville: e.ville ?? '—',
    vehicules: Number(e.vehicules),
    abonnement: e.abonnement === 'actif' ? 'actif' : 'expire',
    statut: e.statut_verification === 'suspendue' || e.statut_verification === 'refusee' ? 'suspendue' : 'active',
    inscritLe: e.created_at.toISOString(),
    demandes: Number(e.demandes),
    traitees: Number(e.traitees),
    statutVerification: e.statut_verification,
    motif: e.motif_statut,
    rccm: e.rccm,
    nif: e.nif,
    responsable: e.responsable_nom,
    whatsapp: e.whatsapp,
  }))

  const demandesListe: DemandeTransport[] = demandes.rows.map((d) => ({
    id: d.id,
    entreprise: d.entreprise ?? 'Non attribuée',
    trajet: `${d.depart} → ${d.destination}`,
    date: d.created_at.toISOString(),
    statut: d.statut === 'terminee' || d.statut === 'acceptee' ? 'traitee' : d.statut === 'en-attente' ? 'non-traitee' : 'en-cours',
  }))

  return { entreprises: liste, demandes: demandesListe }
}

/* ------------------------------------------------------------------ */
/* Notifications, support, promotions (aucune donnée pour l'instant)   */
/* ------------------------------------------------------------------ */

export async function getNotifications(): Promise<NotificationEnvoyee[]> {
  return []
}

export async function getSupport(): Promise<Ticket[]> {
  return []
}

export async function getPromos(): Promise<Promo[]> {
  return []
}

/* ------------------------------------------------------------------ */
/* Monitoring                                                          */
/* ------------------------------------------------------------------ */

export async function getMonitoring() {
  const debut = Date.now()
  let ok = true
  try {
    await pool.query('SELECT 1')
  } catch {
    ok = false
  }
  const latenceDb = Date.now() - debut
  const heure = new Date().getUTCHours()
  const latence = Array.from({ length: 24 }, (_, h) => ({ heure: `${String(h).padStart(2, '0')} h`, api: h === heure ? 0 : 0, db: h === heure ? latenceDb : 0 }))
  const erreurs = Array.from({ length: 24 }, (_, h) => ({ heure: `${String(h).padStart(2, '0')} h`, erreurs: 0 }))
  const incidents = ok
    ? []
    : [{ id: 'db', titre: 'Base de données injoignable', gravite: 'elevee' as const, debut: new Date().toISOString(), duree: 'en cours', resolu: false }]
  const sauvegardes: { id: string; type: string; date: string; taille: string; ok: boolean }[] = []
  const versions = [
    { nom: 'Application web (PWA)', version: '1.0.0', date: new Date().toISOString() },
    { nom: 'Base de données', version: 'PostgreSQL 16', date: new Date().toISOString() },
  ]
  return { latence, erreurs, incidents, sauvegardes, versions }
}

/* ------------------------------------------------------------------ */
/* Sécurité                                                            */
/* ------------------------------------------------------------------ */

export async function getSecurite() {
  const [admins, connexions, journal] = await Promise.all([
    pool.query<{ id: string; nom: string; telephone: string; derniere_connexion: Date | null; statut: string }>(
      `SELECT id, nom, telephone, derniere_connexion, statut FROM utilisateurs WHERE role = 'admin' ORDER BY nom`,
    ),
    pool.query<{ id: string; nom: string | null; appareil: string | null; date: Date; statut: string }>(
      `SELECT c.id, u.nom, c.appareil, c.date, c.statut
       FROM connexions c LEFT JOIN utilisateurs u ON u.id = c.utilisateur_id
       ORDER BY c.date DESC LIMIT 50`,
    ),
    pool.query<{ id: string; admin: string | null; action: string; detail: string | null; date: Date }>(
      `SELECT e.id, u.nom AS admin, e.action, e.detail, e.date
       FROM evenements e LEFT JOIN utilisateurs u ON u.id = e.utilisateur_id
       ORDER BY e.date DESC LIMIT 50`,
    ),
  ])

  const comptes: AdminAccount[] = admins.rows.map((a) => ({
    id: a.id,
    nom: a.nom || 'Administrateur',
    email: '',
    role: 'Super Admin' as Role,
    deuxFacteurs: false,
    derniereConnexion: (a.derniere_connexion ?? new Date()).toISOString(),
    actif: a.statut === 'actif',
  }))

  const sessions: SessionAdmin[] = connexions.rows.slice(0, 10).map((c, i) => ({
    id: c.id,
    appareil: c.appareil ?? 'Application web',
    lieu: 'Conakry, Guinée',
    ip: '—',
    date: c.date.toISOString(),
    courante: i === 0,
  }))

  const journalLignes: JournalLigne[] = journal.rows.map((j) => ({
    id: j.id,
    admin: j.admin || 'Système',
    action: j.action,
    cible: j.detail ?? '',
    date: j.date.toISOString(),
  }))

  const connexionsAdmin: ConnexionAdmin[] = connexions.rows.map((c) => ({
    id: c.id,
    admin: c.nom || 'Compte inconnu',
    appareil: c.appareil ?? 'Application web',
    ip: '—',
    date: c.date.toISOString(),
    ok: c.statut === 'reussie',
  }))

  const acces: Record<Role, string[]> = {
    'Super Admin': MODULES,
    'Admin financier': ['Tableau de bord', 'Abonnements', 'Finances', 'Promotions'],
    'Admin utilisateurs': ['Tableau de bord', 'Utilisateurs', 'Flottes', 'Géographie'],
    'Admin technique': ['Tableau de bord', 'Trafic et données', 'Géographie', 'Monitoring'],
    'Admin support': ['Tableau de bord', 'Utilisateurs', 'Notifications', 'Support'],
    'Admin commercial': ['Tableau de bord', 'Abonnements', 'Flottes', 'Notifications', 'Promotions'],
  }

  return { acces, comptes, sessions, journal: journalLignes, connexions: connexionsAdmin }
}

const MODULES = ['Tableau de bord', 'Utilisateurs', 'Abonnements', 'Finances', 'Trafic et données', 'Géographie', 'Flottes', 'Notifications', 'Support', 'Promotions', 'Monitoring', 'Sécurité']

/* ------------------------------------------------------------------ */
/* Analytics                                                           */
/* ------------------------------------------------------------------ */

export async function getAnalytics() {
  const [users, formules, series, geo] = await Promise.all([getUsersAdmin(), getFormules(), getSeries(), getGeographie()])
  const payants = users.filter((u) => OFFRE_PRIX_GNF[u.offre] > 0).length
  const mois = series.mois
  const activiteQuotidienne = series.jour.map((p) => ({ jour: p.label, actifs: p.actifs }))
  return {
    conversion: users.length ? (payants / users.length) * 100 : 0,
    mrr: mois[mois.length - 1]?.revenus ?? 0,
    renouvellement: 0,
    resiliation: 0,
    usageFonctions: [
      { nom: 'Trafic en direct', sessions: 0 },
      { nom: 'Itinéraires', sessions: 0 },
      { nom: 'Axes', sessions: 0 },
      { nom: 'Statistiques', sessions: 0 },
      { nom: 'Prévisions', sessions: 0 },
      { nom: 'Flotte', sessions: 0 },
    ],
    activiteQuotidienne,
    parAbonnement: formules.map((f) => ({ nom: f.nom, abonnes: f.abonnes, revenus: f.revenus })),
    parPays: [...new Set(users.map((u) => u.pays))].map((p) => ({
      nom: p,
      utilisateurs: users.filter((u) => u.pays === p).length,
      revenus: users.filter((u) => u.pays === p).reduce((s, u) => s + OFFRE_PRIX_GNF[u.offre], 0),
    })),
    parVille: geo.villes.map((v) => ({ nom: v.nom, utilisateurs: v.utilisateurs, revenus: v.revenus })),
  }
}
