import type { Metadata } from 'next'
import { StatsView } from '@/components/sila/stats/stats-view'

export const metadata: Metadata = { title: 'Statistiques — Sila' }

export default function StatistiquesPage() {
  return <StatsView />
}
