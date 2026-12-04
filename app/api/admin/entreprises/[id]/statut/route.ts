import { NextResponse } from 'next/server'
import { exigerAdmin } from '@/lib/server/auth'
import { pool } from '@/lib/server/db'

// Validation administrative d'une entreprise Flotte Pro.
// Le paiement ne vaut jamais validation : seul cet appel change le statut.
const STATUTS = [
  'inscription-incomplete',
  'en-attente-paiement',
  'en-attente-verification',
  'informations-demandees',
  'validee',
  'refusee',
  'suspendue',
] as const

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await exigerAdmin())) return NextResponse.json({ erreur: 'Accès réservé à l’administration.' }, { status: 403 })
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ erreur: 'Entreprise invalide.' }, { status: 400 })

  const body = (await req.json().catch(() => ({}))) as { statut?: string; motif?: string }
  const statut = body.statut as (typeof STATUTS)[number]
  if (!STATUTS.includes(statut)) return NextResponse.json({ erreur: 'Statut invalide.' }, { status: 400 })

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query("SELECT set_config('app.role', 'admin', true)")
    await client.query('SELECT flotte_admin_statut($1, $2, $3)', [id, statut, (body.motif ?? '').slice(0, 500)])
    await client.query('COMMIT')
    return NextResponse.json({ ok: true, statut })
  } catch {
    await client.query('ROLLBACK').catch(() => {})
    return NextResponse.json({ erreur: 'Mise à jour impossible.' }, { status: 500 })
  } finally {
    client.release()
  }
}
