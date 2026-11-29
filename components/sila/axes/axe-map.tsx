'use client'

import { SilaMap } from '@/components/sila/map/sila-map'
import { getAxe } from '@/lib/sila-data'
import { tronconsOf } from '@/lib/sila-network'

export function AxeMap({ id }: { id: string }) {
  const axe = getAxe(id)
  if (!axe) return null
  const last = axe.path.length - 1
  const context = tronconsOf(axe.groupe)
    .filter((t) => t.code !== axe.code)
    .flatMap((t) => t.segments.map((s) => ({ path: s.trace, etat: s.etat, weight: 3 })))
  return (
    <SilaMap
      center={axe.path[0]}
      fitTo={axe.path}
      markers={[
        { position: axe.path[0], label: axe.depart },
        { position: axe.path[last], label: axe.arrivee, kind: 'hotel' },
      ]}
      lines={[...context, ...axe.segments.map((s) => ({ path: s.trace, etat: s.etat, weight: 8 }))]}
    />
  )
}
