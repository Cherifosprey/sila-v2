import 'server-only'
import { createHmac } from 'node:crypto'
import { pool } from './db'

// Suppression réelle d'un compte SILA.
//
// Le compte est supprimé en une seule transaction :
//   • identité et profil : supprimés (utilisateurs, véhicules, consentements,
//     trajets locaux synchronisés, jetons push) ;
//   • journal de connexion et codes SMS : supprimés ;
//   • flotte : entreprise, véhicules et demandes du client supprimés ;
//   • paiements : conservés sans identité (utilisateur_id = NULL), obligation
//     comptable ; un résumé agrégé est inscrit dans suppressions_compte avec une
//     empreinte HMAC du téléphone, jamais le numéro en clair.
//
// Aucun compte administrateur ne peut être supprimé depuis l'application.

export type OrigineSuppression = 'application' | 'web'

export type ResumeSuppression = {
  vehicules: number
  abonnements: number
  paiements: number
  montantGnf: string
  demandes: number
  entreprise: boolean
}

export type ResultatSuppression =
  | { ok: true; resume: ResumeSuppression }
  | { ok: false; motif: 'introuvable' | 'administrateur' }

const secret = () => process.env.INFOS_SECRET || process.env.SESSION_SECRET || 'sila-suppression-compte'

/** Empreinte non réversible du numéro : sert uniquement à l'audit interne. */
export function empreinteTelephone(telephone: string) {
  return createHmac('sha256', secret()).update(telephone.trim()).digest('hex')
}

const nombre = (valeur: string | number | null) => Number(valeur ?? 0)

export async function supprimerCompte(utilisateurId: string, origine: OrigineSuppression): Promise<ResultatSuppression> {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    const { rows } = await client.query<{ id: string; telephone: string; role: string }>(
      `SELECT id, telephone, role FROM utilisateurs WHERE id = $1 FOR UPDATE`,
      [utilisateurId],
    )
    const compte = rows[0]
    if (!compte) {
      await client.query('ROLLBACK')
      return { ok: false, motif: 'introuvable' }
    }
    if (compte.role === 'admin') {
      await client.query('ROLLBACK')
      return { ok: false, motif: 'administrateur' }
    }

    const compteurs = await client.query<{
      vehicules: string
      abonnements: string
      paiements: string
      montant: string
      demandes: string
      entreprise: string
    }>(
      `SELECT
         (SELECT count(*) FROM vehicules WHERE utilisateur_id = $1)               AS vehicules,
         (SELECT count(*) FROM abonnements WHERE utilisateur_id = $1)             AS abonnements,
         (SELECT count(*) FROM paiements WHERE utilisateur_id = $1)               AS paiements,
         (SELECT COALESCE(sum(montant_gnf), 0) FROM paiements WHERE utilisateur_id = $1) AS montant,
         (SELECT count(*) FROM transport_demandes WHERE client_id = $1::text)      AS demandes,
         (SELECT count(*) FROM flotte_entreprises WHERE proprietaire_id = $1::text) AS entreprise`,
      [utilisateurId],
    )
    const c = compteurs.rows[0]
    const resume: ResumeSuppression = {
      vehicules: nombre(c?.vehicules),
      abonnements: nombre(c?.abonnements),
      paiements: nombre(c?.paiements),
      montantGnf: String(c?.montant ?? '0'),
      demandes: nombre(c?.demandes),
      entreprise: nombre(c?.entreprise) > 0,
    }

    // Paiements : détachés de l'identité, jamais supprimés (comptabilité).
    await client.query(`UPDATE paiements SET utilisateur_id = NULL, maj_le = now() WHERE utilisateur_id = $1`, [utilisateurId])

    // Flotte et demandes de transport rattachées au compte.
    await client.query(`DELETE FROM flotte_notifications WHERE destinataire_id = $1::text`, [utilisateurId])
    await client.query(`DELETE FROM transport_demandes WHERE client_id = $1::text`, [utilisateurId])
    await client.query(`DELETE FROM flotte_entreprises WHERE proprietaire_id = $1::text`, [utilisateurId])

    // Traces de connexion et codes SMS.
    await client.query(`DELETE FROM connexions WHERE utilisateur_id = $1 OR telephone = $2`, [utilisateurId, compte.telephone])
    await client.query(`DELETE FROM evenements WHERE utilisateur_id = $1`, [utilisateurId])
    await client.query(`DELETE FROM codes_sms WHERE telephone = $1`, [compte.telephone])

    await client.query(
      `INSERT INTO suppressions_compte (telephone_hash, origine, resume) VALUES ($1, $2, $3)`,
      [empreinteTelephone(compte.telephone), origine, JSON.stringify(resume)],
    )

    // Supprime le profil et, en cascade, véhicules, abonnements, trajets,
    // consentements, jetons push et achats mobiles rattachés.
    await client.query(`DELETE FROM utilisateurs WHERE id = $1`, [utilisateurId])

    await client.query('COMMIT')
    return { ok: true, resume }
  } catch (erreur) {
    await client.query('ROLLBACK').catch(() => {})
    throw erreur
  } finally {
    client.release()
  }
}

/** Nombre de codes SMS émis pour ce numéro sur les 10 dernières minutes. */
export async function codesRecents(telephone: string) {
  const { rows } = await pool.query<{ n: string }>(
    `SELECT count(*) AS n FROM codes_sms WHERE telephone = $1 AND cree_le > now() - interval '10 minutes'`,
    [telephone],
  )
  return Number(rows[0]?.n ?? 0)
}

/** Compte cible d'une demande publique (page web), sans exposer son existence. */
export async function comptePourSuppression(telephone: string) {
  const { rows } = await pool.query<{ id: string; role: string }>(
    `SELECT id, role FROM utilisateurs WHERE telephone = $1`,
    [telephone],
  )
  return rows[0] ?? null
}
