import { NextResponse } from 'next/server'
import { confirmer, identifiantInterne } from '@/lib/infos-store'

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const viewer = await identifiantInterne()
  const resultat = await confirmer(viewer, id)
  if (!resultat.ok) return NextResponse.json({ erreur: resultat.erreur }, { status: resultat.status })
  return NextResponse.json({ info: resultat.data }, { headers: { 'Cache-Control': 'no-store' } })
}
