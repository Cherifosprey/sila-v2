import { NextResponse, type NextRequest } from 'next/server'
import { COOKIE_PORTAIL, lireJeton } from '@/lib/portail-jeton'
import type { Role as RolePortail } from '@/lib/portail-types'

// Tri des accès aux espaces protégés. Ce contrôle est une première barrière :
// chaque page et chaque API revérifie la session et le compte côté serveur.

const COOKIE_SESSION = 'sila_session'

function secret() {
  const s = process.env.SESSION_SECRET || process.env.SILA_SESSION_SECRET
  if (s) return s
  if (process.env.NODE_ENV === 'production') throw new Error('SESSION_SECRET manquant')
  return 'sila-dev-secret-non-utilisable-en-production'
}

const base64url = (octets: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(octets)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

/** Rôle du cookie « id.role.mode.signature », vérifié sans requête base. */
async function roleDeLaSession(valeur: string | undefined) {
  if (!valeur) return null
  const [id, role, mode, sig] = valeur.split('.')
  if (!id || !role || !mode || !sig) return null
  try {
    const cle = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret()),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    )
    const attendu = await crypto.subtle.sign('HMAC', cle, new TextEncoder().encode(`${id}.${role}.${mode}`))
    return base64url(attendu) === sig ? (role === 'admin' ? 'admin' : 'utilisateur') : null
  } catch {
    return null
  }
}

const ESPACES: { prefixe: string; role: RolePortail; connexion: string }[] = [
  { prefixe: '/total', role: 'total_admin', connexion: '/portail/total' },
  { prefixe: '/agent', role: 'agent', connexion: '/portail/agent' },
]

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  // Back-office Sila : session administrateur, ou super administrateur du portail.
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    if ((await roleDeLaSession(request.cookies.get(COOKIE_SESSION)?.value)) === 'admin') {
      return NextResponse.next()
    }
    const jeton = await lireJeton(request.cookies.get(COOKIE_PORTAIL)?.value).catch(() => null)
    if (jeton?.r === 'super_admin') return NextResponse.next()
    return NextResponse.redirect(new URL('/connexion-admin', request.url))
  }

  if (pathname === '/api/admin/connexion') return NextResponse.next()

  if (pathname.startsWith('/api/admin/')) {
    if ((await roleDeLaSession(request.cookies.get(COOKIE_SESSION)?.value)) === 'admin') {
      return NextResponse.next()
    }
    const jeton = await lireJeton(request.cookies.get(COOKIE_PORTAIL)?.value).catch(() => null)
    if (jeton?.r === 'super_admin') return NextResponse.next()
    return NextResponse.json({ erreur: 'Authentification requise.' }, { status: 401 })
  }

  const espace = ESPACES.find((e) => pathname === e.prefixe || pathname.startsWith(`${e.prefixe}/`))
  if (!espace) return NextResponse.next()

  const jeton = await lireJeton(request.cookies.get(COOKIE_PORTAIL)?.value).catch(() => null)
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
