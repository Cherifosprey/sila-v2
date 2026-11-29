import type { Metadata } from 'next'
import { AxesList } from '@/components/sila/axes/axes-list'

export const metadata: Metadata = { title: 'Axes de circulation — Sila' }

export default function AxesPage() {
  return <AxesList />
}
