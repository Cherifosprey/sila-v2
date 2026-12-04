import 'server-only'
import { journaliser, modeIntegration, type ModeIntegration } from './integrations'

// Client serveur Sakitoo SMS (codes OTP).
// Référence : https://www.sakitoosms.com/developpeurs
// La clé ne quitte jamais le serveur. En mode test (clé sk_test_) Sakitoo
// n'envoie aucun SMS, ne débite aucun crédit et accepte le code 000000.

const BASE_PAR_DEFAUT = 'https://www.sakitoosms.com'

export function baseSakitoo() {
  return (process.env.SAKITOO_BASE_URL || BASE_PAR_DEFAUT).replace(/\/+$/, '')
}

export function clesSakitoo() {
  return {
    test: Boolean(process.env.SAKITOO_TEST_API_KEY),
    production: Boolean(process.env.SAKITOO_LIVE_API_KEY),
  }
}

/** Clé de test uniquement : SILA est verrouillé en recette. */
export function cleSakitoo(mode: ModeIntegration) {
  if (mode !== 'test') return ''
  return process.env.SAKITOO_TEST_API_KEY || ''
}

export class ErreurSakitoo extends Error {
  code: string
  statut: number
  constructor(message: string, code = 'ERREUR_SAKITOO', statut = 502) {
    super(message)
    this.name = 'ErreurSakitoo'
    this.code = code
    this.statut = statut
  }
}

type ReponseApi<T> = T & { success?: boolean; error?: string; code?: string; request_id?: string }

async function appel<T>(chemin: string, mode: ModeIntegration, init: RequestInit = {}): Promise<ReponseApi<T>> {
  const cle = cleSakitoo(mode)
  if (!cle) {
    throw new ErreurSakitoo('Sakitoo est verrouillé en mode test : clé de test absente.', 'CLE_ABSENTE', 503)
  }
  if (!cle.startsWith('sk_test_')) {
    throw new ErreurSakitoo(
      'Clé Sakitoo de production détectée : utilisation bloquée.',
      'CLE_PRODUCTION_BLOQUEE',
      503,
    )
  }

  const reponse = await fetch(`${baseSakitoo()}${chemin}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${cle}`,
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
    cache: 'no-store',
  })

  const texte = await reponse.text()
  let corps: ReponseApi<T> = {} as ReponseApi<T>
  try {
    corps = texte ? (JSON.parse(texte) as ReponseApi<T>) : ({} as ReponseApi<T>)
  } catch {
    throw new ErreurSakitoo(`Réponse illisible de Sakitoo (${reponse.status}).`, 'REPONSE_ILLISIBLE', 502)
  }

  if (!reponse.ok || corps.success === false) {
    throw new ErreurSakitoo(
      corps.error || `Sakitoo ${reponse.status} sur ${chemin}`,
      corps.code || `HTTP_${reponse.status}`,
      reponse.status === 401 ? 502 : reponse.status,
    )
  }
  return corps
}

export type OtpEnvoye = { otp_id: string; expires_in: number; test: boolean }

/** Demande un code. En test : aucun SMS, aucun débit, code 000000. */
export async function envoyerOtp(params: { telephone: string; reference?: string }): Promise<OtpEnvoye> {
  const mode = await modeIntegration('sakitoo')
  const r = await appel<{ otp_id: string; expires_in?: number }>('/api/otp/send', mode, {
    method: 'POST',
    headers: { 'Idempotency-Key': params.reference || `sila-${Date.now()}-${Math.random().toString(36).slice(2, 10)}` },
    body: JSON.stringify({
      phone: params.telephone,
      app_name: 'SILA',
      ...(params.reference ? { reference: params.reference } : {}),
    }),
  })
  if (!r.otp_id) throw new ErreurSakitoo('Sakitoo n’a pas renvoyé d’identifiant de code.', 'OTP_SANS_ID')
  return { otp_id: r.otp_id, expires_in: Number(r.expires_in ?? 300), test: mode === 'test' }
}

export type VerificationOtp = { valid: boolean; reason?: string; attempts_left?: number }

/** Vérifie le code saisi auprès de Sakitoo. */
export async function verifierOtp(otpId: string, code: string, mode: ModeIntegration): Promise<VerificationOtp> {
  const r = await appel<{ valid?: boolean; reason?: string; attempts_left?: number }>('/api/otp/verify', mode, {
    method: 'POST',
    body: JSON.stringify({ otp_id: otpId, code }),
  })
  return { valid: Boolean(r.valid), reason: r.reason, attempts_left: r.attempts_left }
}

export type TestSakitoo = {
  ok: boolean
  mode: ModeIntegration
  typeCle: string
  message: string
  scopes: string[]
  solde: number | null
}

/**
 * Vérifie une clé Sakitoo : type réel de la clé, portées autorisées et solde.
 * `mode` permet de tester la clé de production avant d'activer ce mode.
 */
export async function testerConnexionSakitoo(modeCible?: ModeIntegration): Promise<TestSakitoo> {
  const mode = modeCible ?? (await modeIntegration('sakitoo'))
  const cle = await appel<{ mode?: string; scopes?: string[] }>('/api/account/key', mode)
  let solde: number | null = null
  try {
    const b = await appel<{ sms_remaining?: number }>('/api/account/balance', mode)
    solde = typeof b.sms_remaining === 'number' ? b.sms_remaining : null
  } catch {
    solde = null
  }
  const scopes = Array.isArray(cle.scopes) ? cle.scopes : []
  const typeCle = cle.mode === 'test' ? 'test' : cle.mode === 'live' ? 'production' : (cle.mode ?? 'inconnu')
  const message = `Clé ${typeCle} valide · portées : ${scopes.length ? scopes.join(', ') : 'non communiquées'}${solde !== null ? ` · ${solde} SMS restants` : ''}`
  return { ok: true, mode, typeCle, message, scopes, solde }
}

/** Journalise un échec d'envoi ou de vérification sans exposer la clé. */
export async function journaliserErreurSakitoo(action: string, erreur: unknown) {
  const message = erreur instanceof Error ? erreur.message : 'Erreur inconnue'
  await journaliser('sakitoo', 'erreur', 'erreur', `${action} : ${message}`)
}
