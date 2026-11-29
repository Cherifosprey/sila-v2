import type { Metadata } from 'next'
import { GeographieView } from '@/components/sila/admin/geographie-view'
import { getGeographie } from '@/lib/server/admin-extra'

export const metadata: Metadata = { title: 'Géographie' }

export default async function GeographiePage() {
  return <GeographieView {...(await getGeographie())} />
}
