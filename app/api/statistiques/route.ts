import { NextResponse } from 'next/server'
import { identifiantSession } from '@/lib/server/auth'
import { pool } from '@/lib/server/db'

import type { PointSerie, Statistiques } from '@/lib/statistiques-types'

// Statistiques personnelles réelles. Un nouveau compte obtient des zéros :
// aucune activité fictive n'est jamais attribuée à un compte.
export async function GET() {
  const id = await identifiantSession()
  if (!id) return NextResponse.json({ erreur: 'Session expirée.' }, { status: 401 })

  const [semaine, annee, recents, cumul] = await Promise.all([
    pool.query<{ x: string; km: string; minutes: string }>(
      `SELECT to_char(j.day, 'DD/MM') AS x,
              coalesce(sum(t.distance_km), 0)::text AS km,
              coalesce(sum(extract(epoch FROM (t.fin - t.debut)) / 60), 0)::text AS minutes
       FROM generate_series(current_date - interval '6 days', current_date, interval '1 day') AS j(day)
       LEFT JOIN trajets t ON t.utilisateur_id = $1 AND t.debut >= j.day AND t.debut < j.day + interval '1 day'
       GROUP BY j.day ORDER BY j.day`,
      [id],
    ),
    pool.query<{ x: string; km: string; minutes: string }>(
      `SELECT to_char(j.mois, 'Mon') AS x,
              coalesce(sum(t.distance_km), 0)::text AS km,
              coalesce(sum(extract(epoch FROM (t.fin - t.debut)) / 60), 0)::text AS minutes
       FROM generate_series(date_trunc('month', current_date) - interval '11 months', date_trunc('month', current_date), interval '1 month') AS j(mois)
       LEFT JOIN trajets t ON t.utilisateur_id = $1 AND t.debut >= j.mois AND t.debut < j.mois + interval '1 month'
       GROUP BY j.mois ORDER BY j.mois`,
      [id],
    ),
    pool.query<{ id: string; debut: Date; km: string; minutes: string }>(
      `SELECT id, debut, distance_km::text AS km, (extract(epoch FROM (fin - debut)) / 60)::text AS minutes
       FROM trajets WHERE utilisateur_id = $1 ORDER BY debut DESC LIMIT 10`,
      [id],
    ),
    pool.query<{ km: string; minutes: string; trajets: string }>(
      `SELECT coalesce(sum(distance_km), 0)::text AS km,
              coalesce(sum(extract(epoch FROM (fin - debut)) / 60), 0)::text AS minutes,
              count(*)::text AS trajets
       FROM trajets WHERE utilisateur_id = $1`,
      [id],
    ),
  ])

  const point = (r: { x: string; km: string; minutes: string }): PointSerie => ({
    x: r.x,
    km: Math.round(Number(r.km) * 10) / 10,
    minutes: Math.round(Number(r.minutes)),
  })

  const stats: Statistiques = {
    semaine: semaine.rows.map(point),
    annee: annee.rows.map(point),
    recents: recents.rows.map((r) => ({
      id: r.id,
      debut: r.debut.toISOString(),
      km: Math.round(Number(r.km) * 10) / 10,
      minutes: Math.round(Number(r.minutes)),
    })),
    total: {
      km: Math.round(Number(cumul.rows[0]?.km ?? 0) * 10) / 10,
      minutes: Math.round(Number(cumul.rows[0]?.minutes ?? 0)),
      trajets: Number(cumul.rows[0]?.trajets ?? 0),
    },
  }
  return NextResponse.json(stats)
}
