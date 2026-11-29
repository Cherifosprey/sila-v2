import type { Metadata } from 'next'
import { FlotteClient } from '@/components/sila/flotte/client/flotte-client'

export const metadata: Metadata = { title: 'Flotte — Trouver un transporteur — Sila' }

export default async function FlottePage({ searchParams }: { searchParams: Promise<{ onglet?: string }> }) {
  const { onglet } = await searchParams
  return <FlotteClient ongletInitial={onglet === 'demandes' ? 'demandes' : 'nouvelle'} />
}
