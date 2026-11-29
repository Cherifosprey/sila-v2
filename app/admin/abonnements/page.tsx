import type { Metadata } from 'next'
import { SubscriptionsView } from '@/components/sila/admin/subscriptions-view'
import { getFormules } from '@/lib/server/admin-extra'

export const metadata: Metadata = { title: 'Abonnements' }

export default async function AbonnementsPage() {
  return <SubscriptionsView formules={await getFormules()} />
}
