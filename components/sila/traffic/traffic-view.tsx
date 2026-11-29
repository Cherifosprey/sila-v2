'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { lireMesures, type SegmentMesure } from '@/lib/sila-collecte'
import { resumeFraicheur } from '@/lib/sila-fraicheur'
import { ChevronRight, Waypoints } from 'lucide-react'
import { EtatDot, TrafficBadge } from '@/components/sila/primitives'
import { AXES, TRAFFIC_SUMMARY } from '@/lib/sila-data'
import { cn } from '@/lib/utils'

const ETATS = [
  { id: 'fluide', label: 'Fluide', bar: 'bg-fluide' },
  { id: 'modere', label: 'Modéré', bar: 'bg-modere' },
  { id: 'dense', label: 'Dense', bar: 'bg-dense' },
] as const

export function TrafficView() {
  const [mesures, setMesures] = useState<SegmentMesure[]>([])
  const [maintenant, setMaintenant] = useState(0)
  useEffect(() => {
    const rafraichir = () => {
      setMesures(lireMesures())
      setMaintenant(Date.now())
    }
    rafraichir()
    const id = setInterval(rafraichir, 30_000)
    return () => clearInterval(id)
  }, [])
  const resume = resumeFraicheur(AXES.map((a) => a.id), mesures, maintenant || Date.now())

  return (
    <main className="min-h-dvh bg-background pb-32">
      <header className="pt-safe flex flex-col gap-4 px-4 pt-4">


        <div>
          <h1 className="text-balance text-3xl font-bold">Circulation à Conakry</h1>
          <p className="mt-1 flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
            <span
              className={cn(
                'mt-1.5 size-2 shrink-0 rounded-full',
                resume.direct > 0 ? 'bg-fluide' : 'bg-muted-foreground/50',
              )}
              aria-hidden
            />
            {resume.direct > 0
              ? `${resume.direct} axe${resume.direct > 1 ? 's' : ''} mesuré${resume.direct > 1 ? 's' : ''} en direct · ${TRAFFIC_SUMMARY.total} tronçons suivis`
              : `${TRAFFIC_SUMMARY.total} tronçons suivis · estimation, pas encore de mesure en direct`}
          </p>
        </div>
      </header>

      <section aria-label="Répartition du trafic" className="mt-5 flex flex-col gap-3 px-4">
        {ETATS.map((e) => (
          <div key={e.id} className="flex flex-col gap-3 rounded-3xl bg-card p-5 shadow-soft">
            <div className="flex items-end justify-between gap-3">
              <span className="text-6xl font-bold leading-none tabular-nums">
                {TRAFFIC_SUMMARY[e.id]}
                <span className="ml-1 text-3xl">%</span>
              </span>
              <span className="flex items-center gap-2 pb-1 text-lg font-semibold">
                <EtatDot etat={e.id} />
                {e.label}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className={cn('h-full rounded-full', e.bar)} style={{ width: `${TRAFFIC_SUMMARY[e.id]}%` }} />
            </div>
          </div>
        ))}
      </section>

      <Link
        href="/axes"
        className="mx-4 mt-5 flex flex-col gap-4 rounded-3xl bg-primary p-6 text-primary-foreground shadow-soft"
      >
        <span className="flex items-center justify-between gap-3">
          <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary-foreground/15">
            <Waypoints className="size-8" aria-hidden />
          </span>
          <ChevronRight className="size-7 shrink-0" aria-hidden />
        </span>
        <span className="text-balance text-3xl font-bold leading-tight">Trouvez votre axe</span>
        <span className="text-pretty text-lg leading-relaxed">
          Touchez <strong className="font-bold">Axes</strong> dans la barre du bas pour voir l&apos;état de
          l&apos;axe qui vous convient, à l&apos;aller et au retour.
        </span>
      </Link>
    </main>
  )
}

export { TrafficBadge }
