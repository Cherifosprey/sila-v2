import { NextResponse } from 'next/server'
import { identifiantInterne, lister, publier } from '@/lib/infos-store'

const NO_STORE = { 'Cache-Control': 'no-store' }

export async function GET(request: Request) {
  const viewer = await identifiantInterne()
  const categorie = new URL(request.url).searchParams.get('categorie') ?? undefined
  return NextResponse.json({ infos: await lister(viewer, categorie) }, { headers: NO_STORE })
}

export async function POST(request: Request) {
  const viewer = await identifiantInterne()
  const corps = await request.json().catch(() => null)
  if (!corps || typeof corps !== 'object') {
    return NextResponse.json({ erreur: 'Requête invalide.' }, { status: 400, headers: NO_STORE })
  }
  const resultat = await publier(viewer, corps)
  if (!resultat.ok) return NextResponse.json({ erreur: resultat.erreur }, { status: resultat.status, headers: NO_STORE })
  return NextResponse.json({ info: resultat.data }, { status: 201, headers: NO_STORE })
}
