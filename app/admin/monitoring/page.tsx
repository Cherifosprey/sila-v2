import type { Metadata } from 'next'
import { MonitoringView } from '@/components/sila/admin/monitoring-view'
import { getMonitoring, getServices } from '@/lib/server/admin-extra'

export const metadata: Metadata = { title: 'Monitoring' }

export default async function MonitoringPage() {
  const [services, data] = await Promise.all([getServices(), getMonitoring()])
  return <MonitoringView services={services} data={data} />
}
