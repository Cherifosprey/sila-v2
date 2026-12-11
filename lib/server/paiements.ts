import 'server-only'
import { randomBytes } from 'node:crypto'
import { OFFRE_LABEL, OFFRE_PRIX_GNF, type OffreId } from '@/lib/admin-data'
import { creerOperation, lireOperation, urlHttps, type OperationChapchap } from './chapchap'
import { pool } from './db'
import { creerCheckoutGnakry, gnakryConfigure } from './gnakrypay'
import { estGnakry, PREFIX_GNAKRY } from '@/lib/gnakrypay-protocole'
import { journaliser, modeIntegration } from './integrations'

// Cycle de vie d'un paiement d'abonnement Chap Chap Pay.
// Le montant vient toujours du barème serveur (lib/admin-data), jamais du client.

export type StatutPaiement = 'en_attente' | 'en_cours' | 'reussi' | 'echoue' | 'annule' | 'expire' | 'erreur'

export const DUREE_ABONNEMENT_JOURS = 30

export const STATUT_CCP: Record<string, StatutPaiement> = {
  new: 'en_attente',
  pending: 'en_cours',
  success: 'reussi',
  failed: 'echoue',
  canceled: 'annule',
  expired: 'expire',
  error: 'erreur',
}

const FINAUX: StatutPaiement[] = ['reussi', 'echoue', 'annule', 'expire', 'erreur']

export type Paiement = {
  id: string
  utilisateur_id: string
  offre: OffreId
  montant_gnf: string
  devise: string
  moyen_paiement: string | null
  reference_interne: string
  reference_ccp: string | null
  statut: StatutPaiement
  environnement: 'test' | 'production'
  url_paiement: string | null
  moyens: string[]
  abonnement_id: string | null
  debut_abonnement: Date | null
  fin_abonnement: Date | null
  derniere_erreur: string | null
  cree_le: Date
  confirme_le: Date | null
}

export function montantOffre(offre: OffreId): number | null {
  const montant = OFFRE_PRIX_GNF[offre] ?? 0
  return montant > 0 ? montant : null
}

/**
 * URL publique du site, vue par le prestataire de paiement.
 * Derrière un proxy, `req.url` porte l'adresse interne (http://0.0.0.0:3000),
 * inutilisable pour un retour navigateur ou un webhook : on lit donc l'origine
 * de la page appelante, puis l'hôte transmis par le proxy, quand
 * NEXT_PUBLIC_APP_URL n'est pas configurée.
 */
export function originePublique(req: Request) {
  const configuree = process.env.NEXT_PUBLIC_APP_URL?.trim()
  if (configuree) return configuree.replace(/\/+$/, '')

  // Origine réelle de la page qui déclenche le paiement : c'est exactement
  // l'adresse vers laquelle le client doit revenir après avoir payé.
  const origine = req.headers.get('origin')
  if (origine) {
    try {
      const u = new URL(origine)
      if (u.protocol === 'https:' || u.hostname === 'localhost') return u.origin
    } catch {
      /* origine illisible : on continue */
    }
  }

  const hote = req.headers.get('x-forwarded-host') || req.headers.get('host')
  if (!hote) return new URL(req.url).origin
  const local = /^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:|$)/.test(hote)
  // Un hôte public est servi en HTTPS, même si un proxy interne annonce « http ».
  const protocole = local ? 'http' : 'https'
  return `${protocole}://${hote}`.replace(/\/+$/, '')
}

export function prestatairePaiement() { return process.env.PAYMENT_PROVIDER === 'gnakrypay' ? 'gnakrypay' as const : 'chapchap' as const }

function nouvelleReference(gnakry = false) {
  // 4 à 64 caractères alphanumériques, « - » et « _ » (contrainte Chap Chap Pay).
  return `${gnakry ? PREFIX_GNAKRY : 'SILA-'}${Date.now().toString(36).toUpperCase()}-${randomBytes(4).toString('hex').toUpperCase()}`
}

/** Crée la ligne de paiement puis l'opération Chap Chap Pay. */
export async function creerPaiement(utilisateurId: string, offre: OffreId, appUrl: string) {
  const montant = montantOffre(offre)
  if (!montant) throw new Error('Offre sans paiement')

  const gnakry = prestatairePaiement() === 'gnakrypay'
  if (gnakry && !gnakryConfigure()) throw Error('GnakryPay : configuration de test non validée.')
  const reference = nouvelleReference(gnakry)
  const environnement = gnakry ? 'test' : await modeIntegration('chapchap')

  // Aucun paiement réel : la production reste bloquée côté serveur tant que
  // l'exploitant n'a pas explicitement autorisé ce mode.
  if (environnement !== 'test') {
    throw new Error('Paiement bloqué : SILA fonctionne uniquement en environnement de test.')
  }

  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO paiements (utilisateur_id, offre, montant_gnf, devise, reference_interne, statut, environnement)
     VALUES ($1, $2, $3, 'GNF', $4, 'en_attente', $5) RETURNING id`,
    [utilisateurId, offre, montant, reference, environnement],
  )
  const id = rows[0].id

  try {
    const racine = appUrl.replace(/\/+$/, '')
    const callbackUrl = urlHttps(`${racine}/api/paiements/webhook`)
    if (!gnakry && !callbackUrl) {
      // Sans URL publique HTTPS, Chap Chap Pay refuse l'opération (400).
      // On ouvre quand même le paiement : le statut reste vérifiable côté serveur.
      await journaliser(
        'chapchap',
        'erreur',
        'info',
        `Webhook non transmis : URL publique non HTTPS (${racine}). Paiement ouvert sans callback.`,
        { offre, reference },
      )
    }
    const operation = await (gnakry ? creerCheckoutGnakry({montant,reference,description: `Abonnement SILA ${OFFRE_LABEL[offre]} — ${DUREE_ABONNEMENT_JOURS} jours`,returnUrl: `${racine}/abonnements`}) : creerOperation({
      montant,
      reference,
      description: `Abonnement SILA ${OFFRE_LABEL[offre]} — ${DUREE_ABONNEMENT_JOURS} jours`,
      callbackUrl: callbackUrl ?? '',
      returnUrl: `${racine}/abonnements`,
    }))

    await pool.query(
      `UPDATE paiements
       SET reference_ccp = $2, url_paiement = $3, moyens = $4, statut = 'en_cours', maj_le = now()
       WHERE id = $1 AND statut = 'en_attente'`,
      [id, operation.operation_id, operation.payment_url, JSON.stringify(operation.payment_methods ?? [])],
    )

    return {
      id,
      reference,
      montant,
      url: operation.payment_url,
      moyens: operation.payment_methods ?? [],
      prestataire: gnakry ? 'gnakrypay' : 'chapchap',
    }
  } catch (erreur) {
    await pool.query(
      `UPDATE paiements SET statut = 'erreur', derniere_erreur = $2, maj_le = now() WHERE id = $1 AND statut <> 'reussi'`,
      [id, erreur instanceof Error ? erreur.message.slice(0, 500) : 'Erreur inconnue'],
    )
    throw erreur
  }
}

/**
 * Active l'abonnement une seule fois, en transaction et avec verrou de ligne.
 * Renvoie false si le paiement était déjà confirmé (rejeu de webhook).
 */
async function activer(paiement: Paiement, moyen: string | null, referenceCcp: string | null) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const { rows } = await client.query<Paiement>(`SELECT * FROM paiements WHERE id = $1 FOR UPDATE`, [paiement.id])
    const actuel = rows[0]
    if (!actuel) {
      await client.query('ROLLBACK')
      return { active: false, deja: false }
    }
    if (actuel.statut === 'reussi') {
      await client.query('COMMIT')
      return { active: true, deja: true }
    }

    const debut = new Date()
    const fin = new Date(debut.getTime() + DUREE_ABONNEMENT_JOURS * 24 * 60 * 60 * 1000)

    const abonnement = await client.query<{ id: string }>(
      `INSERT INTO abonnements (utilisateur_id, offre, statut, montant_gnf, debut, fin)
       VALUES ($1, $2, 'actif', $3, $4, $5) RETURNING id`,
      [actuel.utilisateur_id, actuel.offre, actuel.montant_gnf, debut, fin],
    )

    await client.query(
      `UPDATE paiements
       SET statut = 'reussi', confirme_le = now(), maj_le = now(),
           reference_ccp = COALESCE($2, reference_ccp),
           moyen_paiement = COALESCE($3, moyen_paiement),
           abonnement_id = $4, debut_abonnement = $5, fin_abonnement = $6, derniere_erreur = NULL
       WHERE id = $1`,
      [actuel.id, referenceCcp, moyen, abonnement.rows[0].id, debut, fin],
    )

    await client.query(`UPDATE utilisateurs SET offre = $2 WHERE id = $1`, [actuel.utilisateur_id, actuel.offre])

    // Offre Flotte Pro : l'abonnement de l'entreprise suit le paiement confirmé.
    // Un paiement ne vaut pas validation administrative (statut « en-attente-verification »).
    if (actuel.offre === 'pro') {
      await client.query('SELECT flotte_activer_abonnement($1, $2, $3)', [
        actuel.utilisateur_id,
        DUREE_ABONNEMENT_JOURS,
        actuel.reference_interne,
      ])
    }

    await client.query(
      `INSERT INTO evenements (utilisateur_id, action, detail) VALUES ($1, 'Paiement', $2)`,
      [actuel.utilisateur_id, `Abonnement ${OFFRE_LABEL[actuel.offre]} payé (${actuel.reference_interne})`],
    )

    await client.query('COMMIT')
    return { active: true, deja: false }
  } catch (erreur) {
    await client.query('ROLLBACK').catch(() => {})
    throw erreur
  } finally {
    client.release()
  }
}

/**
 * Applique le statut renvoyé par Chap Chap Pay après vérification du montant.
 * Le statut « success » est définitif : une fois reçu, plus rien ne le remplace.
 */
export async function appliquerStatut(
  paiement: Paiement,
  codeCcp: string | undefined,
  infos: { montant?: number; moyen?: string | null; referenceCcp?: string | null },
) {
  const statut = codeCcp ? STATUT_CCP[codeCcp] : undefined
  if (!statut) return { ok: false as const, motif: 'statut inconnu' }

  if (typeof infos.montant === 'number' && infos.montant !== Number(paiement.montant_gnf)) {
    await pool.query(
      `UPDATE paiements SET derniere_erreur = $2, maj_le = now() WHERE id = $1`,
      [paiement.id, `Montant reçu ${infos.montant} ≠ attendu ${paiement.montant_gnf}`],
    )
    return { ok: false as const, motif: 'montant different' }
  }

  if (statut === 'reussi') {
    return { ok: true as const, ...(await activer(paiement, infos.moyen ?? null, infos.referenceCcp ?? null)) }
  }

  // Un paiement déjà réussi ne redescend jamais.
  if (paiement.statut === 'reussi' || FINAUX.includes(paiement.statut)) {
    return { ok: true as const, active: paiement.statut === 'reussi', deja: true }
  }

  await pool.query(
    `UPDATE paiements
     SET statut = $2, moyen_paiement = COALESCE($3, moyen_paiement),
         reference_ccp = COALESCE($4, reference_ccp), maj_le = now()
     WHERE id = $1 AND statut NOT IN ('reussi','echoue','annule','expire','erreur')`,
    [paiement.id, statut, infos.moyen ?? null, infos.referenceCcp ?? null],
  )
  return { ok: true as const, active: false, deja: false }
}

export async function paiementParReference(reference: string) {
  const { rows } = await pool.query<Paiement>(`SELECT * FROM paiements WHERE reference_interne = $1`, [reference])
  return rows[0] ?? null
}

export async function paiementParOperation(operationId: string) {
  const { rows } = await pool.query<Paiement>(`SELECT * FROM paiements WHERE reference_ccp = $1`, [operationId])
  return rows[0] ?? null
}

/** Vérification serveur d'un paiement resté en attente (retour du prestataire). */
export async function verifierPaiement(paiement: Paiement) {
  // GnakryPay: only a signed webhook confirms success; polling contract not yet verified.
  if (estGnakry(paiement.reference_interne)) return paiement
  if (FINAUX.includes(paiement.statut) || !paiement.reference_ccp) return paiement

  const operation: OperationChapchap = await lireOperation(paiement.reference_ccp)
  await appliquerStatut(paiement, operation.status?.code, {
    montant: operation.amount,
    moyen: operation.transaction?.payment_method ?? null,
    referenceCcp: operation.operation_id ?? paiement.reference_ccp,
  })

  const { rows } = await pool.query<Paiement>(`SELECT * FROM paiements WHERE id = $1`, [paiement.id])
  return rows[0] ?? paiement
}

export async function listerPaiements(utilisateurId: string, limite = 20) {
  const { rows } = await pool.query<Paiement>(
    `SELECT * FROM paiements WHERE utilisateur_id = $1 ORDER BY cree_le DESC LIMIT $2`,
    [utilisateurId, limite],
  )
  return rows
}

/**
 * Balayage serveur des paiements restés en attente (jamais de confiance au navigateur).
 * Appelé à l'ouverture du back-office finances.
 */
export async function verifierPaiementsEnAttente() {
  const liste = await paiementsARevoir(10)
  for (const paiement of liste) {
    try {
      await verifierPaiement(paiement)
    } catch (erreur) {
      console.error('[paiements] relance impossible', paiement.reference_interne, erreur instanceof Error ? erreur.message : erreur)
    }
  }
  return liste.length
}

/** Paiements non aboutis depuis plus de 15 minutes : à revérifier côté serveur. */
export async function paiementsARevoir(limite = 20) {
  const { rows } = await pool.query<Paiement>(
    `SELECT * FROM paiements
     WHERE statut IN ('en_attente', 'en_cours') AND reference_ccp IS NOT NULL
       AND cree_le > now() - interval '72 hours' AND cree_le < now() - interval '15 minutes'
     ORDER BY cree_le ASC LIMIT $1`,
    [limite],
  )
  return rows
}
