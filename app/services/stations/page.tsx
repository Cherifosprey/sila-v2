import type { Metadata } from 'next'
import { StationsView } from '@/components/sila/services/stations-view'

export const metadata: Metadata = { title: 'Stations TotalEnergies — Sila' }

export default function StationsPage() {
  return <StationsView />
}
