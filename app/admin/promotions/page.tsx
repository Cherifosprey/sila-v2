import type { Metadata } from 'next'
import { PromotionsView } from '@/components/sila/admin/promotions-view'
import { getPromos } from '@/lib/server/admin-extra'

export const metadata: Metadata = { title: 'Promotions' }

export default async function PromotionsPage() {
  return <PromotionsView promos={await getPromos()} />
}
