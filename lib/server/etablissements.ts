import 'server-only'
import { pool } from './db'
import type { Etablissement } from '@/lib/etablissements-types'
import { REPERTOIRE_CLIENT } from '@/lib/etablissements-repertoire'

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

const normaliser = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
const cle = (e: Etablissement) => e.categorie + ':' + normaliser(e.nom)
const valide = (e: Etablissement) => Number.isFinite(e.lat) && Number.isFinite(e.lng) && e.lat >= -90 && e.lat <= 90 && e.lng >= -180 && e.lng <= 180

export async function listerEtablissements(opts: { categorie?: string; q?: string; limite?: number } = {}): Promise<Etablissement[]> {
  const params: unknown[] = []
  const clauses = ['publie']
  if (opts.categorie) {
    params.push(opts.categorie)
    clauses.push(`categorie = $${params.length}`)
  }
  const { rows } = await pool.query(`SELECT * FROM etablissements WHERE ${clauses.join(' AND ')} ORDER BY nom`, params)
  const base = rows.map(versEtablissement).filter(valide)
  const index = new Map(base.map(e => [cle(e), e]))
  for (const e of REPERTOIRE_CLIENT) {
    if (opts.categorie && e.categorie !== opts.categorie) continue
    // Ne pas écraser un établissement déjà publié dans PostgreSQL.
    if (!index.has(cle(e))) index.set(cle(e), e)
  }
  const terme = normaliser(opts.q ?? '')
  return [...index.values()].filter(e => !terme || normaliser([e.nom, e.adresse, e.quartier, e.commune].filter(Boolean).join(' ')).includes(terme))
    .sort((a,b) => a.nom.localeCompare(b.nom, 'fr')).slice(0, opts.limite ?? 1000)
}

export async function etablissementParId(id: string): Promise<Etablissement | null> {
  if (id.startsWith('pdf-')) return REPERTOIRE_CLIENT.find(e => e.id === id) ?? null
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  const { rows } = await pool.query('SELECT * FROM etablissements WHERE id = $1 AND publie', [id])
  const e = rows[0] ? versEtablissement(rows[0]) : null
  return e && valide(e) ? e : null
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
