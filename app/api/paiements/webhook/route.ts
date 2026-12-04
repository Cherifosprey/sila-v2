import { NextResponse } from 'next/server'
import { cleApiValide, signatureValide } from '@/lib/server/chapchap'
import { appliquerStatut, paiementParOperation, paiementParReference } from '@/lib/server/paiements'

// Notifications Chap Chap Pay : POST signé (CCP-HMAC-Signature sur le corps brut).
// Idempotent : un paiement déjà confirmé n'est jamais activé deux fois.
export async function POST(req: Request) {
  const corps = await req.text()
  const signature = req.headers.get('ccp-hmac-signature')

  if (!signatureValide(corps, signature)) {
    return NextResponse.json({ erreur: 'Signature invalide.' }, { status: 401 })
  }
  if (!cleApiValide(req.headers.get('ccp-api-key'))) {
    return NextResponse.json({ erreur: 'Clé invalide.' }, { status: 401 })
  }

  let payload: {
    order_id?: string
    operation_id?: string
    amount?: number
    status?: { code?: string; description?: string }
    transaction?: { payment_method?: string }
  }
  try {
    payload = JSON.parse(corps)
  } catch {
    return NextResponse.json({ erreur: 'Corps illisible.' }, { status: 400 })
  }

  const paiement =
    (payload.order_id ? await paiementParReference(payload.order_id) : null) ??
    (payload.operation_id ? await paiementParOperation(payload.operation_id) : null)

  // Opération inconnue : on répond 200 pour ne pas provoquer de renvois inutiles.
  if (!paiement) return NextResponse.json({ ok: true, ignore: true })

  const resultat = await appliquerStatut(paiement, payload.status?.code, {
    montant: typeof payload.amount === 'number' ? payload.amount : undefined,
    moyen: payload.transaction?.payment_method ?? null,
    referenceCcp: payload.operation_id ?? null,
  })

  return NextResponse.json({ ok: resultat.ok })
}
