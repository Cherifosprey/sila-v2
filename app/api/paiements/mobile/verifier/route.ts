import { NextResponse } from 'next/server'
import { identifiantSession } from '@/lib/server/auth'
import { synchroniserAchat, verifierAchat, type Plateforme } from '@/lib/server/achats-mobile'

// Vérification serveur d'un achat intégré envoyé par l'application mobile.
// Le reçu est contrôlé auprès de Google ou d'Apple avant toute activation.

export async function POST(req: Request) {
  const id = await identifiantSession()
  if (!id) return NextResponse.json({ erreur: 'Session expirée.' }, { status: 401 })

  const body = (await req.json().catch(() => ({}))) as { plateforme?: unknown; transactionId?: unknown }
  const plateforme: Plateforme = body.plateforme === 'ios' ? 'ios' : 'android'
  const transactionId = String(body.transactionId ?? '').trim()
  if (!transactionId || transactionId.length > 4096) {
    return NextResponse.json({ erreur: 'Transaction manquante.' }, { status: 400 })
  }

  const achat = await verifierAchat(plateforme, transactionId)
  if (!achat.ok) {
    const statut = achat.configure === false ? 503 : 400
    return NextResponse.json({ erreur: achat.motif, configure: achat.configure !== false }, { status: statut })
  }

  const sync = await synchroniserAchat(id, plateforme, achat)
  if (!sync.ok) return NextResponse.json({ erreur: sync.motif }, { status: 403 })

  return NextResponse.json({
    ok: true,
    offre: achat.offre,
    actif: sync.actif,
    expireLe: achat.expireLe?.toISOString() ?? null,
    environnement: achat.environnement,
  })
}
