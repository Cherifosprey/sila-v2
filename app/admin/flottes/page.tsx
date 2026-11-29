import type { Metadata } from 'next'
import { FlottesView } from '@/components/sila/admin/flottes-view'
import { getFlottes } from '@/lib/server/admin-extra'

export const metadata: Metadata = { title: 'Flottes' }

export default async function FlottesPage() {
  return <FlottesView {...(await getFlottes())} />
}
