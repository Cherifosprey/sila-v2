import 'server-only'
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'

// Identifiant utilisateur signé (cookie HttpOnly). Quand les comptes SILA seront branchés,
// remplacer `utilisateurCourant` par la lecture de la session serveur : le reste du module
// (store, RLS) ne dépend que de cet identifiant.

const COOKIE = 'sila_uid'

function secret() {
  const s = process.env.SILA_SESSION_SECRET
  if (s) return s
  if (process.env.NODE_ENV === 'production') throw new Error('SILA_SESSION_SECRET manquant')
  return 'sila-dev-secret-non-utilisable-en-production'
}

const signer = (id: string) => createHmac('sha256', secret()).update(id).digest('base64url')

function verifier(valeur: string | undefined) {
  if (!valeur) return null
  const [id, sig] = valeur.split('.')
  if (!id || !sig) return null
  const attendu = Buffer.from(signer(id))
  const recu = Buffer.from(sig)
  return attendu.length === recu.length && timingSafeEqual(attendu, recu) ? id : null
}

/** Lecture seule (Server Components). */
export async function lireUtilisateur() {
  return verifier((await cookies()).get(COOKIE)?.value)
}

/** Route Handlers : crée l'identifiant au premier appel. */
export async function utilisateurCourant() {
  const jar = await cookies()
  const existant = verifier(jar.get(COOKIE)?.value)
  if (existant) return existant
  const id = randomUUID()
  jar.set(COOKIE, `${id}.${signer(id)}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 365 * 2,
  })
  return id
}
