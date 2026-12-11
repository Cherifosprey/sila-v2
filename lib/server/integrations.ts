import 'server-only'
import type { LigneJournal, ModeIntegration, Prestataire, Statistiques } from '@/lib/integrations-types'
import { pool } from './db'

export type { LigneJournal, ModeIntegration, Prestataire, Statistiques }

// État des intégrations externes (Sakitoo SMS, Chap Chap Pay).
// Le mode effectif vient de la base dès qu'un administrateur l'a choisi ;
// sinon la variable d'environnement du prestataire fait foi.

const TTL_CACHE = 15_000
const cache = new Map<Prestataire, { mode: ModeIntegration; expire: number }>()

export function modeDepuisEnv(prestataire: Prestataire): ModeIntegration {
  const valeur = prestataire === 'sakitoo' ? process.env.SAKITOO_MODE : process.env.CHAPCHAP_MODE
  return valeur === 'production' ? 'production' : 'test'
}

/** Mode effectif : choix administrateur en base, sinon variable d'environnement. */
export async function modeIntegration(prestataire: Prestataire): Promise<ModeIntegration> {
  const enCache = cache.get(prestataire)
  if (enCache && enCache.expire > Date.now()) return enCache.mode
  try {
    const { rows } = await pool.query<{ mode: ModeIntegration; maj_par: string | null }>(
      `SELECT mode, maj_par FROM integrations_api WHERE prestataire = $1`,
      [prestataire],
    )
    const ligne = rows[0]
    const mode = ligne?.maj_par ? ligne.mode : modeDepuisEnv(prestataire)
    cache.set(prestataire, { mode, expire: Date.now() + TTL_CACHE })
    return mode
  } catch {
    return modeDepuisEnv(prestataire)
  }
}

export function oublierMode(prestataire: Prestataire) {
  cache.delete(prestataire)
}

export async function journaliser(
  prestataire: Prestataire | 'gnakrypay',
  type: 'test' | 'erreur' | 'mode' | 'webhook' | 'envoi' | 'verification',
  niveau: 'info' | 'succes' | 'erreur',
  message: string,
  detail: Record<string, unknown> = {},
) {
  try {
    await pool.query(
      `INSERT INTO integrations_journal (prestataire, type, niveau, message, detail)
       VALUES ($1, $2, $3, $4, $5)`,
      [prestataire, type, niveau, message.slice(0, 800), JSON.stringify(detail)],
    )
  } catch (erreur) {
    console.error('[integrations] journal indisponible', erreur instanceof Error ? erreur.message : erreur)
  }
}

export async function dernierTest(prestataire: Prestataire) {
  const { rows } = await pool.query<{ niveau: 'info' | 'succes' | 'erreur'; message: string; detail: { mode?: ModeIntegration }; cree_le: Date }>(
    `SELECT niveau, message, detail, cree_le FROM integrations_journal
     WHERE prestataire = $1 AND type = 'test'
     ORDER BY cree_le DESC LIMIT 1`,
    [prestataire],
  )
  const ligne = rows[0]
  if (!ligne) return null
  return {
    ok: ligne.niveau === 'succes',
    message: ligne.message,
    mode: ligne.detail?.mode ?? null,
    date: ligne.cree_le.toISOString(),
  }
}

export async function journalRecent(prestataire: Prestataire, limite = 12): Promise<LigneJournal[]> {
  const { rows } = await pool.query<{ id: string; type: string; niveau: 'info' | 'succes' | 'erreur'; message: string; cree_le: Date }>(
    `SELECT id, type, niveau, message, cree_le FROM integrations_journal
     WHERE prestataire = $1 AND type IN ('test', 'erreur', 'mode', 'webhook')
     ORDER BY cree_le DESC LIMIT $2`,
    [prestataire, limite],
  )
  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    niveau: r.niveau,
    message: r.message,
    creeLe: r.cree_le.toISOString(),
  }))
}

export async function statistiques(prestataire: Prestataire): Promise<Statistiques> {
  if (prestataire === 'sakitoo') {
    const { rows } = await pool.query<{ jour: string; mois: string; total: string; echecs: string }>(
      `SELECT
         count(*) FILTER (WHERE cree_le > now() - interval '24 hours') AS jour,
         count(*) FILTER (WHERE cree_le > now() - interval '30 days') AS mois,
         count(*) AS total,
         count(*) FILTER (WHERE utilise AND expire_le < now()) AS echecs
       FROM codes_sms WHERE fournisseur = 'sakitoo'`,
    )
    const r = rows[0]
    const { rows: erreurs } = await pool.query<{ total: string }>(
      `SELECT count(*) AS total FROM integrations_journal WHERE prestataire = 'sakitoo' AND niveau = 'erreur'`,
    )
    return [
      { label: 'Codes envoyés (24 h)', valeur: String(Number(r?.jour ?? 0)) },
      { label: 'Codes envoyés (30 j)', valeur: String(Number(r?.mois ?? 0)) },
      { label: 'Codes envoyés (total)', valeur: String(Number(r?.total ?? 0)) },
      { label: 'Erreurs enregistrées', valeur: String(Number(erreurs[0]?.total ?? 0)) },
    ]
  }

  const { rows } = await pool.query<{
    total: string
    reussis: string
    jour: string
    montant: string
    en_cours: string
  }>(
    `SELECT count(*) AS total,
            count(*) FILTER (WHERE statut = 'reussi') AS reussis,
            count(*) FILTER (WHERE cree_le > now() - interval '24 hours') AS jour,
            coalesce(sum(montant_gnf) FILTER (WHERE statut = 'reussi'), 0) AS montant,
            count(*) FILTER (WHERE statut IN ('en_attente', 'en_cours')) AS en_cours
     FROM paiements`,
  )
  const { rows: webhooks } = await pool.query<{ total: string }>(
    `SELECT count(*) AS total FROM integrations_journal WHERE prestataire = 'chapchap' AND type = 'webhook'`,
  )
  const r = rows[0]
  return [
    { label: 'Paiements ouverts', valeur: String(Number(r?.total ?? 0)) },
    { label: 'Paiements confirmés', valeur: String(Number(r?.reussis ?? 0)) },
    { label: 'En attente', valeur: String(Number(r?.en_cours ?? 0)) },
    { label: 'Webhooks reçus', valeur: String(Number(webhooks[0]?.total ?? 0)) },
  ]
}

/**
 * Verrou de recette : SILA reste exclusivement en mode test. Aucun SMS réel,
 * aucun paiement réel, aucune consommation de crédits. Le passage en production
 * est refusé côté serveur tant que ce verrou n'est pas retiré volontairement.
 */
export async function definirMode(prestataire: Prestataire, mode: ModeIntegration, par: string) {
  const avant = await modeIntegration(prestataire)

  if (mode === 'production') {
    return {
      ok: false as const,
      erreur: 'Les intégrations SILA sont verrouillées en mode test : aucun passage en production n’est autorisé.',
    }
  }

  await pool.query(
    `INSERT INTO integrations_api (prestataire, mode, maj_le, maj_par)
     VALUES ($1, $2, now(), $3)
     ON CONFLICT (prestataire) DO UPDATE SET mode = EXCLUDED.mode, maj_le = now(), maj_par = EXCLUDED.maj_par`,
    [prestataire, mode, par],
  )
  oublierMode(prestataire)
  await journaliser(prestataire, 'mode', 'info', `Passage de ${avant} à ${mode} par ${par}`, { avant, apres: mode })
  return { ok: true as const }
}
