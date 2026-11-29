import { NextResponse } from 'next/server'
import { chargerCompte, identifiantSession } from '@/lib/server/auth'
import { pool } from '@/lib/server/db'

const PRIX: Record<string, number> = { standard: 0, ultime: 50_000, pro: 1_000_000, data: 0 }

export async function POST(req: Request) {
  const id = await identifiantSession()
  if (!id) return NextResponse.json({ erreur: 'Session expirée.' }, { status: 401 })

  const body = (await req.json().catch(() => ({}))) as { offre?: string }
  const offre = body.offre && body.offre in PRIX ? body.offre : null
  if (!offre) return NextResponse.json({ erreur: 'Offre inconnue.' }, { status: 400 })

  await pool.query(`UPDATE utilisateurs SET offre = $2 WHERE id = $1`, [id, offre])
  if (offre !== 'standard') {
    // Paiement simulé : le fournisseur mobile money sera branché par l'administrateur.
    await pool.query(
      `INSERT INTO abonnements (utilisateur_id, offre, statut, montant_gnf, fin)
       VALUES ($1, $2, 'actif', $3, now() + interval '30 days')`,
      [id, offre, PRIX[offre]],
    )
  }
  await pool.query(`INSERT INTO evenements (utilisateur_id, action, detail) VALUES ($1, $2, $3)`, [
    id,
    'Abonnement',
    `Passage à ${offre}`,
  ])

  const compte = await chargerCompte(id)
  return NextResponse.json({ ok: true, compte })
}
