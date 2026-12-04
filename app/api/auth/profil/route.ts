import { NextResponse } from 'next/server'
import { chargerCompte, identifiantSession } from '@/lib/server/auth'
import { pool } from '@/lib/server/db'

const PRIX: Record<string, number> = { standard: 0, ultime: 50_000, pro: 1_000_000, data: 0 }

type VehiculeBody = { categorie?: string; marque?: string; modele?: string; annee?: number; usage?: string }

export async function POST(req: Request) {
  const id = await identifiantSession()
  if (!id) return NextResponse.json({ erreur: 'Session expirée.' }, { status: 401 })

  const body = (await req.json().catch(() => ({}))) as {
    profil?: { prenom?: string; nom?: string; pays?: string; ville?: string }
    plan?: string
    vehicule?: VehiculeBody
  }

  const prenom = (body.profil?.prenom ?? '').trim()
  const nom = (body.profil?.nom ?? '').trim()
  const complet = `${prenom} ${nom}`.trim()
  if (complet.length < 2) return NextResponse.json({ erreur: 'Nom requis.' }, { status: 400 })

  const demande = body.plan && body.plan in PRIX ? body.plan : 'standard'
  // Une offre payante ne s'active jamais à l'inscription : elle passe par Chap Chap Pay.
  const plan = PRIX[demande] > 0 ? 'standard' : demande
  const pays = (body.profil?.pays ?? 'Guinée').trim() || 'Guinée'
  const ville = (body.profil?.ville ?? 'Conakry').trim() || 'Conakry'

  await pool.query(
    `UPDATE utilisateurs SET nom = $2, pays = $3, ville = $4, commune = $4, offre = $5 WHERE id = $1`,
    [id, complet, pays, ville, plan],
  )

  const v = body.vehicule
  if (v?.marque && v?.modele) {
    await pool.query(
      `INSERT INTO vehicules (utilisateur_id, categorie, marque, modele, annee, usage)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, v.categorie ?? 'Automobile', v.marque, v.modele, v.annee ?? null, v.usage ?? 'Personnelle'],
    )
  }

  if (plan !== 'standard') {
    await pool.query(
      `INSERT INTO abonnements (utilisateur_id, offre, statut, montant_gnf, fin)
       VALUES ($1, $2, 'actif', $3, now() + interval '30 days')`,
      [id, plan, PRIX[plan]],
    )
  }

  await pool.query(`INSERT INTO evenements (utilisateur_id, action, detail) VALUES ($1, $2, $3)`, [
    id,
    'Inscription',
    `Profil complété · offre ${plan}`,
  ])

  const compte = await chargerCompte(id)
  return NextResponse.json({ ok: true, compte })
}
