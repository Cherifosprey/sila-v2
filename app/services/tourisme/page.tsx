import type { Metadata } from 'next'
import { TourismeView } from '@/components/sila/services/tourisme-view'

export const metadata: Metadata = { title: 'Tourisme — Sila' }

export default function TourismePage() {
  return <TourismeView />
}
