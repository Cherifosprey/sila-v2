import { NextResponse } from 'next/server'
import { chargerCompte, identifiantSession } from '@/lib/server/auth'

export async function GET() {
  const id = await identifiantSession()
  if (!id) return NextResponse.json({ connecte: false })
  const compte = await chargerCompte(id)
  return NextResponse.json(compte ?? { connecte: false }, { headers: { 'Cache-Control': 'no-store' } })
}
