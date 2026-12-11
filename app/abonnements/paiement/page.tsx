import type { Metadata } from 'next'
import { PaiementInscription } from '@/components/sila/abonnement/paiement-inscription'

export const metadata: Metadata = { title: 'Paiement Ultime — Sila' }

export default function PaiementPage() {
  return <PaiementInscription />
}
