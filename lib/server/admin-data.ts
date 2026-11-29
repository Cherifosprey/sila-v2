import 'server-only'
import { pool } from './db'
import type { Abonnement, AdminStats, Connexion, Evenement, OffreId, StatutAbonnement, Utilisateur } from '@/lib/admin-data'

// Lectures PostgreSQL de l'espace admin. Aucune donnée de démonstration.

type LigneUtilisateur = {
  id: string
  nom: string
  telephone: string
  commune: string | null
  offre: OffreId
  inscrit_le: Date
  derniere_connexion: Date | null
}

const JOUR = 24 * 60 * 60 * 1000

export async function getUtilisateurs(): Promise<Utilisateur[]> {
  const { rows } = await pool.query<LigneUtilisateur>(
    `SELECT id, nom, telephone, commune, offre, inscrit_le, derniere_connexion
     FROM utilisateurs ORDER BY inscrit_le DESC`,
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
  }))
}

export async function getConnexions(): Promise<Connexion[]> {
  const { rows } = await pool.query<{
    id: string
    utilisateur: string | null
    telephone: string
    appareil: string | null
    date: Date
    statut: 'reussie' | 'code_invalide'
  }>(
    `SELECT c.id, u.nom AS utilisateur, c.telephone, c.appareil, c.date, c.statut
     FROM connexions c LEFT JOIN utilisateurs u ON u.id = c.utilisateur_id
     ORDER BY c.date DESC LIMIT 300`,
  )
  return rows.map((c) => ({
    id: c.id,
    utilisateur: c.utilisateur || 'Compte inconnu',
    telephone: c.telephone,
    appareil: c.appareil ?? 'Application web',
    date: c.date.toISOString(),
    statut: c.statut === 'reussie' ? 'reussie' : 'code-invalide',
  }))
}

export async function getEvenements(): Promise<Evenement[]> {
  const { rows } = await pool.query<{ id: string; utilisateur: string | null; action: string; detail: string | null; date: Date }>(
    `SELECT e.id, u.nom AS utilisateur, e.action, e.detail, e.date
     FROM evenements e LEFT JOIN utilisateurs u ON u.id = e.utilisateur_id
     ORDER BY e.date DESC LIMIT 300`,
  )
  return rows.map((e) => ({
    id: e.id,
    utilisateur: e.utilisateur || 'Système',
    action: e.action,
    detail: e.detail ?? '',
    date: e.date.toISOString(),
  }))
}

const STATUTS: Record<string, StatutAbonnement> = {
  actif: 'actif',
  en_attente: 'en-attente',
  refuse: 'refuse',
  resilie: 'refuse',
}

export async function getAbonnements(): Promise<Abonnement[]> {
  const { rows } = await pool.query<{
    id: string
    utilisateur: string
    telephone: string
    offre: OffreId
    montant_gnf: string
    statut: string
    debut: Date
  }>(
    `SELECT a.id, u.nom AS utilisateur, u.telephone, a.offre, a.montant_gnf, a.statut, a.debut
     FROM abonnements a JOIN utilisateurs u ON u.id = a.utilisateur_id
     ORDER BY a.debut DESC LIMIT 300`,
  )
  return rows.map((a) => ({
    id: a.id,
    utilisateur: a.utilisateur || 'Compte sans nom',
    telephone: a.telephone,
    offre: a.offre,
    montantGnf: Number(a.montant_gnf),
    statut: STATUTS[a.statut] ?? 'en-attente',
    date: a.debut.toISOString(),
  }))
}

export async function getAdminStats(): Promise<AdminStats> {
  const [total, actifs, connexions, parOffre, revenus, semaine] = await Promise.all([
    pool.query<{ total: string }>(`SELECT count(*) AS total FROM utilisateurs`),
    pool.query<{ total: string }>(`SELECT count(*) AS total FROM utilisateurs WHERE derniere_connexion > now() - interval '1 day'`),
    pool.query<{ total: string }>(`SELECT count(*) AS total FROM connexions WHERE date > now() - interval '1 day'`),
    pool.query<{ offre: OffreId; total: string }>(`SELECT offre, count(*) AS total FROM utilisateurs GROUP BY offre`),
    pool.query<{ total: string | null }>(
      `SELECT COALESCE(sum(montant_gnf), 0) AS total FROM abonnements
       WHERE statut = 'actif' AND debut > date_trunc('month', now())`,
    ),
    pool.query<{ jour: Date; total: string }>(
      `SELECT date_trunc('day', inscrit_le) AS jour, count(*) AS total
       FROM utilisateurs WHERE inscrit_le > now() - interval '7 days'
       GROUP BY 1 ORDER BY 1`,
    ),
  ])

  const parOffreMap = new Map(parOffre.rows.map((r) => [r.offre, Number(r.total)]))
  const payants = (parOffreMap.get('ultime') ?? 0) + (parOffreMap.get('pro') ?? 0)
  const labels = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']
  const semaineMap = new Map(semaine.rows.map((r) => [r.jour.toISOString().slice(0, 10), Number(r.total)]))

  const inscriptions7j = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * JOUR)
    const cle = d.toISOString().slice(0, 10)
    return { jour: labels[d.getUTCDay()], total: semaineMap.get(cle) ?? 0 }
  })

  return {
    inscrits: Number(total.rows[0]?.total ?? 0),
    actifsAujourdhui: Number(actifs.rows[0]?.total ?? 0),
    connexions24h: Number(connexions.rows[0]?.total ?? 0),
    abonnesPayants: payants,
    revenuMensuelGnf: Number(revenus.rows[0]?.total ?? 0),
    parOffre: (['standard', 'ultime', 'pro', 'data'] as OffreId[]).map((offre) => ({ offre, total: parOffreMap.get(offre) ?? 0 })),
    inscriptions7j,
  }
}
