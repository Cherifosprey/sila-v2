import { NextResponse } from 'next/server'
import { identifiantSession } from '@/lib/server/auth'
import { restaurerAchats, type Plateforme } from '@/lib/server/achats-mobile'

// Restauration des achats : chaque transaction est revérifiée auprès du store
// avant d'être resynchronisée. Aucun droit n'est accordé sur simple déclaration.

export async function POST(req: Request) {
  const id = await identifiantSession()
  if (!id) return NextResponse.json({ erreur: 'Session expirée.' }, { status: 401 })

  const body = (await req.json().catch(() => ({}))) as { plateforme?: unknown; transactions?: unknown }
  const plateforme: Plateforme = body.plateforme === 'ios' ? 'ios' : 'android'
  const transactions = Array.isArray(body.transactions)
    ? body.transactions.filter((t): t is string => typeof t === 'string' && t.length > 0 && t.length < 4096)
    : []

  if (!transactions.length) return NextResponse.json({ ok: true, resultats: [] })

  const resultats = await restaurerAchats(id, plateforme, transactions)
  return NextResponse.json({ ok: true, resultats })
}
