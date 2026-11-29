import type { Metadata } from 'next'
import { AbonnementsView } from '@/components/sila/profil/abonnements-view'

export const metadata: Metadata = { title: 'Abonnements — Sila' }

export default function AbonnementsPage() {
  return <AbonnementsView />
}
