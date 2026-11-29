import { NextResponse } from 'next/server'
import { chargerCompte, identifiantSession } from '@/lib/server/auth'
import { pool } from '@/lib/server/db'

type VehiculeBody = {
  categorie?: string
  marque?: string
  modele?: string
  annee?: number | string | null
  usage?: string
  couleur?: string
  immatriculation?: string
}

export async function POST(req: Request) {
  const id = await identifiantSession()
  if (!id) return NextResponse.json({ erreur: 'Session expirée.' }, { status: 401 })

  const body = (await req.json().catch(() => ({}))) as { vehicules?: VehiculeBody[] }
  const liste = Array.isArray(body.vehicules) ? body.vehicules : []

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query(`DELETE FROM vehicules WHERE utilisateur_id = $1`, [id])
    for (const v of liste) {
      if (!v.marque || !v.modele) continue
      const annee = Number(v.annee)
      await client.query(
        `INSERT INTO vehicules (utilisateur_id, categorie, marque, modele, annee, usage, couleur, immatriculation)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          id,
          v.categorie ?? 'Automobile',
          v.marque,
          v.modele,
          Number.isFinite(annee) && annee > 1900 ? annee : null,
          v.usage ?? 'Personnelle',
          v.couleur ?? null,
          v.immatriculation ?? null,
        ],
      )
    }
    await client.query('COMMIT')
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {})
    console.error('[vehicules]', e)
    return NextResponse.json({ erreur: 'Enregistrement impossible.' }, { status: 500 })
  } finally {
    client.release()
  }

  const compte = await chargerCompte(id)
  return NextResponse.json({ ok: true, compte })
}
