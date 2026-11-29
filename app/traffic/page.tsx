import type { Metadata } from 'next'
import { TrafficView } from '@/components/sila/traffic/traffic-view'

export const metadata: Metadata = { title: 'Traffic — Sila' }

export default function TrafficPage() {
  return <TrafficView />
}
