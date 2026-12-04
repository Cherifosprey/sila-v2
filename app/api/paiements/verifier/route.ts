import { NextResponse } from 'next/server'
import { identifiantSession } from '@/lib/server/auth'
import { paiementParReference, verifierPaiement } from '@/lib/server/paiements'

// Vérification serveur d'un paiement en attente : SILA interroge Chap Chap Pay,
// ne se fie jamais à la seule redirection vers une page de succès.
export async function POST(req: Request) {
  const id = await identifiantSession()
  if (!id) return NextResponse.json({ erreur: 'Session expirée.' }, { status: 401 })

  const body = (await req.json().catch(() => ({}))) as { reference?: string }
  if (!body.reference) return NextResponse.json({ erreur: 'Référence manquante.' }, { status: 400 })

  const paiement = await paiementParReference(body.reference)
  if (!paiement || paiement.utilisateur_id !== id) {
    return NextResponse.json({ erreur: 'Paiement introuvable.' }, { status: 404 })
  }

  let maj = paiement
  try {
    maj = await verifierPaiement(paiement)
  } catch (erreur) {
    console.error('[paiements] vérification impossible', erreur instanceof Error ? erreur.message : erreur)
  }

  return NextResponse.json({
    reference: maj.reference_interne,
    statut: maj.statut,
    offre: maj.offre,
    actif: maj.statut === 'reussi',
    fin: maj.fin_abonnement,
  })
}
