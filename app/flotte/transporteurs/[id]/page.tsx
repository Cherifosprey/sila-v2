import type { Metadata } from 'next'
import { DemandeEntreprise } from '@/components/sila/flotte/client/entreprises'

export const metadata: Metadata = { title: 'Flotte — Demande de transport — Sila' }

export default async function TransporteurPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <DemandeEntreprise id={id} />
}
