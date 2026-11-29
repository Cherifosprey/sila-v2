import 'server-only'
import { NextResponse } from 'next/server'
import type { Role } from '@/lib/portail-types'
import { ErreurPortail } from './regles'
import { sessionCourante, type Session } from './session'

export async function corps(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = await req.json()
    return b && typeof b === 'object' && !Array.isArray(b) ? (b as Record<string, unknown>) : {}
  } catch {
    throw new ErreurPortail('Requête invalide.')
  }
}

export function adresseIp(req: Request) {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'inconnue'
}

/** Refuse les requêtes d'écriture venant d'une autre origine (protection CSRF). */
function origineAutorisee(req: Request) {
  if (req.method === 'GET' || req.method === 'HEAD') return true
  const origine = req.headers.get('origin')
  if (!origine) return false
  let hote: string
  try {
    hote = new URL(origine).host
  } catch {
    return false
  }
  return [req.headers.get('host'), req.headers.get('x-forwarded-host')].includes(hote)
}

type Contexte<P> = { req: Request; session: Session; params: P }

export function route<P = Record<string, string>>(roles: Role[], fn: (ctx: Contexte<P>) => Promise<unknown>) {
  return async (req: Request, segment: { params: Promise<P> }) => {
    try {
      if (!origineAutorisee(req)) throw new ErreurPortail('Origine de la requête refusée.', 403)
      const session = await sessionCourante()
      if (!session) throw new ErreurPortail('Session expirée. Reconnectez-vous.', 401)
      if (!roles.includes(session.role)) throw new ErreurPortail('Accès refusé.', 403)
      const data = await fn({ req, session, params: await segment.params })
      return NextResponse.json(data ?? { ok: true }, { headers: { 'Cache-Control': 'no-store' } })
    } catch (e) {
      return erreur(e)
    }
  }
}

export function routePublique(fn: (req: Request) => Promise<unknown>) {
  return async (req: Request) => {
    try {
      if (!origineAutorisee(req)) throw new ErreurPortail('Origine de la requête refusée.', 403)
      const data = await fn(req)
      return NextResponse.json(data ?? { ok: true }, { headers: { 'Cache-Control': 'no-store' } })
    } catch (e) {
      return erreur(e)
    }
  }
}

function erreur(e: unknown) {
  if (e instanceof ErreurPortail) return NextResponse.json({ erreur: e.message }, { status: e.status })
  console.error('[portail]', e)
  return NextResponse.json({ erreur: 'Erreur serveur, réessayez.' }, { status: 500 })
}
