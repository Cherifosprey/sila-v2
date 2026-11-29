import type { Metadata } from 'next'
import { PiecesView } from '@/components/sila/services/pieces-view'

export const metadata: Metadata = { title: 'Pièces détachées — Sila' }

export default function PiecesPage() {
  return <PiecesView />
}
