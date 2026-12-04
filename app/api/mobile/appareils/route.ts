import { NextResponse } from 'next/server'
import { identifiantSession } from '@/lib/server/auth'
import { pool } from '@/lib/server/db'

// Enregistrement du jeton push (APNs / FCM) de l'appareil mobile pour le compte
// connecté. Le jeton ne contient aucune donnée personnelle et n'est jamais
// exposé au navigateur. Nécessite la migration 010_appareils_push.sql.

export async function POST(req: Request) {
  const id = await identifiantSession()
  if (!id) return NextResponse.json({ erreur: 'Session requise.' }, { status: 401 })

  const corps = (await req.json().catch(() => ({}))) as { jeton?: unknown; plateforme?: unknown }
  const jeton = typeof corps.jeton === 'string' ? corps.jeton.trim() : ''
  const plateforme = corps.plateforme === 'ios' ? 'ios' : 'android'
  if (!jeton || jeton.length > 4096) return NextResponse.json({ erreur: 'Jeton invalide.' }, { status: 400 })

  try {
    await pool.query(
      `INSERT INTO appareils_push (utilisateur_id, jeton, plateforme)
       VALUES ($1, $2, $3)
       ON CONFLICT (jeton) DO UPDATE
         SET utilisateur_id = EXCLUDED.utilisateur_id,
             plateforme = EXCLUDED.plateforme,
             maj_le = now()`,
      [id, jeton, plateforme],
    )
    return NextResponse.json({ ok: true })
  } catch {
    // Table absente tant que la migration 010 n'est pas appliquée.
    return NextResponse.json({ ok: false, erreur: 'Notifications push non initialisées.' }, { status: 503 })
  }
}
