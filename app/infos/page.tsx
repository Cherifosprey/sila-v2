import type { Metadata } from 'next'
import { Suspense } from 'react'
import { InfosView } from '@/components/sila/infos/infos-view'

export const metadata: Metadata = {
  title: 'SILA INFOS — Informations de la communauté',
  description: 'Circulation, routes bloquées, accidents, travaux et alertes partagés anonymement par la communauté SILA.',
}

export default function InfosPage() {
  return (
    <Suspense>
      <InfosView />
    </Suspense>
  )
}
