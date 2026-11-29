import type { Metadata } from 'next'
import { ProDashboard } from '@/components/sila/flotte/pro/pro-dashboard'

export const metadata: Metadata = { title: 'Flotte Pro — Tableau de bord — Sila' }

export default function FlotteProPage() {
  return <ProDashboard />
}
