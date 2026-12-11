import { NextResponse } from 'next/server'
import { exigerAdmin } from '@/lib/server/auth'
import { paiementParReference, verifierPaiement } from '@/lib/server/paiements'

// Vérification serveur d'un paiement depuis le back-office.
// Aucune modification manuelle de statut : seul Chap Chap Pay fait foi.
export async function POST(req: Request) {
  const admin = await exigerAdmin()
  if (!admin) return NextResponse.json({ erreur: 'Accès refusé.' }, { status: 403 })

  const body = (await req.json().catch(() => ({}))) as { reference?: string }
  if (!body.reference) return NextResponse.json({ erreur: 'Référence manquante.' }, { status: 400 })

  const paiement = await paiementParReference(body.reference)
  if (!paiement) return NextResponse.json({ erreur: 'Paiement introuvable.' }, { status: 404 })

  try {
    const maj = await verifierPaiement(paiement)
    return NextResponse.json({ reference: maj.reference_interne, statut: maj.statut, actif: maj.statut === 'reussi' })
  } catch (erreur) {
    console.error('[paiements] vérification admin impossible', erreur instanceof Error ? erreur.message : erreur)
    return NextResponse.json({ erreur: 'Le prestataire de paiement est injoignable pour le moment.' }, { status: 502 })
  }
}
