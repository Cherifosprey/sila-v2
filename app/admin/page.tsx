import type { Metadata } from 'next'
import { DashboardView } from '@/components/sila/admin/dashboard-view'
import { getDashboard } from '@/lib/server/admin-extra'

export const metadata: Metadata = { title: 'Tableau de bord' }

export default async function AdminPage() {
  const data = await getDashboard()
  return <DashboardView {...data} />
}
