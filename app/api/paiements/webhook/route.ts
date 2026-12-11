import { NextResponse } from 'next/server'
import { estGnakry } from '@/lib/gnakrypay-protocole'
import { cleApiValide, signatureValide } from '@/lib/server/chapchap'
import { journaliser } from '@/lib/server/integrations'
import { appliquerStatut, paiementParOperation, paiementParReference } from '@/lib/server/paiements'

// Notifications Chap Chap Pay : POST signé (CCP-HMAC-Signature sur le corps brut).
// Idempotent : un paiement déjà confirmé n'est jamais activé deux fois.
export async function POST(req: Request) {
  const corps = await req.text()
  const signature = req.headers.get('ccp-hmac-signature')

  if (!signatureValide(corps, signature)) {
    await journaliser('chapchap', 'webhook', 'erreur', 'Webhook refusé : signature HMAC invalide.')
    return NextResponse.json({ erreur: 'Signature invalide.' }, { status: 401 })
  }

  // La clé API n'est vérifiée que si Chap Chap Pay l'envoie : la signature HMAC
  // sur le corps brut reste le contrôle d'authenticité du webhook.
  const cleRecue = req.headers.get('ccp-api-key')
  if (cleRecue && !cleApiValide(cleRecue)) {
    await journaliser('chapchap', 'webhook', 'erreur', 'Webhook refusé : clé API différente.')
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
    await journaliser('chapchap', 'webhook', 'erreur', 'Webhook illisible : corps non JSON.')
    return NextResponse.json({ erreur: 'Corps illisible.' }, { status: 400 })
  }

  const paiement =
    (payload.order_id ? await paiementParReference(payload.order_id) : null) ??
    (payload.operation_id ? await paiementParOperation(payload.operation_id) : null)

  // Opération inconnue : on répond 200 pour ne pas provoquer de renvois inutiles.
  if (!paiement || estGnakry(paiement.reference_interne)) {
    await journaliser('chapchap', 'webhook', 'info', 'Webhook reçu pour une opération inconnue.', {
      order_id: payload.order_id ?? null,
      operation_id: payload.operation_id ?? null,
    })
    return NextResponse.json({ ok: true, ignore: true })
  }

  const resultat = await appliquerStatut(paiement, payload.status?.code, {
    montant: typeof payload.amount === 'number' ? payload.amount : undefined,
    moyen: payload.transaction?.payment_method ?? null,
    referenceCcp: payload.operation_id ?? null,
  })

  await journaliser(
    'chapchap',
    'webhook',
    resultat.ok ? 'succes' : 'erreur',
    resultat.ok
      ? `Webhook ${payload.status?.code ?? 'inconnu'} · ${paiement.reference_interne}${'deja' in resultat && resultat.deja ? ' (déjà traité)' : ''}`
      : `Webhook ${payload.status?.code ?? 'inconnu'} refusé : ${resultat.motif}`,
    { reference: paiement.reference_interne, statut: payload.status?.code ?? null },
  )

  return NextResponse.json({ ok: resultat.ok })
}
