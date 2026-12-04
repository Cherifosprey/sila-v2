import { NextResponse } from 'next/server'
import { synchroniserAchat, tracerAchat, verifierApple } from '@/lib/server/achats-mobile'
import { pool } from '@/lib/server/db'

// Notifications App Store Server V2.
// La notification n'accorde aucun droit par elle-même : elle sert de déclencheur
// et la transaction est revérifiée auprès de l'API App Store avant synchronisation.

function chargeJws(jeton: string): Record<string, unknown> | null {
  const partie = jeton.split('.')[1]
  if (!partie) return null
  try {
    return JSON.parse(Buffer.from(partie.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')) as Record<
      string,
      unknown
    >
  } catch {
    return null
  }
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { signedPayload?: unknown }
  if (typeof body.signedPayload !== 'string') {
    return NextResponse.json({ erreur: 'Notification illisible.' }, { status: 400 })
  }

  const charge = chargeJws(body.signedPayload)
  const data = charge?.data as { signedTransactionInfo?: string } | undefined
  const transaction = data?.signedTransactionInfo ? chargeJws(data.signedTransactionInfo) : null
  const transactionId = transaction?.transactionId ? String(transaction.transactionId) : ''
  if (!transactionId) return NextResponse.json({ ok: true, ignore: true })

  const { rows } = await pool.query<{ utilisateur_id: string }>(
    `SELECT utilisateur_id FROM achats_mobile WHERE transaction_id = $1 AND utilisateur_id IS NOT NULL`,
    [transactionId],
  )
  const utilisateurId = rows[0]?.utilisateur_id
  if (!utilisateurId) {
    await tracerAchat('apple', 'info', 'Notification Apple pour un achat inconnu.', { transactionId })
    return NextResponse.json({ ok: true, ignore: true })
  }

  const achat = await verifierApple(transactionId)
  if (!achat.ok) {
    await tracerAchat('apple', 'erreur', achat.motif, { transactionId })
    return NextResponse.json({ ok: true, ignore: true })
  }

  const sync = await synchroniserAchat(utilisateurId, 'ios', achat)
  await tracerAchat('apple', sync.ok ? 'succes' : 'erreur', 'Notification Apple traitée.', {
    transactionId,
    statut: achat.statut,
  })
  return NextResponse.json({ ok: true })
}
