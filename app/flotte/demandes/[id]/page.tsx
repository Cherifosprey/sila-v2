import { Suspense } from 'react'
import type { Metadata } from 'next'
import { DemandeClient } from '@/components/sila/flotte/client/demande-client'
import { Chargement } from '@/components/sila/flotte/flotte-parts'

export const metadata: Metadata = { title: 'Ma demande — Sila Flotte' }

export default async function DemandeClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <Suspense fallback={<Chargement />}>
      <DemandeClient id={id} />
    </Suspense>
  )
}
