import { NextResponse, type NextRequest } from 'next/server'
import { COOKIE_PORTAIL, lireJeton } from '@/lib/portail-jeton'
import type { Role } from '@/lib/portail-types'

// Tri des accès aux trois espaces du portail. Ce contrôle est une première barrière :
// chaque page et chaque API revérifie la session et le compte côté serveur.

const ESPACES: { prefixe: string; role: Role; connexion: string }[] = [
  { prefixe: '/admin', role: 'super_admin', connexion: '/portail/sila' },
  { prefixe: '/api/admin', role: 'super_admin', connexion: '/portail/sila' },
  { prefixe: '/total', role: 'total_admin', connexion: '/portail/total' },
  { prefixe: '/agent', role: 'agent', connexion: '/portail/agent' },
]

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const espace = ESPACES.find((e) => pathname === e.prefixe || pathname.startsWith(`${e.prefixe}/`))
  if (!espace) return NextResponse.next()

  let jeton = null
  try {
    jeton = await lireJeton(request.cookies.get(COOKIE_PORTAIL)?.value)
  } catch {
    jeton = null
  }
  if (jeton?.r === espace.role) return NextResponse.next()

  if (pathname.startsWith('/api/'))
    return NextResponse.json({ erreur: 'Authentification requise.' }, { status: 401 })

  const url = request.nextUrl.clone()
  url.pathname = espace.connexion
  url.search = `?suite=${encodeURIComponent(pathname + search)}`
  return NextResponse.redirect(url)
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/api/admin/:path*', '/total', '/total/:path*', '/agent', '/agent/:path*'],
}
