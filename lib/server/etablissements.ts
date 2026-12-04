import 'server-only'
import { pool } from './db'
import type { Etablissement } from '@/lib/etablissements-types'

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

const versEtablissement = (r: Row): Etablissement => ({
  id: r.id,
  nom: r.nom,
  categorie: r.categorie,
  description: r.description ?? null,
  adresse: r.adresse ?? null,
  quartier: r.quartier ?? null,
  commune: r.commune ?? null,
  lat: Number(r.lat),
  lng: Number(r.lng),
  telephone: r.telephone ?? null,
  whatsapp: r.whatsapp ?? null,
  siteWeb: r.site_web ?? null,
  horaires: r.horaires ?? null,
  services: r.services ?? [],
  photoUrl: r.photo_url ?? null,
  photoCredit: r.photo_credit ?? null,
  source: r.source,
  sourceUrl: r.source_url ?? null,
  verifieLe: r.verifie_le instanceof Date ? r.verifie_le.toISOString().slice(0, 10) : r.verifie_le ?? null,
  statut: r.statut,
})

export async function listerEtablissements(opts: { categorie?: string; q?: string; limite?: number } = {}): Promise<Etablissement[]> {
  const params: unknown[] = []
  const clauses = ['publie']
  if (opts.categorie) {
    params.push(opts.categorie)
    clauses.push(`categorie = $${params.length}`)
  }
  if (opts.q?.trim()) {
    params.push(`%${opts.q.trim()}%`)
    clauses.push(`(nom ILIKE $${params.length} OR coalesce(quartier, '') ILIKE $${params.length} OR coalesce(adresse, '') ILIKE $${params.length})`)
  }
  const limite = Math.min(Math.max(opts.limite ?? 80, 1), 200)
  const { rows } = await pool.query(
    `SELECT * FROM etablissements WHERE ${clauses.join(' AND ')} ORDER BY nom LIMIT ${limite}`,
    params,
  )
  return rows.map(versEtablissement)
}

export async function etablissementParId(id: string): Promise<Etablissement | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  const { rows } = await pool.query('SELECT * FROM etablissements WHERE id = $1 AND publie', [id])
  return rows[0] ? versEtablissement(rows[0]) : null
}

/** Entreprises de transport réellement référencées, mais non inscrites sur SILA. */
export async function entreprisesTransportReferencees(): Promise<Etablissement[]> {
  return listerEtablissements({ categorie: 'Entreprises de transport', limite: 60 })
}

export async function compterParCategorie(): Promise<Record<string, number>> {
  const { rows } = await pool.query<{ categorie: string; n: string }>(
    'SELECT categorie, count(*)::text AS n FROM etablissements WHERE publie GROUP BY categorie',
  )
  return Object.fromEntries(rows.map((r) => [r.categorie, Number(r.n)]))
}
