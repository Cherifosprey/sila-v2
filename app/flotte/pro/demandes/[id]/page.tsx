import type { Metadata } from 'next'
import { DemandePro } from '@/components/sila/flotte/pro/demande-pro'

export const metadata: Metadata = { title: 'Demande reçue — Flotte Pro — Sila' }

export default async function DemandeProPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <DemandePro id={id} />
}
