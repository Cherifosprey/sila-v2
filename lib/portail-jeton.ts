import type { Role } from './portail-types'

// Jeton de session du portail, signé HMAC-SHA256 via Web Crypto pour être vérifiable
// aussi bien dans proxy.ts que dans les routes serveur. Le proxy ne fait que trier
// les accès ; chaque page et chaque API revérifie le compte (statut, version) en base.

export const COOKIE_PORTAIL = 'sila_portail'
export const SUPER_ADMIN_ID = 'super-admin'

export type Jeton = { s: string; r: Role; v: number; e: number }

const ROLES: Role[] = ['super_admin', 'total_admin', 'agent']
const enc = new TextEncoder()

function versB64url(bytes: Uint8Array) {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function depuisB64url(s: string) {
  const b = s.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b + '='.repeat((4 - (b.length % 4)) % 4))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

export function secretSession() {
  const s = process.env.SILA_SESSION_SECRET
  if (s) return s
  if (process.env.NODE_ENV === 'production') throw new Error('SILA_SESSION_SECRET manquant')
  return 'sila-dev-secret-non-utilisable-en-production'
}

async function cle() {
  return crypto.subtle.importKey('raw', enc.encode(secretSession()), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ])
}

export async function signerJeton(j: Jeton) {
  const corps = versB64url(enc.encode(JSON.stringify(j)))
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', await cle(), enc.encode(corps)))
  return `${corps}.${versB64url(sig)}`
}

export async function lireJeton(valeur: string | undefined): Promise<Jeton | null> {
  if (!valeur) return null
  const [corps, sig] = valeur.split('.')
  if (!corps || !sig) return null
  try {
    const ok = await crypto.subtle.verify('HMAC', await cle(), depuisB64url(sig) as BufferSource, enc.encode(corps))
    if (!ok) return null
    const j = JSON.parse(new TextDecoder().decode(depuisB64url(corps))) as Jeton
    if (typeof j.s !== 'string' || typeof j.v !== 'number' || typeof j.e !== 'number') return null
    if (!ROLES.includes(j.r) || j.e * 1000 < Date.now()) return null
    return j
  } catch {
    return null
  }
}
