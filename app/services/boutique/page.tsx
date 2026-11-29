import type { Metadata } from 'next'
import { TotalBoutiqueView } from '@/components/sila/services/total-boutique'

export const metadata: Metadata = { title: 'Boutique Total — Sila' }

export default function BoutiquePage() {
  return <TotalBoutiqueView />
}
