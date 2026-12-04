import 'server-only'
import { createSign } from 'node:crypto'
import { pool } from './db'

// Achats intégrés Google Play / App Store.
//
// Règle absolue : aucune activation depuis le client. Le reçu est vérifié
// directement auprès de Google ou d'Apple, puis l'abonnement est synchronisé
// dans PostgreSQL Neon (table achats_mobile + abonnements + utilisateurs.offre).
//
// Tant que les identifiants marchands ne sont pas fournis, les fonctions
// renvoient `configure: false` : rien n'est simulé, aucune erreur n'est masquée.

export type Plateforme = 'android' | 'ios'
export type OffrePayante = 'ultime' | 'pro'

export type AchatVerifie = {
  ok: true
  produit: string
  offre: OffrePayante
  transactionId: string
  expireLe: Date | null
  statut: 'actif' | 'expire' | 'rembourse' | 'annule'
  environnement: 'test' | 'production'
}

export type EchecAchat = { ok: false; motif: string; configure?: boolean }

const b64url = (valeur: Buffer | string) =>
  Buffer.from(valeur).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

function jsonEnv(nom: string): Record<string, string> | null {
  const brut = process.env[nom]
  if (!brut) return null
  try {
    const texte = brut.trim().startsWith('{') ? brut : Buffer.from(brut, 'base64').toString('utf8')
    return JSON.parse(texte) as Record<string, string>
  } catch {
    return null
  }
}

// ——— Catalogue des produits (identifiants créés dans les consoles) ———

export function produits(plateforme: Plateforme) {
  if (plateforme === 'android') {
    return {
      ultime: process.env.GOOGLE_PLAY_PRODUIT_ULTIME || 'sila_ultime_mensuel',
      pro: process.env.GOOGLE_PLAY_PRODUIT_PRO || 'sila_pro_mensuel',
    }
  }
  return {
    ultime: process.env.APPLE_PRODUIT_ULTIME || 'gn.sila.ultime.mensuel',
    pro: process.env.APPLE_PRODUIT_PRO || 'gn.sila.pro.mensuel',
  }
}

export function offreDuProduit(plateforme: Plateforme, produit: string): OffrePayante | null {
  const catalogue = produits(plateforme)
  if (produit === catalogue.ultime) return 'ultime'
  if (produit === catalogue.pro) return 'pro'
  return null
}

const enTest = () => process.env.ACHATS_MOBILE_MODE !== 'production'

// ——— Google Play (Android Publisher API v3) ———

let cacheGoogle: { jeton: string; expire: number } | null = null

async function jetonGoogle(): Promise<string | null> {
  const compte = jsonEnv('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON')
  if (!compte?.client_email || !compte?.private_key) return null
  if (cacheGoogle && cacheGoogle.expire > Date.now() + 60_000) return cacheGoogle.jeton
  const maintenant = Math.floor(Date.now() / 1000)
  const entete = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const charge = b64url(
    JSON.stringify({
      iss: compte.client_email,
      scope: 'https://www.googleapis.com/auth/androidpublisher',
      aud: 'https://oauth2.googleapis.com/token',
      iat: maintenant,
      exp: maintenant + 3600,
    }),
  )
  const signature = b64url(createSign('RSA-SHA256').update(`${entete}.${charge}`).sign(compte.private_key))
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${entete}.${charge}.${signature}`,
    }),
  })
  if (!r.ok) return null
  const d = (await r.json()) as { access_token?: string; expires_in?: number }
  if (!d.access_token) return null
  cacheGoogle = { jeton: d.access_token, expire: Date.now() + (d.expires_in ?? 3600) * 1000 }
  return d.access_token
}

const ETATS_GOOGLE: Record<string, AchatVerifie['statut']> = {
  SUBSCRIPTION_STATE_ACTIVE: 'actif',
  SUBSCRIPTION_STATE_IN_GRACE_PERIOD: 'actif',
  SUBSCRIPTION_STATE_CANCELED: 'annule',
  SUBSCRIPTION_STATE_EXPIRED: 'expire',
  SUBSCRIPTION_STATE_PENDING: 'annule',
  SUBSCRIPTION_STATE_PAUSED: 'annule',
  SUBSCRIPTION_STATE_ON_HOLD: 'annule',
}

export async function verifierGoogle(purchaseToken: string): Promise<AchatVerifie | EchecAchat> {
  const jeton = await jetonGoogle()
  if (!jeton) return { ok: false, motif: 'Google Play non configuré.', configure: false }
  const paquet = process.env.GOOGLE_PLAY_PACKAGE || 'gn.sila.app'

  const r = await fetch(
    `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(paquet)}/purchases/subscriptionsv2/tokens/${encodeURIComponent(purchaseToken)}`,
    { headers: { Authorization: `Bearer ${jeton}` } },
  )
  if (!r.ok) return { ok: false, motif: 'Achat Google Play introuvable ou révoqué.' }

  const d = (await r.json()) as {
    subscriptionState?: string
    testPurchase?: unknown
    lineItems?: { productId?: string; expiryTime?: string }[]
  }
  const ligne = d.lineItems?.[0]
  const produit = ligne?.productId ?? ''
  const offre = offreDuProduit('android', produit)
  if (!offre) return { ok: false, motif: 'Produit Google Play inconnu de SILA.' }

  return {
    ok: true,
    produit,
    offre,
    transactionId: purchaseToken,
    expireLe: ligne?.expiryTime ? new Date(ligne.expiryTime) : null,
    statut: ETATS_GOOGLE[d.subscriptionState ?? ''] ?? 'annule',
    environnement: d.testPurchase ? 'test' : 'production',
  }
}

// ——— App Store (App Store Server API) ———

function jetonApple(): string | null {
  const cle = process.env.APPLE_IAP_PRIVATE_KEY?.replace(/\\n/g, '\n')
  const keyId = process.env.APPLE_IAP_KEY_ID
  const issuer = process.env.APPLE_IAP_ISSUER_ID
  const bundle = process.env.APPLE_BUNDLE_ID || 'gn.sila.app'
  if (!cle || !keyId || !issuer) return null
  const maintenant = Math.floor(Date.now() / 1000)
  const entete = b64url(JSON.stringify({ alg: 'ES256', kid: keyId, typ: 'JWT' }))
  const charge = b64url(JSON.stringify({ iss: issuer, iat: maintenant, exp: maintenant + 1200, aud: 'appstoreconnect-v1', bid: bundle }))
  const signature = b64url(createSign('SHA256').update(`${entete}.${charge}`).sign({ key: cle, dsaEncoding: 'ieee-p1363' }))
  return `${entete}.${charge}.${signature}`
}

type TransactionApple = {
  bundleId?: string
  productId?: string
  transactionId?: string
  expiresDate?: number
  revocationDate?: number
  environment?: string
}

async function transactionApple(id: string, jeton: string, sandbox: boolean): Promise<TransactionApple | null> {
  const hote = sandbox ? 'https://api.storekit-sandbox.itunes.apple.com' : 'https://api.storekit.itunes.apple.com'
  const r = await fetch(`${hote}/inApps/v1/transactions/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${jeton}` },
  })
  if (!r.ok) return null
  const d = (await r.json()) as { signedTransactionInfo?: string }
  if (!d.signedTransactionInfo) return null
  const charge = d.signedTransactionInfo.split('.')[1]
  if (!charge) return null
  try {
    return JSON.parse(Buffer.from(charge.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')) as TransactionApple
  } catch {
    return null
  }
}

export async function verifierApple(transactionId: string): Promise<AchatVerifie | EchecAchat> {
  const jeton = jetonApple()
  if (!jeton) return { ok: false, motif: 'App Store non configuré.', configure: false }

  // Un achat de test n'existe que sur l'environnement sandbox : on essaie les deux.
  const transaction = (await transactionApple(transactionId, jeton, false)) ?? (await transactionApple(transactionId, jeton, true))
  if (!transaction) return { ok: false, motif: 'Transaction App Store introuvable.' }

  const bundle = process.env.APPLE_BUNDLE_ID || 'gn.sila.app'
  if (transaction.bundleId && transaction.bundleId !== bundle) {
    return { ok: false, motif: 'Transaction d’une autre application.' }
  }
  const produit = transaction.productId ?? ''
  const offre = offreDuProduit('ios', produit)
  if (!offre) return { ok: false, motif: 'Produit App Store inconnu de SILA.' }

  const expireLe = transaction.expiresDate ? new Date(transaction.expiresDate) : null
  const statut: AchatVerifie['statut'] = transaction.revocationDate
    ? 'rembourse'
    : expireLe && expireLe.getTime() < Date.now()
      ? 'expire'
      : 'actif'

  return {
    ok: true,
    produit,
    offre,
    transactionId: String(transaction.transactionId ?? transactionId),
    expireLe,
    statut,
    environnement: transaction.environment === 'Sandbox' ? 'test' : 'production',
  }
}

export function verifierAchat(plateforme: Plateforme, transactionId: string) {
  return plateforme === 'android' ? verifierGoogle(transactionId) : verifierApple(transactionId)
}

/** Trace d'audit des notifications de store (jamais bloquante). */
export async function tracerAchat(
  prestataire: 'google' | 'apple',
  niveau: 'info' | 'succes' | 'erreur',
  message: string,
  detail: Record<string, unknown> = {},
) {
  await pool
    .query(
      `INSERT INTO integrations_journal (prestataire, type, niveau, message, detail)
       VALUES ($1, 'webhook', $2, $3, $4)`,
      [prestataire, niveau, message.slice(0, 800), JSON.stringify(detail)],
    )
    .catch(() => {})
}

// ——— Synchronisation en base ———

export async function synchroniserAchat(utilisateurId: string, plateforme: Plateforme, achat: AchatVerifie) {
  // Un achat réel n'active jamais un abonnement tant que le mode production
  // n'est pas explicitement autorisé par l'exploitant.
  if (achat.environnement === 'production' && enTest()) {
    return { ok: false as const, motif: 'Achats réels bloqués : SILA reste en mode test.' }
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    const existant = await client.query<{ id: string; abonnement_id: string | null }>(
      `SELECT id, abonnement_id FROM achats_mobile WHERE transaction_id = $1 FOR UPDATE`,
      [achat.transactionId],
    )

    let abonnementId = existant.rows[0]?.abonnement_id ?? null
    const actif = achat.statut === 'actif' && (!achat.expireLe || achat.expireLe.getTime() > Date.now())

    if (actif && !abonnementId) {
      const abonnement = await client.query<{ id: string }>(
        `INSERT INTO abonnements (utilisateur_id, offre, statut, montant_gnf, debut, fin)
         VALUES ($1, $2, 'actif', 0, now(), $3) RETURNING id`,
        [utilisateurId, achat.offre, achat.expireLe],
      )
      abonnementId = abonnement.rows[0].id
      await client.query(`UPDATE utilisateurs SET offre = $2 WHERE id = $1`, [utilisateurId, achat.offre])
      await client.query(`INSERT INTO evenements (utilisateur_id, action, detail) VALUES ($1, 'Paiement', $2)`, [
        utilisateurId,
        `Abonnement ${achat.offre} via ${plateforme === 'android' ? 'Google Play' : 'App Store'} (${achat.transactionId})`,
      ])
    }

    await client.query(
      `INSERT INTO achats_mobile
         (utilisateur_id, plateforme, produit, offre, transaction_id, statut, expire_le, environnement, abonnement_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (transaction_id) DO UPDATE
         SET utilisateur_id = EXCLUDED.utilisateur_id,
             statut = EXCLUDED.statut,
             expire_le = EXCLUDED.expire_le,
             abonnement_id = COALESCE(achats_mobile.abonnement_id, EXCLUDED.abonnement_id),
             maj_le = now()`,
      [
        utilisateurId,
        plateforme,
        achat.produit,
        achat.offre,
        achat.transactionId,
        achat.statut,
        achat.expireLe,
        achat.environnement,
        abonnementId,
      ],
    )

    await client.query('COMMIT')
    return { ok: true as const, offre: achat.offre, actif, expireLe: achat.expireLe }
  } catch (erreur) {
    await client.query('ROLLBACK').catch(() => {})
    throw erreur
  } finally {
    client.release()
  }
}

export async function restaurerAchats(utilisateurId: string, plateforme: Plateforme, transactions: string[]) {
  const resultats: { transactionId: string; ok: boolean; offre?: OffrePayante; motif?: string }[] = []
  for (const transactionId of transactions.slice(0, 20)) {
    const achat = await verifierAchat(plateforme, transactionId)
    if (!achat.ok) {
      resultats.push({ transactionId, ok: false, motif: achat.motif })
      continue
    }
    const sync = await synchroniserAchat(utilisateurId, plateforme, achat)
    resultats.push({ transactionId, ok: sync.ok, offre: achat.offre, motif: sync.ok ? undefined : sync.motif })
  }
  return resultats
}
