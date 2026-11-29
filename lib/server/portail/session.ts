import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { COOKIE_PORTAIL, SUPER_ADMIN_ID, lireJeton, signerJeton } from '@/lib/portail-jeton'
import type { Compte, Role } from '@/lib/portail-types'
import { portailStore, type CompteInterne, type Contexte } from './store'

export const DUREE_SESSION_S = 12 * 3600

export type Session = Compte & { version: number }

export const superAdminIdentifiant = () => process.env.ADMIN_USER || 'admin'

/** Mot de passe Super Admin (ADMIN_PASSWORD). Valeur de démonstration hors production uniquement. */
export function superAdminMotDePasse() {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD
  return process.env.NODE_ENV === 'production' ? null : 'sila-dev-admin'
}

/**
 * Accès provisoire demandé « en attendant » : identifiant 123456 / mot de passe 123456 dans les trois espaces.
 * Actif par défaut ; PORTAIL_ACCES_TEMPORAIRE=off le désactive immédiatement, sessions comprises.
 */
export const IDENTIFIANT_TEMPORAIRE = '123456'
export const MOT_DE_PASSE_TEMPORAIRE = '123456'
export const accesTemporaireActif = () => process.env.PORTAIL_ACCES_TEMPORAIRE !== 'off'
export const estCompteTemporaire = (c: { prenom: string; nom: string }) => c.prenom === 'Accès' && c.nom === 'Temporaire'

export function superAdmin(): Session {
  return {
    id: SUPER_ADMIN_ID,
    identifiant: superAdminIdentifiant(),
    role: 'super_admin',
    prenom: 'Super',
    nom: 'Admin',
    telephone: '',
    email: '',
    statut: 'actif',
    stationId: null,
    creeLe: new Date(0).toISOString(),
    derniereConnexion: null,
    codeExpire: null,
    version: 0,
  }
}

export function publique(c: CompteInterne | Session): Compte {
  return {
    id: c.id,
    identifiant: c.identifiant,
    role: c.role,
    prenom: c.prenom,
    nom: c.nom,
    telephone: c.telephone,
    email: c.email,
    statut: c.statut,
    stationId: c.stationId,
    creeLe: c.creeLe,
    derniereConnexion: c.derniereConnexion,
    codeExpire: c.codeExpire,
  }
}

export const contexte = (s: Pick<Session, 'id' | 'role' | 'stationId'>): Contexte => ({
  compteId: s.id,
  role: s.role,
  stationId: s.stationId,
})

// Les previews v0 affichent l'app dans un iframe d'une autre origine : hors production,
// le cookie doit être SameSite=None pour être envoyé.
const optionsCookie = () =>
  process.env.NODE_ENV === 'production'
    ? ({ httpOnly: true, secure: true, sameSite: 'lax', path: '/' } as const)
    : ({ httpOnly: true, secure: true, sameSite: 'none', path: '/' } as const)

export async function ouvrirSession(c: Pick<Session, 'id' | 'role' | 'version'>) {
  const jeton = await signerJeton({ s: c.id, r: c.role, v: c.version, e: Math.floor(Date.now() / 1000) + DUREE_SESSION_S })
  ;(await cookies()).set(COOKIE_PORTAIL, jeton, { ...optionsCookie(), maxAge: DUREE_SESSION_S })
}

export async function fermerSession() {
  ;(await cookies()).set(COOKIE_PORTAIL, '', { ...optionsCookie(), maxAge: 0 })
}

/**
 * Session vérifiée côté serveur : signature, expiration, puis compte relu en base pour
 * appliquer immédiatement une suspension, un changement de mot de passe ou de rôle.
 */
export async function sessionCourante(): Promise<Session | null> {
  const j = await lireJeton((await cookies()).get(COOKIE_PORTAIL)?.value)
  if (!j) return null
  if (j.r === 'super_admin')
    return j.s === SUPER_ADMIN_ID && (superAdminMotDePasse() || accesTemporaireActif()) ? superAdmin() : null
  const store = await portailStore()
  const c = await store.compte({ compteId: j.s, role: j.r, stationId: null }, j.s)
  if (!c || c.role !== j.r || c.statut !== 'actif' || c.version !== j.v) return null
  if (estCompteTemporaire(c) && !accesTemporaireActif()) return null
  return { ...publique(c), version: c.version }
}

export async function exigerSession(role: Role, connexion: string): Promise<Session> {
  const s = await sessionCourante()
  if (!s || s.role !== role) redirect(connexion)
  return s
}
