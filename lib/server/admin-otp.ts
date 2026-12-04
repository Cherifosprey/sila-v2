import 'server-only'
import { createHash, randomInt, timingSafeEqual } from 'node:crypto'
import { TELEPHONE_ADMIN } from './auth'
import { journaliser, modeIntegration } from './integrations'

// Code OTP simulé du compte administrateur de test.
// Réservé au numéro administratif enregistré, uniquement hors production et en
// mode d'intégration test. Le mot de passe administrateur reste obligatoire :
// connaître le numéro ne suffit jamais. Code généré côté serveur, valable
// 10 minutes, 5 essais maximum, chaque émission et chaque échec est journalisé.

const DUREE_MS = 10 * 60 * 1000
const MAX_ESSAIS = 5

type Etat = { empreinte: string; expire: number; essais: number }

const g = globalThis as unknown as { __silaOtpAdmin?: Map<string, Etat> }
const etats = (g.__silaOtpAdmin ??= new Map())

const empreinte = (code: string) => createHash('sha256').update(`sila-otp-admin:${code}`).digest()

/** Le mécanisme n'existe que hors production, pour le numéro admin, en mode test. */
export async function otpAdminDisponible(telephone: string) {
  if (process.env.NODE_ENV === 'production') return false
  if (telephone !== TELEPHONE_ADMIN) return false
  return (await modeIntegration('sakitoo')) === 'test'
}

/** Émet un code neuf (le précédent est invalidé) et renvoie sa valeur de test. */
export async function emettreOtpAdmin(telephone: string): Promise<string | null> {
  if (!(await otpAdminDisponible(telephone))) return null
  const code = String(randomInt(100000, 1000000))
  etats.set(telephone, {
    empreinte: empreinte(code).toString('hex'),
    expire: Date.now() + DUREE_MS,
    essais: 0,
  })
  await journaliser('sakitoo', 'envoi', 'info', 'OTP de test émis pour le compte administrateur.', {
    telephone,
    duree_minutes: DUREE_MS / 60000,
  })
  return code
}

/** Vérifie le code, compte les essais et consomme le code en cas de succès. */
export async function verifierOtpAdmin(telephone: string, code: string) {
  const etat = etats.get(telephone)
  if (!etat || etat.expire < Date.now()) {
    etats.delete(telephone)
    return false
  }
  const recu = empreinte(code)
  const attendu = Buffer.from(etat.empreinte, 'hex')
  if (recu.length !== attendu.length || !timingSafeEqual(recu, attendu)) {
    etat.essais += 1
    await journaliser('sakitoo', 'verification', 'erreur', 'OTP administrateur de test refusé.', {
      telephone,
      essais: etat.essais,
    })
    if (etat.essais >= MAX_ESSAIS) etats.delete(telephone)
    return false
  }
  etats.delete(telephone)
  await journaliser('sakitoo', 'verification', 'succes', 'OTP administrateur de test validé.', { telephone })
  return true
}
