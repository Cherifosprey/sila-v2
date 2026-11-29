import type { Metadata } from 'next'
import { SupportView } from '@/components/sila/admin/support-view'
import { getSupport } from '@/lib/server/admin-extra'

export const metadata: Metadata = { title: 'Support' }

export default async function SupportPage() {
  return <SupportView tickets={await getSupport()} />
}
