import 'server-only'
import { createHmac, randomUUID } from 'node:crypto'
import { cookies } from 'next/headers'
import { pool } from '@/lib/server/db'
import {
  CATEGORIES,
  DUREES,
  PROLONGATION_MINUTES,
  PUBLICATIONS_PAR_HEURE,
  SEUIL_MASQUAGE,
  dureesAutorisees,
  empreinte,
  filtrerPublication,
  type CategorieId,
  type InfoPublique,
  type NouvelleInfo,
} from '@/lib/sila-infos'
import { QUARTIERS_RELIES } from '@/lib/sila-route-planner'

// SILA INFOS persistant dans PostgreSQL (tables infos, infos_confirmations, infos_signalements).

const MIN = 60_000

type LigneInfo = {
  id: string
  categorie: CategorieId
  texte: string
  lieu: string
  cree_le: Date
  expire_le: Date
  auteur_hash: string
  confirmations: string
  confirme_moi: boolean
  signale_moi: boolean
}

// Identifiant interne sécurisé : un cookie aléatoire, haché avec un secret serveur.
// Il sert uniquement à limiter les abus. Il n'est jamais renvoyé aux clients.
const COOKIE = 'sila_aid'

export async function identifiantInterne() {
  const jar = await cookies()
  let brut = jar.get(COOKIE)?.value
  if (!brut) {
    brut = randomUUID()
    jar.set(COOKIE, brut, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 365 })
  }
  const secret = process.env.INFOS_SECRET ?? (process.env.NODE_ENV === 'production' ? null : 'sila-infos-secret-de-developpement')
  if (!secret) throw new Error('INFOS_SECRET manquant : definir cette variable en production')
  return createHmac('sha256', secret).update(brut).digest('hex')
}

function enPublic(l: LigneInfo, viewer: string): InfoPublique {
  return {
    id: l.id,
    categorie: l.categorie,
    texte: l.texte,
    lieu: l.lieu,
    creeLe: l.cree_le.toISOString(),
    expireLe: l.expire_le.toISOString(),
    confirmations: Number(l.confirmations),
    confirmeParMoi: l.confirme_moi,
    signaleParMoi: l.signale_moi,
    estMienne: l.auteur_hash === viewer,
  }
}

const SELECT_INFO = `
  SELECT i.id, i.categorie, i.texte, i.lieu, i.cree_le, i.expire_le, i.auteur_hash,
         (SELECT count(*) FROM infos_confirmations c WHERE c.info_id = i.id) AS confirmations,
         EXISTS (SELECT 1 FROM infos_confirmations c WHERE c.info_id = i.id AND c.auteur_hash = $1) AS confirme_moi,
         EXISTS (SELECT 1 FROM infos_signalements s WHERE s.info_id = i.id AND s.auteur_hash = $1) AS signale_moi
  FROM infos i`

export async function lister(viewer: string, cat?: string) {
  const { rows } = await pool.query<LigneInfo>(
    `${SELECT_INFO}
     WHERE NOT i.masquee AND i.expire_le > now() AND ($2::text IS NULL OR i.categorie = $2)
     ORDER BY i.cree_le DESC LIMIT 100`,
    [viewer, cat ?? null],
  )
  return rows.map((l) => enPublic(l, viewer))
}

export type Resultat<T> = { ok: true; data: T } | { ok: false; status: number; erreur: string }

export async function publier(viewer: string, entree: Partial<NouvelleInfo>): Promise<Resultat<InfoPublique>> {
  const cat = CATEGORIES.find((c) => c.id === entree.categorie)
  if (!cat) return { ok: false, status: 422, erreur: 'Choisissez une catégorie.' }
  if (!entree.lieu || !(QUARTIERS_RELIES as readonly string[]).includes(entree.lieu)) {
    return { ok: false, status: 422, erreur: 'Choisissez un quartier dans la liste.' }
  }
  const choix = dureesAutorisees(cat.id).find((d) => d.id === entree.duree) ?? DUREES.find((d) => d.id === cat.dureeDefaut)!
  const verdict = filtrerPublication(String(entree.texte ?? ''))
  if (!verdict.ok) return { ok: false, status: 422, erreur: verdict.raison }

  const { rows: recentes } = await pool.query<{ total: string }>(
    `SELECT count(*) AS total FROM infos WHERE auteur_hash = $1 AND cree_le > now() - interval '1 hour'`,
    [viewer],
  )
  if (Number(recentes[0]?.total ?? 0) >= PUBLICATIONS_PAR_HEURE) {
    return { ok: false, status: 429, erreur: 'Vous avez atteint la limite de publications pour cette heure. Réessayez plus tard.' }
  }

  const { rows: actives } = await pool.query<{ texte: string; lieu: string }>(
    `SELECT texte, lieu FROM infos WHERE NOT masquee AND expire_le > now()`,
  )
  const signature = empreinte(verdict.texte, entree.lieu)
  if (actives.some((i) => empreinte(i.texte, i.lieu) === signature)) {
    return { ok: false, status: 409, erreur: 'Cette information est déjà publiée. Confirmez-la plutôt dans le fil.' }
  }

  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO infos (categorie, texte, lieu, auteur_hash, expire_le)
     VALUES ($1, $2, $3, $4, now() + ($5 || ' minutes')::interval)
     RETURNING id`,
    [cat.id, verdict.texte, entree.lieu, viewer, choix.minutes],
  )
  const info = await lireInfo(rows[0].id, viewer)
  return info ? { ok: true, data: info } : { ok: false, status: 500, erreur: 'Publication impossible.' }
}

async function lireInfo(id: string, viewer: string) {
  const { rows } = await pool.query<LigneInfo>(`${SELECT_INFO} WHERE i.id = $2`, [viewer, id])
  return rows[0] ? enPublic(rows[0], viewer) : null
}

export async function confirmer(viewer: string, id: string): Promise<Resultat<InfoPublique>> {
  const { rows } = await pool.query<{ auteur_hash: string }>(
    `SELECT auteur_hash FROM infos WHERE id = $1 AND NOT masquee AND expire_le > now()`,
    [id],
  )
  const info = rows[0]
  if (!info) return { ok: false, status: 404, erreur: 'Cette information n’est plus disponible.' }
  if (info.auteur_hash === viewer) return { ok: false, status: 403, erreur: 'Vous ne pouvez pas confirmer votre propre publication.' }

  await pool.query(`INSERT INTO infos_confirmations (info_id, auteur_hash) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [id, viewer])
  await pool.query(
    `UPDATE infos SET expire_le = LEAST(expire_le + ($2 || ' minutes')::interval, cree_le + (expire_le - cree_le) * 2)
     WHERE id = $1`,
    [id, PROLONGATION_MINUTES],
  )
  const maj = await lireInfo(id, viewer)
  return maj ? { ok: true, data: maj } : { ok: false, status: 404, erreur: 'Cette information n’est plus disponible.' }
}

export async function signaler(viewer: string, id: string): Promise<Resultat<{ masquee: boolean }>> {
  const { rows } = await pool.query<{ auteur_hash: string }>(
    `SELECT auteur_hash FROM infos WHERE id = $1 AND NOT masquee AND expire_le > now()`,
    [id],
  )
  const info = rows[0]
  if (!info) return { ok: false, status: 404, erreur: 'Cette information n’est plus disponible.' }
  if (info.auteur_hash === viewer) return { ok: false, status: 403, erreur: 'Vous ne pouvez pas signaler votre propre publication.' }

  await pool.query(`INSERT INTO infos_signalements (info_id, auteur_hash) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [id, viewer])
  const { rows: compte } = await pool.query<{ total: string }>(`SELECT count(*) AS total FROM infos_signalements WHERE info_id = $1`, [id])
  const masquee = Number(compte[0]?.total ?? 0) >= SEUIL_MASQUAGE
  if (masquee) await pool.query(`UPDATE infos SET masquee = true WHERE id = $1`, [id])
  return { ok: true, data: { masquee } }
}
