import { Suspense } from 'react'
import type { Metadata } from 'next'
import { ItineraireView } from '@/components/sila/traffic/itineraire-view'

export const metadata: Metadata = { title: 'Calcul du trajet — Sila' }

export default function ItinerairePage() {
  return (
    <Suspense>
      <ItineraireView />
    </Suspense>
  )
}
