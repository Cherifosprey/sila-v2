import { NextResponse } from 'next/server'
import type { OffreId } from '@/lib/admin-data'
import { identifiantSession } from '@/lib/server/auth'
import { chapchapConfigure } from '@/lib/server/chapchap'
import { gnakryConfigure } from '@/lib/server/gnakrypay'
import { journaliser } from '@/lib/server/integrations'
import { creerPaiement, montantOffre, originePublique, prestatairePaiement } from '@/lib/server/paiements'

// Ouvre une tentative de paiement pour une offre payante.
// Le montant est calculé ici, côté serveur : le client ne l'envoie jamais.
export async function POST(req: Request) {
  const id = await identifiantSession()
  if (!id) return NextResponse.json({ erreur: 'Session expirée.' }, { status: 401 })

  const body = (await req.json().catch(() => ({}))) as { offre?: OffreId }
  const offre = body.offre
  if (!offre) return NextResponse.json({ erreur: 'Offre inconnue.' }, { status: 400 })

  const montant = montantOffre(offre)
  if (!montant) {
    return NextResponse.json({ erreur: 'Cette offre ne se règle pas en ligne.' }, { status: 400 })
  }
  const prestataire = prestatairePaiement()
  if (!(prestataire === 'gnakrypay' ? gnakryConfigure() : chapchapConfigure())) {
    return NextResponse.json({ erreur: 'Le paiement mobile est momentanément indisponible.' }, { status: 503 })
  }

  const appUrl = originePublique(req)
  try {
    const paiement = await creerPaiement(id, offre, appUrl)
    return NextResponse.json({ ok: true, ...paiement })
  } catch (erreur) {
    const detail = erreur instanceof Error ? erreur.message : 'Erreur inconnue'
    console.error('[paiements] création impossible', detail)
    // Cause technique conservée pour les administrateurs (journal des intégrations).
    await journaliser(prestataire, 'erreur', 'erreur', `Paiement ${offre} impossible : ${detail}`, {
      offre,
      utilisateur: id,
    })
    return NextResponse.json(
      { erreur: 'Le paiement n’a pas pu être ouvert. Réessayez.' },
      { status: 502 },
    )
  }
}
