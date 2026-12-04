import { NextResponse } from 'next/server'
import { synchroniserAchat, tracerAchat, verifierGoogle } from '@/lib/server/achats-mobile'
import { pool } from '@/lib/server/db'

// Notifications temps réel Google Play, relayées par Pub/Sub.
// Le jeton partagé protège l'URL ; l'achat est ensuite revérifié auprès de
// l'Android Publisher API avant toute synchronisation.

export async function POST(req: Request) {
  const secret = process.env.GOOGLE_PUBSUB_SECRET
  if (!secret) return NextResponse.json({ erreur: 'Webhook non configuré.' }, { status: 503 })
  if (new URL(req.url).searchParams.get('jeton') !== secret) {
    return NextResponse.json({ erreur: 'Jeton invalide.' }, { status: 401 })
  }

  const body = (await req.json().catch(() => ({}))) as { message?: { data?: string } }
  if (!body.message?.data) return NextResponse.json({ ok: true, ignore: true })

  let notification: {
    subscriptionNotification?: { purchaseToken?: string; subscriptionId?: string }
    testNotification?: unknown
  }
  try {
    notification = JSON.parse(Buffer.from(body.message.data, 'base64').toString('utf8'))
  } catch {
    return NextResponse.json({ erreur: 'Message illisible.' }, { status: 400 })
  }

  const purchaseToken = notification.subscriptionNotification?.purchaseToken
  if (!purchaseToken) return NextResponse.json({ ok: true, ignore: true })

  const { rows } = await pool.query<{ utilisateur_id: string }>(
    `SELECT utilisateur_id FROM achats_mobile WHERE transaction_id = $1 AND utilisateur_id IS NOT NULL`,
    [purchaseToken],
  )
  const utilisateurId = rows[0]?.utilisateur_id
  if (!utilisateurId) {
    await tracerAchat('google', 'info', 'Notification Google pour un achat inconnu.', { purchaseToken })
    return NextResponse.json({ ok: true, ignore: true })
  }

  const achat = await verifierGoogle(purchaseToken)
  if (!achat.ok) {
    await tracerAchat('google', 'erreur', achat.motif, { purchaseToken })
    return NextResponse.json({ ok: true, ignore: true })
  }

  const sync = await synchroniserAchat(utilisateurId, 'android', achat)
  await tracerAchat('google', sync.ok ? 'succes' : 'erreur', 'Notification Google traitée.', {
    purchaseToken,
    statut: achat.statut,
  })
  return NextResponse.json({ ok: true })
}
