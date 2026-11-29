import 'server-only'
import { Pool, type PoolClient } from 'pg'
import type { Commande, JournalEntree, Station } from '@/lib/portail-types'
import { ErreurPortail } from './regles'
import { PREFIXE, STATIONS_INITIALES, type CompteInterne, type Contexte, type PortailStore } from './store'

const g = globalThis as unknown as { __silaPool?: Pool; __silaPortailSeed?: Promise<void> }
const pool = (g.__silaPool ??= new Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.PG_POOL_MAX ?? 5),
  ssl: /sslmode=disable|localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? '') ? undefined : { rejectUnauthorized: false },
}))

// Chaque requête s'exécute dans une transaction qui expose le compte, son rôle et sa
// station aux politiques RLS (voir db/migrations/006_portail.sql).
async function tx<T>(ctx: Contexte, fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect()
  try {
    await c.query('BEGIN')
    await c.query(
      "SELECT set_config('app.portail_compte', $1, true), set_config('app.portail_role', $2, true), set_config('app.portail_station', $3, true)",
      [ctx.compteId, ctx.role, ctx.stationId ?? ''],
    )
    const r = await fn(c)
    await c.query('COMMIT')
    return r
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {})
    if (e && typeof e === 'object' && 'code' in e && (e as { code: string }).code === '23505')
      throw new ErreurPortail('Cet élément existe déjà.', 409)
    throw e
  } finally {
    c.release()
  }
}

const SYSTEME: Contexte = { compteId: 'systeme', role: 'systeme', stationId: null }

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
const iso = (d: unknown) => (d instanceof Date ? d.toISOString() : d ? String(d) : null)

const compte = (r: Row): CompteInterne => ({
  id: r.id,
  identifiant: r.identifiant,
  role: r.role,
  prenom: r.prenom,
  nom: r.nom,
  telephone: r.telephone,
  email: r.email ?? '',
  statut: r.statut,
  stationId: r.station_id,
  creeLe: iso(r.cree_le)!,
  derniereConnexion: iso(r.derniere_connexion),
  codeExpire: iso(r.code_expire),
  version: r.version,
  motDePasseHash: r.mot_de_passe_hash,
  codeHash: r.code_hash,
})

const station = (r: Row): Station => ({
  id: r.id,
  nom: r.nom,
  quartier: r.quartier,
  adresse: r.adresse,
  osmId: r.osm_id,
  active: r.active,
  essence: r.essence,
  gasoil: r.gasoil,
  majLe: iso(r.maj_le),
  majPar: r.maj_par,
})

const commande = (r: Row): Commande => ({
  id: r.id,
  stationId: r.station_id,
  reference: r.reference,
  client: r.client,
  articles: r.articles,
  montantGnf: Number(r.montant_gnf),
  statut: r.statut,
  creeLe: iso(r.cree_le)!,
  majLe: iso(r.maj_le)!,
})

const entree = (r: Row): JournalEntree => ({
  id: String(r.id),
  acteur: r.acteur,
  role: r.role,
  action: r.action,
  cible: r.cible,
  stationId: r.station_id,
  creeLe: iso(r.cree_le)!,
})

function premier<T>(rows: Row[], map: (r: Row) => T, message: string) {
  if (!rows[0]) throw new ErreurPortail(message, 404)
  return map(rows[0])
}

/** Insère les stations TotalEnergies connues de SILA si la table est vide. */
function stationsInitiales() {
  return (g.__silaPortailSeed ??= tx(SYSTEME, async (c) => {
    const { rows } = await c.query('SELECT count(*)::int AS n FROM portail_stations')
    if (rows[0].n > 0) return
    for (const s of STATIONS_INITIALES)
      await c.query(
        'INSERT INTO portail_stations (id, nom, quartier, adresse, osm_id) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',
        [s.id, s.nom, s.quartier, s.adresse, s.osmId],
      )
    await c.query("SELECT setval('portail_seq_station', $1)", [STATIONS_INITIALES.length])
  }).catch((e) => {
    g.__silaPortailSeed = undefined
    throw e
  }))
}

const COLONNES_COMPTE =
  'id, identifiant, role, prenom, nom, telephone, email, statut, station_id, cree_le, derniere_connexion, code_expire, version, mot_de_passe_hash, code_hash'
const COLONNES_STATION = 'id, nom, quartier, adresse, osm_id, active, essence, gasoil, maj_le, maj_par'

export const postgresPortail: PortailStore = {
  mode: 'postgres',

  async compteParIdentifiant(ctx, identifiant) {
    return tx(ctx, async (c) => {
      const { rows } = await c.query(`SELECT ${COLONNES_COMPTE} FROM portail_comptes WHERE identifiant = $1`, [
        identifiant.trim().toUpperCase(),
      ])
      return rows[0] ? compte(rows[0]) : null
    })
  },

  async compte(ctx, id) {
    return tx(ctx, async (c) => {
      const { rows } = await c.query(`SELECT ${COLONNES_COMPTE} FROM portail_comptes WHERE id = $1`, [id])
      return rows[0] ? compte(rows[0]) : null
    })
  },

  async comptes(ctx, role) {
    return tx(ctx, async (c) => {
      const { rows } = await c.query(`SELECT ${COLONNES_COMPTE} FROM portail_comptes WHERE role = $1 ORDER BY identifiant`, [role])
      return rows.map(compte)
    })
  },

  async creerCompte(ctx, n) {
    return tx(ctx, async (c) => {
      const seq = n.role === 'agent' ? 'portail_seq_agent' : 'portail_seq_total'
      const { rows } = await c.query(
        `INSERT INTO portail_comptes (identifiant, role, prenom, nom, telephone, email, station_id, code_hash, code_expire, cree_par)
         VALUES ($1 || '-' || lpad(nextval('${seq}')::text, 4, '0'), $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING ${COLONNES_COMPTE}`,
        [PREFIXE[n.role], n.role, n.prenom, n.nom, n.telephone, n.email, n.stationId, n.codeHash, n.codeExpire, ctx.compteId],
      )
      return compte(rows[0])
    })
  },

  async majCompte(ctx, id, m) {
    return tx(ctx, async (c) => {
      const sets: string[] = []
      const vals: unknown[] = [id]
      const set = (col: string, v: unknown) => {
        vals.push(v)
        sets.push(`${col} = $${vals.length}`)
      }
      if (m.statut !== undefined) set('statut', m.statut)
      if (m.stationId !== undefined) set('station_id', m.stationId)
      if (m.codeHash !== undefined) set('code_hash', m.codeHash)
      if (m.codeExpire !== undefined) set('code_expire', m.codeExpire)
      if (m.motDePasseHash !== undefined) set('mot_de_passe_hash', m.motDePasseHash)
      if (m.invaliderSessions) sets.push('version = version + 1')
      sets.push('maj_le = now()')
      const { rows } = await c.query(
        `UPDATE portail_comptes SET ${sets.join(', ')} WHERE id = $1 RETURNING ${COLONNES_COMPTE}`,
        vals,
      )
      return premier(rows, compte, 'Compte introuvable.')
    })
  },

  async noterConnexion(ctx, id) {
    await tx(ctx, (c) => c.query('UPDATE portail_comptes SET derniere_connexion = now() WHERE id = $1', [id]))
  },

  async stations(ctx) {
    await stationsInitiales()
    return tx(ctx, async (c) => (await c.query(`SELECT ${COLONNES_STATION} FROM portail_stations ORDER BY id`)).rows.map(station))
  },

  async station(ctx, id) {
    await stationsInitiales()
    return tx(ctx, async (c) => {
      const { rows } = await c.query(`SELECT ${COLONNES_STATION} FROM portail_stations WHERE id = $1`, [id])
      return rows[0] ? station(rows[0]) : null
    })
  },

  async creerStation(ctx, s) {
    await stationsInitiales()
    return tx(ctx, async (c) => {
      const { rows } = await c.query(
        `INSERT INTO portail_stations (id, nom, quartier, adresse)
         VALUES ('ST-' || lpad(nextval('portail_seq_station')::text, 4, '0'), $1, $2, $3)
         RETURNING ${COLONNES_STATION}`,
        [s.nom, s.quartier, s.adresse],
      )
      return station(rows[0])
    })
  },

  async majStation(ctx, id, m) {
    return tx(ctx, async (c) => {
      const { rows } = await c.query(
        `UPDATE portail_stations SET nom = coalesce($2, nom), quartier = coalesce($3, quartier),
           adresse = coalesce($4, adresse), active = coalesce($5, active)
         WHERE id = $1 RETURNING ${COLONNES_STATION}`,
        [id, m.nom ?? null, m.quartier ?? null, m.adresse ?? null, m.active ?? null],
      )
      return premier(rows, station, 'Station introuvable.')
    })
  },

  async majCarburant(ctx, id, carburant, disponible, par) {
    return tx(ctx, async (c) => {
      const col = carburant === 'essence' ? 'essence' : 'gasoil'
      const { rows } = await c.query(
        `UPDATE portail_stations SET ${col} = $2, maj_le = now(), maj_par = $3 WHERE id = $1 RETURNING ${COLONNES_STATION}`,
        [id, disponible, par],
      )
      return premier(rows, station, 'Station introuvable.')
    })
  },

  async commandes(ctx, stationId) {
    return tx(ctx, async (c) => {
      const { rows } = await c.query(
        `SELECT * FROM portail_commandes WHERE ($1::text IS NULL OR station_id = $1) ORDER BY cree_le DESC LIMIT 200`,
        [stationId],
      )
      return rows.map(commande)
    })
  },

  async majCommande(ctx, id, stationId, statut) {
    return tx(ctx, async (c) => {
      const { rows } = await c.query(
        'UPDATE portail_commandes SET statut = $3, maj_le = now() WHERE id = $1 AND station_id = $2 RETURNING *',
        [id, stationId, statut],
      )
      return premier(rows, commande, 'Commande introuvable.')
    })
  },

  async journaliser(ctx, e) {
    await tx(ctx, (c) =>
      c.query('INSERT INTO portail_journal (acteur_id, acteur, role, action, cible, station_id) VALUES ($1,$2,$3,$4,$5,$6)', [
        e.acteurId,
        e.acteur,
        e.role,
        e.action,
        e.cible,
        e.stationId,
      ]),
    )
  },

  async journal(ctx, f) {
    return tx(ctx, async (c) => {
      const { rows } = await c.query(
        `SELECT * FROM portail_journal
         WHERE ($1::text IS NULL OR acteur_id = $1) AND (NOT $2 OR role IN ('total_admin', 'agent'))
         ORDER BY cree_le DESC LIMIT $3`,
        [f.acteurId ?? null, !!f.espaceTotal, f.limite ?? 200],
      )
      return rows.map(entree)
    })
  },

  async disponibilites() {
    await stationsInitiales()
    const { rows } = await pool.query('SELECT * FROM portail_disponibilites()')
    return rows.map(station)
  },
}
