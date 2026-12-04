import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { modeIntegration, type ModeIntegration } from './integrations'

// Client serveur Chap Chap Pay (API E-Commerce officielle).
// Référence : https://chapchappay.com/guide/ et https://chapchappay.com/api/swagger.json
// Les clés ne quittent jamais le serveur : aucun export vers le client.

const BASE_PAR_DEFAUT = 'https://chapchappay.com/api'

function base() {
  return (process.env.CHAPCHAP_BASE_URL || BASE_PAR_DEFAUT).replace(/\/+$/, '')
}

export function chapchapConfigure() {
  return Boolean(process.env.CHAPCHAP_API_KEY)
}

export async function modeChapchap(): Promise<ModeIntegration> {
  return modeIntegration('chapchap')
}

export type OperationChapchap = {
  operation_id: string
  order_id?: string
  amount: number
  amount_formatted?: string
  payment_url: string
  payment_methods?: string[]
  status?: { code: string; description?: string }
  transaction?: {
    payment_method?: string
    payment_method_reference?: string
    payer_info?: string
    payment_reference?: string
    transaction_date?: string
  }
}

async function appel<T>(chemin: string, init?: RequestInit): Promise<T> {
  if ((await modeIntegration('chapchap')) !== 'test') {
    throw new Error('Chap Chap Pay est verrouillé en mode test : aucun paiement réel.')
  }
  const cle = process.env.CHAPCHAP_API_KEY
  if (!cle) throw new Error('CHAPCHAP_API_KEY manquant')

  const reponse = await fetch(`${base()}${chemin}`, {
    ...init,
    headers: {
      'CCP-Api-Key': cle,
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
    cache: 'no-store',
  })

  const texte = await reponse.text()
  if (!reponse.ok) {
    throw new Error(`Chap Chap Pay ${reponse.status} sur ${chemin} : ${texte.slice(0, 300)}`)
  }
  return (texte ? JSON.parse(texte) : {}) as T
}

/**
 * Chap Chap Pay refuse une URL de notification non HTTPS :
 * 400 « Le champ [ notify_url ] doit utiliser le protocole HTTPS. »
 * On ne transmet donc que des URL absolues en HTTPS.
 */
export function urlHttps(url?: string | null): string | null {
  if (!url) return null
  try {
    const u = new URL(url)
    return u.protocol === 'https:' ? u.toString() : null
  } catch {
    return null
  }
}

/**
 * Crée une opération E-Commerce et renvoie l'URL de paiement hébergée.
 * Endpoint officiel de la référence API : POST /api/ecommerce/create → 201.
 * (Le chemin /api/ecommerce/operation du guide renvoie 405 Method Not Allowed.)
 */
export async function creerOperation(params: {
  montant: number
  reference: string
  description: string
  callbackUrl: string
  returnUrl?: string
}): Promise<OperationChapchap> {
  const callback = urlHttps(params.callbackUrl)
  const retour = urlHttps(params.returnUrl)
  return appel<OperationChapchap>('/ecommerce/create', {
    method: 'POST',
    body: JSON.stringify({
      amount: params.montant,
      order_id: params.reference,
      description: params.description,
      ...(callback ? { callback_url: callback } : {}),
      ...(retour ? { return_url: retour } : {}),
    }),
  })
}

/** Statut d'une opération (vérification serveur, jamais depuis le navigateur). */
export async function lireOperation(operationId: string): Promise<OperationChapchap> {
  return appel<OperationChapchap>(`/ecommerce/${encodeURIComponent(operationId)}`)
}

function egal(a: string, b: string) {
  const ba = Buffer.from(a)
  const bb = Buffer.from(b)
  return ba.length === bb.length && timingSafeEqual(ba, bb)
}

/**
 * Vérifie l'en-tête CCP-HMAC-Signature d'un webhook : HMAC-SHA256 du corps brut
 * avec la clé d'encryptage. Les deux encodages usuels (hex, base64) sont acceptés.
 */
export function signatureValide(corpsBrut: string, signature: string | null) {
  const cle = process.env.CHAPCHAP_HMAC_KEY
  if (!cle || !signature) return false
  const calcul = (encodage: 'hex' | 'base64') =>
    createHmac('sha256', cle).update(corpsBrut, 'utf8').digest(encodage) as string
  const hex = calcul('hex')
  const base64 = calcul('base64')
  return egal(signature.trim(), hex) || egal(signature.trim(), base64)
}

/** La clé API reçue en en-tête doit être la nôtre. */
export function cleApiValide(recue: string | null) {
  const cle = process.env.CHAPCHAP_API_KEY
  return Boolean(cle && recue && egal(recue, cle))
}

export type CompteChapchap = {
  info?: {
    name?: string
    is_kyc_verified?: boolean
    is_suspended?: boolean
    is_closed?: boolean
  }
  services?: {
    is_ecommerce_enabled?: boolean
    is_qr_payment_enabled?: boolean
    is_api_pull_enabled?: boolean
    is_api_push_enabled?: boolean
  }
  balance?: { amount?: number; currency?: string }
}

export type TestChapchap = {
  ok: boolean
  mode: ModeIntegration
  message: string
  compte: string
  ecommerce: boolean
  kyc: boolean
}

/** Vérifie la clé du mode courant : compte, KYC, services activés et solde. */
export async function testerConnexionChapchap(): Promise<TestChapchap> {
  const mode = await modeChapchap()
  const compte = await appel<CompteChapchap>('/account/info')
  const nom = compte.info?.name || 'Compte sans nom'
  const kyc = Boolean(compte.info?.is_kyc_verified)
  const ecommerce = Boolean(compte.services?.is_ecommerce_enabled)
  const solde =
    typeof compte.balance?.amount === 'number'
      ? `${compte.balance.amount.toLocaleString('fr-FR')} ${compte.balance.currency ?? 'GNF'}`
      : null
  const message = [
    `${nom} · ${kyc ? 'KYC vérifié' : 'KYC non vérifié'}`,
    ecommerce ? 'E-commerce activé' : 'E-commerce indisponible',
    solde ? `solde ${solde}` : null,
  ]
    .filter(Boolean)
    .join(' · ')
  return { ok: true, mode, message, compte: nom, ecommerce, kyc }
}
