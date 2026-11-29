import type { Metadata } from 'next'
import { AnalyticsView } from '@/components/sila/admin/analytics-view'
import { getAnalytics, getSeries } from '@/lib/server/admin-extra'

export const metadata: Metadata = { title: 'Analytics' }

export default async function AnalyticsPage() {
  const [data, series] = await Promise.all([getAnalytics(), getSeries()])
  return <AnalyticsView data={data} series={series} />
}
