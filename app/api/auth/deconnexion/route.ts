import { NextResponse } from 'next/server'
import { chargerCompte, effacerSession } from '@/lib/server/auth'

export async function POST() {
  await effacerSession()
  return NextResponse.json({ ok: true })
}
