import { NextResponse } from 'next/server'
import { identifiantSession } from '@/lib/server/auth'
import { listerPaiements } from '@/lib/server/paiements'

// Historique des paiements du compte connecté.
export async function GET() {
  const id = await identifiantSession()
  if (!id) return NextResponse.json({ erreur: 'Session expirée.' }, { status: 401 })

  const paiements = await listerPaiements(id)
  return NextResponse.json({
    paiements: paiements.map((p) => ({
      reference: p.reference_interne,
      offre: p.offre,
      montant: Number(p.montant_gnf),
      devise: p.devise,
      moyen: p.moyen_paiement,
      statut: p.statut,
      date: p.cree_le,
      confirme: p.confirme_le,
      fin: p.fin_abonnement,
      url: p.statut === 'en_attente' || p.statut === 'en_cours' ? p.url_paiement : null,
    })),
  })
}
