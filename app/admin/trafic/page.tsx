import type { Metadata } from 'next'
import { TraficView } from '@/components/sila/admin/trafic-view'
import { getAxesAdmin, getTraficStats } from '@/lib/server/admin-extra'

export const metadata: Metadata = { title: 'Trafic et données' }

export default async function TraficPage() {
  const [axes, stats] = await Promise.all([getAxesAdmin(), getTraficStats()])
  return <TraficView axes={axes} stats={stats} />
}
