import type { Metadata } from 'next'
import { HotelsView } from '@/components/sila/services/hotels-view'

export const metadata: Metadata = { title: 'Hôtels — Sila' }

export default function HotelsPage() {
  return <HotelsView />
}
