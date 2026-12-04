import { NextResponse } from 'next/server'
import { chargerCompte, identifiantSession } from '@/lib/server/auth'
import { pool } from '@/lib/server/db'

// Seule la rétrogradation vers Standard est immédiate.
// Les offres payantes passent obligatoirement par /api/paiements/initier :
// l'abonnement n'est activé qu'à la confirmation de Chap Chap Pay.
export async function POST(req: Request) {
  const id = await identifiantSession()
  if (!id) return NextResponse.json({ erreur: 'Session expirée.' }, { status: 401 })

  const body = (await req.json().catch(() => ({}))) as { offre?: string }
  if (body.offre !== 'standard') {
    return NextResponse.json({ erreur: 'Paiement requis pour cette offre.', paiementRequis: true }, { status: 402 })
  }

  await pool.query(`UPDATE utilisateurs SET offre = 'standard' WHERE id = $1`, [id])
  await pool.query(`INSERT INTO evenements (utilisateur_id, action, detail) VALUES ($1, 'Abonnement', $2)`, [
    id,
    'Passage à standard',
  ])

  const compte = await chargerCompte(id)
  return NextResponse.json({ ok: true, compte })
}
